import * as THREE from "three";
import shineFragment from "./shaders/shine.glsl?raw";
import shineDeclarations from "./shaders/shinePars.glsl?raw";

export interface ShineUniforms {
    uShinePosition: { value: THREE.Vector2; }; // in pixels from the bottom left of the canvas
    uShineRadius: { value: number; }; // in pixels, the distance to the far corner of the pack
    uShineOpacity: { value: number; };
}

export function createShineUniforms(): ShineUniforms {
    return {
        uShinePosition: { value: new THREE.Vector2() },
        uShineRadius: { value: 1 },
        uShineOpacity: { value: 0 }
    };
}

export function addShine<T extends THREE.Material>(material: T, uniforms: ShineUniforms) {
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);

        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>\n${shineDeclarations}`)
            .replace("#include <dithering_fragment>", `#include <dithering_fragment>\n${shineFragment}`);
    };

    return material;
}
