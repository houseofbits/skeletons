import * as THREE from "three";
import PerfMonitor from "./PerfMonitor";
import { reloadPage } from "@src/utils/reloadPage";

/**
 * - `continuous`: draw every animation frame (animated models).
 * - `demand`: draw only after `invalidate()` or a size change (static models).
 */
export type RenderMode = "continuous" | "demand";

export type RenderCallback = (delta: number) => void;
/** `width` and `height` are the renderer's logical size, as used by `setViewport`. */
export type ManualRenderFunction = (renderer: THREE.WebGLRenderer, width: number, height: number, delta: number) => void;

/** What a renderer draws. Owned by a viewer, lent to a pooled renderer while it is visible. */
export interface RenderView {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    mode: RenderMode;
    renderCallback: RenderCallback | null;
    manualRenderFunction: ManualRenderFunction | null;
}

/** The app has a fixed 1080p layout, so no canvas needs more pixels than this. */
const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1080;
/** Views smaller than full screen are supersampled to keep thin bones smooth. */
const MIN_PIXEL_RATIO = 1.5;
/** Wait for CSS size transitions to end before fitting the drawing buffer. */
const RESIZE_SETTLE_MS = 120;
/** Longer than the transitions that hide a view, so its last image stays up until then. */
const FREE_MEMORY_DELAY_MS = 1000;
/** Browsers restore lost contexts within a second or two, if at all. */
const CONTEXT_RESTORE_TIMEOUT_MS = 10000;

/** Contexts that are lost and not restored yet. */
const lostContexts = new Set<RendererInstance>();

export default class RendererInstance {
    readonly id: number;
    isActive = false;
    renderer: THREE.WebGLRenderer | null = null;
    /** The scene whose GPU resources this context already holds. */
    lastScene: THREE.Scene | null = null;
    lastUsedAt = 0;

    private view: RenderView | null = null;
    private rafId: number | null = null;
    private readonly clock = new THREE.Clock();
    private needsRender = false;
    private cssWidth = 0;
    private cssHeight = 0;
    private resizeObserver: ResizeObserver | null = null;
    private resizeTimer: ReturnType<typeof setTimeout> | null = null;
    private freeMemoryTimer: ReturnType<typeof setTimeout> | undefined;
    private contextLostTimer: ReturnType<typeof setTimeout> | undefined;
    private readonly onRelease: () => void;

    constructor(id: number, onRelease: () => void) {
        this.id = id;
        this.onRelease = onRelease;
    }

    acquire(parent: HTMLElement, view: RenderView) {
        if (this.isActive) {
            return;
        }

        clearTimeout(this.freeMemoryTimer);
        if (this.lastScene !== view.scene) {
            this.freeShadowMaps();
        }

        const renderer = this.createRenderer();
        const canvas = renderer.domElement;

        parent.querySelectorAll("canvas").forEach((other) => {
            if (other !== canvas) {
                other.remove();
            }
        });
        if (canvas.parentElement !== parent) {
            parent.appendChild(canvas);
        }

        this.isActive = true;
        this.view = view;
        this.lastScene = view.scene;

        // Renderers are pooled: undo anything the previous view changed.
        renderer.setScissorTest(false);
        renderer.shadowMap.autoUpdate = view.mode === "continuous";
        this.invalidate(true);

        this.cssWidth = parent.clientWidth;
        this.cssHeight = parent.clientHeight;
        this.fitDrawingBuffer();

        this.resizeObserver = new ResizeObserver(() => this.handleResize(parent));
        this.resizeObserver.observe(parent);

        // Drop the time spent idle, so animations don't jump ahead.
        this.clock.start();
        this.rafId = requestAnimationFrame(this.renderLoop);
    }

    release() {
        if (!this.isActive) {
            return;
        }

        this.isActive = false;
        this.view = null;
        this.lastUsedAt = performance.now();

        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        this.clearResizeTimer();
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;

        this.freeMemoryTimer = setTimeout(() => this.freeMemory(), FREE_MEMORY_DELAY_MS);
        this.onRelease();
    }

    isShowing(view: RenderView): boolean {
        return this.view === view;
    }

    /** Request a redraw. Pass `updateShadows` when geometry or lights have moved. */
    invalidate(updateShadows = false) {
        this.needsRender = true;
        if (updateShadows && this.renderer) {
            this.renderer.shadowMap.needsUpdate = true;
        }
    }

    /**
     * Idle contexts add up to gigabytes. Drop what is quick to recreate, and keep the geometry
     * and shaders so that the view opens again without a delay.
     */
    private freeMemory() {
        this.freeShadowMaps();
        this.renderer?.setDrawingBufferSize(1, 1, 1);
    }

    private freeShadowMaps() {
        this.lastScene?.traverse((object) => {
            const shadow = (object as THREE.Light).shadow as THREE.LightShadow | undefined;
            shadow?.dispose();
            if (shadow) {
                shadow.map = null;
                shadow.mapPass = null;
            }
        });
    }

    private handleContextLost = () => {
        console.error("A graphics context was lost.");
        lostContexts.add(this);
        clearTimeout(this.contextLostTimer);
        this.contextLostTimer = setTimeout(
            () => reloadPage("a graphics context was not restored", () => lostContexts.size > 0),
            CONTEXT_RESTORE_TIMEOUT_MS
        );
    };

    private handleContextRestored = () => {
        lostContexts.delete(this);
        clearTimeout(this.contextLostTimer);
        this.invalidate(true);
    };

    private createRenderer(): THREE.WebGLRenderer {
        if (this.renderer) {
            return this.renderer;
        }

        const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";

        renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost);
        renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored);

        this.renderer = renderer;
        PerfMonitor.contextCreated(renderer);

        return renderer;
    }

    private renderLoop = () => {
        const { renderer, view } = this;
        if (!renderer || !view) {
            return;
        }

        this.rafId = requestAnimationFrame(this.renderLoop);

        const delta = this.clock.getDelta();
        if (view.mode === "demand" && !this.needsRender) {
            return;
        }

        const isHidden = this.cssWidth === 0 || this.cssHeight === 0;
        if (!isHidden) {
            view.camera.aspect = this.cssWidth / this.cssHeight;
            view.camera.updateProjectionMatrix();
        }

        view.renderCallback?.(delta);

        if (isHidden) {
            return;
        }

        this.needsRender = false;
        PerfMonitor.measure(renderer, () => {
            if (view.manualRenderFunction) {
                const size = renderer.getSize(new THREE.Vector2());
                view.manualRenderFunction(renderer, size.x, size.y, delta);
            } else {
                renderer.render(view.scene, view.camera);
            }
        });
    };

    private handleResize(parent: HTMLElement) {
        const width = parent.clientWidth;
        const height = parent.clientHeight;
        if (width === this.cssWidth && height === this.cssHeight) {
            return;
        }

        const isGrowing = width > this.cssWidth || height > this.cssHeight;
        this.cssWidth = width;
        this.cssHeight = height;
        this.invalidate();

        // Reallocating the buffer on every step of a transition is expensive. Use the
        // largest size while growing, so the image stays sharp, then fit it once settled.
        if (isGrowing) {
            this.setDrawingBuffer(MAX_WIDTH, MAX_HEIGHT, 1);
        }
        this.clearResizeTimer();
        this.resizeTimer = setTimeout(() => this.fitDrawingBuffer(), RESIZE_SETTLE_MS);
    }

    private fitDrawingBuffer() {
        if (this.cssWidth === 0 || this.cssHeight === 0) {
            return;
        }

        const pixelRatio = Math.min(
            Math.max(window.devicePixelRatio, MIN_PIXEL_RATIO),
            MAX_WIDTH / this.cssWidth,
            MAX_HEIGHT / this.cssHeight
        );
        this.setDrawingBuffer(this.cssWidth, this.cssHeight, pixelRatio);
    }

    private setDrawingBuffer(width: number, height: number, pixelRatio: number) {
        const { renderer } = this;
        if (!renderer) {
            return;
        }

        const canvas = renderer.domElement;
        const isSameSize =
            canvas.width === Math.floor(width * pixelRatio) &&
            canvas.height === Math.floor(height * pixelRatio) &&
            renderer.getPixelRatio() === pixelRatio;

        if (isSameSize) {
            renderer.setViewport(0, 0, width, height);
            return;
        }

        // Resizing clears the canvas. This is called outside the render loop, so the
        // canvas would flash black for a frame unless it is redrawn before painting.
        renderer.setDrawingBufferSize(width, height, pixelRatio);
        this.invalidate();
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.renderLoop();
        }
    }

    private clearResizeTimer() {
        if (this.resizeTimer !== null) {
            clearTimeout(this.resizeTimer);
            this.resizeTimer = null;
        }
    }
}
