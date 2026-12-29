// browsers only allow around 16 webgl contexts on a page, and the oldest one just stops working past that, so each pack
// can't have its own. instead there is one hidden webgl canvas that draws every pack, one at a time, and each frame gets
// copied over to that pack's own normal 2d canvas. to the page, a pack is then just a canvas like any other: it sits in
// the layout, scrolls, clips and layers with whatever is around it

import * as THREE from "three";

export interface RenderablePack {
    scene: THREE.Scene;
    camera: THREE.Camera;
    canvas: HTMLCanvasElement;
    context: CanvasRenderingContext2D;
    visible: boolean;
    background: boolean;
    ready: boolean;
    drawn: boolean;
    onFirstDraw: () => void;
    update: (now: number, dt: number) => boolean;
    prerender?: (renderer: THREE.WebGLRenderer, width: number, height: number) => void;
}

const packs = new Set<RenderablePack>();

let renderer: THREE.WebGLRenderer | null = null;
let frame: number | null = null;
let last = 0;
let backgroundTimer: Worker | null = null;

function draw(pack: RenderablePack) {
    if (!renderer) return;

    const { width, height } = pack.canvas;
    if (!width || !height) return;

    const size = renderer.getSize(new THREE.Vector2());

    if (width > size.x || height > size.y) {
        size.set(Math.max(width, size.x), Math.max(height, size.y));
        renderer.setSize(size.x, size.y, false);
    }

    pack.prerender?.(renderer, width, height);

    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.render(pack.scene, pack.camera);

    pack.context.clearRect(0, 0, width, height);
    pack.context.drawImage(renderer.domElement, 0, size.y - height, width, height, 0, 0, width, height);
}

function step(now: number, onlyBackground: boolean) {
    const dt = Math.max(now - last, 0);
    last = now;

    let drewNew = false;

    for (const pack of packs) {
        if (onlyBackground && !pack.background) continue;
        if (!pack.visible) continue;

        const first = pack.ready && !pack.drawn;
        if (first && drewNew) continue;

        if (!pack.update(now, dt)) continue;

        draw(pack);

        if (first) {
            drewNew = true;
            pack.drawn = true;
            pack.onFirstDraw();
        }
    }
}

function tick(now: number) {
    frame = requestAnimationFrame(tick);

    step(now, false);
}

// requestAnimationFrame stops in a background tab, and timers on the page get throttled down to about once a second, so
// a pack with background on (auto open) would just freeze there. timers in a worker aren't throttled like that, so while
// the tab is hidden a worker keeps those packs, and only those, ticking along
function backgroundTick() {
    step(performance.now(), true);
}

function startBackgroundTimer() {
    if (backgroundTimer) return;

    try {
        const source = "setInterval(() => postMessage(0), 1000 / 60);";
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));

        backgroundTimer = new Worker(url);
        backgroundTimer.onmessage = backgroundTick;
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Failed to start the 3d pack background timer:", error);
    }
}

function stopBackgroundTimer() {
    backgroundTimer?.terminate();
    backgroundTimer = null;
}

export function updateBackground() {
    if (document.hidden && [...packs].some((pack) => pack.background)) startBackgroundTimer();
    else stopBackgroundTimer();
}

document.addEventListener("visibilitychange", updateBackground);

export function addPack(pack: RenderablePack) {
    if (!renderer) {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setClearColor(0x000000, 0);
        renderer.setScissorTest(true);
    }

    packs.add(pack);
    updateBackground();

    if (frame === null) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
    }
}

export async function compilePack(pack: RenderablePack) {
    await renderer?.compileAsync(pack.scene, pack.camera);
}

export function removePack(pack: RenderablePack) {
    packs.delete(pack);
    updateBackground();

    if (!packs.size && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
    }
}
