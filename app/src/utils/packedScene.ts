import * as THREE from "three";

/** Key in the glTF scene extras that holds the object tree written by `scripts/optimize-models.mjs`. */
export const PACKED_SCENE_KEY = "threeScene";

/**
 * Models converted from FBX keep their object tree as three.js JSON, because glTF can't express
 * their Phong materials and shadow settings. The glTF nodes only carry the geometries, in the
 * order that the placeholder geometries in the JSON are numbered.
 */
export function unpackScene(gltfScene: THREE.Object3D): THREE.Group | null {
    const json = gltfScene.userData[PACKED_SCENE_KEY];
    if (!json) {
        return null;
    }

    const geometries = gltfScene.children.map((child) => (child as THREE.Mesh).geometry);
    const root = new THREE.ObjectLoader().parse(json) as THREE.Group;
    root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
            const geometry = geometries[Number(object.geometry.name)];
            if (!geometry) {
                throw new Error(`Missing geometry for "${object.name}"`);
            }
            object.geometry = geometry;
        }
    });

    // Don't update world matrices here. Cloning a spotlight detaches its target, which keeps the
    // world matrix it had. As with FBXLoader that is the identity, so the lights aim at the origin.
    return root;
}
