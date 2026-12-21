'use client';
import { ComponentRef, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sky, Stars } from '@react-three/drei';
import * as THREE from 'three';
import Tower, { TowerProps } from './Tower';
import UrbanEnvironment from './UrbanEnvironment';
import { CamMode, Light } from '@/data/units';

type Props = TowerProps & {
  mode: CamMode;
  focusKey: number;
  paused: boolean;
  active: boolean;
};

const LIGHTS: Record<
  Light,
  { bg: string; fog: string; amb: number; hemi: number; sun: string; int: number; pos: [number, number, number] }
> = {
  day: { bg: '#DCE8F5', fog: '#E3EDF8', amb: 0.88, hemi: 0.62, sun: '#FFF8E7', int: 2.35, pos: [16, 26, 14] },
  golden: { bg: '#F4A261', fog: '#E9C46A', amb: 0.52, hemi: 0.45, sun: '#F4A261', int: 2.85, pos: [26, 6.2, 11] },
  night: { bg: '#0B1021', fog: '#0B1021', amb: 0.28, hemi: 0.22, sun: '#8EA8D8', int: 0.62, pos: [-14, 22, -10] },
};

function SmoothLighting({ light }: { light: Light }) {
  const { scene } = useThree();
  const bgRef = useRef(new THREE.Color(LIGHTS[light].bg));
  const fogRef = useRef<THREE.Fog>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const tmpColor = useRef(new THREE.Color());
  const tmpPos = useRef(new THREE.Vector3());

  useEffect(() => {
    scene.background = bgRef.current;
  }, [scene]);

  useFrame((_, dt) => {
    const L = LIGHTS[light];
    const alpha = 1 - Math.exp(-3 * Math.min(dt, 0.05));

    tmpColor.current.set(L.bg);
    bgRef.current.lerp(tmpColor.current, alpha);

    if (fogRef.current) {
      tmpColor.current.set(L.fog);
      fogRef.current.color.lerp(tmpColor.current, alpha);
    }
    if (ambRef.current) ambRef.current.intensity = THREE.MathUtils.lerp(ambRef.current.intensity, L.amb, alpha);
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, L.hemi, alpha);
      tmpColor.current.set(L.bg);
      hemiRef.current.color.lerp(tmpColor.current, alpha);
    }
    if (dirRef.current) {
      tmpColor.current.set(L.sun);
      tmpPos.current.set(...L.pos);
      dirRef.current.intensity = THREE.MathUtils.lerp(dirRef.current.intensity, L.int, alpha);
      dirRef.current.color.lerp(tmpColor.current, alpha);
      dirRef.current.position.lerp(tmpPos.current, alpha);
    }
  });

  const init = LIGHTS[light];
  return (
    <>
      <fog ref={fogRef} attach="fog" args={[init.fog, 42, 115]} />
      {light === 'night' ? (
        <Stars radius={95} count={2800} factor={4} fade speed={0.5} />
      ) : (
        <Sky
          sunPosition={[...init.pos]}
          turbidity={light === 'golden' ? 8.5 : 3}
          rayleigh={light === 'golden' ? 3.2 : 1.1}
        />
      )}
      <ambientLight ref={ambRef} intensity={init.amb} />
      <hemisphereLight ref={hemiRef} intensity={init.hemi} color={init.bg} groundColor="#5a4b38" />
      <directionalLight
        ref={dirRef}
        position={[...init.pos]}
        color={init.sun}
        intensity={init.int}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
    </>
  );
}

/** Calm architectural camera rig — zero flying drone / FPV paths. */
function Rig({
  floor,
  mode,
  focusKey,
  paused,
}: Pick<Props, 'floor' | 'mode' | 'focusKey' | 'paused'>) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flying = useRef(true);
  const dragging = useRef(false);
  const lastDragEnd = useRef(0);
  const elapsedRef = useRef(0);
  const angle = useRef(0.62);
  const goal = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());

  useEffect(() => {
    flying.current = true;
  }, [floor, focusKey]);

  useEffect(() => {
    if (mode === 'tour') {
      angle.current = Math.atan2(camera.position.z, camera.position.x);
      flying.current = false;
    }
  }, [mode, camera]);

  useFrame(({ clock }, dt) => {
    const c = controls.current;
    if (!c) return;
    elapsedRef.current = clock.elapsedTime;
    const safeDt = Math.min(dt, 0.05);
    const k = 1 - Math.exp(-3.2 * safeDt);

    if (mode === 'tour') {
      if (!paused) angle.current += safeDt * 0.16;
      const a = angle.current;
      const yBase = floor ? floor * 2.1 + 3.2 : 11.5;
      const rad = floor ? 26 : 34;
      goal.current.set(Math.cos(a) * rad, yBase + Math.sin(a * 0.5) * 3.5, Math.sin(a) * rad);
      camera.position.lerp(goal.current, k);
      c.target.lerp(look.current.set(0, floor ? floor * 2.1 + 0.8 : 6.0, 2.0), k);
      camera.lookAt(c.target);
    } else if (flying.current) {
      const y = floor ? floor * 2.1 + 0.8 : 6.0;
      goal.current.set(floor ? 17.5 : 23, floor ? y + 4.8 : 13.5, floor ? 29.5 : 37.5);
      camera.position.lerp(goal.current, k);
      c.target.lerp(look.current.set(0, y, 2.0), k);
      c.update();
      if (camera.position.distanceTo(goal.current) < 0.08) flying.current = false;
    } else if (!dragging.current && clock.elapsedTime - lastDragEnd.current > 3.5) {
      const offset = camera.position.clone().sub(c.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, safeDt * 0.025);
      camera.position.copy(c.target).add(offset);
      camera.lookAt(c.target);
      c.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      enabled={mode === 'orbit'}
      enableDamping
      dampingFactor={0.07}
      maxPolarAngle={Math.PI / 2.06}
      minDistance={12}
      maxDistance={68}
      onStart={() => {
        dragging.current = true;
        flying.current = false;
      }}
      onEnd={() => {
        dragging.current = false;
        lastDragEnd.current = elapsedRef.current;
      }}
    />
  );
}

export default function Scene({ mode, focusKey, paused, active, ...tower }: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [23, 13.5, 37.5], fov: 44 }}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
    >
      <SmoothLighting light={tower.light} />
      <Tower {...tower} />
      <UrbanEnvironment light={tower.light} />
      <Rig floor={tower.floor} mode={mode} focusKey={focusKey} paused={paused} />
    </Canvas>
  );
}
