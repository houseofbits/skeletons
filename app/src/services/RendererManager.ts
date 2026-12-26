import RendererInstance, { type RenderView } from "./RendererInstance";

class RendererManager {
    /** Browsers drop the oldest context when there are more than 16. */
    private static readonly MAX_RENDERERS = 16;

    private renderers: Array<RendererInstance> = [];
    private waiting = new Set<() => void>();

    acquireInstance(parent: HTMLElement, view: RenderView): RendererInstance | null {
        const instance = this.findInstance(view);
        if (!instance) {
            console.log("No available renderer instances!", this.renderers);

            return null;
        }

        instance.acquire(parent, view);

        return instance;
    }

    /** Call back once when a renderer is released. Returns a function that cancels this. */
    onceAvailable(callback: () => void): () => void {
        this.waiting.add(callback);

        return () => this.waiting.delete(callback);
    }

    private handleRelease = () => {
        // Views often release and acquire together, so let the visible ones go first.
        setTimeout(() => {
            const callbacks = [...this.waiting];
            this.waiting.clear();
            callbacks.forEach((callback) => callback());
        });
    };

    releaseAllInstances() {
        //Has some bugs
        // console.log("Releasing all renderer instances.");
        // this.renderers.forEach(renderer => {
        //     if (renderer.isActive) {
        //         renderer.release();
        //     }
        // });
    }

    releaseAllExcept(instanceToKeep: RendererInstance) {
        this.renderers.forEach(renderer => {
            if (renderer.id !== instanceToKeep.id && renderer.isActive) {
                renderer.release();
            }
        });
    }

    /**
     * Geometry and shaders are uploaded per WebGL context, so prefer the one that already
     * holds this scene, then a new one, then the one that has been idle the longest.
     */
    private findInstance(view: RenderView): RendererInstance | null {
        const free = this.renderers.filter(r => !r.isActive);

        const previous = free.find(r => r.lastScene === view.scene);
        if (previous) {
            return previous;
        }

        if (this.renderers.length < RendererManager.MAX_RENDERERS) {
            const instance = new RendererInstance(this.renderers.length, this.handleRelease);
            this.renderers.push(instance);

            return instance;
        }

        return free.sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0] ?? null;
    }
}

export default new RendererManager();
