import * as THREE from "three";
import RendererManager from "@src/services/RendererManager";
import type RendererInstance from "@src/services/RendererInstance";
import type { ManualRenderFunction, RenderCallback, RenderMode, RenderView } from "@src/services/RendererInstance";
import type { CameraController } from "./CameraController";

export interface Renderer3D {
    scene: THREE.Scene;

    dispose(): void;
    startRendering(parent: HTMLElement, cameraController: CameraController): void;
    stopRendering(): void;
    /** Request a redraw in `demand` mode. Pass `true` when geometry or lights have moved. */
    invalidate(updateShadows?: boolean): void;
    getRenderer(): THREE.WebGLRenderer | null;
    registerRenderCallback(callback: RenderCallback): void;
    registerManualRenderFunction(func: ManualRenderFunction): void;
    releaseAllRenderersExceptCurrent(): void;
}

export function useRenderer3D() {
    function initRenderer3D(mode: RenderMode = "continuous"): Renderer3D {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0, 0, 0);

        const view: RenderView = {
            scene,
            camera: new THREE.PerspectiveCamera(),
            mode,
            renderCallback: null,
            manualRenderFunction: null,
        };
        let renderInstance: RendererInstance | null = null;
        let stopWaiting: (() => void) | null = null;

        // The pool may have taken the renderer back and lent it to another view.
        function getInstance(): RendererInstance | null {
            return renderInstance?.isShowing(view) ? renderInstance : null;
        }

        function registerRenderCallback(callback: RenderCallback) {
            view.renderCallback = callback;
        }

        function registerManualRenderFunction(func: ManualRenderFunction) {
            view.manualRenderFunction = func;
        }

        function releaseAllRenderersExceptCurrent() {
            const instance = getInstance();
            if (instance) {
                RendererManager.releaseAllExcept(instance);
            }
        }

        function startRendering(parent: HTMLElement, cameraController: CameraController) {
            if (getInstance()) {
                return;
            }

            view.camera = cameraController.camera;
            renderInstance = RendererManager.acquireInstance(parent, view);
            stopWaiting?.();
            stopWaiting = renderInstance
                ? null
                : RendererManager.onceAvailable(() => startRendering(parent, cameraController));
        }

        function stopRendering() {
            stopWaiting?.();
            stopWaiting = null;
            getInstance()?.release();
            renderInstance = null;
        }

        function invalidate(updateShadows = false) {
            getInstance()?.invalidate(updateShadows);
        }

        function getRenderer(): THREE.WebGLRenderer | null {
            return getInstance()?.renderer ?? null;
        }

        function dispose() {
            stopRendering();

            scene.traverse((obj) => {
                if (
                    obj instanceof THREE.Mesh ||
                    obj instanceof THREE.Line ||
                    obj instanceof THREE.Points
                ) {
                    obj.geometry.dispose();

                    const material = obj.material;
                    if (Array.isArray(material)) {
                        material.forEach(m => m.dispose());
                    } else {
                        material.dispose();
                    }
                }
            });
        }

        return {
            scene, dispose, startRendering, stopRendering, invalidate, getRenderer,
            registerRenderCallback, registerManualRenderFunction, releaseAllRenderersExceptCurrent,
        };
    }

    return {
        initRenderer3D,
    };
};
