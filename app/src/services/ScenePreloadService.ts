import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { reactive, ref } from "vue";
import { assetUrl } from "@src/utils/assetUrl";
import { unpackScene } from "@src/utils/packedScene";

export type ModelTuple = readonly [string, string];
export type Models = readonly ModelTuple[];

export interface ScreenAssets {
    /** Startup fails without these. */
    critical: Models;
    /** Also loaded before the screen is shown, so visitors never wait. One that fails is left out. */
    animations: Models;
    /** Loaded in this order once the screen is showing. */
    background: Models;
}

/** Kept low, so parsing models does not get in the way of the visitor. */
const BACKGROUND_CONCURRENCY = 2;

class ScenePreloadService {
    private manager: THREE.LoadingManager;
    private fbxLoader: FBXLoader;
    private gltfLoader: GLTFLoader;
    private cache: Map<string, THREE.Group | GLTF>;
    public ready = ref<boolean>(false);
    public failed = ref<boolean>(false);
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
        const startupAssets = [...critical, ...animations];
        await Promise.all(
            startupAssets.map(async (asset) => {
                await this.preloadAsset(asset);
                loaded++;
                this.progress.value = Math.round((loaded / startupAssets.length) * 100);
            })
        );

        if (!this.areLoaded(critical.map(([key]) => key))) {
            this.failed.value = true;
            return;
        }

        this.ready.value = true;
        this.log("Startup assets loaded.");

        const queue = [...background];
        const loadNext = async () => {
            for (let asset = queue.shift(); asset; asset = queue.shift()) {
                await this.preloadAsset(asset);
            }
        };
        await Promise.all(Array.from({ length: BACKGROUND_CONCURRENCY }, loadNext));
    }

    private async preloadAsset([key, path]: ModelTuple): Promise<boolean> {
        const url = assetUrl(path);
        try {
            const model = await this.loadAsset(url);
            if (!model) {
                throw new Error("unrecognized file extension");
            }
            this.storeAsset(key, model);

            return true;
        } catch (e) {
            const message = `Failed to load ${url}: ${e instanceof Error ? e.message : e}`;
            this.log(message);
            console.error(message);

            return false;
        }
    }

    async loadAssetFromData(ext: string, key: string, data: ArrayBuffer) {
        let model = null;
        if (ext === 'fbx') {
            model = await this.loadFBXFromArrayBuffer(data);
        }
        if (ext === 'glb') {
            const scene = await this.loadGLBFromArrayBuffer(data);
            if (scene) {
                model = this.getGltfModel(scene);
            }
        }

        if (model) {
            this.storeAsset(key, model);
        } else {
            this.log(`Unrecognized ext: ${ext}`);
        }
    }

    private async loadAsset(url: string): Promise<null | THREE.Group | GLTF> {
        const ext = this.getExtension(url);

        let model = null;

        if (ext === 'fbx') {
            this.log(`Loading: ${url}`);

            model = await this.fbxLoader.loadAsync(url);
        }

        if (ext === 'glb') {
            this.log(`Loading: ${url}`);

            model = this.getGltfModel(await this.gltfLoader.loadAsync(url));
        }

        return model;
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
    }

    private getExtension(filename: string): string {
        return filename.split('.').pop()?.toLowerCase() ?? '';
    }

    private loadFBXFromArrayBuffer(data: ArrayBuffer): Promise<THREE.Group> {
        return new Promise((resolve, reject) => {
            try {
                const object = this.fbxLoader.parse(data, '');
                resolve(object);
            } catch (err) {
                reject(err);
            }
        });
    }

    private loadGLBFromArrayBuffer(data: ArrayBuffer): Promise<GLTF | null> {
        return new Promise((resolve, reject) => {
            this.gltfLoader.parse(
                data,
                '',
                (gltf) => resolve(gltf),
                (err) => reject(err)
            );
        });
    }
}

export default new ScenePreloadService();