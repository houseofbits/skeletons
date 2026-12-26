import type { ScreenAssets } from "@src/services/ScenePreloadService";
import MainModels from "@src/helpers/MainModels";

export default {
    critical: MainModels,
    animations: [
        ['dogScene', '/models/dog-scene.FBX'],
        ['dogBreathing', '/models/optimized/dog-panting.glb'],

        // Birds animation
        ['birdsOwlScene', '/models/birds-owl-scene.glb'],
        ['birdsPenguinScene', '/models/birds-penguin-scene.glb'],
        ['birdsOstrichScene', '/models/birds-ostrich-scene.glb'],
        ['owl', '/models/optimized/owl-wings-animated.glb'],
        ['penguin', '/models/optimized/penguin-animation.glb'],
        ['ostritch', '/models/optimized/ostritch-walk.glb'],

        // Foot animation
        ['horseLegScene', '/models/horse-scene.glb'],
        ['horseLeg', '/models/optimized/horse-leg.glb'],
        ['bearLegScene', '/models/bear-scene.glb'],
        ['bearLeg', '/models/optimized/bear-leg.glb'],
        ['catLegScene', '/models/cat-scene.glb'],
        ['catLeg', '/models/optimized/cat-foot.glb'],
    ],
    background: [
        // Limbs animation. Not shown yet, so startup doesn't wait for it.
        ['batLimbsScene', '/models/optimized/limbs/bat-scene.glb'],
        ['whaleLimbsScene', '/models/optimized/limbs/whale-scene.glb'],
        ['horseLimbsScene', '/models/optimized/limbs/horse-scene.glb'],
        ['frogLimbsScene', '/models/optimized/limbs/frog-scene.glb'],
        ['owlLimbsScene', '/models/optimized/limbs/owl-scene.glb'],
        ['lionLimbsScene', '/models/optimized/limbs/lion-scene.glb'],
    ],
} satisfies ScreenAssets;
