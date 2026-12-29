// pasted in at the very end of a three.js material's fragment shader by packShine, so gl_FragColor already holds the
// final color of the pixel

if (uShineOpacity > 0.001) {
    float shineAt = distance(gl_FragCoord.xy, uShinePosition) / uShineRadius;
    float shineFade = smoothstep(0.2, 0.9, shineAt);

    float shineAlpha = shineAt < 0.2 ? mix(0.8, 0.65, smoothstep(0.1, 0.2, shineAt)) : mix(0.65, 0.5, shineFade);
    float shineLight = shineAt < 0.2 ? 1.0 : mix(0.65, 0.0, shineFade) / shineAlpha;

    vec3 shineBase = gl_FragColor.rgb;
    vec3 shineOverlay = mix(
        2.0 * shineBase * shineLight,
        1.0 - 2.0 * (1.0 - shineBase) * (1.0 - shineLight),
        step(0.5, shineBase)
    );

    gl_FragColor.rgb = mix(shineBase, shineOverlay, shineAlpha * uShineOpacity);
}
