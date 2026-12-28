import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';

// Both lenses see one pose. Shift the principal point instead of panning
// the long lens: the front-to-back axis stays horizontal across both lanes.
export function createCrossing() {
  const portrait = new THREE.PerspectiveCamera(26.25, 1, 0.15, 2000);
  const stations = new THREE.Vector4();
  const point = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const place = (camera: THREE.PerspectiveCamera, width: number, centre: number) =>
    camera.setViewOffset(width, 1, width * (0.5 - centre), 0, width, 1);

  return (camera: THREE.PerspectiveCamera, focus: RunnerSnapshot, rival: RunnerSnapshot) => {
    const width = camera.aspect;
    place(camera, width, 0.29);
    // Project the running stations at belt height. Hands, feet and head
    // position all move ahead of or behind this plane during a single step.
    point.copy(focus.worldPos);
    point.y += 0.94;
    point.project(camera);
    stations.x = 0.5 * point.x + 0.5;
    stations.y = 0.5 * point.y + 0.5;
    point.copy(rival.worldPos);
    point.y += 0.94;
    point.project(camera);
    stations.z = 0.5 * point.x + 0.5;
    stations.w = 0.5 * point.y + 0.5;
    // Do not suggest a verdict if a bend or a separated path makes the
    // projected direction disagree with the actual course coordinates.
    if (Math.sign(stations.z - stations.x) !== Math.sign(rival.s - focus.s)) stations.x = -1;

    forward.copy(focus.forward);
    right.copy(focus.right);
    point.copy(focus.worldPos).addScaledVector(forward, 0.24);
    point.y += 1.17;
    portrait.position.copy(point).addScaledVector(forward, 2.48).addScaledVector(right, -0.94);
    portrait.position.y += 0.08;
    portrait.lookAt(point);
    place(portrait, width, 0.797);
    portrait.updateMatrixWorld();
    return { portrait, stations };
  };
}

// Two halves of the same split line. Each end follows its own station,
// with no minimum separation or substitution of the current rank.
export const crossingShader = /* glsl */ `
  uniform vec4 uStations;
  uniform bool uPortrait;
  float border(vec2 uv) {
    return (uv.x - .604 - .064 * (uv.y - .5)) * uResolution.x;
  }
  vec3 splitLine(vec3 col, vec2 uv, float runner) {
    if (uStations.x < 0.) return col;
    vec2 a = uStations.xy * uResolution;
    vec2 b = uStations.zw * uResolution;
    vec2 p = uv * uResolution;
    float centre = (a.y + b.y) * .5;
    bool home = (p.y - centre) * (a.y - b.y) > 0.;
    vec2 station = home ? a : b;
    float x = abs(p.x - station.x);
    float y = abs(p.y - centre);
    vec3 ink = home ? vec3(.17, .91, 1.) : vec3(1., .65, .1);
    float fade = 1. - smoothstep(5., 40., y - abs(station.y - centre));
    fade *= 1. - smoothstep(.08, .108, abs(uStations.x - uStations.z));
    // Fill the tip farther down the same screen axis. At a tie both
    // remain open. The centre of each tip stays on the projected line.
    bool ahead = station.x > (home ? b.x : a.x);
    float edge = abs(y - 9.) + x * 1.18;
    float tab = 1. - smoothstep(7., 8.5, edge);
    float fill = ahead ? 1. : smoothstep(3.25, 5., edge);
    float rule = (1. - smoothstep(.65, 1.8, x)) * smoothstep(12., 15., y);
    float alpha = max(rule * (ahead ? .87 : .63), tab * fill);
    float key = 1. - smoothstep(8., 10., edge);
    vec3 shaded = mix(col, vec3(.012,.028,.058), key * .72);
    return mix(col, mix(shaded, ink, alpha), fade * (1. - runner));
  }
`;
