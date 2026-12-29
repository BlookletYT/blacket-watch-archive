uniform vec2 uSize;
uniform float uRadius;
uniform float uOpacity;

varying vec2 vUv;

void main() {
    float r = length((vUv - 0.5) * uSize) / length(uSize * 0.5);
    float edge = uRadius * 1.5;

    gl_FragColor = vec4(1.0, 1.0, 1.0, uOpacity * (1.0 - smoothstep(edge - 0.5, edge, r)));
}
