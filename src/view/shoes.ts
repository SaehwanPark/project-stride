import * as THREE from 'three';
import type { ShoeId } from '@shared/index';
import { FOOT_SOLE_HEIGHT } from './gait-solver';

const models = {
  aero_carbon: {
    upper: 0xf5f7ff,
    sole: 0x162248,
    accent: 0xff375a,
    width: 0.97,
    tread: 3,
    heel: 0.019,
  },
  trail_spike: {
    upper: 0xf2551e,
    sole: 0x2a1d37,
    accent: 0xffdf67,
    width: 1.14,
    tread: 7,
    heel: 0.025,
  },
  hydro_runner: {
    upper: 0x135ca2,
    sole: 0x75efff,
    accent: 0x29ede1,
    width: 1.06,
    tread: 5,
    heel: 0.016,
  },
  tempo_hybrid: {
    upper: 0xedfe4d,
    sole: 0x462884,
    accent: 0xffffff,
    width: 1,
    tread: 4,
    heel: 0.022,
  },
};

export const isRaceShoe = (name: string): name is ShoeId => Object.hasOwn(models, name);

export const shoeModels = Object.keys(models).filter(isRaceShoe);

type Profile = (typeof models)[keyof typeof models];

const pairHalf = (upperGeometry: THREE.BufferGeometry, model: Profile) => {
  const root = new THREE.Group();
  const upper = new THREE.MeshStandardMaterial({ color: model.upper, roughness: 0.72 });
  const rubber = new THREE.MeshStandardMaterial({ color: model.sole, roughness: 0.84 });
  const trim = new THREE.MeshStandardMaterial({ color: model.accent, roughness: 0.36 });
  const mesh = new THREE.Mesh(upperGeometry, upper);
  mesh.position.y = 0.008;
  mesh.castShadow = true;
  root.add(mesh);

  const patch = (
    material: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    panel.position.set(x, y, z);
    root.add(panel);
    return panel;
  };
  const y = -FOOT_SOLE_HEIGHT;
  // The last lug is the rigid forefoot contact patch, shared by every model.
  for (let i = 0; i < model.tread; i++) {
    const z = -0.037 + (i * 0.177) / (model.tread - 1);
    patch(rubber, z > 0.12 ? 0.071 : 0.088, 0.009, 0.022, 0, y + 0.0045, z);
  }
  const foam = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.127, 6, 16), trim);
  foam.rotation.x = Math.PI / 2;
  foam.scale.z = 0.245;
  foam.position.set(0, y + 0.019, 0.054);
  root.add(foam);
  patch(rubber, 0.086, model.heel, 0.071, 0, y + 0.009 + model.heel / 2, -0.017);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      patch(trim, 0.007, 0.037, 0.012, side * 0.048, -0.002, 0.026 + i * 0.023).rotation.x = 0.48;
    patch(rubber, 0.008, 0.018, 0.04, side * 0.039, 0.014, -0.027).rotation.x = 0.16;
  }
  for (let i = 0; i < 4; i++)
    patch(trim, 0.052, 0.005, 0.005, 0, 0.058 - i * 0.006, 0.012 + i * 0.016).rotation.y =
      i % 2 ? 0.13 : -0.13;
  root.scale.x = model.width;
  return root;
};

export const shoeRack = (foot: THREE.Group, geometry: THREE.BufferGeometry) => {
  const pairs = Object.entries(models).map(([id, model]) => {
    const item = pairHalf(geometry, model);
    item.name = id;
    foot.add(item);
    return item;
  });
  let selected = '';
  return (id: ShoeId) => {
    if (id === selected) return;
    selected = id;
    for (const item of pairs) item.visible = item.name === id;
  };
};
