import type { ScreenAssets } from "@src/services/ScenePreloadService";
import MainModels from "@src/helpers/MainModels";

export default {
    critical: MainModels,
    background: [
        ['dogScene', '/models/dog-scene.FBX'],
        ['dogBreathing', '/models/dog-panting.glb'],

        // Birds animation
        ['birdsOwlScene', '/models/birds-owl-scene.glb'],
        ['birdsPenguinScene', '/models/birds-penguin-scene.glb'],
        ['birdsOstrichScene', '/models/birds-ostrich-scene.glb'],
        ['owl', '/models/owl-wings-animated.glb'],
        ['penguin', '/models/penguin-animation.glb'],
        ['ostritch', '/models/ostritch-walk.glb'],

        // Foot animation
        ['horseLegScene', '/models/horse-scene.glb'],
        ['horseLeg', '/models/horse-leg.glb'],
        ['bearLegScene', '/models/bear-scene.glb'],
        ['bearLeg', '/models/bear-leg.glb'],
        ['catLegScene', '/models/cat-scene.glb'],
        ['catLeg', '/models/cat-foot.glb'],

        // Limbs animation. Not shown yet, so it loads after everything else.
        ['batLimbsScene', '/models/limbs/bat-scene.glb'],
        ['whaleLimbsScene', '/models/limbs/whale-scene.glb'],
        ['horseLimbsScene', '/models/limbs/horse-scene.glb'],
        ['frogLimbsScene', '/models/limbs/frog-scene.glb'],
        ['owlLimbsScene', '/models/limbs/owl-scene.glb'],
        ['lionLimbsScene', '/models/limbs/lion-scene.glb'],
    ],
} satisfies ScreenAssets;
