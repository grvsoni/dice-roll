import * as THREE from "three";

export const DIE_SIZE = 0.43;

const FACE_NORMALS: Record<number, THREE.Vector3> = {
  1: new THREE.Vector3(0, 1, 0),
  6: new THREE.Vector3(0, -1, 0),
  2: new THREE.Vector3(0, 0, 1),
  5: new THREE.Vector3(0, 0, -1),
  3: new THREE.Vector3(1, 0, 0),
  4: new THREE.Vector3(-1, 0, 0),
};

const PIP = "#1a120c";
export const FACE = "#f4efe6";

function pipPositions(value: number): Array<[number, number]> {
  const o = 0.105;
  const corners: Array<[number, number]> = [
    [-o, -o],
    [o, -o],
    [-o, o],
    [o, o],
  ];
  const midEdges: Array<[number, number]> = [
    [-o, 0],
    [o, 0],
  ];
  const center: [number, number] = [0, 0];
  if (value === 1) return [center];
  if (value === 2) return [corners[0], corners[3]];
  if (value === 3) return [corners[0], center, corners[3]];
  if (value === 4) return corners;
  if (value === 5) return [...corners, center];
  return [...corners, ...midEdges];
}

const FACE_AXES: Record<number, { normal: THREE.Vector3; up: THREE.Vector3 }> = {
  1: { normal: new THREE.Vector3(0, 1, 0), up: new THREE.Vector3(0, 0, -1) },
  6: { normal: new THREE.Vector3(0, -1, 0), up: new THREE.Vector3(0, 0, 1) },
  2: { normal: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0) },
  5: { normal: new THREE.Vector3(0, 0, -1), up: new THREE.Vector3(0, 1, 0) },
  3: { normal: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0) },
  4: { normal: new THREE.Vector3(-1, 0, 0), up: new THREE.Vector3(0, 1, 0) },
};

export function pipLayout(): Array<{ value: number; position: [number, number, number]; quaternion: [number, number, number, number] }> {
  const lift = DIE_SIZE / 2 + 0.003;
  const flat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
  return [1, 2, 3, 4, 5, 6].flatMap((value) => {
    const { normal, up } = FACE_AXES[value];
    const right = new THREE.Vector3().crossVectors(up, normal).normalize();
    const ontoFace = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal));
    const quaternion = ontoFace.multiply(flat);
    return pipPositions(value).map(([x, y]) => ({
      value,
      position: normal
        .clone()
        .multiplyScalar(lift)
        .add(right.clone().multiplyScalar(x))
        .add(up.clone().multiplyScalar(y))
        .toArray() as [number, number, number],
      quaternion: [quaternion.x, quaternion.y, quaternion.z, quaternion.w] as [number, number, number, number],
    }));
  });
}

export const pipMaterial = new THREE.MeshStandardMaterial({ color: PIP, roughness: 0.35 });

export function faceUpness(quaternion: THREE.Quaternion): number {
  const up = new THREE.Vector3(0, 1, 0);
  let best = -Infinity;
  for (const normal of Object.values(FACE_NORMALS)) {
    best = Math.max(best, normal.clone().applyQuaternion(quaternion).dot(up));
  }
  return best;
}

export function upFace(quaternion: THREE.Quaternion): number {
  const up = new THREE.Vector3(0, 1, 0);
  let best = 1;
  let bestDot = -Infinity;
  for (const [face, normal] of Object.entries(FACE_NORMALS)) {
    const world = normal.clone().applyQuaternion(quaternion);
    const dot = world.dot(up);
    if (dot > bestDot) {
      bestDot = dot;
      best = Number(face);
    }
  }
  return best;
}


