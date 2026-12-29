import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { clamp01, lerp } from "@functions/core/mathematics";
import { createCanvas, createSRGBTexture, disposeMesh, loadOnce, once } from "./packAssets";
import {
    IRIDESCENT_APPROACH_FROM, IRIDESCENT_APPROACH_HEIGHT, IRIDESCENT_APPROACH_TILT, IRIDESCENT_APPROACH_TO, IRIDESCENT_AVATAR_SHADOW, IRIDESCENT_AVATAR_SIZE, IRIDESCENT_AVATAR_Z, IRIDESCENT_BEHIND, IRIDESCENT_BEHIND_AVATAR_SIZE, IRIDESCENT_BEHIND_CUT, IRIDESCENT_BEHIND_LIGHT,
    IRIDESCENT_BLACK, IRIDESCENT_CAMERA_FOV, IRIDESCENT_CAMERA_LIGHT, IRIDESCENT_DISTORTION, IRIDESCENT_FADE_IN,
    IRIDESCENT_FLOOR_TILE, IRIDESCENT_FOG, IRIDESCENT_GRAIN, IRIDESCENT_INK, IRIDESCENT_MODEL_PATH, IRIDESCENT_MONITOR_LIGHT, IRIDESCENT_MONITOR_VIDEO, IRIDESCENT_NAME_GAP, IRIDESCENT_NAME_GLOW,
    IRIDESCENT_NAME_MAX_HEIGHT, IRIDESCENT_NAME_WIDTH, IRIDESCENT_POV, IRIDESCENT_RESOLUTION,
    IRIDESCENT_SCREEN_CUT, IRIDESCENT_SCREEN_BRIGHTNESS, IRIDESCENT_SCREEN_HALO, IRIDESCENT_SCREEN_LIGHT, IRIDESCENT_SCREEN_LIGHT_MIN, IRIDESCENT_TOON_STEP, IRIDESCENT_VIDEO_LEAD, IRIDESCENT_VIGNETTE,
    IRIDESCENT_ZOOM, IRIDESCENT_ZOOM_AT
} from "./packConstants";
import lensFragment from "./shaders/iridescentLens.frag?raw";
import lensVertex from "./shaders/iridescentLens.vert?raw";
import toonFragment from "./shaders/iridescentToon.glsl?raw";

const { smoothstep } = THREE.MathUtils;

const NAME_FONT_SIZE = 96;
const AVATAR_WIDTH = 900;
const AVATAR_HEIGHT = 1035;
const AVATAR_ASPECT = AVATAR_WIDTH / AVATAR_HEIGHT;
const SCREEN_SAMPLE_EVERY = 100;
const VIDEO_LOAD_ERROR = "Failed to load the video on the iridescent monitor:";
const VIDEO_PLAY_ERROR = "Failed to play the video on the iridescent monitor:";
const MODEL_LOAD_ERROR = "Failed to load the iridescent room:";
const AVATAR_LOAD_ERROR = "Failed to load the avatar for the iridescent room:";

function toon(material: THREE.MeshStandardMaterial) {
    material.defines = {
        ...material.defines,
        TOON_STEP: IRIDESCENT_TOON_STEP.toFixed(4)
    };
    material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `${toonFragment}\n#include <opaque_fragment>`);
    };

    return material;
}

const loadModel = loadOnce(() => new GLTFLoader().loadAsync(encodeURI(IRIDESCENT_MODEL_PATH)).then(({ scene }) => {
    scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;

        const material = mesh.material as THREE.MeshStandardMaterial;

        // the scuffs and bumps would break up the flat steps of light
        material.normalMap = material.roughnessMap = material.metalnessMap = null;
        material.metalness = 0;
        material.roughness = 0.5;
        toon(material);
    });

    return scene;
}));
const initAreaLights = once(() => RectAreaLightUniformsLib.init());

const getFloorTexture = once(() => {
    const size = 512;
    const half = size / 2;
    const { canvas, context } = createCanvas(size, size);

    context.fillStyle = "#8a8a8a";
    context.fillRect(0, 0, size, size);
    context.fillStyle = "#151515";
    context.fillRect(0, 0, half, half);
    context.fillRect(half, half, half, half);

    context.strokeStyle = "#000000";
    context.lineWidth = 8;
    context.strokeRect(0, 0, half, half);
    context.strokeRect(half, half, half, half);

    const texture = createSRGBTexture(canvas);

    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8; // it's looked at from right down by the floor, without this the far tiles turn to mush

    return texture;
});

const getHaloTexture = once(() => {
    const { canvas, context } = createCanvas(128, 128);
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);

    for (const [from, to, alpha] of [[0, 0.5, 0.35], [0.5, 0.72, 0.18], [0.72, 0.95, 0.07], [0.95, 1, 0]]) {
        gradient.addColorStop(from, `rgba(255, 255, 255, ${alpha})`);
        gradient.addColorStop(to, `rgba(255, 255, 255, ${alpha})`);
    }

    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
});

function drawName(text: string) {
    const font = `${NAME_FONT_SIZE}px "Puffet", sans-serif`;
    const { canvas, context } = createCanvas(1, 1);
    const outline = NAME_FONT_SIZE * 0.14;

    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width + outline * 2);
    canvas.height = Math.ceil(NAME_FONT_SIZE * 1.4 + outline * 2);

    // resizing a canvas resets it
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = outline;
    context.strokeStyle = "rgba(0, 0, 0, 0.7)";
    context.strokeText(text, canvas.width / 2, canvas.height / 2);
    context.fillStyle = "#ffffff";
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    return canvas;
}

function cropAvatar(image: HTMLImageElement) {
    const { canvas, context } = createCanvas(AVATAR_WIDTH, AVATAR_HEIGHT);
    const height = image.height * canvas.width / image.width;

    context.drawImage(image, 0, (canvas.height - height) / 2, canvas.width, height);

    return canvas;
}

// nothing in the room casts shadows, so this darkens the floor behind the avatar where the screen's light wouldn't reach
const SHADOW_WIDTH = 2.2;
const SHADOW_LENGTH = 3;
const SHADOW_FRONT = 0.5;

function createAvatarShadow() {
    const { canvas, context } = createCanvas(256, 512);
    const near = IRIDESCENT_BEHIND_AVATAR_SIZE * AVATAR_ASPECT / SHADOW_WIDTH / 2;
    const far = Math.min(near * 3.2, 0.5);
    const darkest = `rgba(0, 0, 0, ${IRIDESCENT_AVATAR_SHADOW})`;

    const avatar = canvas.height * SHADOW_FRONT / (SHADOW_FRONT + SHADOW_LENGTH);
    const front = context.createLinearGradient(0, 0, 0, avatar);

    front.addColorStop(0, "rgba(0, 0, 0, 0)");
    front.addColorStop(0.5, darkest);
    context.fillStyle = front;
    context.fillRect((0.5 - near) * canvas.width, 0, near * 2 * canvas.width, avatar);

    const behind = context.createLinearGradient(0, avatar, 0, canvas.height);

    behind.addColorStop(0, darkest);
    behind.addColorStop(1, `rgba(0, 0, 0, ${IRIDESCENT_AVATAR_SHADOW * 0.85})`);
    context.fillStyle = behind;
    context.beginPath();
    context.moveTo((0.5 - near) * canvas.width, avatar);
    context.lineTo((0.5 + near) * canvas.width, avatar);
    context.lineTo((0.5 + far) * canvas.width, canvas.height);
    context.lineTo((0.5 - far) * canvas.width, canvas.height);
    context.fill();

    const texture = new THREE.CanvasTexture(canvas);

    // seen this flat, smaller copies of it would get picked and smear it out into the clear around it
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;

    const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(SHADOW_WIDTH, SHADOW_FRONT + SHADOW_LENGTH),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    );

    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.001, IRIDESCENT_AVATAR_Z + (SHADOW_LENGTH - SHADOW_FRONT) / 2);

    return shadow;
}

export default class PackIridescent {
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    private world = new THREE.Scene();
    private worldCamera = new THREE.PerspectiveCamera(IRIDESCENT_CAMERA_FOV, 1, 0.01, 100);
    private target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
    private lensMaterial = new THREE.ShaderMaterial({
        vertexShader: lensVertex,
        fragmentShader: lensFragment,
        uniforms: {
            uScene: { value: this.target.texture },
            uDepth: { value: this.target.depthTexture },
            uInverseDepth: { value: new THREE.Vector2(1 / this.worldCamera.near, 1 / this.worldCamera.far) },
            uInk: { value: IRIDESCENT_INK },
            uSize: { value: new THREE.Vector2(1, 1) },
            uTime: { value: 0 },
            uDistortion: { value: IRIDESCENT_DISTORTION },
            uVignette: { value: IRIDESCENT_VIGNETTE },
            uGrain: { value: IRIDESCENT_GRAIN }
        },
        depthTest: false,
        depthWrite: false
    });

    private room = new THREE.Group();
    private cameraLight = new THREE.PointLight(0xdfe6ff, IRIDESCENT_CAMERA_LIGHT, 2.5, 2);
    private avatarShadow = createAvatarShadow();
    private monitorLight = new THREE.PointLight(0xdfe6ff, IRIDESCENT_MONITOR_LIGHT, 3.5, 2);

    private floor: THREE.Mesh;

    private screen = new THREE.Group();
    private screenTexture: THREE.VideoTexture;
    private screenMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
    private screenLight = new THREE.RectAreaLight(0xffffff, 0, 0.25, 0.2);
    private haloMaterial = new THREE.MeshBasicMaterial({ map: getHaloTexture(), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    private screenColor = new THREE.Color(1, 1, 1);
    private screenLevel = 0;
    private screenSampler = document.createElement("canvas");
    private lastSampleAt = -Infinity;
    private picture: THREE.Mesh | null = null;
    private pictureArea = new THREE.Vector2();

    private video = document.createElement("video");
    private videoStarted = false;
    private videoFailed = false;
    private zoom = 0;
    private zoomTarget = new THREE.Vector3();

    private avatar = new THREE.Group();
    private avatarFront: THREE.Mesh | null = null;
    private name: THREE.Mesh | null = null;
    private nameHeight = 0;
    private player = "";

    private look = new THREE.Vector3();
    private disposed = false;

    constructor() {
        initAreaLights();

        const lens = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.lensMaterial);

        lens.frustumCulled = false;
        this.scene.add(lens);

        this.world.background = new THREE.Color(0x000000);
        this.world.fog = new THREE.FogExp2(0x000000, IRIDESCENT_FOG);

        const texture = getFloorTexture().clone();
        const size = 40;

        texture.repeat.setScalar(size / IRIDESCENT_FLOOR_TILE / 2);
        texture.needsUpdate = true;

        this.floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), toon(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.32 })));
        this.floor.rotation.x = -Math.PI / 2;

        this.cameraLight.position.set(0, 0.25, -0.3);
        this.worldCamera.add(this.cameraLight);

        this.monitorLight.position.set(0, 1.1, -1.1);

        this.screenSampler.width = this.screenSampler.height = 8;

        this.video.playsInline = true;
        this.video.preload = "auto";
        this.video.src = IRIDESCENT_MONITOR_VIDEO;
        this.video.addEventListener("error", () => {
            this.videoFailed = true;

            console.error(VIDEO_LOAD_ERROR, this.video.error);
        });
        this.screenTexture = new THREE.VideoTexture(this.video);
        this.screenTexture.colorSpace = THREE.SRGBColorSpace;
        this.screenMaterial.map = this.screenTexture;

        this.avatar.position.z = IRIDESCENT_AVATAR_Z;

        this.room.add(this.floor, this.avatarShadow, this.avatar, this.monitorLight);
        this.world.add(this.room, this.worldCamera);

        loadModel()
            .then((model) => this.placeModel(model))
            .catch((error) => console.error(MODEL_LOAD_ERROR, error));
    }

    private placeModel(source: THREE.Group) {
        if (this.disposed) return;

        const model = source.clone();
        const turned = new THREE.Group();

        model.rotation.y = -Math.PI / 2;
        turned.add(model);
        turned.updateMatrixWorld(true);

        let glass: THREE.Mesh | null = null;

        turned.traverse((object) => {
            const mesh = object as THREE.Mesh;

            if (mesh.isMesh && (mesh.material as THREE.Material).name === "Monitor_Glass") glass = mesh;
        });

        const box = new THREE.Box3().setFromObject(turned);
        const screen = glass ? new THREE.Box3().setFromObject(glass) : box;
        const center = screen.getCenter(new THREE.Vector3());
        const size = screen.getSize(new THREE.Vector3());

        turned.position.set(-center.x, -box.min.y, -center.z);
        this.room.add(turned);

        const width = size.x;
        const height = size.y;
        const picture = new THREE.Mesh(new THREE.PlaneGeometry(width, height), this.screenMaterial);
        this.picture = picture;
        this.pictureArea.set(width, height);
        this.screenLight.width = width;
        this.screenLight.height = height;
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(width * 2.75, height * 2.7), this.haloMaterial);

        picture.position.z = screen.max.z - center.z + 0.002;
        halo.position.z = picture.position.z + 0.004;
        this.screenLight.position.z = picture.position.z;
        this.screenLight.lookAt(0, 0, 1);

        this.screen.position.y = center.y - box.min.y;
        this.screen.add(picture, halo, this.screenLight);
        this.room.add(this.screen);
    }

    private shapePicture(fullScreen: boolean) {
        if (!this.picture) return;

        const aspect = this.video.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 16 / 9;

        if (fullScreen) this.picture.scale.set(this.pictureArea.y * aspect / this.pictureArea.x, 1, 1);
        else this.picture.scale.set(1, 1, 1);
    }

    restart() {
        this.video.pause();
        this.video.currentTime = 0;
        this.video.muted = false;
        this.videoStarted = false;
        this.zoom = 0;
    }

    private startVideo() {
        this.videoStarted = true;

        this.video.play().catch((error: DOMException) => {
            // pausing it again before it got going, nothing went wrong
            if (error.name === "AbortError") return;

            // a browser that won't play sound without a click on the page first still plays it, just without the sound
            if (error.name === "NotAllowedError" && !this.video.muted) {
                this.video.muted = true;
                this.video.play().catch(() => {
                    this.videoFailed = true;
                });

                return;
            }

            this.videoFailed = true;
            console.error(VIDEO_PLAY_ERROR, error);
        });
    }

    // closing in goes by this rather than the clock, so that it lands at the same point even if the video had to stop to load
    private get videoTime() {
        return this.videoStarted ? this.video.currentTime * 1000 : -Infinity;
    }

    private zoomProgress() {
        return clamp01((this.videoTime - IRIDESCENT_ZOOM_AT) / IRIDESCENT_ZOOM);
    }

    private fullScreenPosition(center: THREE.Vector3, target: THREE.Vector3) {
        const picture = this.picture!;
        const width = this.pictureArea.x * picture.scale.x;
        const height = this.pictureArea.y * picture.scale.y;
        const tan = Math.tan(THREE.MathUtils.degToRad(this.worldCamera.fov) / 2);
        const distance = Math.min(height, width / this.worldCamera.aspect) / (2 * tan);

        return target.copy(center).add({ x: 0, y: 0, z: distance });
    }

    private sampleScreen(elapsed: number) {
        if (elapsed - this.lastSampleAt < SCREEN_SAMPLE_EVERY || this.video.readyState < 2) return;

        this.lastSampleAt = elapsed;

        const { width, height } = this.screenSampler;
        const context = this.screenSampler.getContext("2d", { willReadFrequently: true })!;
        let data: Uint8ClampedArray;

        try {
            context.drawImage(this.video, 0, 0, width, height);
            data = context.getImageData(0, 0, width, height).data;
        } catch {
            // a video from somewhere that doesn't allow reading it, it just lights the room white
            this.screenColor.setRGB(1, 1, 1);
            this.screenLevel = 0.2;

            return;
        }

        const linear = new THREE.Color();
        const average = new THREE.Color(0, 0, 0);

        for (let i = 0; i < data.length; i += 4) {
            linear.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace);
            average.add(linear);
        }

        average.multiplyScalar(1 / (width * height));

        const brightest = Math.max(average.r, average.g, average.b, 0.0001);

        this.screenColor.copy(average).multiplyScalar(1 / brightest);
        this.screenLevel = 0.2126 * average.r + 0.7152 * average.g + 0.0722 * average.b;
    }

    setPlayer(avatar: string, name: string) {
        const key = JSON.stringify([avatar, name]);
        if (key === this.player) return;

        this.player = key;
        this.clearPlayer();

        new THREE.ImageLoader().loadAsync(avatar)
            .then((image) => {
                if (this.disposed || this.player !== key) return;

                this.buildAvatar(image);

                return name ? drawName(name) : undefined;
            })
            .then((canvas) => {
                if (!canvas || this.disposed || this.player !== key) return;

                this.buildName(canvas);
            })
            .catch((error) => console.error(AVATAR_LOAD_ERROR, error));
    }

    private buildAvatar(image: HTMLImageElement) {
        const cropped = cropAvatar(image);

        this.avatarFront = new THREE.Mesh(new THREE.PlaneGeometry(AVATAR_ASPECT, 1), toon(new THREE.MeshStandardMaterial({ map: createSRGBTexture(cropped), roughness: 1, alphaTest: 0.5, side: THREE.DoubleSide })));
        this.avatarFront.rotation.y = Math.PI;

        this.avatar.add(this.avatarFront);
    }

    private buildName(canvas: HTMLCanvasElement) {
        const texture = createSRGBTexture(canvas);

        const letters = canvas.height / NAME_FONT_SIZE;
        const height = Math.min(IRIDESCENT_AVATAR_SIZE * AVATAR_ASPECT * IRIDESCENT_NAME_WIDTH * canvas.height / canvas.width, IRIDESCENT_NAME_MAX_HEIGHT * letters);
        const material = toon(new THREE.MeshStandardMaterial({
            map: texture,
            emissive: 0xffffff,
            emissiveMap: texture,
            emissiveIntensity: IRIDESCENT_NAME_GLOW,
            roughness: 1,
            transparent: true,
            depthWrite: false
        }));

        this.name = new THREE.Mesh(new THREE.PlaneGeometry(height * canvas.width / canvas.height, height), material);
        this.nameHeight = height;

        this.avatar.add(this.name);
    }

    private clearPlayer() {
        for (const object of [this.avatarFront, this.name]) {
            if (!object) continue;

            this.avatar.remove(object);
            disposeMesh(object);
        }

        this.avatarFront = this.name = null;
    }

    private sizeAvatar(size: number) {
        this.avatarFront?.scale.setScalar(size);
        this.avatarFront?.position.setY(size / 2);
        this.name?.position.setY(size + IRIDESCENT_NAME_GAP + this.nameHeight / 2);
    }

    private placeCamera(elapsed: number) {
        const { worldCamera: camera, look } = this;

        if (elapsed < IRIDESCENT_BEHIND_CUT) {
            const progress = clamp01((elapsed - IRIDESCENT_BLACK) / (IRIDESCENT_BEHIND_CUT - IRIDESCENT_BLACK));

            camera.position.set(0, IRIDESCENT_APPROACH_HEIGHT, IRIDESCENT_APPROACH_FROM * Math.pow(IRIDESCENT_APPROACH_TO / IRIDESCENT_APPROACH_FROM, progress));
            look.set(0, IRIDESCENT_APPROACH_HEIGHT - IRIDESCENT_APPROACH_TILT, camera.position.z + 1);
        } else if (elapsed < IRIDESCENT_SCREEN_CUT) {
            camera.position.fromArray(IRIDESCENT_BEHIND);
            look.set(0, IRIDESCENT_AVATAR_SIZE * 0.6, 0);
        } else {
            camera.position.fromArray(IRIDESCENT_POV);
            look.copy(this.screen.position);

            if (this.zoom > 0 && this.picture) {
                const center = this.picture.getWorldPosition(this.zoomTarget);

                look.lerp(center, this.zoom);
                camera.position.lerp(this.fullScreenPosition(center, new THREE.Vector3()), this.zoom);
            }
        }

        camera.lookAt(look);
    }

    update(elapsed: number, width: number, height: number) {
        this.worldCamera.aspect = width / height;
        this.worldCamera.updateProjectionMatrix();

        const fade = smoothstep(elapsed, IRIDESCENT_BLACK, IRIDESCENT_BLACK + IRIDESCENT_FADE_IN);

        this.sampleScreen(elapsed);

        if (!this.videoStarted && elapsed >= IRIDESCENT_SCREEN_CUT - IRIDESCENT_VIDEO_LEAD) this.startVideo();

        this.zoom = this.zoomProgress();
        this.shapePicture(this.zoom >= 1);

        const clear = 1 - this.zoom;

        this.lensMaterial.uniforms.uDistortion.value = IRIDESCENT_DISTORTION * clear;
        this.lensMaterial.uniforms.uVignette.value = IRIDESCENT_VIGNETTE * clear;
        this.lensMaterial.uniforms.uGrain.value = IRIDESCENT_GRAIN * clear;
        this.lensMaterial.uniforms.uInk.value = IRIDESCENT_INK * clear;

        const level = lerp(IRIDESCENT_SCREEN_LIGHT_MIN, 1, this.screenLevel);

        this.screenMaterial.color.setScalar(lerp(IRIDESCENT_SCREEN_BRIGHTNESS, 1, this.zoom));
        this.screenLight.color.copy(this.screenColor);
        this.screenLight.intensity = IRIDESCENT_SCREEN_LIGHT * level;
        this.haloMaterial.color.copy(this.screenColor).multiplyScalar(IRIDESCENT_SCREEN_HALO * Math.sqrt(level) * clear);
        this.monitorLight.intensity = IRIDESCENT_MONITOR_LIGHT * fade;
        const behind = elapsed >= IRIDESCENT_BEHIND_CUT && elapsed < IRIDESCENT_SCREEN_CUT;

        this.cameraLight.intensity = (behind ? IRIDESCENT_BEHIND_LIGHT : IRIDESCENT_CAMERA_LIGHT) * fade;
        this.cameraLight.distance = behind ? 5 : 2.5;

        this.room.visible = elapsed >= IRIDESCENT_BLACK && !this.video.ended;

        this.sizeAvatar(elapsed < IRIDESCENT_BEHIND_CUT ? IRIDESCENT_AVATAR_SIZE : IRIDESCENT_BEHIND_AVATAR_SIZE);
        this.placeCamera(elapsed);
        this.worldCamera.updateMatrixWorld();

        if (this.name) this.name.quaternion.copy(this.worldCamera.quaternion);

        this.lensMaterial.uniforms.uTime.value = elapsed;

        const over = this.video.ended || (this.videoFailed && elapsed >= IRIDESCENT_SCREEN_CUT);

        return { showing: !over };
    }

    prerender(renderer: THREE.WebGLRenderer, width: number, height: number) {
        const resolution = this.zoom > 0 ? 1 : IRIDESCENT_RESOLUTION;

        this.target.setSize(Math.max(1, Math.round(width * resolution)), Math.max(1, Math.round(height * resolution)));
        this.lensMaterial.uniforms.uSize.value.set(width, height);

        renderer.setRenderTarget(this.target);
        renderer.render(this.world, this.worldCamera);
        renderer.setRenderTarget(null);
    }

    dispose() {
        this.disposed = true;
        this.clearPlayer();
        this.video.pause();
        this.video.removeAttribute("src");
        this.video.load();

        this.target.depthTexture?.dispose();
        this.target.dispose();
        this.lensMaterial.dispose();
        disposeMesh(this.floor);
        disposeMesh(this.avatarShadow);
        this.screenTexture.dispose();
        this.screenMaterial.dispose();
        this.haloMaterial.dispose();
    }
}
