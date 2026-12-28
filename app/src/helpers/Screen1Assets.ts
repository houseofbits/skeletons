import type { ScreenAssets } from "@src/services/ScenePreloadService";
import MainModels from "@src/helpers/MainModels";

export default {
    critical: MainModels,
    animations: [
        ['catScene', '/models/cat-fall-scene.FBX'],
        ['catFall', '/models/optimized/catFall_03.glb'],

        ['turtleScene', '/models/turtle-scene.glb'],
        ['turtleModel', '/models/optimized/soronan-mud-turtle-v2.glb'],

        ['owlNeckScene', '/models/owl-neck-scene.glb'],
        ['owlNeck', '/models/optimized/owl-neck-animated.glb'],
    ],
    background: [],
} satisfies ScreenAssets;
