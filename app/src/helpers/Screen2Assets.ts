import type { ScreenAssets } from "@src/services/ScenePreloadService";
import MainModels from "@src/helpers/MainModels";

export default {
    critical: MainModels,
    background: [
        ['sharkScene', '/models/shark-scene.glb'],
        ['sharkJaw', '/models/shark-animation.glb'],

        ['parrotScene', '/models/macaw-skull-scene.glb'],
        ['parrotAnimation', '/models/macaw-skull-animation.glb'],
    ],
} satisfies ScreenAssets;
