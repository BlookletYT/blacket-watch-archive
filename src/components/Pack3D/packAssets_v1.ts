import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { clamp, clamp01, lerp } from "@functions/core/mathematics";
import { ASSETS } from "@constants/index";
import { BELLY_WIDTH, BULGE_DEPTH, MAX_EDGE_LENGTH, NECK_PINCH, PACK_WIDTH, ROUNDNESS, STRETCH } from "./packConstants";

export interface PackModel {
    body: {
        geometry: THREE.BufferGeometry;
        box: THREE.Box3;
        halfWidth: number;
        weldIndices: Uint32Array;
        rest: Float32Array;
        bent: Float32Array;
        normals: Float32Array;
    };
    topSeel: { geometry: THREE.BufferGeometry, center: THREE.Vector3, width: number; };
    bottomSeel: { geometry: THREE.BufferGeometry, center: THREE.Vector3; };
    halfHeight: number;
}

// triangles don't share vertices in this model, and a uv seam keeps two copies of the same point apart. this finds the
// points that are in the same place, so that they get bent as one and the surface doesn't crease along a seam
function weldVertices(positions: THREE.BufferAttribute) {
    const weldIndices = new Uint32Array(positions.count);
    const lookup = new Map<string, number>();
    const rest: number[] = [];

    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);
        const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;

        let index = lookup.get(key);
        if (index === undefined) {
            index = rest.length / 3;
            lookup.set(key, index);
            rest.push(x, y, z);
        }

        weldIndices[i] = index;
    }

    return { weldIndices, rest: new Float32Array(rest) };
}

export function bendBody(body: PackModel["body"], amount: number, positions: THREE.BufferAttribute, normalAttribute: THREE.BufferAttribute) {
    const { rest, bent, normals, weldIndices, box, halfWidth } = body;
    const halfDepth = Math.max(-box.min.z, box.max.z);
    const height = box.max.y - box.min.y;

    for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i];
        const y = rest[i + 1];
        const z = rest[i + 2];

        const across = clamp(x / halfWidth, -1, 1);
        const along = clamp01((y - box.min.y) / height) * 2 - 1;
        const side = clamp(z / halfDepth, -1, 1);

        const acrossCurve = Math.pow(1 - across * across, ROUNDNESS);
        const alongCurve = Math.pow(1 - along * along, ROUNDNESS);

        bent[i] = x * lerp(1 - NECK_PINCH * amount, 1 + BELLY_WIDTH * amount, alongCurve);
        bent[i + 1] = y * (1 + STRETCH * amount);
        bent[i + 2] = z + side * BULGE_DEPTH * amount * acrossCurve * alongCurve;
    }

    // recompute the normals so the light follows the new shape. every triangle adds its direction to its three points,
    // and because the points are welded this comes out smooth
    normals.fill(0);

    for (let i = 0; i < weldIndices.length; i += 3) {
        const a = weldIndices[i] * 3;
        const b = weldIndices[i + 1] * 3;
        const c = weldIndices[i + 2] * 3;

        const abX = bent[b] - bent[a], abY = bent[b + 1] - bent[a + 1], abZ = bent[b + 2] - bent[a + 2];
        const acX = bent[c] - bent[a], acY = bent[c + 1] - bent[a + 1], acZ = bent[c + 2] - bent[a + 2];

        const nX = abY * acZ - abZ * acY;
        const nY = abZ * acX - abX * acZ;
        const nZ = abX * acY - abY * acX;

        for (const point of [a, b, c]) {
            normals[point] += nX;
            normals[point + 1] += nY;
            normals[point + 2] += nZ;
        }
    }

    for (let i = 0; i < weldIndices.length; i++) {
        const point = weldIndices[i] * 3;
        const length = Math.hypot(normals[point], normals[point + 1], normals[point + 2]) || 1;

        positions.setXYZ(i, bent[point], bent[point + 1], bent[point + 2]);
        normalAttribute.setXYZ(i, normals[point] / length, normals[point + 1] / length, normals[point + 2] / length);
    }

    positions.needsUpdate = true;
    normalAttribute.needsUpdate = true;
}

export const seelNeck = (amount: number) => 1 - NECK_PINCH * amount;
export const seelStretch = (amount: number) => STRETCH * amount;

function buildModel(fbx: THREE.Group): PackModel {
    fbx.updateMatrixWorld(true);

    // the fbx has one body, two seels and a stray camera and light. bake the meshes into one space, centered on the pack
    const meshes: THREE.Mesh[] = [];
    const packBox = new THREE.Box3();

    fbx.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;

        mesh.geometry.applyMatrix4(mesh.matrixWorld);
        mesh.geometry.computeBoundingBox();
        packBox.union(mesh.geometry.boundingBox!);
        meshes.push(mesh);
    });

    const bodyMesh = meshes.find((mesh) => (mesh.material as THREE.Material).name === "base");
    const seelMeshes = meshes
        .filter((mesh) => mesh !== bodyMesh)
        .sort((a, b) => b.geometry.boundingBox!.min.y - a.geometry.boundingBox!.min.y);

    if (!bodyMesh || seelMeshes.length !== 2) throw new Error("Unexpected meshes in pack fbx.");

    const center = packBox.getCenter(new THREE.Vector3());
    center.z = bodyMesh.geometry.boundingBox!.getCenter(new THREE.Vector3()).z;
    const scale = PACK_WIDTH / (packBox.max.x - packBox.min.x);

    for (const mesh of meshes) {
        mesh.geometry.translate(-center.x, -center.y, -center.z);
        mesh.geometry.scale(scale, scale, scale);
        mesh.geometry.computeBoundingBox();
    }

    const bodyGeometry = new TessellateModifier(MAX_EDGE_LENGTH, 20).modify(bodyMesh.geometry);
    bodyGeometry.computeBoundingBox();
    const box = bodyGeometry.boundingBox!;

    const positions = bodyGeometry.attributes.position as THREE.BufferAttribute;
    const { weldIndices, rest } = weldVertices(positions);

    const body: PackModel["body"] = {
        geometry: bodyGeometry,
        box,
        halfWidth: Math.max(-box.min.x, box.max.x),
        weldIndices,
        rest,
        bent: new Float32Array(rest.length),
        normals: new Float32Array(rest.length)
    };

    // a flat pack still gets the smooth normals
    bendBody(body, 0, positions, bodyGeometry.attributes.normal as THREE.BufferAttribute);

    // seels get centered on themselves, so that they spin around their own middle
    const centerSeel = (mesh: THREE.Mesh) => {
        const seelBox = mesh.geometry.boundingBox!;
        const seelCenter = seelBox.getCenter(new THREE.Vector3());

        mesh.geometry.translate(-seelCenter.x, -seelCenter.y, -seelCenter.z);

        return { geometry: mesh.geometry, center: seelCenter, width: seelBox.max.x - seelBox.min.x };
    };

    // the top seel's tear shadows are vertex colors, and white is no shadow at all
    const topSeelVertices = seelMeshes[0].geometry.attributes.position.count;
    seelMeshes[0].geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(topSeelVertices * 3).fill(1), 3));

    return {
        body,
        topSeel: centerSeel(seelMeshes[0]),
        bottomSeel: centerSeel(seelMeshes[1]),
        halfHeight: (packBox.max.y - packBox.min.y) * scale / 2
    };
}

export function once<T>(make: () => T) {
    let made: { value: T; } | null = null;

    return () => (made ??= { value: make() }).value;
}

export function loadOnce<T>(load: () => Promise<T>) {
    let promise: Promise<T> | null = null;

    return () => promise ??= load().catch((error) => {
        promise = null;

        throw error;
    });
}

export function createCanvas(width: number, height: number) {
    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    return { canvas, context: canvas.getContext("2d")! };
}

export function createSRGBTexture(source: HTMLCanvasElement) {
    const texture = new THREE.CanvasTexture(source);

    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
}

export function disposeMesh(mesh: THREE.Mesh) {
    const material = mesh.material as THREE.MeshBasicMaterial;

    material.map?.dispose();
    material.dispose();
    mesh.geometry.dispose();
}

export const loadPackModel = loadOnce(() => new FBXLoader().loadAsync(ASSETS.MODELS.PACK).then(async (fbx) => {
    await new Promise((resolve) => setTimeout(resolve));

    return buildModel(fbx);
}));

interface TextureEntry {
    texture: THREE.Texture;
    users: number;
    loaded: Promise<unknown>;
    fallbackUrl?: string;
}

const textures = new Map<string, TextureEntry>();

const textureKey = (url: string, width?: number) => `${width ?? "full"} ${url}`;

// an img only gets decoded once it's sent to the gpu which freezes the page for as long as it takes
// a bitmap is decoded and shrunk off the main thread
async function loadBitmap(url: string, width?: number) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} responded with ${response.status}.`);

    const blob = await response.blob();

    return createImageBitmap(blob, {
        imageOrientation: "flipY",
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
        ...width && { resizeWidth: width, resizeQuality: "high" }
    }).catch(() => null);
}

async function loadTexture(texture: THREE.Texture, url: string, width?: number) {
    const bitmap = await loadBitmap(url, width);

    texture.image = bitmap ?? await new THREE.ImageLoader().loadAsync(url);
    texture.flipY = !bitmap;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
}

export function acquireTexture(url: string, { width, fallbackUrl }: { width?: number, fallbackUrl?: string; } = {}): TextureEntry {
    const key = textureKey(url, width);
    const existing = textures.get(key);

    if (existing) {
        existing.users++;

        return existing;
    }

    const texture = new THREE.Texture();
    const entry: TextureEntry = { texture, users: 1, loaded: Promise.resolve() };

    entry.loaded = loadTexture(texture, url, width).catch(async (error) => {
        if (!fallbackUrl || fallbackUrl === url) throw error;

        console.warn(`Failed to load pack texture ${url}, using the fallback instead:`, error);

        if (textures.get(key) !== entry) return;

        entry.fallbackUrl = fallbackUrl;

        const fallback = acquireTexture(fallbackUrl, { width });
        await fallback.loaded;

        texture.copy(fallback.texture);
        texture.needsUpdate = true;
    });

    textures.set(key, entry);

    return entry;
}

export function releaseTexture(url: string, width?: number) {
    const key = textureKey(url, width);
    const entry = textures.get(key);
    if (!entry || --entry.users > 0) return;

    entry.texture.dispose();
    textures.delete(key);

    if (entry.fallbackUrl) releaseTexture(entry.fallbackUrl, width);
}
