import * as THREE from "three";
import { clamp, clamp01, lerp } from "@functions/core/mathematics";
import { createSpring, setSpring, stepSpring } from "@functions/core/spring";
import { acquireTexture, bendBody, loadPackModel, PackModel, releaseTexture, seelNeck, seelStretch } from "./packAssets";
import {
    ANGELIC_CHORDS_DIVINE, ANGELIC_CHORDS_MYTHICAL, ANIMATION_SOUNDS, BELLY_WIDTH, CAMERA_FOV, DIVINE_SHINE_AT, EXPLODED_FILTER, FINISHED_LEAD, FLICK_FRAMES, GROW_BRIGHTNESS, GROW_CHROMA,
    GROW_DIVINE, GROW_JITTER_FAST, GROW_JITTER_FOLLOW, GROW_JITTER_SLOW, GROW_SOUND_STOP_DELAY, GROW_THROW_MIN,
    LEAVE_DELAY, MOUSE_DRAG_DISTANCE, MYTHICAL_AMBIENCE_SOUND, MYTHICAL_BLOOM_RISE, MYTHICAL_DRAW_START, MYTHICAL_GEM_DRAW_SOUND, MYTHICAL_PACK_SHOW_SOUND, MYTHICAL_END, MYTHICAL_EXPLODE_SOUND_DELAY, MYTHICAL_REVEAL, MYTHICAL_RUSH_DURATION, MYTHICAL_RUSH_SOUND, MYTHICAL_RUSH_START, MYTHICAL_SHAKE, MYTHICAL_SHOTS, MYTHICAL_SOUND_STOP_DELAY, MYTHICAL_SOUNDS, MYTHICAL_ZOOM_SOUNDS,
    MYTHICAL_SPIN, PACK_WIDTH, POP_DURATION, RESTING_FILTER,
    SEEL_POP_DRAG, SEEL_POP_GRAVITY, SEEL_POP_MAX_SCALE, SEEL_POP_SHRINK_DURATION, SEEL_POP_SPEED, SEEL_POP_SPIN,
    SHINE_OPACITY, SPRING_HOVER, SPRING_LEAVE, SPRING_SPIN, STRETCH, TEAR_CREASE_STRENGTH, TEAR_CREASE_WIDTH,
    TEAR_DURATION, TEAR_END, TEAR_SHADOW_STRENGTH, TEAR_SHADOW_WIDTH, TEAR_STRIP_WIDTH, TILT_MAX,
    TOUCH_DRAG_DISTANCE, TOUCH_TAP_DURATION,
    MYTHICAL_PACK_SHAKE_SOUND,
    ANGELIC_CHORDS_SOUND, CHROMA_EXPLODE_SOUND, CHROMA_GROW_SOUND, DIVINE_EXPLODE_SOUND, DIVINE_GLOW, DIVINE_GROW_SOUND, DIVINE_INFLATION, DIVINE_SHINE_RATE, DIVINE_SHINE_SOUND, PACK_TEAR_SOUND, ShakeProfile,
    TEAR_DROP_AT, TEAR_DROP_DURATION, TEAR_DROP_MARGIN, TEAR_STRIP_FADE_DURATION, TEAR_STRIP_FALL_RAMP, TEAR_TIP_ANGLE, TEAR_TIP_AT, TEAR_TIP_DURATION,
    MAX_CANVAS_PIXELS,
    LOW_PERFORMANCE_HEIGHT,
    IRIDESCENT_AMBIENCE_AT, IRIDESCENT_BLACK, IRIDESCENT_CLOCK_SOUND, IRIDESCENT_FAILURE_LEAD, IRIDESCENT_FAILURE_SOUND, IRIDESCENT_FLICKER_SOUND, IRIDESCENT_HUM_SOUND,
    FALLBACK_TEXTURE_PATH, LAZY_MARGIN
} from "./packConstants";
import { addPack, compilePack, RenderablePack, removePack, updateBackground } from "./packRenderer";
import PackMythical from "./packMythical";
import PackIridescent from "./packIridescent";
import { addShine, createShineUniforms } from "./packShine";

import { Pack3DMode, Pack3DOptions } from "./pack3D.d";

const { degToRad, smoothstep } = THREE.MathUtils;
const WORLD_Z = new THREE.Vector3(0, 0, 1);

type PackAnimation =
    | { kind: "tear", start: number, side: number, fallElapsed: number, fallX: number, fallY: number, origin: THREE.Vector3 | null; }
    | { kind: "grow", start: number, divine: boolean, onGrown?: () => void, chords?: number, then?: () => void, holdPop?: () => Promise<void>, holding?: boolean, grown: boolean, explodeStart: number | null, scale: number, shake: PackShake; }
    | { kind: "mythical", start: number, onRevealed?: () => void, chords?: number, revealed: boolean, exploded: boolean, showing: boolean, shake: PackShake; }
    | { kind: "iridescent", start: number, onRevealed?: () => void, chords?: number, holdChords?: () => Promise<void>, revealed: boolean, showing: boolean; };

interface PackShake {
    x: number;
    y: number;
    roll: number;
    targetX: number;
    targetY: number;
    targetRoll: number;
    nextJitterAt: number;
}

interface SeelFlight {
    mesh: THREE.Mesh;
    velocity: THREE.Vector3;
    spin: number;
    tumble: number;
    elapsed: number;
    scaleFrom: THREE.Vector3;
    scaleTo: THREE.Vector3;
}

interface PackMeshes {
    model: PackModel;
    body: THREE.Mesh;
    topSeel: THREE.Mesh;
    bottomSeel: THREE.Mesh;
}

const isMouse = (e: PointerEvent) => e.pointerType === "mouse";
const nearestFace = (yaw: number) => Math.round(yaw / Math.PI) * Math.PI;
const createShake = (): PackShake => ({ x: 0, y: 0, roll: 0, targetX: 0, targetY: 0, targetRoll: 0, nextJitterAt: 0 });

function readShake(profile: ShakeProfile, elapsed: number) {
    const progress = clamp01((elapsed - profile.start) / (profile.end - profile.start));
    const shaking = elapsed >= profile.start && elapsed < profile.end;
    const ramp = profile.ramp ? clamp01((elapsed - profile.start) / profile.ramp) : 1;

    return { progress, strength: shaking ? lerp(profile.strengthFrom, profile.strengthTo, Math.pow(progress, profile.strengthCurve)) * ramp : 0 };
}

export default class PackInstance implements RenderablePack {
    private packScene = new THREE.Scene();
    private packCamera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 1, 20000);

    get scene(): THREE.Scene {
        return this.inRoom ? this.iridescentScene!.scene : this.packScene;
    }

    get camera(): THREE.Camera {
        return this.inRoom ? this.iridescentScene!.camera : this.packCamera;
    }

    prerender = (renderer: THREE.WebGLRenderer, width: number, height: number) => {
        if (this.inRoom) this.iridescentScene!.prerender(renderer, width, height);
    };

    private get inRoom() {
        return this.animation?.kind === "iridescent" && this.animation.showing && !!this.iridescentScene;
    }

    context: CanvasRenderingContext2D;
    private onScreen: boolean;
    private loading = false;
    private loaded = false;
    drawn = false;

    get ready() {
        return this.loaded;
    }

    onFirstDraw = () => this.options.onFirstDraw?.();

    get visible() {
        return this.onScreen && !this.options.paused;
    }

    get background() {
        return this.options.background;
    }

    // how the pieces are nested:
    //   scene > fit > root > topSeel
    //                      > bodyRig > body, bottomSeel
    // fit: scales the pack to packWidth and leans it over. root: spin, tilt, shake, growth and the drop.
    // bodyRig: pivots on the corner of the body, like .openPackBottom does when the pack tips over.
    // a seel that comes off moves over to the scene itself, so that it can fly around in screen directions
    private fit = new THREE.Group();
    private root = new THREE.Group();
    private bodyRig = new THREE.Group();
    private bodyRigRest = new THREE.Vector3();

    private meshes: PackMeshes | null = null;
    private baseMaterial: THREE.MeshStandardMaterial;
    private seelMaterial: THREE.MeshStandardMaterial;
    private topSeelMaterial: THREE.MeshStandardMaterial;
    private shine = createShineUniforms();

    private animation: PackAnimation | null = null;
    private cues: { at: number, run: () => void; }[] = [];
    private finishAt: number | null = null;
    private mythicalScene: PackMythical | null = null;
    private iridescentScene: PackIridescent | null = null;
    private flights: SeelFlight[] = [];
    private inflation = 0;

    private tearSide = 1;
    private tearPivot = 0;

    private yaw = createSpring();
    private pitch = createSpring();
    private tiltX = createSpring();
    private tiltY = createSpring();
    private shineX = createSpring();
    private shineY = createSpring();
    private shineOpacity = createSpring();

    private zoom = 1;
    private hovering = false;
    private lastHoverAt = -Infinity;
    // pressed is a mouse button or finger being down, it only becomes dragging once it has moved. this is how a press
    // keeps its tilt and shine and can still turn out to be a click, and how a drag turns into a spin
    private pressed = false;
    private pressedAt = 0;
    private dragging = false;
    private dragDistance = 0;
    private dragVelocity = 0;
    private lastMoveAt = 0;
    private previousMouse = { x: 0, y: 0 };
    private mouse = { x: -1, y: -1, over: false };
    private keys = { e: false, f: false };

    private activePointers = new Map<number, { x: number, y: number; }>();
    private pinch: { distance: number, zoom: number; } | null = null;

    private needsDraw = true;
    private disposed = false;
    private resizeObserver: ResizeObserver;
    private intersectionObserver: IntersectionObserver;

    constructor(private mount: HTMLDivElement, public canvas: HTMLCanvasElement, private options: Pack3DOptions) {
        this.context = canvas.getContext("2d")!;
        this.onScreen = !options.lazy;

        // the textures are unlit paint, so the materials and light work out to about 1x on a face looking at the camera.
        // the only reason to light it at all is so that the bulge has a shape once it curves away from the camera
        this.baseMaterial = addShine(new THREE.MeshStandardMaterial({ roughness: 0.4 }), this.shine);
        this.seelMaterial = addShine(new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide }), this.shine);
        // the top seel fades on its own when it falls and has its own shadows when it tears, so it can't share
        this.topSeelMaterial = addShine(new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide, vertexColors: true }), this.shine);

        this.packScene.add(new THREE.AmbientLight(0xffffff, 3));

        this.root.add(this.bodyRig);
        this.fit.add(this.root);
        this.packScene.add(this.fit);

        this.applyLayout();

        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(mount);
        this.resize();
        // the element keeps its size when the page is zoomed, but devicePixelRatio changes and window fires resize
        window.addEventListener("resize", this.resize);

        this.intersectionObserver = new IntersectionObserver(([entry]) => {
            this.onScreen = entry.isIntersecting;
            this.needsDraw = true;

            if (this.onScreen) this.load();
        }, { rootMargin: options.lazy ? LAZY_MARGIN : undefined });
        this.intersectionObserver.observe(mount);

        mount.addEventListener("pointerdown", this.onPointerDown);
        mount.addEventListener("wheel", this.onWheel, { passive: false });
        window.addEventListener("pointermove", this.onPointerMove);
        window.addEventListener("pointerup", this.onPointerUp);
        window.addEventListener("pointercancel", this.onPointerUp);
        window.addEventListener("keydown", this.onKeyDown);
        window.addEventListener("keyup", this.onKeyUp);
        document.documentElement.addEventListener("mouseleave", this.onMouseLeave);

        addPack(this);

        if (!options.lazy) this.load();
    }

    private load() {
        if (this.loading || this.disposed) return;
        this.loading = true;

        const base = acquireTexture(this.options.texture, { width: this.options.textureWidth, fallbackUrl: FALLBACK_TEXTURE_PATH });
        const seel = acquireTexture(this.options.seelTexture);

        this.baseMaterial.map = base.texture;
        this.seelMaterial.map = seel.texture;
        this.topSeelMaterial.map = seel.texture;

        Promise.all([loadPackModel(), base.loaded, seel.loaded])
            .then(async ([model]) => {
                if (this.disposed) return;

                this.build(model);
                this.reset();
                this.setMode(this.options.mode);

                if (this.options.lazy) await compilePack(this);
                if (this.disposed) return;

                this.loaded = true;
                this.options.onReady?.();
            })
            .catch((error) => console.error("Failed to load 3d pack:", error));
    }

    setOptions(options: Partial<Pack3DOptions>) {
        const modeChanged = options.mode !== undefined && options.mode !== this.options.mode;

        const backgroundChanged = options.background !== undefined && options.background !== this.options.background;
        const pausedChanged = options.paused !== undefined && options.paused !== this.options.paused;
        const lowPerformanceChanged = options.lowPerformance !== undefined && options.lowPerformance !== this.options.lowPerformance;

        Object.assign(this.options, options);

        this.applyLayout();
        if (backgroundChanged) updateBackground();
        if (pausedChanged) this.needsDraw = true;
        if (lowPerformanceChanged) this.resize();
        if (modeChanged) this.setMode(this.options.mode);
    }

    private applyLayout() {
        this.fit.scale.setScalar(this.options.packWidth / PACK_WIDTH);
        this.fit.rotation.z = -degToRad(this.options.rotation);
        this.needsDraw = true;

        // a pack that can be dragged keeps its touches, anything else lets them through so the page can still scroll
        this.mount.style.touchAction = this.canDrag ? "none" : "";
    }

    private setMode(mode: Pack3DMode) {
        if (mode !== "pointer") return;

        this.yaw.velocity = 0;
        this.yaw.target = nearestFace(this.yaw.value);
        this.pitch.target = 0;
    }

    private resize = () => {
        const width = this.mount.clientWidth;
        const height = this.mount.clientHeight;
        if (!width || !height) return;

        let pixelRatio = Math.min(window.devicePixelRatio, 2, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
        if (this.options.lowPerformance) pixelRatio = Math.min(pixelRatio, LOW_PERFORMANCE_HEIGHT / window.innerHeight);

        const canvasWidth = Math.max(1, Math.round(width * pixelRatio));
        const canvasHeight = Math.max(1, Math.round(height * pixelRatio));
        const sizeChanged = canvasWidth !== this.canvas.width || canvasHeight !== this.canvas.height;

        this.pixelRatio = pixelRatio;

        if (sizeChanged) {
            this.canvas.width = canvasWidth;
            this.canvas.height = canvasHeight;
        }

        this.packCamera.aspect = width / height;
        this.packCamera.updateProjectionMatrix();

        this.updateCameraDistance();
    };

    // this distance is what makes 1 world unit come out as 1 css pixel, as long as zoom is 1
    private updateCameraDistance() {
        this.packCamera.position.z = (this.mount.clientHeight / 2) / Math.tan(degToRad(CAMERA_FOV / 2)) * this.zoom;
        this.needsDraw = true;
    }

    private pixelRatio = 1;

    private build(model: PackModel) {
        const body = new THREE.Mesh(model.body.geometry, this.baseMaterial);
        const bottomSeel = new THREE.Mesh(model.bottomSeel.geometry, this.seelMaterial);
        const topSeel = new THREE.Mesh(model.topSeel.geometry, this.topSeelMaterial);

        body.frustumCulled = false;
        bottomSeel.frustumCulled = false;
        topSeel.frustumCulled = false;

        this.meshes = { model, body, topSeel, bottomSeel };
    }

    private ownGeometry(mesh: THREE.Mesh, shared: THREE.BufferGeometry, ...copied: string[]) {
        if (mesh.geometry !== shared) return mesh.geometry;

        const geometry = new THREE.BufferGeometry();

        for (const name of Object.keys(shared.attributes)) {
            const attribute = shared.attributes[name];

            geometry.setAttribute(name, copied.includes(name) ? (attribute as THREE.BufferAttribute).clone() : attribute);
        }

        mesh.geometry = geometry;

        return geometry;
    }

    private releaseGeometry(mesh: THREE.Mesh, shared: THREE.BufferGeometry) {
        if (mesh.geometry === shared) return;

        mesh.geometry.dispose();
        mesh.geometry = shared;
    }

    private setInflation(amount: number) {
        this.inflation = amount;
        this.needsDraw = true;

        if (!this.meshes) return;

        const { model, body } = this.meshes;

        if (amount === 0) this.releaseGeometry(body, model.body.geometry);
        else {
            const geometry = this.ownGeometry(body, model.body.geometry, "position", "normal");

            bendBody(model.body, amount, geometry.attributes.position as THREE.BufferAttribute, geometry.attributes.normal as THREE.BufferAttribute);
        }

        this.placeSeels();
    }

    private placeSeels() {
        if (!this.meshes) return;

        const { model, topSeel, bottomSeel } = this.meshes;
        const neck = seelNeck(this.inflation);
        const stretch = seelStretch(this.inflation);
        const box = model.body.box;

        topSeel.scale.set(neck, 1, 1);
        topSeel.position.set((model.topSeel.center.x + this.tearPivot) * neck, model.topSeel.center.y + box.max.y * stretch, model.topSeel.center.z);

        bottomSeel.scale.set(neck, 1, 1);
        bottomSeel.position.set(model.bottomSeel.center.x * neck, model.bottomSeel.center.y + box.min.y * stretch, model.bottomSeel.center.z).sub(this.bodyRigRest);
    }

    private setTearSide(side: number) {
        if (!this.meshes) return;

        const { model, body } = this.meshes;

        this.tearSide = side;

        this.bodyRigRest.set(-model.body.halfWidth * side, model.body.box.max.y, 0);
        this.bodyRig.position.copy(this.bodyRigRest);
        body.position.copy(this.bodyRigRest).negate();
    }

    private setTear(progress: number) {
        if (!this.meshes) return;

        const { model, topSeel } = this.meshes;
        const geometry = this.ownGeometry(topSeel, model.topSeel.geometry, "position", "color");
        const positions = geometry.attributes.position as THREE.BufferAttribute;
        const colors = geometry.attributes.color as THREE.BufferAttribute;
        const rest = model.topSeel.geometry.attributes.position as THREE.BufferAttribute;

        const width = model.topSeel.width;
        const fold = lerp(width / 2, width * TEAR_STRIP_WIDTH - width / 2, progress);
        const squash = TEAR_STRIP_WIDTH / (1 - TEAR_STRIP_WIDTH);
        const flapEdge = fold - (width / 2 - fold) * squash;
        // the flap is on the seel the moment it starts, so its shadow has to come in instead of being there already
        const shadowStrength = TEAR_SHADOW_STRENGTH * clamp01((width / 2 - flapEdge) / TEAR_SHADOW_WIDTH);

        for (let i = 0; i < positions.count; i++) {
            const x = rest.getX(i) * this.tearSide;
            const folded = x > fold;

            positions.setX(i, (folded ? fold - (x - fold) * squash : x) * this.tearSide - this.tearPivot);
            positions.setZ(i, rest.getZ(i) + (folded ? 6 * this.tearSide : 0));

            const shade = folded
                ? 1 - TEAR_CREASE_STRENGTH * (1 - smoothstep((x - fold) * squash, 0, TEAR_CREASE_WIDTH)) * clamp01((fold - flapEdge) / TEAR_CREASE_WIDTH)
                : 1 - shadowStrength * (1 - smoothstep(flapEdge - x, 0, TEAR_SHADOW_WIDTH));

            colors.setXYZ(i, shade, shade, shade);
        }

        positions.needsUpdate = true;
        colors.needsUpdate = true;
    }

    reset = (resetView = false) => {
        this.animation = null;
        this.flights = [];
        this.cues = [];
        this.finishAt = null;
        this.options.sounds?.stop(ANIMATION_SOUNDS);
        this.needsDraw = true;

        this.canvas.style.transition = "";
        this.canvas.style.filter = RESTING_FILTER;

        this.root.visible = true;
        this.setPackLight(1, 0);
        this.root.position.set(0, 0, 0);
        this.root.rotation.z = 0;
        this.root.scale.setScalar(1);
        this.mythicalScene?.hide();
        this.iridescentScene?.restart();
        this.bodyRig.rotation.set(0, 0, 0);

        if (resetView) {
            setSpring(this.yaw, 0);
            setSpring(this.pitch, 0);
        }

        if (!this.meshes) return;

        const { model, body, topSeel, bottomSeel } = this.meshes;

        this.bodyRig.add(body, bottomSeel);
        this.root.add(topSeel);

        body.visible = true;
        bottomSeel.visible = true;
        bottomSeel.rotation.set(0, 0, 0);
        topSeel.visible = true;
        topSeel.rotation.set(0, 0, 0);

        this.topSeelMaterial.opacity = 1;
        this.topSeelMaterial.transparent = false;

        this.tearPivot = 0;
        this.setTearSide(1);
        this.releaseGeometry(topSeel, model.topSeel.geometry);
        this.setInflation(0);
    };

    tear = () => {
        this.reset();

        if (!this.meshes) return;

        // run it the other way when looking at the back, so that it looks the same on screen
        const side = Math.cos(this.yaw.value) >= 0 ? 1 : -1;
        const width = this.meshes.model.topSeel.width;

        this.setTearSide(side);

        // the strip spins as it falls, so it needs to pivot on the middle of the strip and not the middle of the seel
        this.tearPivot = side * (width * TEAR_STRIP_WIDTH - width) / 2;
        this.placeSeels();
        this.setTear(0);

        this.animation = { kind: "tear", start: performance.now(), side, fallElapsed: 0, fallX: 0, fallY: 0, origin: null };
        this.options.sounds?.play(PACK_TEAR_SOUND);
        this.finishIn(TEAR_END);
    };

    grow = (divine: boolean, { onGrown, chords = divine ? ANGELIC_CHORDS_DIVINE : undefined, holdPop }: { onGrown?: () => void, chords?: number, holdPop?: () => Promise<void>; } = {}) => {
        this.reset();

        this.startGrow(divine, { onGrown, chords, holdPop });
        if (divine) this.cue(DIVINE_SHINE_AT, () => this.options.sounds?.play(DIVINE_SHINE_SOUND));
        this.finishIn((divine ? GROW_DIVINE : GROW_CHROMA).duration);
    };

    mythical = (color: string, { onCut, onRevealed, chords = ANGELIC_CHORDS_MYTHICAL }: { onCut?: () => void, onRevealed?: () => void, chords?: number; } = {}) => {
        this.reset();

        this.mythicalScene ??= new PackMythical(this.packScene);
        this.mythicalScene.setColor(color);

        this.growInto(() => {
            this.cutTo({ kind: "mythical", start: performance.now(), onRevealed, chords, revealed: false, exploded: false, showing: true, shake: createShake() }, onCut);
            this.cueMythicalSounds();
        });

        this.finishIn(GROW_CHROMA.duration + MYTHICAL_END);
    };

    iridescent = ({ avatar, name, onCut, onRevealed, chords = 0, holdChords }: { avatar: string, name: string, onCut?: () => void, onRevealed?: () => void, chords?: number, holdChords?: () => Promise<void>; }) => {
        this.reset();

        this.prepareRoom(avatar, name);
        this.growInto(() => this.enterRoom({ onRevealed, chords, holdChords }, onCut));
        this.cue(GROW_CHROMA.duration - IRIDESCENT_FAILURE_LEAD, () => this.options.sounds?.play(IRIDESCENT_FAILURE_SOUND));
    };

    iridescentRoom = ({ avatar, name, onRevealed }: { avatar: string, name: string, onRevealed?: () => void; }) => {
        this.reset();

        this.prepareRoom(avatar, name);
        this.root.visible = false;
        this.options.sounds?.play(IRIDESCENT_FAILURE_SOUND);
        this.cue(IRIDESCENT_FAILURE_LEAD, () => this.enterRoom({ onRevealed }));
    };

    private prepareRoom(avatar: string, name: string) {
        this.iridescentScene ??= new PackIridescent();
        this.iridescentScene.setPlayer(avatar, name);
    }

    private enterRoom({ onRevealed, chords, holdChords }: { onRevealed?: () => void, chords?: number, holdChords?: () => Promise<void>; }, onCut?: () => void) {
        this.cutTo({ kind: "iridescent", start: performance.now(), onRevealed, chords, holdChords, revealed: false, showing: true }, onCut);
        this.root.visible = false;
        this.cueIridescentSounds();
    }

    private startGrow(divine: boolean, options: { onGrown?: () => void, chords?: number, holdPop?: () => Promise<void>, then?: () => void; }) {
        this.animation = { kind: "grow", start: performance.now(), divine, ...options, grown: false, explodeStart: null, scale: 1, shake: createShake() };
        this.options.sounds?.play(divine ? DIVINE_GROW_SOUND : CHROMA_GROW_SOUND);
    }

    private growInto(then: () => void) {
        this.startGrow(false, {
            then: () => {
                this.options.sounds?.stop([CHROMA_GROW_SOUND]);
                then();
            }
        });
    }

    // what comes after the cut fills the whole canvas, a shadow around it would just darken the page around the edges
    private cutTo(animation: PackAnimation, onCut?: () => void) {
        this.canvas.style.filter = "none";
        this.animation = animation;
        this.setInflation(0);

        onCut?.();
    }

    private cueIridescentSounds() {
        const play = (id: string) => () => this.options.sounds?.play(id);

        this.cue(IRIDESCENT_BLACK, play(IRIDESCENT_FLICKER_SOUND));
        this.cue(IRIDESCENT_AMBIENCE_AT, play(IRIDESCENT_HUM_SOUND));
        this.cue(IRIDESCENT_AMBIENCE_AT, play(IRIDESCENT_CLOCK_SOUND));
    }

    private cueMythicalSounds() {
        const play = (id: string) => () => this.options.sounds?.play(id, MYTHICAL_SOUNDS[id].rate);
        const packShot = MYTHICAL_SHOTS.find((shot) => shot.packScale > 0);

        if (packShot) {
            this.cue(packShot.at, play(MYTHICAL_PACK_SHOW_SOUND));
            this.cue(packShot.at, play(MYTHICAL_AMBIENCE_SOUND));
        }
        this.cue(MYTHICAL_DRAW_START, play(MYTHICAL_GEM_DRAW_SOUND));
        this.cue(MYTHICAL_SHAKE.start, play(MYTHICAL_PACK_SHAKE_SOUND));

        // a zoom starts as its bloom swells up, a bit before the bloom peaks
        MYTHICAL_SHOTS
            .filter((shot) => shot.bloom)
            .forEach((shot, index) => this.cue(shot.at - MYTHICAL_BLOOM_RISE, play(MYTHICAL_ZOOM_SOUNDS[index])));

        this.cue(MYTHICAL_RUSH_START, play(MYTHICAL_RUSH_SOUND));
    }

    private playChords = () => {
        this.options.sounds?.play(ANGELIC_CHORDS_SOUND);
        this.options.onChords?.();
    };

    private cueChords(chords?: number) {
        if (chords !== undefined) this.cue(chords, this.playChords);
    }

    // runs once hold's promise is done, unless it was reset or started over while it was waiting
    private afterHold(current: PackAnimation, hold: () => Promise<void>, run: () => void) {
        hold().then(() => {
            if (this.animation === current) run();
        });
    }

    private cue(delay: number, run: () => void) {
        this.cues.push({ at: performance.now() + delay, run });
    }

    private finishIn(duration: number) {
        this.finishAt = performance.now() + duration - FINISHED_LEAD + this.options.finishedDelay;
    }

    private runCues(now: number) {
        const due = this.cues.filter((cue) => now >= cue.at);

        this.cues = this.cues.filter((cue) => now < cue.at);
        due.forEach((cue) => cue.run());

        if (this.finishAt !== null && now >= this.finishAt) {
            this.finishAt = null;
            this.options.onFinished?.();
        }
    }

    private updateTear(current: Extract<PackAnimation, { kind: "tear"; }>, now: number, dt: number) {
        if (!this.meshes) return;

        const { topSeel } = this.meshes;
        const elapsed = now - current.start;

        this.setTear(clamp01(elapsed / TEAR_DURATION));

        this.bodyRig.rotation.z = -degToRad(TEAR_TIP_ANGLE) * current.side * clamp01((elapsed - TEAR_TIP_AT) / TEAR_TIP_DURATION);
        this.root.position.y = -clamp01((elapsed - TEAR_DROP_AT) / TEAR_DROP_DURATION) * (this.mount.clientHeight / 2 + TEAR_DROP_MARGIN);

        if (elapsed <= TEAR_DURATION) return;

        if (!current.origin) {
            this.packScene.attach(topSeel);
            current.origin = topSeel.position.clone();
        }

        current.fallElapsed += dt;

        const t = clamp01(current.fallElapsed / TEAR_STRIP_FALL_RAMP);

        current.fallX -= lerp(1, 0.2, t) * dt;
        current.fallY += lerp(0.2, 2, t * t) * dt;

        this.topSeelMaterial.transparent = true;
        this.topSeelMaterial.opacity = 1 - 0.8 * clamp01(current.fallElapsed / TEAR_STRIP_FADE_DURATION);

        topSeel.rotateOnWorldAxis(WORLD_Z, -degToRad(dt));
        topSeel.position.set(current.origin.x + current.fallX, current.origin.y - current.fallY, current.origin.z);
        topSeel.visible = current.fallY < this.mount.clientHeight;
    }

    private updateShake(shake: PackShake, strength: number, now: number, dt: number) {
        if (strength <= 0) {
            shake.targetX = shake.targetY = shake.targetRoll = 0;
        } else if (now >= shake.nextJitterAt) {
            shake.targetX = (shake.targetX > 0 ? -1 : 1) * lerp(GROW_THROW_MIN, 1, Math.random());
            shake.targetY = (Math.random() * 2 - 1) * 0.6;
            shake.targetRoll = (shake.targetRoll > 0 ? -1 : 1) * lerp(GROW_THROW_MIN, 1, Math.random());
            shake.nextJitterAt = now + lerp(GROW_JITTER_SLOW, GROW_JITTER_FAST, strength) * lerp(0.7, 1.3, Math.random());
        }

        const follow = 1 - Math.exp(-dt / GROW_JITTER_FOLLOW);

        shake.x += (shake.targetX * strength - shake.x) * follow;
        shake.y += (shake.targetY * strength - shake.y) * follow;
        shake.roll += (shake.targetRoll * strength - shake.roll) * follow;
    }

    private rattle(shake: PackShake, profile: ShakeProfile, elapsed: number, now: number, dt: number) {
        const { progress, strength } = readShake(profile, elapsed);

        this.updateShake(shake, strength, now, dt);

        this.root.position.x = shake.x * profile.distance;
        this.root.position.y = shake.y * profile.distance;
        this.root.rotation.z = degToRad(shake.roll * profile.roll);

        return progress;
    }

    private updateGrow(current: Extract<PackAnimation, { kind: "grow"; }>, now: number, dt: number) {
        if (!this.meshes) return;

        const elapsed = now - current.start;
        const profile = current.divine ? GROW_DIVINE : GROW_CHROMA;
        const growDuration = profile.duration;
        const shineStart = current.divine ? DIVINE_SHINE_AT : 0;

        if (!current.grown) {
            const progress = this.rattle(current.shake, profile.shake, elapsed, now, dt);

            current.scale = 1 + progress * (profile.maxScale - 1);
            this.root.scale.setScalar(current.scale);

            this.setInflation(current.divine ? progress * DIVINE_INFLATION : progress);

            let brightness = 1 + progress * GROW_BRIGHTNESS;
            let glow = 0;

            if (current.divine && elapsed > shineStart) {
                brightness += (elapsed - shineStart) * DIVINE_SHINE_RATE;
                glow = brightness * DIVINE_GLOW;
            }

            this.canvas.style.filter = `brightness(${brightness}) drop-shadow(0 0 ${glow}px rgba(var(--white), 1))`;

            if (elapsed >= growDuration) {
                if (current.then) current.then();
                else if (!current.holdPop) this.explode(current, now);
                else if (!current.holding) {
                    current.holding = true;
                    this.afterHold(current, current.holdPop, () => this.explode(current, performance.now()));
                }
            }

            return;
        }

        if (current.explodeStart !== null) {
            const p = clamp01((now - current.explodeStart) / POP_DURATION);

            this.root.scale.setScalar(current.scale + (1 - (1 - p) * (1 - p)) * (current.divine ? 2 : 1));

            if (p >= 1) this.meshes.body.visible = false;
        }
    }

    private updateMythical(current: Extract<PackAnimation, { kind: "mythical"; }>, now: number, dt: number) {
        if (!this.mythicalScene || !this.meshes) return;

        const elapsed = now - current.start;
        const { packVisible, packScale, packBrightness, packWhite, showing } = this.mythicalScene.update(elapsed, {
            width: this.mount.clientWidth,
            height: this.mount.clientHeight,
            cameraZ: this.packCamera.position.z,
            zoom: this.zoom,
            packHeight: this.meshes.model.halfHeight * 2 * this.fit.scale.y / this.zoom
        });

        this.setShowing(current, showing);
        this.root.visible = packVisible;
        this.root.scale.setScalar(packScale);
        this.setPackLight(packBrightness, packWhite);

        this.rattle(current.shake, MYTHICAL_SHAKE, elapsed, now, dt);

        this.yaw.value += MYTHICAL_SPIN * dt;
        this.yaw.target = this.yaw.value;
        this.yaw.velocity = 0;

        if (!current.exploded && elapsed >= MYTHICAL_RUSH_START + MYTHICAL_RUSH_DURATION) {
            current.exploded = true;

            this.cue(MYTHICAL_EXPLODE_SOUND_DELAY, () => this.options.sounds?.play(DIVINE_EXPLODE_SOUND));
            this.cue(MYTHICAL_SOUND_STOP_DELAY, () => this.options.sounds?.stop([
                MYTHICAL_AMBIENCE_SOUND,
                MYTHICAL_PACK_SHAKE_SOUND
            ]));
        }

        if (!current.revealed && elapsed >= MYTHICAL_REVEAL) {
            current.revealed = true;

            // it's hidden from here on, but it should be facing the right way whenever it comes back
            this.yaw.value = this.yaw.target = nearestFace(this.yaw.value);
            current.onRevealed?.();
            this.cueChords(current.chords);
        }
    }

    private updateIridescent(current: Extract<PackAnimation, { kind: "iridescent"; }>, now: number) {
        if (!this.iridescentScene) return;

        const { showing } = this.iridescentScene.update(now - current.start, this.mount.clientWidth, this.mount.clientHeight);

        this.setShowing(current, showing);

        if (!current.revealed && !showing) {
            current.revealed = true;

            // how long the room lasts depends on the video, so it only knows it's done now
            this.options.sounds?.stop([IRIDESCENT_HUM_SOUND, IRIDESCENT_CLOCK_SOUND]);
            this.finishIn(0);

            current.onRevealed?.();

            if (current.holdChords) this.afterHold(current, current.holdChords, () => this.cueChords(current.chords));
            else this.cueChords(current.chords);
        }
    }

    // the frame where it goes away still has to be drawn, or its last frame would stay up
    private setShowing(current: { showing: boolean; }, showing: boolean) {
        if (current.showing !== showing) this.needsDraw = true;

        current.showing = showing;
    }

    private setPackLight(brightness: number, white: number) {
        for (const material of [this.baseMaterial, this.seelMaterial, this.topSeelMaterial]) {
            material.color.setScalar(brightness);
            material.emissive.setScalar(white);
        }
    }

    private explode(current: Extract<PackAnimation, { kind: "grow"; }>, now: number) {
        current.grown = true;
        current.explodeStart = now;
        current.onGrown?.();
        this.cueChords(current.chords);

        const growSound = current.divine ? DIVINE_GROW_SOUND : CHROMA_GROW_SOUND;

        this.options.sounds?.play(CHROMA_EXPLODE_SOUND);
        if (current.divine) this.options.sounds?.play(DIVINE_EXPLODE_SOUND);
        this.cue(GROW_SOUND_STOP_DELAY, () => this.options.sounds?.stop([growSound]));

        this.canvas.style.transition = "filter 0.3s ease-out";
        this.canvas.style.filter = EXPLODED_FILTER;

        // opposite ways, so they don't look like a mirror of each other
        const sideways = Math.random() < 0.5 ? -1 : 1;

        this.launchSeel(this.meshes!.topSeel, sideways);
        this.launchSeel(this.meshes!.bottomSeel, -sideways);
    }

    private launchSeel(mesh: THREE.Mesh, sideways: number) {
        this.packScene.attach(mesh);

        const width = this.mount.clientWidth * this.zoom;
        const height = this.mount.clientHeight * this.zoom;
        const away = mesh.position.y >= this.root.position.y ? 1 : -1;
        const speed = width * SEEL_POP_SPEED;

        // at a big scale it would start off screen and never be seen, so bring it back in
        mesh.position.x = clamp(mesh.position.x, -width * 0.4, width * 0.4);
        mesh.position.y = clamp(mesh.position.y, -height * 0.32, height * 0.32);

        this.flights.push({
            mesh,
            velocity: new THREE.Vector3(sideways * speed * (0.8 + Math.random() * 0.4), away * speed * (0.1 + Math.random() * 0.15), 0.2 + Math.random() * 0.4),
            spin: SEEL_POP_SPIN * -sideways * (0.7 + Math.random() * 0.6),
            tumble: (Math.random() - 0.5) * 0.03,
            elapsed: 0,
            scaleFrom: mesh.scale.clone(),
            scaleTo: mesh.scale.clone().multiplyScalar(Math.min(SEEL_POP_MAX_SCALE / mesh.scale.y, 1))
        });
    }

    private updateFlights(dt: number) {
        const limit = Math.max(this.mount.clientWidth, this.mount.clientHeight) * this.zoom * 2;

        for (const flight of this.flights) {
            const { mesh, velocity, spin, tumble } = flight;
            if (!mesh.visible) continue;

            flight.elapsed += dt;

            velocity.multiplyScalar(Math.exp(-SEEL_POP_DRAG * dt));
            velocity.y -= SEEL_POP_GRAVITY * dt;
            mesh.position.addScaledVector(velocity, dt);

            mesh.scale.lerpVectors(flight.scaleFrom, flight.scaleTo, clamp01(flight.elapsed / SEEL_POP_SHRINK_DURATION));
            mesh.rotateOnWorldAxis(WORLD_Z, degToRad(spin * dt));
            mesh.rotateX(tumble * dt);

            mesh.visible = Math.abs(mesh.position.x) < limit && Math.abs(mesh.position.y) < limit;
        }
    }

    private get animating() {
        if (!this.animation || !this.meshes) return false;
        if (this.flights.some((flight) => flight.mesh.visible)) return true;

        if (this.animation.kind === "grow") return !this.animation.grown || this.meshes.body.visible;
        if (this.animation.kind === "mythical" || this.animation.kind === "iridescent") return this.animation.showing;

        return performance.now() - this.animation.start < TEAR_END || this.meshes.topSeel.visible;
    }

    private get canHover() {
        return !this.animation && (this.options.mode === "hover" || this.options.mode === "pointer");
    }

    private get canDrag() {
        return !this.animation && (this.options.mode === "pointer" || this.options.mode === "orbit");
    }

    private trackPointer(e: PointerEvent) {
        const rect = this.mount.getBoundingClientRect();

        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;

        // only counts if it's on this pack's part of the page, and not on something that's covering it
        this.mouse.over = !!this.mount.parentElement?.contains(e.target as Node);
    }

    private onPointerDown = (e: PointerEvent) => {
        if (isMouse(e) && e.button !== 0) return;

        // a finger has no hover, so this is the first we've heard of where it is
        this.trackPointer(e);

        if (!this.canDrag) return;

        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        // a second finger makes it a pinch, whatever the first one was doing. without debug it's just ignored
        if (this.activePointers.size === 2) {
            if (!this.options.debug) return;

            const [a, b] = this.activePointers.values();

            this.pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.zoom };
            this.endPress();

            return;
        }

        if (this.activePointers.size > 2) return;

        this.pressed = true;
        this.pressedAt = performance.now();
        this.dragging = false;
        this.dragDistance = 0;
        this.dragVelocity = 0;
        this.lastMoveAt = performance.now();
        this.previousMouse = { x: e.clientX, y: e.clientY };
    };

    private onPointerMove = (e: PointerEvent) => {
        const active = this.activePointers.get(e.pointerId);

        if (active) {
            active.x = e.clientX;
            active.y = e.clientY;
        }

        if (this.pinch) {
            if (this.activePointers.size !== 2 || !active) return;

            const [a, b] = this.activePointers.values();

            this.setZoom(this.pinch.zoom * this.pinch.distance / Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1));

            return;
        }

        // another finger on the page has nothing to do with this pack, while the one on it is busy
        if (this.pressed && !active) return;

        this.trackPointer(e);

        if (!this.pressed || !this.canDrag) return;

        const dx = e.clientX - this.previousMouse.x;
        const dy = e.clientY - this.previousMouse.y;
        const now = performance.now();

        this.previousMouse = { x: e.clientX, y: e.clientY };
        this.dragDistance += Math.abs(dx) + Math.abs(dy);

        // fingers wobble more than a mouse does, a tap shouldn't turn into a tiny spin
        if (this.dragDistance < (isMouse(e) ? MOUSE_DRAG_DISTANCE : TOUCH_DRAG_DISTANCE)) return;

        this.dragging = true;
        this.dragVelocity = dx * 0.01 / Math.max((now - this.lastMoveAt) / (1000 / 60), 1);
        this.lastMoveAt = now;

        this.yaw.value += dx * 0.01;
        if (this.options.mode === "orbit") this.pitch.value += dy * 0.01;

        this.needsDraw = true;
    };

    private onPointerUp = (e: PointerEvent) => {
        const wasPressed = this.pressed && this.activePointers.has(e.pointerId);
        const wasDragging = this.dragging;

        this.activePointers.delete(e.pointerId);

        if (this.activePointers.size < 2) this.pinch = null;

        if (wasPressed) {
            // the last spot is updated here because a tap can start and end between two frames
            this.trackPointer(e);
            this.endPress();

            // holding a finger down is how you look at the tilt on a phone, letting go of that shouldn't open the pack
            const heldTooLong = !isMouse(e) && performance.now() - this.pressedAt > TOUCH_TAP_DURATION;
            const isClick = e.type === "pointerup" && !wasDragging && !heldTooLong && this.options.mode === "pointer" && !this.animation;

            if (isClick && this.pointerOnPack) this.options.onPackClick?.();
        }

        // a finger that's lifted isn't anywhere anymore, a mouse still is
        if (!isMouse(e) && !this.activePointers.size) this.mouse.over = false;
    };

    private endPress() {
        if (this.dragging && this.options.mode === "pointer") {
            this.yaw.velocity = performance.now() - this.lastMoveAt < 80 ? this.dragVelocity : 0;
            this.yaw.target = nearestFace(this.yaw.value + this.yaw.velocity * FLICK_FRAMES);
        }

        this.pressed = false;
        this.dragging = false;
    }

    private onMouseLeave = () => {
        this.mouse.over = false;
    };

    private onWheel = (e: WheelEvent) => {
        if (!this.canDrag || !this.options.debug) return;

        e.preventDefault();

        this.setZoom(this.zoom + e.deltaY * 0.001);
    };

    private setZoom(zoom: number) {
        this.zoom = clamp(zoom, 0.3, 3);
        this.updateCameraDistance();
    }

    private setKey(e: KeyboardEvent, down: boolean) {
        const key = e.key.toLowerCase();

        if (key === "e" || key === "f") this.keys[key] = down;
    }

    private onKeyDown = (e: KeyboardEvent) => this.setKey(e, true);
    private onKeyUp = (e: KeyboardEvent) => this.setKey(e, false);

    private get pointerArea() {
        let centerX = this.mount.clientWidth / 2;
        let centerY = this.mount.clientHeight / 2;
        let halfWidth = centerX;
        let halfHeight = centerY;

        if (this.options.hoverArea === "pack") {
            // 1 world unit is 1 / zoom css pixels
            const packScale = this.root.scale.x * this.fit.scale.x / this.zoom;
            const packHalfHeight = this.meshes?.model.halfHeight ?? PACK_WIDTH / 2;

            centerX += this.root.position.x / this.zoom;
            centerY -= this.root.position.y / this.zoom;
            halfWidth = PACK_WIDTH / 2 * (1 + BELLY_WIDTH * this.inflation) * packScale;
            halfHeight = packHalfHeight * (1 + STRETCH * this.inflation) * packScale;
        }

        const fromCenterX = (this.mouse.x - centerX) / halfWidth;
        const fromCenterY = (centerY - this.mouse.y) / halfHeight;

        return { centerX, centerY, halfWidth, halfHeight, fromCenterX, fromCenterY };
    }

    private get pointerOnPack() {
        const { fromCenterX, fromCenterY } = this.pointerArea;

        return this.mouse.over && !!this.meshes?.body.visible && Math.abs(fromCenterX) <= 1 && Math.abs(fromCenterY) <= 1;
    }

    private updatePointer(now: number, dt: number) {
        const frames = Math.min(dt / (1000 / 60), 2);
        const { centerX, centerY, halfWidth, halfHeight, fromCenterX, fromCenterY } = this.pointerArea;

        this.hovering = this.canHover && !this.dragging && !this.pinch && this.pointerOnPack;

        if (this.hovering) {
            this.lastHoverAt = now;

            this.tiltX.target = degToRad(TILT_MAX) * fromCenterY;
            this.tiltY.target = -degToRad(TILT_MAX) * fromCenterX;

            this.shineOpacity.target = SHINE_OPACITY;
            this.shineX.target = this.mouse.x;
            this.shineY.target = this.mouse.y;

            // a shine that isn't showing yet starts under the pointer, instead of sliding over from where it last was
            if (this.shineOpacity.value < 0.01) {
                setSpring(this.shineX, this.mouse.x);
                setSpring(this.shineY, this.mouse.y);
            }

            this.shine.uShineRadius.value = Math.hypot(Math.abs(this.mouse.x - centerX) + halfWidth, Math.abs(this.mouse.y - centerY) + halfHeight) * this.pixelRatio;
        } else if (this.dragging || !this.canHover || now - this.lastHoverAt > LEAVE_DELAY) {
            this.tiltX.target = 0;
            this.tiltY.target = 0;
            this.shineOpacity.target = 0;
        }

        const settings = !this.dragging && this.canHover && now - this.lastHoverAt > LEAVE_DELAY ? SPRING_LEAVE : SPRING_HOVER;

        let moving = false;

        for (const spring of [this.tiltX, this.tiltY, this.shineOpacity]) moving = stepSpring(spring, settings, frames) || moving;
        for (const spring of [this.shineX, this.shineY]) moving = stepSpring(spring, SPRING_HOVER, frames) || moving;

        if (this.options.mode === "pointer" && !this.dragging) {
            moving = stepSpring(this.yaw, SPRING_SPIN, frames) || moving;
            moving = stepSpring(this.pitch, SPRING_SPIN, frames) || moving;
        }

        this.root.rotation.x = this.pitch.value + this.tiltX.value;
        this.root.rotation.y = this.yaw.value + this.tiltY.value;

        // the shader's pixels start from the bottom left
        this.shine.uShinePosition.value.set(this.shineX.value, this.mount.clientHeight - this.shineY.value).multiplyScalar(this.pixelRatio);
        this.shine.uShineOpacity.value = Math.max(this.shineOpacity.value, 0);

        this.canvas.style.cursor = this.options.mode !== "pointer" || this.animation ? "" : this.dragging ? "grabbing" : this.hovering ? "pointer" : "grab";

        return moving;
    }

    update = (now: number, dt: number) => {
        if (!this.meshes || !this.loaded) return false;

        this.runCues(now);

        if (this.animation?.kind === "tear") this.updateTear(this.animation, now, dt);
        else if (this.animation?.kind === "grow") this.updateGrow(this.animation, now, dt);
        else if (this.animation?.kind === "mythical") this.updateMythical(this.animation, now, dt);
        else if (this.animation?.kind === "iridescent") this.updateIridescent(this.animation, now);
        else if (this.options.debug && this.canDrag && (this.keys.e || this.keys.f)) this.setInflation(clamp01(this.inflation + (this.keys.e ? dt : -dt) / 1500));

        this.updateFlights(dt);

        const moving = this.updatePointer(now, dt);
        const shouldDraw = this.needsDraw || moving || this.animating;

        this.needsDraw = false;

        return shouldDraw;
    };

    dispose() {
        this.disposed = true;

        removePack(this);

        this.resizeObserver.disconnect();
        this.intersectionObserver.disconnect();
        window.removeEventListener("resize", this.resize);

        this.mount.removeEventListener("pointerdown", this.onPointerDown);
        this.mount.removeEventListener("wheel", this.onWheel);
        window.removeEventListener("pointermove", this.onPointerMove);
        window.removeEventListener("pointerup", this.onPointerUp);
        window.removeEventListener("pointercancel", this.onPointerUp);
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("keyup", this.onKeyUp);
        document.documentElement.removeEventListener("mouseleave", this.onMouseLeave);

        if (this.meshes) {
            this.releaseGeometry(this.meshes.body, this.meshes.model.body.geometry);
            this.releaseGeometry(this.meshes.topSeel, this.meshes.model.topSeel.geometry);
        }

        this.mythicalScene?.dispose();
        this.iridescentScene?.dispose();
        this.options.sounds?.stop(ANIMATION_SOUNDS);

        this.baseMaterial.dispose();
        this.seelMaterial.dispose();
        this.topSeelMaterial.dispose();

        if (!this.loading) return;

        releaseTexture(this.options.texture, this.options.textureWidth);
        releaseTexture(this.options.seelTexture);
    }
}
