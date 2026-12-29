import { handleKeyDown, handleKeyUp, handleMouseMove } from "@brender/index";

export let canvas: HTMLCanvasElement;
export let ctx: CanvasRenderingContext2D;

export const layerCanvases: Record<number, OffscreenCanvas> = {};

const MAX_CANVAS_PIXELS = 2560 * 1440;
const LOW_PERFORMANCE_HEIGHT = 720;

let lowPerformance = false;

export let width = 0;
export let height = 0;
export let pixelRatio = 1;

export function _setCanvas(c: HTMLCanvasElement) {
    canvas = c;
    ctx = c.getContext("2d")!;

    canvas.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("mousemove", handleMouseMove);
}

export function _updateSize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;

    const area = width * height;
    pixelRatio = Math.min(window.devicePixelRatio, 1, area ? Math.sqrt(MAX_CANVAS_PIXELS / area) : 1);
    if (lowPerformance) pixelRatio = Math.min(pixelRatio, LOW_PERFORMANCE_HEIGHT / window.innerHeight);

    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));

    for (const layer in layerCanvases) sizeLayer(layerCanvases[layer]);
}

export function _setLowPerformance(value: boolean) {
    if (value === lowPerformance) return;
    lowPerformance = value;

    if (canvas) _updateSize();
}

// resizing a canvas resets its context, so the scale goes back on every time
export function sizeLayer(layer: OffscreenCanvas) {
    layer.width = canvas.width;
    layer.height = canvas.height;

    layer.getContext("2d")!.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

export const getCanvas = () => canvas;

export const getWidth = () => width;
export const getHeight = () => height;

export * from "./frame";
