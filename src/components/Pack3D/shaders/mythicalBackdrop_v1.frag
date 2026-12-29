#include <mythical_tint>
uniform vec2 uSize;
uniform float uRays;
uniform float uTunnel;
uniform float uPulse;
uniform float uBrightness;

varying vec2 vUv;

void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float r = length(p) / (0.5 * min(uSize.x, uSize.y));
    float a = atan(p.y, p.x);
    vec3 color = tint(a / 6.2832);

    vec3 background = mix(color * 0.28, mix(color, vec3(1.0), 0.2), exp(-r * 1.4));

    float band = fract(log(r + 0.08) * 1.6 - uTime * 0.0005);
    background += color * 0.12 * smoothstep(0.0, 0.5, band) * (1.0 - smoothstep(0.5, 1.0, band));

    float rays = pow(max(sin(a * 7.0 + sin(a * 3.0 + uTime * 0.0003) * 2.0), 0.0), 40.0)
        + 0.5 * pow(max(sin(a * 13.0 - uTime * 0.0004 + 1.7), 0.0), 60.0);
    vec3 streaks = mix(color, vec3(1.0), 0.6) * rays * smoothstep(0.05, 0.5, r) * 0.35;

    background += mix(color, vec3(1.0), 0.7) * exp(-r * r * 6.0) * 0.5;

    float pulses = 0.0;

    for (int i = 0; i < 3; i++) {
        float at = fract(uTime / 1400.0 + float(i) / 3.0) * 1.6;
        pulses += exp(-pow((r - at) / 0.05, 2.0)) * (1.0 - at / 1.6);
    }

    background += mix(color, vec3(1.0), 0.4) * pulses * uPulse;

    gl_FragColor = vec4((background * uTunnel + streaks * uRays) * uBrightness, 1.0);
}
