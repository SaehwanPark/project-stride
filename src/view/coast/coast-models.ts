import * as THREE from 'three';

export type Point = readonly [number, number, number];
type Stamp = { transform: THREE.Matrix4; tint: number };
type Collection = Stamp[];

export const coastModels = () => {
  const walls: Collection = [],
    bars: Collection = [],
    spars: Collection = [];
  const still = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const add = (batch: Collection, at: Point, size: Point, tint: number, yaw = 0) => {
    const q = yaw ? new THREE.Quaternion().setFromAxisAngle(up, yaw) : still;
    batch.push({
      tint,
      transform: new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        q,
        new THREE.Vector3(...size),
      ),
    });
  };
  const span = (a: Point, b: Point, r: number, tint: number) => {
    const p = new THREE.Vector3(...a);
    const axis = new THREE.Vector3(...b).sub(p);
    const h = axis.length();
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis.normalize());
    bars.push({
      tint,
      transform: new THREE.Matrix4().compose(
        p.lerp(new THREE.Vector3(...b), 0.5),
        q,
        new THREE.Vector3(r, h + r * 0.32, r),
      ),
    });
  };
  const box = (p: Point, size: Point, color: number, yaw = 0) => add(walls, p, size, color, yaw);
  const turret = (p: Point, size: Point, color: number, yaw = 0) => add(spars, p, size, color, yaw);
  const install = (group: THREE.Group) => {
    const batch = (stamps: Collection, geometry: THREE.BufferGeometry) => {
      // Keep the far facade warm at the eaves and cool at street level even in sea reflections.
      const pos = geometry.getAttribute('position');
      const colors: number[] = [];
      const light = new THREE.Vector3(0.48, 0.68, -0.55).normalize();
      const normal = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const t = 0.77 + 0.44 * y;
        const dot = light.dot(normal.fromBufferAttribute(geometry.getAttribute('normal'), i));
        const c = t * (0.86 + 0.29 * dot + 0.12 * (dot > 0.4 ? 1 : 0.2));
        colors.push(c * 1.022, c, c * 0.9 + Math.max(0, 1 - c) * 0.233);
      }
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const material = new THREE.MeshBasicMaterial({ vertexColors: true });
      const mesh = new THREE.InstancedMesh(geometry, material, stamps.length);
      const color = new THREE.Color();
      stamps.forEach(({ transform, tint }, i) => {
        mesh.setColorAt(i, color.setHex(tint));
        mesh.setMatrixAt(i, transform);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    };
    if (walls.length) batch(walls, new THREE.BoxGeometry());
    if (spars.length) batch(spars, new THREE.CylinderGeometry(0.81, 1, 1, 12));
    if (bars.length) batch(bars, new THREE.CylinderGeometry(0.72, 1, 1, 6));
  };
  return { box, span, turret, install };
};
export type Props = ReturnType<typeof coastModels>;
