import { canvas, ctx, layerCanvases, camera, objects, entities, deletionQueue, width, height, _updateSize } from "@brender/index";
import { lerp } from "@functions/core/mathematics";
import { endShineFrame, pauseShineVideo } from "@brender/render/drawImage";

import { objectLoop } from "./objectLoop";
import { entityLoop } from "./entityLoop";

export let animationFrameId: number | null = null;
export let lastTime: number = 0;
export let frameRate: number = 0;
export const targetFrameRate = 60;

const MAX_FRAME_TIME = 100;

export const start = () => {
    window.addEventListener("resize", handleResize);
    handleResize();

    lastTime = performance.now();
    animationFrameId = requestAnimationFrame(frame);
};

export const stop = () => {
    window.removeEventListener("resize", handleResize);
    pauseShineVideo();
    if (!animationFrameId) return;

    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
};

const handleResize = () => _updateSize();

export const usedLayers = new Set<number>();
let drewLastFrame = false;

const clearLayerCanvases = () => {
    for (const layer of usedLayers) layerCanvases[layer]?.getContext("2d")!.clearRect(0, 0, width, height);

    usedLayers.clear();
};

let previousLength = 0;
let sortedLayers: number[] = [];

const updateSortedLayers = () => {
    const currentLength = Object.keys(layerCanvases).length;

    if (currentLength !== previousLength) {
        sortedLayers = Object.keys(layerCanvases)
            .map(Number)
            .sort((a, b) => a - b);
        previousLength = currentLength;
    }
};

const clearDeletionQueue = () => {
    for (const object of deletionQueue) {
        const index = objects.indexOf(object);
        if (index !== -1) objects.splice(index, 1);

        const deletionIndex = deletionQueue.indexOf(object);
        if (deletionIndex !== -1) deletionQueue.splice(deletionIndex, 1);
    }
};

export const frame = (time: number) => {
    clearDeletionQueue();

    const elapsed = Math.min(Math.max(time - lastTime, 0), MAX_FRAME_TIME);
    const deltaTime = elapsed / 1000 * targetFrameRate;

    if (elapsed > 0) frameRate = Math.round(1000 / elapsed);
    lastTime = time;

    if (camera.scale !== camera.targetScale) camera.scale = lerp(camera.scale, camera.targetScale ?? 1, 1 - Math.pow(1 - 0.2, deltaTime));

    for (const object of objects) objectLoop(object, deltaTime);
    for (const entity of entities) entityLoop(entity, deltaTime);

    if (drewLastFrame || usedLayers.size) ctx.clearRect(0, 0, canvas.width, canvas.height);
    drewLastFrame = usedLayers.size > 0;

    updateSortedLayers();

    for (const layer of sortedLayers) {
        if (!usedLayers.has(layer)) continue;

        const layerCanvas = layerCanvases[layer];
        if (!layerCanvas) continue;

        ctx.drawImage(layerCanvas, 0, 0);
    }

    clearLayerCanvases();

    endShineFrame();

    animationFrameId = requestAnimationFrame(frame);
};
