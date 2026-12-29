import { getWidth, getHeight, camera } from "@brender/index";

export const isOnScreen = (x: number, y: number, w: number, h: number) => (
    x + w >= camera.x &&
    x <= camera.x + getWidth() / camera.scale &&
    y + h >= camera.y &&
    y <= camera.y + getHeight() / camera.scale
);
