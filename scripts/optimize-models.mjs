// Converts the source models in public/models to compressed GLB files in public/models/optimized.
// Run with `npm run optimize-models` after changing a source model, and commit the result.
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder as ThreeMeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { PACKED_SCENE_KEY, unpackScene } from '../app/src/utils/packedScene.ts';

const SOURCE = 'public/models';
const TARGET = 'public/models/optimized';

const FBX_MODELS = ['fish', 'frog', 'lizard', 'pigeon', 'jackal'];
const FBX_ANIMATIONS = ['catFall_03.fbx'];
const GLB_MODELS = [
    'soronan-mud-turtle-v2', 'owl-neck-animated', 'shark-animation', 'macaw-skull-animation',
    'dog-panting', 'owl-wings-animated', 'penguin-animation', 'ostritch-walk',
    'horse-leg', 'bear-leg', 'cat-foot',
    'limbs/bat-scene', 'limbs/whale-scene', 'limbs/horse-scene',
    'limbs/frog-scene', 'limbs/owl-scene', 'limbs/lion-scene',
];
const NORMAL_BITS = 12;
/** Skinned meshes that the viewers look up by name, so they can't be merged with others. */
const KEEP_SEPARATE = ['caparaceHalf_L', 'body', 'ribs1', 'ribs2'];

// The three.js loaders expect a few browser globals.
globalThis.window ??= globalThis;
globalThis.self ??= globalThis;

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, ThreeMeshoptDecoder.ready]);

const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

function toArrayBuffer(bytes) {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

async function parseGlb(bytes) {
    const loader = new GLTFLoader().setMeshoptDecoder(ThreeMeshoptDecoder);
    const { scene, animations } = await loader.parseAsync(toArrayBuffer(bytes), '');
    const root = unpackScene(scene) ?? scene;
    if (animations.length > 0) {
        root.animations = animations;
    }

    return root;
}

/** Everything the viewers rely on, in a form that can be compared. */
function describe(root) {
    // The viewers clone the models, which fixes where the spotlights aim. Check before updating matrices.
    const aims = [];
    root.clone().traverse((o) => o.target && aims.push([...o.target.matrixWorld.elements]));

    root.updateMatrixWorld(true);
    const objects = [];
    root.traverse((o) => {
        const entry = { name: o.name, parent: o === root ? '' : o.parent.name, matrix: [...o.matrixWorld.elements] };
        if (o.isMesh) {
            const { index, attributes } = o.geometry;
            entry.triangles = (index ?? attributes.position).count / 3;
            entry.materials = [o.material].flat().map((m) => [m.type, m.name, m.color?.getHex(), m.shininess, m.opacity]);
            const box = new THREE.Box3().setFromBufferAttribute(attributes.position);
            entry.bounds = [...box.min, ...box.max];
        }
        if (o.isLight) {
            entry.light = [o.type, o.color.getHex(), o.castShadow,
                o.intensity, o.distance, o.angle, o.penumbra, o.decay];
        }
        objects.push(entry);
    });

    return {
        objects,
        aims,
        animations: root.animations.map((a) => [a.name, a.tracks.length, a.duration]),
    };
}

function isSame(a, b) {
    if (typeof a === 'number' && typeof b === 'number') {
        return Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(a));
    }
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
        return a === b;
    }
    const keys = Object.keys(a);

    return keys.length === Object.keys(b).length && keys.every((key) => isSame(a[key], b[key]));
}

async function compress(document) {
    document.setLogger(new Logger(Logger.Verbosity.WARN));
    await document.transform(
        reorder({ encoder: MeshoptEncoder, target: 'size' }),
        quantize({ pattern: /^NORMAL$/, quantizeNormal: NORMAL_BITS }),
    );
    document.createExtension(EXTMeshoptCompression)
        .setRequired(true)
        .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

    return io.writeBinary(document);
}

function packFbx(root) {
    root.updateMatrixWorld(true);

    const document = new Document();
    const buffer = document.createBuffer();
    const scene = document.createScene();
    const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);

    const indices = new Map();
    root.traverse((object) => {
        if (!object.isMesh) {
            return;
        }
        if (object.isSkinnedMesh || [object.material].flat().some((m) => m.map)) {
            throw new Error(`"${object.name}" is skinned or textured, which is not supported`);
        }

        const source = object.geometry;
        if (!indices.has(source)) {
            const geometry = source.clone();
            geometry.deleteAttribute('uv');
            const extra = Object.keys(geometry.attributes).filter((name) => !['position', 'normal'].includes(name));
            if (extra.length > 0) {
                throw new Error(`"${object.name}" has unsupported attributes: ${extra}`);
            }

            const merged = mergeVertices(geometry, 1e-4);
            const primitive = document.createPrimitive()
                .setIndices(accessor('SCALAR', new Uint32Array(merged.index.array)))
                .setAttribute('POSITION', accessor('VEC3', new Float32Array(merged.attributes.position.array)))
                .setAttribute('NORMAL', accessor('VEC3', new Float32Array(merged.attributes.normal.array)));
            const name = String(indices.size);
            scene.addChild(document.createNode(name).setMesh(document.createMesh(name).addPrimitive(primitive)));
            indices.set(source, name);
        }

        object.geometry = new THREE.BufferGeometry();
        object.geometry.name = indices.get(source);
    });

    scene.setExtras({ [PACKED_SCENE_KEY]: root.toJSON() });

    return document;
}

/** Convert an animated FBX file. Only material names are kept, because the viewer replaces the materials. */
function skinnedFbxToGltf(root) {
    root.updateMatrixWorld(true);

    const document = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
    const buffer = document.createBuffer();
    const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const nodes = new Map();
    const materials = new Map();

    const addNode = (object, parent) => {
        const node = document.createNode(object.name)
            .setTranslation(object.position.toArray())
            .setRotation(object.quaternion.toArray())
            .setScale(object.scale.toArray());
        parent.addChild(node);
        nodes.set(object, node);
        object.children.forEach((child) => addNode(child, node));
    };
    addNode(root, document.createScene());

    root.traverse((object) => {
        if (!object.isMesh) {
            return;
        }
        if (!object.isSkinnedMesh || Array.isArray(object.material)) {
            throw new Error(`"${object.name}" is not a skinned mesh with one material`);
        }

        const geometry = object.geometry.clone();
        geometry.deleteAttribute('uv');
        // glTF has no bind matrix, so apply it to the vertices.
        geometry.applyMatrix4(object.bindMatrix);
        const { index, attributes } = mergeVertices(geometry, 1e-4);

        const { name } = object.material;
        if (!materials.has(name)) {
            materials.set(name, document.createMaterial(name));
        }
        const primitive = document.createPrimitive()
            .setMaterial(materials.get(name))
            .setIndices(accessor('SCALAR', new Uint32Array(index.array)))
            .setAttribute('POSITION', accessor('VEC3', new Float32Array(attributes.position.array)))
            .setAttribute('NORMAL', accessor('VEC3', new Float32Array(attributes.normal.array)))
            .setAttribute('JOINTS_0', accessor('VEC4', new Uint16Array(attributes.skinIndex.array)))
            .setAttribute('WEIGHTS_0', accessor('VEC4', new Float32Array(attributes.skinWeight.array)));

        const { bones, boneInverses } = object.skeleton;
        const skin = document.createSkin()
            .setInverseBindMatrices(accessor('MAT4', new Float32Array(boneInverses.flatMap((m) => m.elements))));
        bones.forEach((bone) => skin.addJoint(nodes.get(bone)));
        nodes.get(object).setMesh(document.createMesh(object.name).addPrimitive(primitive)).setSkin(skin);
    });

    const paths = { position: 'translation', quaternion: 'rotation', scale: 'scale' };
    for (const clip of root.animations) {
        const animation = document.createAnimation(clip.name);
        for (const track of clip.tracks) {
            const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(track.name);
            const target = nodes.get(THREE.PropertyBinding.findNode(root, nodeName));
            if (!target || !paths[propertyName]) {
                throw new Error(`Unsupported track ${track.name}`);
            }
            const sampler = document.createAnimationSampler()
                .setInput(accessor('SCALAR', new Float32Array(track.times)))
                .setOutput(accessor(propertyName === 'quaternion' ? 'VEC4' : 'VEC3', new Float32Array(track.values)));
            const channel = document.createAnimationChannel()
                .setTargetNode(target).setTargetPath(paths[propertyName]).setSampler(sampler);
            animation.addSampler(sampler).addChannel(channel);
        }
    }

    return document;
}

/**
 * Every bone is a mesh of its own in the source models, and is drawn again for each shadow.
 * Merge the skinned meshes that share a material into one mesh with a combined skeleton.
 */
async function mergeSkinnedMeshes(document) {
    const root = document.getRoot();
    const buffer = root.listBuffers()[0];
    const accessor = (type, array, normalized = false) => document.createAccessor()
        .setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);

    const groups = new Map();
    for (const node of root.listNodes()) {
        if (!node.getMesh() || !node.getSkin()) {
            continue;
        }
        const isMirrored = new THREE.Matrix4().fromArray(node.getWorldMatrix()).determinant() < 0;
        for (const primitive of node.getMesh().listPrimitives()) {
            if (primitive.getMode() !== 4 || primitive.listTargets().length > 0) {
                throw new Error(`"${node.getName()}" can't be merged`);
            }
            const semantics = primitive.listSemantics().sort();
            const key = KEEP_SEPARATE.includes(node.getName())
                ? node.getName()
                : [root.listMaterials().indexOf(primitive.getMaterial()), isMirrored, semantics].join();
            const group = groups.get(key) ?? { semantics, parts: [] };
            group.parts.push({ node, primitive, skin: node.getSkin() });
            groups.set(key, group);
        }
    }

    const jointNodes = new Set(root.listSkins().flatMap((skin) => skin.listJoints()));
    const animated = new Set(root.listAnimations().flatMap((a) => a.listChannels()).map((c) => c.getTargetNode()));
    const merged = [];

    for (const { semantics, parts } of groups.values()) {
        const joints = new Map();
        const arrays = Object.fromEntries(semantics.map((semantic) => [semantic, []]));
        const indices = [];
        let vertexCount = 0;

        for (const { primitive, skin } of parts) {
            const inverses = skin.getInverseBindMatrices();
            const skinJoints = skin.listJoints();
            const usedJoints = new Set();
            primitive.listSemantics().filter((name) => name.startsWith('JOINTS')).forEach((name) => {
                const values = primitive.getAttribute(name).getArray();
                const weights = primitive.getAttribute(name.replace('JOINTS', 'WEIGHTS')).getArray();
                values.forEach((value, i) => weights[i] > 0 && usedJoints.add(value));
            });

            // The same joint can have another bind pose in another skin, so tell them apart by both.
            const remap = new Map();
            for (const i of usedJoints) {
                const matrix = inverses.getElement(i, []);
                const key = [root.listNodes().indexOf(skinJoints[i]), ...matrix.map((v) => v.toFixed(5))].join();
                if (!joints.has(key)) {
                    joints.set(key, { index: joints.size, node: skinJoints[i], matrix });
                }
                remap.set(i, joints.get(key).index);
            }

            const count = primitive.getAttribute('POSITION').getCount();
            for (const semantic of semantics) {
                const attribute = primitive.getAttribute(semantic);
                const element = [];
                for (let i = 0; i < count; i++) {
                    attribute.getElement(i, element);
                    for (const value of element) {
                        // Joints with no weight may not be in the combined skeleton.
                        arrays[semantic].push(semantic.startsWith('JOINTS') ? remap.get(value) ?? 0 : value);
                    }
                }
            }
            const source = primitive.getIndices()?.getArray() ?? Array.from({ length: count }, (_, i) => i);
            source.forEach((index) => indices.push(index + vertexCount));
            vertexCount += count;
        }

        const primitive = document.createPrimitive()
            .setMaterial(parts[0].primitive.getMaterial())
            .setIndices(accessor('SCALAR', new Uint32Array(indices)));
        for (const semantic of semantics) {
            const type = parts[0].primitive.getAttribute(semantic).getType();
            primitive.setAttribute(semantic, semantic.startsWith('JOINTS')
                ? accessor(type, new Uint16Array(arrays[semantic]))
                : semantic.startsWith('WEIGHTS')
                    ? accessor(type, Uint16Array.from(arrays[semantic], (w) => Math.round(w * 65535)), true)
                    : accessor(type, new Float32Array(arrays[semantic])));
        }

        const list = [...joints.values()];
        const skin = document.createSkin()
            .setInverseBindMatrices(accessor('MAT4', new Float32Array(list.flatMap(({ matrix }) => matrix))));
        list.forEach(({ node }) => skin.addJoint(node));
        if (skin.listJoints().length !== list.length) {
            throw new Error('A joint with several bind poses is not supported');
        }
        merged.push({ parts, primitive, skin });
    }

    const oldNodes = new Set([...groups.values()].flatMap(({ parts }) => parts.map(({ node }) => node)));
    oldNodes.forEach((node) => node.setMesh(null).setSkin(null));
    for (const { parts, primitive, skin } of merged) {
        // The transform of a skinned mesh has no effect, but its parent must have the same orientation.
        let target = parts.map(({ node }) => node).find((node) => !node.getMesh());
        if (!target) {
            // All of them have several materials, and already hold the mesh for another one.
            const { node } = parts[0];
            target = document.createNode(`${node.getName()}_${merged.findIndex((m) => m.primitive === primitive)}`)
                .setMatrix(node.getMatrix());
            (node.getParentNode() ?? root.listScenes()[0]).addChild(target);
        }
        target.setMesh(document.createMesh(target.getName()).addPrimitive(primitive)).setSkin(skin);
    }
    for (const node of oldNodes) {
        if (!node.getMesh() && node.listChildren().length === 0 && !jointNodes.has(node) && !animated.has(node)) {
            node.dispose();
        }
    }
    await document.transform(prune({
        propertyTypes: [PropertyType.MESH, PropertyType.PRIMITIVE, PropertyType.SKIN, PropertyType.ACCESSOR],
        keepAttributes: true,
    }));
}

/** Corners and centers of all triangles at one moment of the animation, grouped by what they look like. */
function pose(root, time) {
    const mixer = new THREE.AnimationMixer(root);
    if (root.animations.length > 0) {
        mixer.clipAction(root.animations[0]).play();
        mixer.setTime(time);
    }
    root.updateMatrixWorld(true);

    const groups = {};
    root.traverse((object) => {
        if (!object.isMesh) {
            return;
        }
        object.skeleton?.update();
        const { index, attributes: { position } } = object.geometry;
        const vertices = new Float32Array(position.count * 3);
        const v = new THREE.Vector3();
        for (let i = 0; i < position.count; i++) {
            object.getVertexPosition(i, v).applyMatrix4(object.matrixWorld).toArray(vertices, i * 3);
        }
        const key = KEEP_SEPARATE.includes(object.name) ? object.name : object.material.name;
        const points = (groups[key] ??= []);
        const isMirrored = object.matrixWorld.determinant() < 0;
        for (let i = 0; i < (index ?? position).count; i += 3) {
            const corners = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k) * 3);
            const [a, b, c] = corners.map((k) => new THREE.Vector3().fromArray(vertices, k));
            const center = a.clone().add(b).add(c).divideScalar(3);
            const normal = b.clone().sub(a).cross(c.clone().sub(a)).multiplyScalar(isMirrored ? -1 : 1);
            points.push([a, b, c, center, normal]);
        }
    });

    return groups;
}

function assertSamePose(file, before, after, time) {
    const a = pose(before, time);
    const b = pose(after, time);
    if (Object.keys(a).sort().join() !== Object.keys(b).sort().join()) {
        throw new Error(`${file}: materials changed: ${Object.keys(a)} / ${Object.keys(b)}`);
    }

    for (const [name, triangles] of Object.entries(a)) {
        if (triangles.length !== b[name].length) {
            throw new Error(`${file}: "${name}" has ${b[name].length} triangles instead of ${triangles.length}`);
        }
        const size = new THREE.Box3().setFromPoints(triangles.map((t) => t[3])).getSize(new THREE.Vector3()).length();
        const tolerance = size * 2e-4;
        const cell = tolerance * 4;
        const key = (x, y, z) => `${x},${y},${z}`;
        const grid = new Map();
        for (const triangle of b[name]) {
            const k = key(...triangle[3].toArray().map((v) => Math.floor(v / cell)));
            grid.has(k) ? grid.get(k).push(triangle) : grid.set(k, [triangle]);
        }
        for (const [p, q, r, center, normal] of triangles) {
            const lo = center.toArray().map((v) => Math.floor((v - tolerance) / cell));
            const hi = center.toArray().map((v) => Math.floor((v + tolerance) / cell));
            let isFound = false;
            for (let x = lo[0]; x <= hi[0] && !isFound; x++) {
                for (let y = lo[1]; y <= hi[1] && !isFound; y++) {
                    for (let z = lo[2]; z <= hi[2] && !isFound; z++) {
                        isFound = (grid.get(key(x, y, z)) ?? []).some((other) =>
                            other[3].distanceTo(center) <= tolerance
                            && [p, q, r].every((corner) =>
                                other.slice(0, 3).some((o) => o.distanceTo(corner) <= tolerance * 2))
                            // Skip the facing of slivers, where rounding decides it.
                            && (normal.length() < size * tolerance || other[4].dot(normal) > 0));
                    }
                }
            }
            if (!isFound) {
                throw new Error(`${file}: a triangle of "${name}" moved at ${time} s, near ${center.toArray()}`);
            }
        }
    }
}

function countMeshes(root) {
    let count = 0;
    root.traverse((object) => count += object.isMesh ? 1 : 0);

    return count;
}

async function convertAnimated(file, before, document) {
    const target = `${TARGET}/${file.replace(/\.\w+$/, '')}.glb`;
    await mergeSkinnedMeshes(document);
    const output = await compress(document);
    const after = await parseGlb(output);

    const duration = before.animations[0].duration;
    if (Math.abs(duration - after.animations[0].duration) > 1e-3) {
        throw new Error(`${file}: the animation length changed`);
    }
    for (const part of [0, 0.3, 0.55, 0.8]) {
        assertSamePose(file, before, after, duration * part);
    }

    write(file, target, output, `, ${countMeshes(before)} -> ${countMeshes(after)} meshes`);
}

function write(file, target, output, note = '') {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, output);

    const mb = (path) => (statSync(path).size / 1e6).toFixed(2);
    console.log(`${file}: ${mb(`${SOURCE}/${file}`)} MB -> ${mb(target)} MB${note}`);
}

function removeUnusedTexcoords(document) {
    if (document.getRoot().listTextures().length > 0) {
        return;
    }
    for (const primitive of document.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
        primitive.listSemantics()
            .filter((semantic) => semantic.startsWith('TEXCOORD'))
            .forEach((semantic) => primitive.setAttribute(semantic, null));
    }
}

async function convert(file) {
    const target = `${TARGET}/${file.replace(/\.\w+$/, '')}.glb`;
    const bytes = readFileSync(`${SOURCE}/${file}`);
    let before, document;

    if (FBX_ANIMATIONS.includes(file)) {
        const root = new FBXLoader().parse(toArrayBuffer(bytes), '');

        return convertAnimated(file, root, skinnedFbxToGltf(root));
    }

    if (/\.fbx$/i.test(file)) {
        const root = new FBXLoader().parse(toArrayBuffer(bytes), '');
        before = describe(root);
        document = packFbx(root);
    } else {
        const root = await parseGlb(bytes);
        document = await io.readBinary(bytes);
        document.setLogger(new Logger(Logger.Verbosity.WARN));
        removeUnusedTexcoords(document);
        if (document.getRoot().listSkins().length > 0) {
            return convertAnimated(file, root, document);
        }
        before = describe(root);
    }

    const output = await compress(document);
    const after = describe(await parseGlb(output));

    before.objects.forEach((object, i) => {
        if (!isSame(object, after.objects[i])) {
            throw new Error(`${file} changed:\n${JSON.stringify(object)}\n${JSON.stringify(after.objects[i])}`);
        }
    });
    if (before.objects.length !== after.objects.length || !isSame(before.animations, after.animations)
        || !isSame(before.aims, after.aims)) {
        throw new Error(`${file}: the number of objects, the animations or the light directions changed`);
    }

    write(file, target, output);
}

const only = process.argv.slice(2);
const files = [...FBX_MODELS.map((name) => `${name}.FBX`), ...FBX_ANIMATIONS, ...GLB_MODELS.map((name) => `${name}.glb`)]
    .filter((file) => only.length === 0 || only.includes(file));
for (const file of files) {
    await convert(file);
}
