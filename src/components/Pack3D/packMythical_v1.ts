import * as THREE from "three";
import { clamp01, lerp } from "@functions/core/mathematics";
import {
    MYTHICAL_BACKDROP_DEPTH, MYTHICAL_BLOOM_FALL, MYTHICAL_BLOOM_OPACITY, MYTHICAL_BLOOM_RISE, MYTHICAL_DRAW_END, MYTHICAL_DRAW_START, MYTHICAL_DRIFT,
    MYTHICAL_GEM, MYTHICAL_GEM_SIZE, MYTHICAL_GEM_STROKE, MYTHICAL_PACK_SIZE, MYTHICAL_PACK_APPEAR, MYTHICAL_PACK_COOL, MYTHICAL_PACK_WHITE_HOLD,
    MYTHICAL_RAYS_IN, MYTHICAL_REVEAL, MYTHICAL_REVEAL_FADE, MYTHICAL_RUSH_DURATION, MYTHICAL_RUSH_PACK_SCALE, MYTHICAL_RUSH_SCALE,
    MYTHICAL_RUSH_START, MYTHICAL_WHITE_HOLD,
    MYTHICAL_SHOTS, MYTHICAL_TINT_BRIGHTNESS, MYTHICAL_TUNNEL_IN, MYTHICAL_ZOOM_DURATION, MythicalShot
} from "./packConstants";
import backdropFragment from "./shaders/mythicalBackdrop.frag?raw";
import bloomFragment from "./shaders/mythicalBloom.frag?raw";
import planeVertex from "./shaders/mythical.vert?raw";
import strokeFragment from "./shaders/mythicalStroke.frag?raw";
import strokeVertex from "./shaders/mythicalStroke.vert?raw";
import tintChunk from "./shaders/mythicalTint.glsl?raw";

// the shaders share the tint function, three.js pastes it in wherever one of them has #include <mythical_tint>
(THREE.ShaderChunk as Record<string, string>).mythical_tint = tintChunk;

const { smoothstep } = THREE.MathUtils;

export interface MythicalView {
    width: number;
    height: number;
    cameraZ: number;
    zoom: number;
    packHeight: number; // how tall the pack is on screen at a scale of 1, in css pixels
}

export interface MythicalFrame {
    packVisible: boolean;
    packScale: number;
    packBrightness: number;
    packWhite: number;
    showing: boolean;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const fadeIn = ([from, to]: number[], elapsed: number) => smoothstep(elapsed, from, to);

const SHOT_KEYS = ["packScale", "gemScale", "pulses"] as const;
type ShotValues = Pick<MythicalShot, typeof SHOT_KEYS[number]>;

const shotStart = (shot: MythicalShot) => shot.bloom ? shot.at - MYTHICAL_BLOOM_RISE : shot.at;

function readShots(elapsed: number): ShotValues {
    let index = 0;
    while (index < MYTHICAL_SHOTS.length - 1 && elapsed >= shotStart(MYTHICAL_SHOTS[index + 1])) index++;

    const shot = MYTHICAL_SHOTS[index];
    const previous = MYTHICAL_SHOTS[index - 1];
    const next = MYTHICAL_SHOTS[index + 1];
    const start = shotStart(shot);
    const end = next ? shotStart(next) : MYTHICAL_RUSH_START;
    const zoom = shot.bloom && previous ? easeInOut(clamp01((elapsed - start) / MYTHICAL_ZOOM_DURATION)) : 1;
    const drift = 1 + MYTHICAL_DRIFT * clamp01((elapsed - start) / (end - start));
    const previousDrift = 1 + MYTHICAL_DRIFT;
    const values = {} as ShotValues;

    for (const key of SHOT_KEYS) values[key] = previous ? lerp(previous[key] * (key.endsWith("Scale") ? previousDrift : 1), shot[key], zoom) : shot[key];

    values.packScale *= drift;
    values.gemScale *= drift;

    return values;
}

function readBloom(elapsed: number) {
    let radius = 0;
    let packWhite = 0;

    for (const { at, bloom } of MYTHICAL_SHOTS) {
        if (!bloom) continue;

        const since = elapsed - at;

        if (since >= -MYTHICAL_BLOOM_RISE && since < 0) radius = Math.max(radius, easeInOut(1 + since / MYTHICAL_BLOOM_RISE));
        else if (since >= 0 && since < MYTHICAL_BLOOM_FALL) radius = Math.max(radius, 1 - easeInOut(since / MYTHICAL_BLOOM_FALL));

        if (since >= -MYTHICAL_BLOOM_RISE) {
            const heating = clamp01(1 + since / MYTHICAL_BLOOM_RISE);
            const cooling = clamp01((since - MYTHICAL_PACK_WHITE_HOLD) / MYTHICAL_PACK_COOL);

            packWhite = Math.max(packWhite, heating * (1 - cooling));
        }
    }

    return { radius, packWhite };
}

const GEM_WIDTH = Math.max(...MYTHICAL_GEM.map(([x]) => Math.abs(x))) * 2;

function createStrokeGeometry() {
    const gem = MYTHICAL_GEM.map(([x, y]) => new THREE.Vector2(x, y));
    const start = gem[0].clone().lerp(gem[1], 0.5);
    const loop = [start, ...gem.slice(1), gem[0], start];
    const bottomAt = gem.reduce((lowest, point, i) => point.y < gem[lowest].y ? i : lowest, 1);

    const distances = [0];
    for (let i = 1; i < loop.length; i++) distances.push(distances[i - 1] + loop[i].distanceTo(loop[i - 1]));

    const total = distances[distances.length - 1];
    const toBottom = distances[bottomAt];

    const positions: number[] = [];
    const alongs: number[] = [];
    const across: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < loop.length; i++) {
        const point = loop[i];
        // the first and last points are the same one, so their neighbours wrap around past it
        const previous = loop[i === 0 ? loop.length - 2 : i - 1];
        const next = loop[i === loop.length - 1 ? 1 : i + 1];
        const into = point.clone().sub(previous).normalize();
        const out = next.clone().sub(point).normalize();
        const normal = new THREE.Vector2(-into.y, into.x);
        const miter = new THREE.Vector2(-into.y - out.y, into.x + out.x).normalize();
        const length = MYTHICAL_GEM_STROKE / miter.dot(normal);
        const along = i <= bottomAt ? distances[i] / toBottom : (total - distances[i]) / (total - toBottom);

        for (const side of [1, -1]) {
            positions.push(point.x + miter.x * length * side, point.y + miter.y * length * side, 0);
            alongs.push(along);
            across.push(side);
        }
    }

    for (let i = 0; i < loop.length - 1; i++) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aAlong", new THREE.Float32BufferAttribute(alongs, 1));
    geometry.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 1));
    geometry.setIndex(indices);

    return geometry;
}

// it's convex, so a fan from its first corner works
function createFillGeometry() {
    const geometry = new THREE.BufferGeometry();
    const indices: number[] = [];

    for (let i = 1; i < MYTHICAL_GEM.length - 1; i++) indices.push(0, i + 1, i);

    geometry.setAttribute("position", new THREE.Float32BufferAttribute(MYTHICAL_GEM.flatMap(([x, y]) => [x, y, 0]), 3));
    geometry.setIndex(indices);

    return geometry;
}

const createTintUniforms = () => ({
    uColor: { value: new THREE.Vector3(1, 1, 1) },
    uRainbow: { value: 0 },
    uTime: { value: 0 }
});

export default class PackMythical {
    private back = new THREE.Group();
    private front = new THREE.Group();
    private gem = new THREE.Group();

    private planeGeometry = new THREE.PlaneGeometry(1, 1);
    private strokeGeometry = createStrokeGeometry();
    private fillGeometry = createFillGeometry();

    private backdropMaterial = new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: backdropFragment,
        uniforms: {
            ...createTintUniforms(),
            uSize: { value: new THREE.Vector2(1, 1) },
            uRays: { value: 0 },
            uTunnel: { value: 0 },
            uPulse: { value: 0 },
            uBrightness: { value: MYTHICAL_TINT_BRIGHTNESS }
        },
        depthWrite: false
    });

    private strokeMaterial = new THREE.ShaderMaterial({
        vertexShader: strokeVertex,
        fragmentShader: strokeFragment,
        uniforms: { ...createTintUniforms(), uProgress: { value: 0 }, uOpacity: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    private fillMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    private flashMaterial = new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: bloomFragment,
        uniforms: { uSize: { value: new THREE.Vector2(1, 1) }, uRadius: { value: 0 }, uOpacity: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false
    });

    private backdrop = new THREE.Mesh(this.planeGeometry, this.backdropMaterial);
    private fill = new THREE.Mesh(this.fillGeometry, this.fillMaterial);
    private flash = new THREE.Mesh(this.planeGeometry, this.flashMaterial);

    constructor(private scene: THREE.Scene) {
        const stroke = new THREE.Mesh(this.strokeGeometry, this.strokeMaterial);

        this.backdrop.renderOrder = -1;
        this.fill.renderOrder = 1;
        stroke.renderOrder = 2;
        this.flash.renderOrder = 100;

        this.gem.position.z = 1;
        this.fill.position.z = 1;
        this.gem.add(stroke);

        this.back.add(this.backdrop, this.fill, this.gem);
        this.front.add(this.flash);
        scene.add(this.back, this.front);

        this.hide();
    }

    setColor(color: string) {
        const rainbow = color === "rainbow";
        const rgb = { r: 1, g: 1, b: 1 };

        // the shaders write straight to the screen, so they want the color as it's written and not in linear
        if (!rainbow) new THREE.Color(color).getRGB(rgb, THREE.SRGBColorSpace);

        for (const material of [this.backdropMaterial, this.strokeMaterial]) {
            material.uniforms.uColor.value.set(rgb.r, rgb.g, rgb.b);
            material.uniforms.uRainbow.value = rainbow ? 1 : 0;
        }
    }

    hide() {
        this.back.visible = false;
        this.front.visible = false;
    }

    update(elapsed: number, { width, height, cameraZ, zoom, packHeight }: MythicalView): MythicalFrame {
        this.back.position.z = -MYTHICAL_BACKDROP_DEPTH;
        this.back.scale.setScalar(zoom * (cameraZ + MYTHICAL_BACKDROP_DEPTH) / cameraZ);
        this.front.scale.setScalar(zoom);

        // a bit bigger than the screen, so that no edge ever shows
        this.backdrop.scale.set(width * 1.02, height * 1.02, 1);
        this.flash.scale.set(width * 1.02, height * 1.02, 1);

        const shot = readShots(elapsed);
        const { radius, packWhite: bloomWhite } = readBloom(elapsed);
        let bloom = radius;
        let packWhite = bloomWhite;
        let packScale = shot.packScale;
        let gemScale = shot.gemScale;
        let { pulses } = shot;
        let fillScale = 0;
        let white = MYTHICAL_BLOOM_OPACITY;

        if (elapsed >= MYTHICAL_RUSH_START) {
            const t = clamp01((elapsed - MYTHICAL_RUSH_START) / MYTHICAL_RUSH_DURATION);

            gemScale *= Math.pow(MYTHICAL_RUSH_SCALE, Math.pow(t, 2.2));
            fillScale = gemScale * easeInOut(smoothstep(t, 0.1, 0.85));
            packScale *= Math.pow(MYTHICAL_RUSH_PACK_SCALE, Math.pow(t, 2.2));
            packWhite = Math.max(packWhite, smoothstep(t, 0.4, 0.9));
            pulses *= 1 - smoothstep(t, 0, 0.3);
            bloom = Math.max(bloom, smoothstep(t, 0.85, 1));
            white = lerp(MYTHICAL_BLOOM_OPACITY, 1, smoothstep(t, 0.85, 1));
        }

        if (elapsed >= MYTHICAL_REVEAL) {
            bloom = 1;
            white = 1 - clamp01((elapsed - MYTHICAL_REVEAL - MYTHICAL_WHITE_HOLD) / MYTHICAL_REVEAL_FADE);
        }

        const gemHeight = Math.min(height * MYTHICAL_GEM_SIZE, width * 0.9 / GEM_WIDTH);
        const draw = clamp01((elapsed - MYTHICAL_DRAW_START) / (MYTHICAL_DRAW_END - MYTHICAL_DRAW_START));

        this.gem.scale.setScalar(gemHeight * gemScale);
        this.fill.scale.setScalar(Math.max(gemHeight * fillScale, 0.001));
        this.fill.visible = fillScale > 0;
        this.strokeMaterial.uniforms.uProgress.value = draw;

        this.strokeMaterial.uniforms.uOpacity.value = lerp(0.35, 1, smoothstep(draw, 0, 0.5));
        this.strokeMaterial.uniforms.uTime.value = elapsed;

        const uniforms = this.backdropMaterial.uniforms;

        uniforms.uSize.value.set(width, height);
        uniforms.uTime.value = elapsed;
        uniforms.uRays.value = fadeIn(MYTHICAL_RAYS_IN, elapsed);
        uniforms.uTunnel.value = fadeIn(MYTHICAL_TUNNEL_IN, elapsed);
        uniforms.uPulse.value = pulses;

        this.flashMaterial.uniforms.uSize.value.set(width, height);
        this.flashMaterial.uniforms.uRadius.value = bloom;
        this.flashMaterial.uniforms.uOpacity.value = white;

        this.back.visible = elapsed < MYTHICAL_REVEAL;
        this.front.visible = bloom > 0.001 && white > 0.001;

        return {
            packVisible: elapsed < MYTHICAL_REVEAL && packScale > 0.001,
            // the shots are worked out against the gem, so the pack is sized off of it and not off its packWidth
            packScale: packScale * gemHeight * MYTHICAL_PACK_SIZE / packHeight,
            packBrightness: easeOut(clamp01((elapsed - MYTHICAL_SHOTS[1].at) / MYTHICAL_PACK_APPEAR)),
            packWhite,
            showing: this.back.visible || this.front.visible
        };
    }

    dispose() {
        this.scene.remove(this.back, this.front);

        this.planeGeometry.dispose();
        this.strokeGeometry.dispose();
        this.fillGeometry.dispose();
        this.backdropMaterial.dispose();
        this.strokeMaterial.dispose();
        this.fillMaterial.dispose();
        this.flashMaterial.dispose();
    }
}
