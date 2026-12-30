import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Float, OrbitControls, Sky, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, SMAA, Vignette } from "@react-three/postprocessing";
import { CapsuleCollider, CuboidCollider, Physics, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { inputState, normalizeMoveCode, pressInput, releaseAllInputs, releaseInput } from "./input";

type Quality = "Balanced" | "High" | "Performance";

type SceneProps = {
  quality: Quality;
  onShrineProximity: (near: boolean) => void;
  onAttune: () => void;
};

const SHRINE = new THREE.Vector3(0, 0, -22);

export function Scene({ quality, onShrineProximity, onAttune }: SceneProps) {
  const playerPosition = useRef(new THREE.Vector3(0, 1, 4));

  return (
    <>
      <color attach="background" args={["#7fc8d6"]} />
      <fog attach="fog" args={["#86c1c8", 32, 116]} />
      <Sky distance={180} sunPosition={[22, 14, -18]} inclination={0.56} azimuth={0.2} turbidity={7} rayleigh={1.2} mieCoefficient={0.008} mieDirectionalG={0.83} />
      <hemisphereLight args={["#dff8ff", "#38543c", 1.4]} />
      <directionalLight
        castShadow
        position={[18, 26, 12]}
        intensity={3.1}
        color="#fff1c9"
        shadow-mapSize={quality === "High" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-bias={-0.0004}
      />

      <Physics gravity={[0, -24, 0]} timeStep="vary">
        <World quality={quality} />
        <Player positionRef={playerPosition} onShrineProximity={onShrineProximity} onAttune={onAttune} />
      </Physics>
      <CameraRig playerPosition={playerPosition} />

      {quality !== "Performance" && (
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={0.76} luminanceSmoothing={0.64} intensity={0.52} mipmapBlur />
          <Vignette eskil={false} offset={0.18} darkness={0.36} />
          <SMAA />
        </EffectComposer>
      )}

    </>
  );
}

function useKeys() {
  useEffect(() => {
    const update = (pressed: boolean) => (event: KeyboardEvent) => {
      const code = normalizeMoveCode(event);
      if (!code) return;
      pressed ? pressInput(code) : releaseInput(code);
      event.preventDefault();
    };
    const down = update(true);
    const up = update(false);
    window.addEventListener("keydown", down, { capture: true });
    window.addEventListener("keyup", up, { capture: true });
    window.addEventListener("blur", releaseAllInputs);
    document.addEventListener("visibilitychange", releaseAllInputs);
    return () => {
      window.removeEventListener("keydown", down, { capture: true });
      window.removeEventListener("keyup", up, { capture: true });
      window.removeEventListener("blur", releaseAllInputs);
      document.removeEventListener("visibilitychange", releaseAllInputs);
    };
  }, []);
  return inputState;
}

function Player({ positionRef, onShrineProximity, onAttune }: {
  positionRef: React.MutableRefObject<THREE.Vector3>;
  onShrineProximity: (near: boolean) => void;
  onAttune: () => void;
}) {
  const body = useRef<RapierRigidBody>(null);
  const avatar = useRef<THREE.Group>(null);
  const keys = useKeys();
  const { camera } = useThree();
  const jumpHeld = useRef(false);
  const interactHeld = useRef(false);
  const nearState = useRef(false);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const desired = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!body.current) return;
    const translation = body.current.translation();
    positionRef.current.set(translation.x, translation.y, translation.z);

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    const horizontal = Number(keys.KeyD) - Number(keys.KeyA);
    const vertical = Number(keys.KeyW) - Number(keys.KeyS);
    desired.set(0, 0, 0).addScaledVector(forward, vertical).addScaledVector(right, horizontal);
    if (desired.lengthSq() > 0) desired.normalize();
    const sprinting = keys.ShiftLeft || keys.ShiftRight;
    const speed = sprinting ? 8.2 : 5.1;
    const velocity = body.current.linvel();
    const response = 1 - Math.exp(-12 * delta);
    const nextX = THREE.MathUtils.lerp(velocity.x, desired.x * speed, response);
    const nextZ = THREE.MathUtils.lerp(velocity.z, desired.z * speed, response);
    body.current.setLinvel({ x: nextX, y: velocity.y, z: nextZ }, true);

    if (avatar.current && desired.lengthSq() > 0.05) {
      const targetRotation = Math.atan2(desired.x, desired.z);
      let diff = targetRotation - avatar.current.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      avatar.current.rotation.y += diff * Math.min(1, delta * 12);
    }

    const grounded = translation.y < 0.94 && Math.abs(velocity.y) < 1.2;
    if (keys.Space && !jumpHeld.current && grounded) {
      body.current.setLinvel({ x: nextX, y: 8.6, z: nextZ }, true);
    }
    jumpHeld.current = keys.Space;

    const nearShrine = Math.hypot(positionRef.current.x - SHRINE.x, positionRef.current.z - SHRINE.z) < 4.4;
    if (nearShrine !== nearState.current) {
      nearState.current = nearShrine;
      onShrineProximity(nearShrine);
    }
    if (keys.KeyE && !interactHeld.current && nearShrine) onAttune();
    interactHeld.current = keys.KeyE;

    const root = document.querySelector<HTMLElement>("#root");
    if (root) root.dataset.playerPosition = `${translation.x.toFixed(2)},${translation.y.toFixed(2)},${translation.z.toFixed(2)}`;

    if (translation.y < -5) {
      body.current.setTranslation({ x: 0, y: 2, z: 4 }, true);
      body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

  });

  return (
    <RigidBody ref={body} position={[0, 1.2, 4]} colliders={false} mass={1} enabledRotations={[false, false, false]} friction={0.1} linearDamping={0.3}>
      <CapsuleCollider args={[0.5, 0.34]} friction={0.2} />
      <group ref={avatar} position={[0, -0.82, 0]}>
        <mesh castShadow position={[0, 1.1, 0]}>
          <capsuleGeometry args={[0.34, 0.62, 8, 16]} />
          <meshStandardMaterial color="#315ea8" roughness={0.55} />
        </mesh>
        <mesh castShadow position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.32, 24, 18]} />
          <meshStandardMaterial color="#f0c6a7" roughness={0.7} />
        </mesh>
        <mesh castShadow position={[0, 1.89, -0.02]} rotation={[-0.18, 0, 0]}>
          <sphereGeometry args={[0.335, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color="#18344e" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[-0.21, 0.45, 0]} rotation={[0, 0, 0.03]}>
          <capsuleGeometry args={[0.1, 0.48, 6, 10]} />
          <meshStandardMaterial color="#182d50" />
        </mesh>
        <mesh castShadow position={[0.21, 0.45, 0]} rotation={[0, 0, -0.03]}>
          <capsuleGeometry args={[0.1, 0.48, 6, 10]} />
          <meshStandardMaterial color="#182d50" />
        </mesh>
        <mesh castShadow position={[0, 1.18, 0.26]} rotation={[0.1, 0, 0]}>
          <coneGeometry args={[0.46, 1.18, 5]} />
          <meshStandardMaterial color="#f2f0df" roughness={0.8} />
        </mesh>
        <Float speed={4} floatIntensity={0.16} rotationIntensity={0.4}>
          <mesh position={[-0.62, 1.15, 0]} rotation={[0, 0, -0.5]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#8df2ff" emissive="#4ed7ee" emissiveIntensity={2} />
          </mesh>
        </Float>
      </group>
    </RigidBody>
  );
}

function CameraRig({ playerPosition }: { playerPosition: React.MutableRefObject<THREE.Vector3> }) {
  const controls = useRef<any>(null);
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    camera.lookAt(0, 1, 4);
  }, [camera]);
  useFrame((_, delta) => {
    if (!controls.current) return;
    target.copy(playerPosition.current).add(new THREE.Vector3(0, 1.15, 0));
    controls.current.target.lerp(target, 1 - Math.exp(-8 * delta));
    controls.current.update();
  });
  return <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={5.5} maxDistance={14} minPolarAngle={0.58} maxPolarAngle={1.35} dampingFactor={0.08} />;
}

function World({ quality }: { quality: Quality }) {
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[42, 0.12, 42]} position={[0, -0.12, 0]} friction={1.2} />
      </RigidBody>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[43, 96]} />
        <meshStandardMaterial color="#5f9964" roughness={0.94} />
      </mesh>
      <Water />
      <Path />
      <Hills />
      <Shrine />
      <Forest count={quality === "Performance" ? 75 : 140} />
      <Grass count={quality === "Performance" ? 180 : 420} />
      <CloudBanks />
      <Sparkles count={quality === "High" ? 90 : 45} scale={[48, 10, 52]} position={[0, 4, -8]} size={1.5} speed={0.3} color="#dbfbeb" opacity={0.35} />
    </group>
  );
}

function Water() {
  return (
    <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[210, 210, 1, 1]} />
      <meshPhysicalMaterial color="#479eaa" roughness={0.28} metalness={0.08} transmission={0.08} transparent opacity={0.92} />
    </mesh>
  );
}

function Path() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.018, 5), new THREE.Vector3(2.5, 0.022, 0), new THREE.Vector3(-1.2, 0.022, -6),
    new THREE.Vector3(2, 0.022, -12), new THREE.Vector3(0, 0.022, -20.5)
  ]), []);
  return (
    <>
      <mesh receiveShadow>
        <tubeGeometry args={[curve, 72, 0.52, 8, false]} />
        <meshStandardMaterial color="#d2bd79" roughness={0.88} emissive="#836b2f" emissiveIntensity={0.12} />
      </mesh>
      <Sparkles count={32} scale={[4, 1.3, 28]} position={[0, 0.45, -8]} size={2.2} speed={0.5} color="#ffe9a3" />
    </>
  );
}

function Hills() {
  const hills = [
    [-33, -6, -20, 13, 8, 12], [31, -8, -18, 16, 11, 15], [-24, -7, 22, 18, 10, 16],
    [27, -9, 25, 16, 12, 15], [-5, -10, -42, 24, 14, 16]
  ];
  return <>{hills.map((h, index) => (
    <mesh key={index} position={[h[0], h[1], h[2]]} scale={[h[3], h[4], h[5]]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 14]} />
      <meshStandardMaterial color={index % 2 ? "#456f50" : "#527f55"} roughness={1} />
    </mesh>
  ))}</>;
}

function seeded(index: number, salt: number) {
  const value = Math.sin(index * 91.771 + salt * 47.13) * 43758.5453;
  return value - Math.floor(value);
}

function Forest({ count }: { count: number }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!trunks.current || !crowns.current) return;
    const transform = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = seeded(i, 1) * Math.PI * 2;
      const radius = 10 + seeded(i, 2) * 29;
      let x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.abs(x) < 5 && z < 8 && z > -28) x += x >= 0 ? 8 : -8;
      const scale = 0.72 + seeded(i, 4) * 1.15;
      transform.position.set(x, 0.62 * scale, z);
      transform.scale.set(scale, scale, scale);
      transform.rotation.y = seeded(i, 5) * Math.PI;
      transform.updateMatrix();
      trunks.current.setMatrixAt(i, transform.matrix);
      transform.position.y = 2.1 * scale;
      transform.scale.set(scale * 0.9, scale * 1.2, scale * 0.9);
      transform.updateMatrix();
      crowns.current.setMatrixAt(i, transform.matrix);
    }
    trunks.current.instanceMatrix.needsUpdate = true;
    crowns.current.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, count]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.28, 1.25, 6]} />
        <meshStandardMaterial color="#5b4532" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, count]} castShadow receiveShadow>
        <coneGeometry args={[1.05, 2.7, 7]} />
        <meshStandardMaterial color="#356f5a" roughness={0.88} />
      </instancedMesh>
    </group>
  );
}

function Grass({ count }: { count: number }) {
  const grass = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!grass.current) return;
    const transform = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = seeded(i, 8) * Math.PI * 2;
      const radius = 4 + seeded(i, 9) * 35;
      transform.position.set(Math.cos(angle) * radius, 0.18, Math.sin(angle) * radius);
      transform.rotation.set(0, seeded(i, 11) * Math.PI, (seeded(i, 10) - 0.5) * 0.16);
      const size = 0.65 + seeded(i, 12) * 0.8;
      transform.scale.set(size, size, size);
      transform.updateMatrix();
      grass.current.setMatrixAt(i, transform.matrix);
    }
    grass.current.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={grass} args={[undefined, undefined, count]} receiveShadow>
      <planeGeometry args={[0.08, 0.42]} />
      <meshStandardMaterial color="#a6c76b" side={THREE.DoubleSide} roughness={1} />
    </instancedMesh>
  );
}

function Shrine() {
  return (
    <group position={SHRINE}>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow castShadow position={[0, 0.22, 0]}>
          <cylinderGeometry args={[3.2, 3.6, 0.44, 8]} />
          <meshStandardMaterial color="#d9d2bd" roughness={0.65} />
        </mesh>
      </RigidBody>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 2.2, 1.75, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.22, 0.32, 3.5, 6]} /><meshStandardMaterial color="#c7c2b3" /></mesh>
          <mesh position={[-side * 0.58, 1.52, 0]} rotation={[0, 0, side * 0.22]} castShadow>
            <boxGeometry args={[1.35, 0.28, 0.65]} /><meshStandardMaterial color="#c7c2b3" />
          </mesh>
        </group>
      ))}
      <Float speed={2.2} floatIntensity={0.35} rotationIntensity={0.55}>
        <mesh position={[0, 2.25, 0]} castShadow>
          <octahedronGeometry args={[0.82, 0]} />
          <meshStandardMaterial color="#c3f6ff" emissive="#42d7f0" emissiveIntensity={4.5} roughness={0.15} />
        </mesh>
        <pointLight position={[0, 2.25, 0]} color="#61e5ff" intensity={7} distance={14} decay={2} />
      </Float>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2, 2.22, 64]} />
        <meshBasicMaterial color="#9bf5ff" toneMapped={false} transparent opacity={0.78} />
      </mesh>
      <Billboard position={[0, 4.3, 0]}>
        <mesh><circleGeometry args={[0.06, 16]} /><meshBasicMaterial color="#d9fbff" toneMapped={false} /></mesh>
      </Billboard>
      <Sparkles count={34} scale={[5, 5, 5]} position={[0, 2, 0]} size={3.4} speed={0.8} color="#b4f7ff" />
    </group>
  );
}

function CloudBanks() {
  const clouds = [[-28, 14, -54, 9], [27, 12, -42, 7], [-20, 17, 16, 6], [31, 18, 8, 8]];
  return <>{clouds.map(([x, y, z, scale], i) => (
    <group key={i} position={[x, y, z]} scale={scale}>
      {[[-0.5, 0, 0, 0.75], [0, 0.2, 0, 1], [0.62, 0.02, 0, 0.68]].map((cloud, j) => (
        <mesh key={j} position={[cloud[0], cloud[1], cloud[2]]} scale={cloud[3]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#e9fbf7" transparent opacity={0.48} depthWrite={false} roughness={1} />
        </mesh>
      ))}
    </group>
  ))}</>;
}
