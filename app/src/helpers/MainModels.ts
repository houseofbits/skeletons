import type { Models } from "@src/services/ScenePreloadService";

/** The skeletons shown as tiles on every screen. */
export default [
    ['fish', '/models/optimized/fish.glb'],
    ['frog', '/models/optimized/frog.glb'],
    ['lizard', '/models/optimized/lizard.glb'],
    ['pigeon', '/models/optimized/pigeon.glb'],
    ['jackal', '/models/optimized/jackal.glb'],
] as const satisfies Models;
