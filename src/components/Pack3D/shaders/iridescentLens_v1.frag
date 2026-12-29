uniform sampler2D uScene;
uniform highp sampler2D uDepth;
uniform vec2 uInverseDepth;
uniform float uInk;
uniform vec2 uSize;
uniform float uTime;
uniform float uDistortion;
uniform float uVignette;
uniform float uGrain;

varying vec2 vUv;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float inverseDepth(ivec2 pixel) {
    return mix(uInverseDepth.x, uInverseDepth.y, texelFetch(uDepth, pixel, 0).r);
}

float inkAt(ivec2 pixel, float center, int width) {
    float left = inverseDepth(pixel - ivec2(width, 0));
    float right = inverseDepth(pixel + ivec2(width, 0));
    float below = inverseDepth(pixel - ivec2(0, width));
    float above = inverseDepth(pixel + ivec2(0, width));
    float bend = max(abs(left + right - center * 2.0), abs(below + above - center * 2.0));
    float nearest = max(center, max(max(left, right), max(below, above)));

    // the last part keeps the far end of the floor from drawing a horizon
    return smoothstep(0.0015, 0.003, bend / center) * smoothstep(0.06, 0.08, nearest);
}

float ink(vec2 uv, float width) {
    ivec2 size = textureSize(uDepth, 0);
    int thin = int(floor(width));
    ivec2 pixel = clamp(ivec2(floor(uv * vec2(size))), ivec2(thin + 1), size - 2 - thin);
    float center = inverseDepth(pixel);

    if (center < 0.3 && width > 1.0) return inkAt(pixel, center, 1); // anything far away is too small for thick lines

    return mix(thin > 0 ? inkAt(pixel, center, thin) : 0.0, inkAt(pixel, center, thin + 1), fract(width));
}

void main() {
    vec2 aspect = vec2(uSize.x / uSize.y, 1.0);
    vec2 centered = (vUv - 0.5) * aspect;
    float r2 = dot(centered, centered);
    vec2 bent = centered * (1.0 + uDistortion * r2) / (1.0 + uDistortion * 0.5);
    vec2 uv = bent / aspect + 0.5;

    vec3 color = texture2D(uScene, uv).rgb;

    if (uInk > 0.0) {
        float width = uInk * float(textureSize(uDepth, 0).y) / 720.0;
        vec2 pixel = 0.5 / uSize;
        float lines = ink(uv + pixel * vec2(1.0, 0.4), width) + ink(uv + pixel * vec2(-0.4, 1.0), width)
            + ink(uv + pixel * vec2(-1.0, -0.4), width) + ink(uv + pixel * vec2(0.4, -1.0), width);

        color *= 1.0 - lines * 0.25;
    }

    color *= 1.0 - uVignette * smoothstep(0.2, 1.1, length(centered));

    float grain = hash(floor(vUv * uSize) + fract(uTime * 0.001) * 100.0) - 0.5;
    color = max(color + grain * uGrain * (0.15 + color), 0.0);

    gl_FragColor = vec4(color, 1.0);

    #include <colorspace_fragment>
}
