import type { ScreenAssets } from "@src/services/ScenePreloadService";
import MainModels from "@src/helpers/MainModels";

export default {
    critical: MainModels,
    animations: [
        ['sharkScene', '/models/shark-scene.glb'],
        ['sharkJaw', '/models/optimized/shark-animation.glb'],

        ['parrotScene', '/models/macaw-skull-scene.glb'],
        ['parrotAnimation', '/models/optimized/macaw-skull-animation.glb'],
    ],
    background: [],
} satisfies ScreenAssets;
