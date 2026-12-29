// registered as a three.js shader chunk by packMythical, so shaders pull it in with #include <mythical_tint>

uniform vec3 uColor;
uniform float uRainbow;
uniform float uTime;

vec3 tint(float turn) {
    vec3 hue = clamp(abs(mod((uTime * 0.0002 + turn) * 2.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);

    return mix(uColor, hue, uRainbow);
}
