import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Physics, type RapierRigidBody, RigidBody } from "@react-three/rapier";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { DIE_SIZE, FACE, faceUpness, pipLayout, pipMaterial, upFace } from "./die";

type DieProps = {
  index: number;
  onSettled: (index: number, face: number, height: number) => void;
};

function Die({ index, onSettled }: DieProps) {
  const body = useRef<RapierRigidBody>(null);
  const settled = useRef(false);
  const restStarted = useRef(0);
  const thrownAt = useRef(0);
  const pips = useMemo(() => pipLayout(), []);

  const spawn = useMemo(() => {
    const column = index % 5;
    const row = Math.floor(index / 5);
    return {
      position: [
        -0.9 + column * 0.45 + (Math.random() - 0.5) * 0.2,
        1.1 + Math.random() * 2.2,
        -0.35 + row * 0.45 + (Math.random() - 0.5) * 0.2,
      ] as [number, number, number],
      impulse: [
        (Math.random() - 0.5) * 0.35,
        0.15 + Math.random() * 0.35,
        (Math.random() - 0.5) * 0.35,
      ] as [number, number, number],
      torque: [
        (Math.random() - 0.5) * 0.18,
        (Math.random() - 0.5) * 0.18,
        (Math.random() - 0.5) * 0.18,
      ] as [number, number, number],
      spin: [
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16,
      ] as [number, number, number],
      rotation: [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI] as [
        number,
        number,
        number,
      ],
    };
  }, [index]);

  useEffect(() => {
    const api = body.current;
    if (!api) return;
    thrownAt.current = performance.now();
    api.applyImpulse({ x: spawn.impulse[0], y: spawn.impulse[1], z: spawn.impulse[2] }, true);
    api.applyTorqueImpulse(
      { x: spawn.torque[0], y: spawn.torque[1], z: spawn.torque[2] },
      true,
    );
  }, [spawn]);

  useFrame(() => {
    const api = body.current;
    if (!api || settled.current) return;
    const lin = api.linvel();
    const ang = api.angvel();
    const speed = Math.hypot(lin.x, lin.y, lin.z);
    const spinRate = Math.hypot(ang.x, ang.y, ang.z);
    const rotation = api.rotation();
    const current = new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
    const flat = speed < 0.05 && spinRate < 0.15 && faceUpness(current) > 0.9;
    const wedged = performance.now() - thrownAt.current > 6000 && speed < 0.08 && spinRate < 0.3;
    if (!flat && !wedged) {
      restStarted.current = 0;
      return;
    }
    if (restStarted.current === 0) restStarted.current = performance.now();
    if (performance.now() - restStarted.current < 1000) return;

    settled.current = true;
    onSettled(index, upFace(current), api.translation().y);
  });

  return (
    <RigidBody
      ref={body}
      colliders="cuboid"
      position={spawn.position}
      rotation={spawn.rotation}
      angularVelocity={spawn.spin}
      mass={0.25}
      restitution={0.04}
      friction={0.95}
      linearDamping={0.35}
      angularDamping={0.55}
      canSleep
    >
      <RoundedBox args={[DIE_SIZE, DIE_SIZE, DIE_SIZE]} radius={0.04} smoothness={4} castShadow>
        <meshStandardMaterial color={FACE} roughness={0.42} />
      </RoundedBox>
      {pips.map((pip, pipIndex) => (
        <mesh key={pipIndex} position={pip.position} quaternion={pip.quaternion} material={pipMaterial}>
          <cylinderGeometry args={[0.03, 0.03, 0.008, 20]} />
        </mesh>
      ))}
    </RigidBody>
  );
}

type SceneProps = {
  count: number;
  onSettled: (faces: number[], stacked: boolean) => void;
};

const PIT_HALF = { x: 1.55, z: 0.85 };

function visibleGroundHalf(camera: THREE.PerspectiveCamera, aspect: number) {
  const distance = camera.position.y;
  const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance;
  const visibleWidth = visibleHeight * aspect;
  return { x: visibleWidth / 2 - 0.18, z: visibleHeight / 2 - 0.18 };
}

export function DiceScene({ count, onSettled }: SceneProps) {
  const faces = useRef(new Map<number, { face: number; height: number }>());
  const { camera, size } = useThree();
  const pit = visibleGroundHalf(camera as THREE.PerspectiveCamera, size.width / size.height);
  PIT_HALF.x = pit.x;
  PIT_HALF.z = Math.min(pit.z, 1.15);

  useEffect(() => {
    faces.current = new Map();
  }, [count]);

  const markSettled = (index: number, face: number, height: number) => {
    faces.current.set(index, { face, height });
    if (faces.current.size !== count) return;
    const results = Array.from({ length: count }, (_, i) => faces.current.get(i) ?? { face: 1, height: 0 });
    const stacked = results.some((die) => die.height > DIE_SIZE * 0.9);
    onSettled(results.map((die) => die.face), stacked);
  };

  return (
    <Physics gravity={[0, -9.81, 0]}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 8, 3]} intensity={1.4} castShadow />
      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.15, 0]} friction={0.9} restitution={0.2}>
        <mesh receiveShadow>
          <boxGeometry args={[8, 0.3, 5]} />
          <meshStandardMaterial color="#2a211c" roughness={0.9} />
        </mesh>
      </RigidBody>
      <Wall position={[0, 0.7, -PIT_HALF.z]} size={[PIT_HALF.x * 2 + 0.3, 1.8, 0.12]} />
      <Wall position={[0, 0.7, PIT_HALF.z]} size={[PIT_HALF.x * 2 + 0.3, 1.8, 0.12]} />
      <Wall position={[-PIT_HALF.x, 0.7, 0]} size={[0.12, 1.8, PIT_HALF.z * 2 + 0.3]} />
      <Wall position={[PIT_HALF.x, 0.7, 0]} size={[0.12, 1.8, PIT_HALF.z * 2 + 0.3]} />
      {Array.from({ length: count }, (_, index) => (
        <Die key={index} index={index} onSettled={markSettled} />
      ))}
      <ContactShadows position={[0, 0.01, 0]} opacity={0.45} scale={10} blur={2.2} />
    </Physics>
  );
}

function Wall({
  position,
  size,
}: {
  position: [number, number, number];
  size: [number, number, number];
}) {
  return <RigidBody type="fixed" colliders="cuboid" position={position}><mesh visible={false}><boxGeometry args={size} /></mesh></RigidBody>;
}
