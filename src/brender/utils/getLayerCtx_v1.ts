import { layerCanvases, sizeLayer, usedLayers } from "@brender/index";

export const getLayerCtx = (z: number): OffscreenCanvasRenderingContext2D => {
    if (!layerCanvases[z]) {
        layerCanvases[z] = new OffscreenCanvas(1, 1);
        sizeLayer(layerCanvases[z]);
    }

    usedLayers.add(z);

    return layerCanvases[z].getContext("2d")!;
};
