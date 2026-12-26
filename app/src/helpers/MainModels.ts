import type { Models } from "@src/services/ScenePreloadService";

/** The skeletons shown as tiles on every screen. */
export default [
    ['fish', '/models/fish.FBX'],
    ['frog', '/models/frog.FBX'],
    ['lizard', '/models/lizard.FBX'],
    ['pigeon', '/models/pigeon.FBX'],
    ['jackal', '/models/jackal.FBX'],
] as const satisfies Models;
