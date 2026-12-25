import * as THREE from 'three';
import type { SurfaceTable, SurfaceType, WorldSnapshot } from '@shared/index';
import type { CompiledTrack, SplineSample } from '@sim/track-math';

const SURFACE_COLORS: SurfaceTable<number> = {
  asphalt: 0x363d49,
  dirt: 0x9b6b43,
  turf: 0x3f8a4b,
  shallow_water: 0x2c9ec9,
  stairs: 0xb99a74,
};

export interface BasicSceneHandle {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly backendName: string;
  render(snapshot: WorldSnapshot): void;
  setCameraAngle(angle: 'rear' | 'side' | 'front'): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const buildRibbonMesh = (
  samples: readonly SplineSample[],
  material: THREE.Material,
): THREE.Mesh => {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5;
    const lx = s.position.x - s.right.x * hw;
    const ly = s.position.y - s.right.y * hw;
    const lz = s.position.z - s.right.z * hw;
    const rx = s.position.x + s.right.x * hw;
    const ry = s.position.y + s.right.y * hw;
    const rz = s.position.z + s.right.z * hw;
    positions.push(lx, ly, lz, rx, ry, rz);

    tmpColor.setHex(SURFACE_COLORS[s.surface as SurfaceType]);
    colors.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);

    if (i < samples.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return new THREE.Mesh(geom, material);
};

export const createBasicScene = (
  canvas: HTMLCanvasElement,
  track: CompiledTrack,
): BasicSceneHandle => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bd2f5);
  scene.fog = new THREE.Fog(0x9bd2f5, 140, 620);

  const camera = new THREE.PerspectiveCamera(
    62,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.2,
    1200,
  );

  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x3b5336, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.55);
  sun.position.set(120, 180, -80);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshStandardMaterial({ color: 0x4b7752, roughness: 0.96 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4.5;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  scene.add(buildRibbonMesh(track.samples, roadMat));
  for (const b of track.branchList) {
    scene.add(buildRibbonMesh(b.samples, roadMat));
  }

  const runnerMeshes = new Map<string, THREE.Group>();
  const capsuleGeo = new THREE.CapsuleGeometry(0.32, 0.95, 6, 12);
  const headGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const scratchTarget = new THREE.Vector3();
  const scratchDesired = new THREE.Vector3();
  let cameraAngle: 'rear' | 'side' | 'front' = 'rear';

  const getOrCreateRunnerMesh = (id: string, colorHex: number): THREE.Group => {
    const existing = runnerMeshes.get(id);
    if (existing) return existing;
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
    const body = new THREE.Mesh(capsuleGeo, mat);
    body.position.y = 0.8;
    const head = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: 0xffe4cf }));
    head.position.y = 1.62;
    group.add(body, head);
    scene.add(group);
    runnerMeshes.set(id, group);
    return group;
  };

  return {
    renderer,
    scene,
    camera,
    backendName: 'webgl2',
    render(snapshot) {
      let player = snapshot.runners[0];
      for (const r of snapshot.runners) {
        if (r.isPlayer) player = r;
        const g = getOrCreateRunnerMesh(r.id, r.colorHex);
        g.position.set(r.worldPos.x, r.worldPos.y, r.worldPos.z);
        g.rotation.set(0, r.headingYaw as number, -(r.leanAngle as number));
      }
      if (player) {
        scratchTarget.set(player.worldPos.x, player.worldPos.y + 1.35, player.worldPos.z);
        const speed = player.speed as number;
        camera.fov = 60 + Math.min(20, speed * 0.72);
        camera.updateProjectionMatrix();
        if (cameraAngle === 'rear') {
          scratchDesired.set(
            player.worldPos.x - player.forward.x * 6.8,
            player.worldPos.y + 3.0,
            player.worldPos.z - player.forward.z * 6.8,
          );
        } else if (cameraAngle === 'side') {
          scratchDesired.set(
            player.worldPos.x + player.right.x * 5.2,
            player.worldPos.y + 1.5,
            player.worldPos.z + player.right.z * 5.2,
          );
        } else {
          scratchDesired.set(
            player.worldPos.x + player.forward.x * 5.5,
            player.worldPos.y + 1.9,
            player.worldPos.z + player.forward.z * 5.5,
          );
        }
        camera.position.copy(scratchDesired);
        camera.lookAt(scratchTarget);
      }
      renderer.render(scene, camera);
    },
    setCameraAngle(angle) {
      cameraAngle = angle;
    },
    resize(width, height) {
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    dispose() {
      capsuleGeo.dispose();
      headGeo.dispose();
      roadMat.dispose();
      renderer.dispose();
    },
  };
};
