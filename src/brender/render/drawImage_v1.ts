import { getLayerCtx, camera, isOnScreen, DrawImageProps } from "@brender/index";
import { ASSETS } from "@constants/index";

let shineVideo: HTMLVideoElement | null = null;
let shineUsedThisFrame = false;
let shineCanvas: HTMLCanvasElement | null = null;

const getShineVideo = () => {
    shineUsedThisFrame = true;

    if (!shineVideo) {
        shineVideo = document.createElement("video");
        shineVideo.src = ASSETS.VIDEO.SHINE;
        shineVideo.muted = true;
        shineVideo.loop = true;
    }

    if (shineVideo.paused) shineVideo.play().catch(() => { });

    return shineVideo;
};

const fitToHeight = (image: DrawImageProps): DrawImageProps => {
    const source = image.image as HTMLImageElement | HTMLVideoElement;
    const naturalWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const naturalHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    if (!naturalWidth || !naturalHeight) return image;

    const width = image.height * (naturalWidth / naturalHeight);

    return { ...image, x: image.x + (image.width - width) / 2, width };
};

export const endShineFrame = () => {
    if (!shineUsedThisFrame && shineVideo && !shineVideo.paused) shineVideo.pause();

    shineUsedThisFrame = false;
};

export const pauseShineVideo = () => {
    shineVideo?.pause();
    shineUsedThisFrame = false;
};

export const drawImage = (props: DrawImageProps) => {
    const image = props.allowOverflow ? fitToHeight(props) : props;
    const imageCtx = getLayerCtx(image.z);

    imageCtx.save();

    if (typeof image.useCamera === "undefined") image.useCamera = true;

    // rotation, rotation is in deg
    if (image.rotation) {
        imageCtx.translate(
            (image.x - camera.x) * camera.scale + image.width * camera.scale / 2,
            (image.y - camera.y) * camera.scale + image.height * camera.scale / 2
        );
        imageCtx.rotate(image.rotation * Math.PI / 180);
        imageCtx.translate(
            -(image.x - camera.x) * camera.scale - image.width * camera.scale / 2,
            -(image.y - camera.y) * camera.scale - image.height * camera.scale / 2
        );
    }

    if (image.blendMode) imageCtx.globalCompositeOperation = image.blendMode;
    if (image.opacity) imageCtx.globalAlpha = image.opacity;

    const shineVideo = image.shiny ? getShineVideo() : null;

    if (shineVideo && shineVideo.readyState >= 2) {
        const screenX = (image.x - camera.x) * camera.scale;
        const screenY = (image.y - camera.y) * camera.scale;
        const screenW = image.width * camera.scale;
        const screenH = image.height * camera.scale;

        const baseCtx = getLayerCtx(image.z);
        const shineLayerCtx = getLayerCtx(image.z + 1);

        if (!shineCanvas) shineCanvas = document.createElement("canvas");
        // setting the size also clears it and resets the context
        shineCanvas.width = Math.max(1, Math.ceil(screenW));
        shineCanvas.height = Math.max(1, Math.ceil(screenH));
        const shineCtx = shineCanvas.getContext("2d")!;

        shineCtx.globalAlpha = 0.5;
        shineCtx.globalCompositeOperation = "lighter";

        shineCtx.fillStyle = "rgba(255,255,255,1)";
        shineCtx.fillRect(0, 0, screenW, screenH);

        shineCtx.drawImage(shineVideo, 0, 0, screenW, screenH);

        shineCtx.globalCompositeOperation = "destination-in";
        shineCtx.drawImage(image.image, 0, 0, screenW, screenH);

        shineLayerCtx.drawImage(shineCanvas, screenX, screenY);

        baseCtx.save();

        baseCtx.shadowColor = "rgba(var(--white), 1)";
        baseCtx.shadowBlur = 10;
        baseCtx.shadowOffsetX = 0;
        baseCtx.shadowOffsetY = 0;
        baseCtx.drawImage(image.image, screenX, screenY, screenW, screenH);

        baseCtx.restore();
    }

    if (image.useCamera && isOnScreen(image.x, image.y, image.width, image.height)) {
        imageCtx.drawImage(
            image.image,
            (image.x - camera.x) * camera.scale,
            (image.y - camera.y) * camera.scale,
            image.width * camera.scale,
            image.height * camera.scale
        );

    } else if (!image.useCamera) {
        imageCtx.drawImage(
            image.image,
            image.x,
            image.y,
            image.width,
            image.height
        );
    }

    if (image.tint) {
        imageCtx.fillStyle = image.tint;

        imageCtx.globalAlpha = image.tintIntensity ?? 0.5;
        imageCtx.globalCompositeOperation = "source-atop";

        imageCtx.fillRect(
            image.x - camera.x,
            image.y - camera.y,
            image.width,
            image.height
        );
    }

    imageCtx.restore();
};
