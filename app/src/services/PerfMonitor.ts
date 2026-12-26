import type * as THREE from "three";

export interface PerfSnapshot {
    /** Browser animation frames per second. */
    fps: number;
    /** Longest gap between two animation frames, in ms. */
    worstFrameMs: number;
    /** Scene draws per second, summed over all renderers. */
    rendersPerSecond: number;
    /** Millions of triangles per second, shadow passes included. */
    mTrianglesPerSecond: number;
    drawCallsPerSecond: number;
    /** Megapixels written to canvases per second. */
    mPixelsPerSecond: number;
    /** Main thread time spent rendering, in ms per second. */
    cpuMsPerSecond: number;
    /** WebGL contexts that have been created. */
    contexts: number;
}

const SAMPLE_INTERVAL_MS = 1000;

/** Rendering statistics, enabled by adding `perf=true` to the URL. */
class PerfMonitor {
    readonly enabled = new URLSearchParams(window.location.search).get("perf") === "true";

    private contexts = 0;
    private frames = 0;
    private renders = 0;
    private triangles = 0;
    private drawCalls = 0;
    private pixels = 0;
    private cpuMs = 0;
    private worstFrameMs = 0;
    private lastFrameAt = 0;
    private sampleStart = 0;
    private overlay: HTMLElement | null = null;

    start() {
        if (!this.enabled || this.overlay) {
            return;
        }

        this.overlay = document.createElement("pre");
        this.overlay.style.cssText =
            "position:fixed;top:0;right:0;z-index:10000;margin:0;padding:8px;" +
            "background:rgba(0,0,0,0.8);color:#0f0;font:12px monospace;pointer-events:none";
        document.body.appendChild(this.overlay);

        this.sampleStart = this.lastFrameAt = performance.now();
        requestAnimationFrame(this.tick);
    }

    contextCreated(renderer: THREE.WebGLRenderer) {
        if (!this.enabled) {
            return;
        }

        this.contexts++;
        // Reset by hand in measure(): the automatic reset drops the shadow passes.
        renderer.info.autoReset = false;
    }


    measure(renderer: THREE.WebGLRenderer, render: () => void) {
        if (!this.enabled) {
            render();
            return;
        }

        renderer.info.reset();
        const start = performance.now();
        render();
        this.cpuMs += performance.now() - start;
        this.renders++;
        this.triangles += renderer.info.render.triangles;
        this.drawCalls += renderer.info.render.calls;
        this.pixels += renderer.domElement.width * renderer.domElement.height;
    }

    private tick = (now: number) => {
        requestAnimationFrame(this.tick);

        this.frames++;
        this.worstFrameMs = Math.max(this.worstFrameMs, now - this.lastFrameAt);
        this.lastFrameAt = now;

        const elapsed = now - this.sampleStart;
        if (elapsed >= SAMPLE_INTERVAL_MS) {
            this.publish(elapsed / 1000);
            this.sampleStart = now;
        }
    };

    private publish(seconds: number) {
        const snapshot: PerfSnapshot = {
            fps: Math.round(this.frames / seconds),
            worstFrameMs: Math.round(this.worstFrameMs),
            rendersPerSecond: Math.round(this.renders / seconds),
            mTrianglesPerSecond: Number((this.triangles / seconds / 1e6).toFixed(1)),
            drawCallsPerSecond: Math.round(this.drawCalls / seconds),
            mPixelsPerSecond: Math.round(this.pixels / seconds / 1e6),
            cpuMsPerSecond: Math.round(this.cpuMs / seconds),
            contexts: this.contexts,
        };

        this.frames = this.renders = this.triangles = this.drawCalls = 0;
        this.pixels = this.cpuMs = this.worstFrameMs = 0;

        if (this.overlay) {
            this.overlay.textContent = Object.entries(snapshot)
                .map(([key, value]) => `${key}: ${value}`)
                .join("\n");
        }
        window.dispatchEvent(new CustomEvent("perf-sample", { detail: snapshot }));
    }
}

export default new PerfMonitor();
