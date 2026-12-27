import RendererInstance, { type RenderView } from "./RendererInstance";

/** How long to wait after the browser refused to create a WebGL context. */
const CREATE_RETRY_MS = 10000;

class RendererManager {
    /** Browsers drop the oldest context when there are more than 16. */
    private static readonly MAX_RENDERERS = 16;

    private renderers: Array<RendererInstance> = [];
    private waiting = new Set<() => void>();
    private retryTimer: ReturnType<typeof setTimeout> | null = null;

    acquireInstance(parent: HTMLElement, view: RenderView): RendererInstance | null {
        const instance = this.findInstance(view);
        if (!instance) {
            console.log("No available renderer instances!", this.renderers);

            return null;
        }

        try {
            instance.acquire(parent, view);
        } catch (e) {
            // Don't let this stop the viewer from being set up.
            console.error("Could not create a WebGL context.", e);

            const idle = this.findIdleRenderer();
            if (idle) {
                idle.acquire(parent, view);

                return idle;
            }

            // The view waits, and is drawn later.
            this.retryTimer ??= setTimeout(() => {
                this.retryTimer = null;
                this.wakeWaiting();
            }, CREATE_RETRY_MS);

            return null;
        }

        return instance;
    }

    /** Call back once when a renderer may be available. Returns a function that cancels this. */
    onceAvailable(callback: () => void): () => void {
        this.waiting.add(callback);

        return () => this.waiting.delete(callback);
    }

    private handleRelease = () => {
        // Views often release and acquire together, so let the visible ones go first.
        setTimeout(() => this.wakeWaiting());
    };

    private wakeWaiting() {
        const callbacks = [...this.waiting];
        this.waiting.clear();
        callbacks.forEach((callback) => callback());
    }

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

        // Left behind when its context could not be created.
        const empty = free.find(r => !r.renderer);
        if (empty) {
            return empty;
        }

        if (this.renderers.length < RendererManager.MAX_RENDERERS) {
            const instance = new RendererInstance(this.renderers.length, this.handleRelease);
            this.renderers.push(instance);

            return instance;
        }

        return this.leastRecentlyUsed(free);
    }

    /** A free instance that has a working context already. */
    private findIdleRenderer(): RendererInstance | null {
        return this.leastRecentlyUsed(this.renderers.filter(
            r => !r.isActive && r.renderer && !r.renderer.getContext().isContextLost()
        ));
    }

    private leastRecentlyUsed(instances: RendererInstance[]): RendererInstance | null {
        return instances.sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0] ?? null;
    }
}

export default new RendererManager();
