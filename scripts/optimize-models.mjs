// Converts the source models in public/models to compressed GLB files in public/models/optimized.
// Run with `npm run optimize-models` after changing a source model, and commit the result.
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder as ThreeMeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { PACKED_SCENE_KEY, unpackScene } from '../app/src/utils/packedScene.ts';

const SOURCE = 'public/models';
const TARGET = 'public/models/optimized';

const FBX_MODELS = ['fish', 'frog', 'lizard', 'pigeon', 'jackal'];
const GLB_MODELS = [
    'soronan-mud-turtle-v2', 'owl-neck-animated', 'shark-animation', 'macaw-skull-animation',
    'dog-panting', 'owl-wings-animated', 'penguin-animation', 'ostritch-walk',
    'horse-leg', 'bear-leg', 'cat-foot',
    'limbs/bat-scene', 'limbs/whale-scene', 'limbs/horse-scene',
    'limbs/frog-scene', 'limbs/owl-scene', 'limbs/lion-scene',
];
const NORMAL_BITS = 12;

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

async function convert(file) {
    const target = `${TARGET}/${file.replace(/\.\w+$/, '')}.glb`;
    const bytes = readFileSync(`${SOURCE}/${file}`);
    let before, document;

    if (/\.fbx$/i.test(file)) {
        const root = new FBXLoader().parse(toArrayBuffer(bytes), '');
        before = describe(root);
        document = packFbx(root);
    } else {
        before = describe(await parseGlb(bytes));
        document = await io.readBinary(bytes);
        if (document.getRoot().listTextures().length === 0) {
            for (const primitive of document.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
                primitive.listSemantics()
                    .filter((semantic) => semantic.startsWith('TEXCOORD'))
                    .forEach((semantic) => primitive.setAttribute(semantic, null));
            }
        }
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

    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, output);

    const mb = (path) => (statSync(path).size / 1e6).toFixed(2);
    console.log(`${file}: ${mb(`${SOURCE}/${file}`)} MB -> ${mb(target)} MB`);
}

const only = process.argv.slice(2);
const files = [...FBX_MODELS.map((name) => `${name}.FBX`), ...GLB_MODELS.map((name) => `${name}.glb`)]
    .filter((file) => only.length === 0 || only.includes(file));
for (const file of files) {
    await convert(file);
}
