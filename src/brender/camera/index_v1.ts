import { getWidth, getHeight } from "@brender/canvas";
import { lerp as lerpFunction } from "@functions/core/mathematics";

import { BrenderCamera, BrenderEntity } from "..";

export const camera: BrenderCamera = {
    x: 0,
    y: 0,
    scale: 1 | 0,
    targetScale: 1 | 0,

    moveTo(x: number, y: number) {
        this.x = x | 0;
        this.y = y | 0;
    },

    moveBy(dx: number, dy: number) {
        this.x = (this.x + dx) | 0;
        this.y = (this.y + dy) | 0;
    },

    focusOn(entity: BrenderEntity, lerp = 1, deltaTime = 1) {
        const adjustedLerp = 1 - Math.pow(1 - Math.min(lerp, 1), deltaTime);

        this.x = lerpFunction(this.x, (entity.x - getWidth() / 2 / this.scale + (entity.width ?? entity?.image?.width ?? 0) / 2) | 0, adjustedLerp) | 0;
        this.y = lerpFunction(this.y, (entity.y - getHeight() / 2 / this.scale + (entity.height ?? entity?.image?.height ?? 0) / 2) | 0, adjustedLerp) | 0;
    },

    zoom(amount: number) {
        const oldScale = this.scale;

        this.targetScale = (this.targetScale + amount) | 0;
        this.targetScale = Math.max(0.1, this.targetScale) | 0;

        const centerX = (this.x + getWidth() / 2 / oldScale) | 0;
        const centerY = (this.y + getHeight() / 2 / oldScale) | 0;

        this.x = (centerX - getWidth() / 2 / this.targetScale) | 0;
        this.y = (centerY - getHeight() / 2 / this.targetScale) | 0;
    }
};
