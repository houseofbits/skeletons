import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { reactive, ref } from "vue";
import { assetUrl } from "@src/utils/assetUrl";
import { fetchWithTimeout } from "@src/utils/fetchWithTimeout";
import { retry, wait } from "@src/utils/retry";
import { unpackScene } from "@src/utils/packedScene";

export type ModelTuple = readonly [string, string];
export type Models = readonly ModelTuple[];

export interface ScreenAssets {
    /** Retried until they load, because the app is useless without them. */
    critical: Models;
    /** Also loaded before the screen is shown, so visitors never wait. One that fails is left out until it loads. */
    animations: Models;
    /** Loaded in this order once the screen is showing. */
    background: Models;
}

/** Kept low, so parsing models does not get in the way of the visitor. */
const BACKGROUND_CONCURRENCY = 2;
const OPTIONAL_ATTEMPTS = 5;
const MISSING_RETRY_MS = 30000;
/** Enough to see what went wrong, without filling the page during a long outage. */
const MAX_LOG_LINES = 200;

class ScenePreloadService {
    private manager: THREE.LoadingManager;
    private fbxLoader: FBXLoader;
    private gltfLoader: GLTFLoader;
    private cache: Map<string, THREE.Group | GLTF>;
    public ready = ref<boolean>(false);
    /** A startup asset failed to load and is being tried again. */
    public retrying = ref<boolean>(false);
    private promise: Promise<void> | null = null;
    private loadedKeys = reactive(new Set<string>());
    public progress = ref(0);
    public logs = ref<string[]>([]);

    constructor() {
        this.manager = new THREE.LoadingManager();
        this.fbxLoader = new FBXLoader(this.manager);
        this.gltfLoader = new GLTFLoader(this.manager).setMeshoptDecoder(MeshoptDecoder);
        this.cache = new Map();
    }

    preloadAssets(assets: ScreenAssets): Promise<void> {
        this.promise ??= this.preload(assets);

        return this.promise;
    }

    /** Reactive: re-evaluates in templates and computed values as assets arrive. */
    areLoaded(keys: readonly string[]): boolean {
        return keys.every((key) => this.loadedKeys.has(key));
    }

    private async preload({ critical, animations, background }: ScreenAssets) {
        this.log("Starting asset preloading...");

        let loaded = 0;
        const total = critical.length + animations.length;
        const missing: ModelTuple[] = [];
        const loadStartupAsset = async (asset: ModelTuple, attempts: number) => {
            if (!await this.preloadAsset(asset, attempts)) {
                missing.push(asset);
            }
            loaded++;
            this.progress.value = Math.round((loaded / total) * 100);
        };
        await Promise.all([
            ...critical.map((asset) => loadStartupAsset(asset, Infinity)),
            ...animations.map((asset) => loadStartupAsset(asset, OPTIONAL_ATTEMPTS)),
        ]);

        this.ready.value = true;
        this.log("Startup assets loaded.");

        missing.forEach((asset) => this.loadMissingAsset(asset));

        const queue = [...background];
        const loadNext = async () => {
            for (let asset = queue.shift(); asset; asset = queue.shift()) {
                await this.preloadAsset(asset, OPTIONAL_ATTEMPTS);
            }
        };
        await Promise.all(Array.from({ length: BACKGROUND_CONCURRENCY }, loadNext));
    }

    /** The exhibit runs for months, so an outage at startup must not leave an animation out for good. */
    private async loadMissingAsset(asset: ModelTuple) {
        do {
            await wait(MISSING_RETRY_MS);
        } while (!await this.preloadAsset(asset, 1));
    }

    /** Returns whether the asset was loaded. */
    private async preloadAsset([key, path]: ModelTuple, attempts: number): Promise<boolean> {
        const url = assetUrl(path);
        try {
            const model = await retry(() => this.loadAsset(url), attempts, (e) => {
                const message = `Failed to load ${url}: ${e instanceof Error ? e.message : e}`;
                this.log(message);
                console.error(message);
                this.retrying.value = true;
            });
            if (!model) {
                throw new Error("unrecognized file extension");
            }
            this.storeAsset(key, model);

            return true;
        } catch (e) {
            console.error(`Continuing without ${url}`, e);

            return false;
        }
    }

    async loadAssetFromData(ext: string, key: string, data: ArrayBuffer) {
        let model = null;
        if (ext === 'fbx') {
            model = await this.loadFBXFromArrayBuffer(data);
        }
        if (ext === 'glb') {
            model = this.getGltfModel(await this.loadGLBFromArrayBuffer(data));
        }

        if (model) {
            this.storeAsset(key, model);
        } else {
            this.log(`Unrecognized ext: ${ext}`);
        }
    }

    private async loadAsset(url: string): Promise<null | THREE.Group | GLTF> {
        const ext = this.getExtension(url);

        if (ext !== 'fbx' && ext !== 'glb') {
            return null;
        }

        this.log(`Loading: ${url}`);
        const data = await fetchWithTimeout(url);
        const basePath = THREE.LoaderUtils.extractUrlBase(url);

        return ext === 'fbx'
            ? this.loadFBXFromArrayBuffer(data, basePath)
            : this.getGltfModel(await this.loadGLBFromArrayBuffer(data, basePath));
    }

    private getGltfModel({ scene, animations }: GLTF): THREE.Group {
        const packed = unpackScene(scene);
        if (packed) {
            return packed;
        }
        scene.animations = animations;

        return scene;
    }

    private storeAsset(key: string, model: THREE.Group | GLTF) {
        this.cache.set(key, model);
        this.loadedKeys.add(key);

        this.log(`Cached: ${key}`);
    }

    getAsset(name: string) {
        const asset = this.cache.get(name);
        if (!asset) {
            this.log(`Warning: Asset "${name}" not found in cache.`);

            return null;
        }

        return asset;
    }

    private log(message: string) {
        this.logs.value.push(message);
        if (this.logs.value.length > MAX_LOG_LINES) {
            this.logs.value.shift();
        }
    }

    private getExtension(filename: string): string {
        return filename.split('.').pop()?.toLowerCase() ?? '';
    }

    private loadFBXFromArrayBuffer(data: ArrayBuffer, basePath = ''): Promise<THREE.Group> {
        return new Promise((resolve, reject) => {
            try {
                const object = this.fbxLoader.parse(data, basePath);
                resolve(object);
            } catch (err) {
                reject(err);
            }
        });
    }

    private loadGLBFromArrayBuffer(data: ArrayBuffer, basePath = ''): Promise<GLTF> {
        return new Promise((resolve, reject) => {
            this.gltfLoader.parse(
                data,
                basePath,
                (gltf) => resolve(gltf),
                (err) => reject(err)
            );
        });
    }
}

export default new ScenePreloadService();