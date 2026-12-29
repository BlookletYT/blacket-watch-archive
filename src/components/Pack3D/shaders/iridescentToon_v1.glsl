float toonLight = dot(totalDiffuse, vec3(0.2126, 0.7152, 0.0722)) / max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.001);
float toonStop = log2(max(toonLight, 0.00001)) / TOON_STEP;
float toonEdge = clamp(fwidth(toonStop), 0.001, 0.5);
float toonBand = min(exp2((floor(toonStop) + smoothstep(1.0 - toonEdge, 1.0, fract(toonStop)) + 0.5) * TOON_STEP), 1.0);

outgoingLight = totalDiffuse / max(toonLight, 0.0001) * toonBand + totalEmissiveRadiance;
