/** Coordinates use the 1024px face atlas, with the origin between the eyes. */
export const faceExpressionShader = /* glsl */ `
  uniform vec4 uExpression;

  vec3 animateFace(vec3 base, vec2 uv) {
    vec2 p = (uv - vec2(0.5)) * vec2(1024., -1024.);
    p.x = abs(p.x);
    float lid = uExpression.x;
    float effort = uExpression.y;
    float opening = uExpression.z;
    float smile = uExpression.w;
    vec3 ink = vec3(0.037, 0.013, 0.034);
    vec3 skin = vec3(1., 0.815, 0.708);

    float x = (p.x - 130.) / 76.;
    float eye = 1. - smoothstep(1., 1.16, abs(x));
    float brow = -85. - 13. * (1. - x*x) - effort * 84. * x;
    float line = 1. - smoothstep(3., 8., abs(p.y - brow));
    base = mix(base, ink, line * eye * 0.83);

    // Lower the upper lash over the iris. Both lids meet in a single curved line.
    float arc = sqrt(max(0., 1. - x*x));
    float seam = 28. + 11. * arc;
    float upper = mix(16. - 69. * arc, seam, lid) - effort * 27. * x;
    float lower = mix(22. + 82. * arc, seam, lid);
    float band = smoothstep(-76., -55., p.y) * (1. - smoothstep(101., 112., p.y));
    float closed = 1. - smoothstep(-3., 2., min(p.y - upper, lower - p.y));
    base = mix(base, skin, closed * band * eye * smoothstep(0., 0.08, lid));
    base = mix(base, ink, eye * (1. - smoothstep(4., 9., abs(p.y - upper))));

    float lipX = p.x / (34. + opening * 9.);
    float lipY = p.y - 196. - 12. * smile * (1. - lipX*lipX);
    float gap = 3. + 34. * opening;
    float edge = length(vec2(lipX, lipY / gap));
    vec3 tongue = mix(vec3(0.17, 0.025, 0.044), vec3(0.7, 0.12, 0.15),
      smoothstep(0.18, 0.6, lipY / gap));
    vec3 color = mix(tongue, vec3(0.46, 0.065, 0.105), smoothstep(0.74, 0.94, edge));
    return mix(base, color, 1. - smoothstep(0.87, 1.14, edge));
  }
`;
