#include <mythical_tint>
uniform float uProgress;
uniform float uOpacity;

varying float vAlong;
varying float vAcross;
varying vec2 vPosition;

void main() {
    float drawn = uProgress >= 1.0 ? 1.0 : 1.0 - smoothstep(uProgress - 0.01, uProgress, vAlong);
    float d = abs(vAcross);
    float core = 1.0 - smoothstep(0.3, 0.4, d);
    float glow = exp(-d * d * 4.0) * (1.0 - smoothstep(0.7, 1.0, d)) * 0.8;
    float alpha = max(core, glow) * drawn * uOpacity;

    if (alpha <= 0.001) discard;

    vec3 glowColor = mix(tint(atan(vPosition.y, vPosition.x) / 6.2832), vec3(1.0), 0.5);

    gl_FragColor = vec4(mix(glowColor, vec3(1.0), core), alpha);
}
