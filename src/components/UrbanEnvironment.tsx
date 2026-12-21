'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Light } from '@/data/units';

interface CarSpec {
  z: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  color: string;
  suv: boolean;
}

const CARS: CarSpec[] = [
  { z: 14.3, dir: 1, speed: 4.8, offset: -18, color: '#1A1C20', suv: false },
  { z: 14.3, dir: 1, speed: 4.2, offset: 14, color: '#C9B38C', suv: true },
  { z: 17.6, dir: -1, speed: 5.1, offset: 22, color: '#F0ECE4', suv: false },
  { z: 17.6, dir: -1, speed: 4.4, offset: -10, color: '#1E4D40', suv: true },
];

interface PedestrianSpec {
  z: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  coat: string;
  phase: number;
}

const PEDESTRIANS: PedestrianSpec[] = [
  { z: 11.4, dir: 1, speed: 1.15, offset: -14, coat: '#D4AF37', phase: 0.4 },
  { z: 11.7, dir: -1, speed: 1.0, offset: 8, coat: '#7C9082', phase: 1.8 },
  { z: 20.6, dir: 1, speed: 1.25, offset: -6, coat: '#C9B38C', phase: 2.9 },
  { z: 20.2, dir: -1, speed: 0.95, offset: 18, coat: '#2E3542', phase: 0.9 },
  { z: 11.5, dir: 1, speed: 1.05, offset: 22, coat: '#A86448', phase: 3.7 },
];

interface NeighborSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  lowRise?: boolean;
}

const NEIGHBORS: NeighborSpec[] = [
  // Flanking low-rise residential villas
  { x: -18.5, z: 2.0, w: 7.5, h: 6.2, d: 8.5, color: '#CFC6B6', lowRise: true },
  { x: 18.8, z: 1.6, w: 7.8, h: 5.6, d: 8.2, color: '#C5BBAE', lowRise: true },
  // Mid-rise urban neighborhood buildings behind & across the boulevard
  { x: -24, z: -13, w: 9.5, h: 16.5, d: 9.5, color: '#9BA0A6' },
  { x: -11, z: -19, w: 10.5, h: 20.0, d: 9.0, color: '#ABA59B' },
  { x: 4, z: -21, w: 11.0, h: 24.0, d: 10.0, color: '#8E97A0' },
  { x: 19, z: -17, w: 9.0, h: 18.0, d: 9.5, color: '#B3AA9C' },
  { x: 30, z: -6, w: 8.5, h: 13.5, d: 9.0, color: '#9B968E' },
  { x: -31, z: -4, w: 9.0, h: 12.8, d: 9.0, color: '#A6A097' },
  // Across the avenue low-rise silhouettes
  { x: -22, z: 30, w: 11.0, h: 10.5, d: 8.0, color: '#A9A39A', lowRise: true },
  { x: 24, z: 31, w: 10.5, h: 11.8, d: 8.0, color: '#969BA0', lowRise: true },
  // Far city skyline towers
  { x: -36, z: -32, w: 10, h: 31, d: 10, color: '#7D8793' },
  { x: -18, z: -36, w: 11, h: 27, d: 10, color: '#858E99' },
  { x: 14, z: -38, w: 12, h: 34, d: 11, color: '#778290' },
  { x: 34, z: -30, w: 10, h: 26, d: 10, color: '#878E96' },
];

/** Animated low-poly luxury sedan or SUV traveling along the boulevard. */
function MovingCar({
  spec,
  night,
  golden,
  boxGeo,
  wheelGeo,
}: {
  spec: CarSpec;
  night: boolean;
  golden: boolean;
  boxGeo: THREE.BoxGeometry;
  wheelGeo: THREE.CylinderGeometry;
}) {
  const ref = useRef<THREE.Group>(null);
  const headGlow = night ? 3.2 : golden ? 1.5 : 0.25;
  const tailGlow = night ? 2.6 : golden ? 1.2 : 0.3;

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const span = 88;
    const raw = (spec.offset + clock.elapsedTime * spec.speed * spec.dir + span / 2) % span;
    const wrapped = (raw + span) % span;
    ref.current.position.x = wrapped - span / 2;
  });

  const bodyH = spec.suv ? 0.62 : 0.46;
  const cabinH = spec.suv ? 0.52 : 0.38;
  const cabinLen = spec.suv ? 2.45 : 1.9;
  const len = spec.suv ? 3.7 : 3.5;

  return (
    <group
      ref={ref}
      position={[spec.offset, 0.14, spec.z]}
      rotation={[0, spec.dir === 1 ? 0 : Math.PI, 0]}
    >
      <mesh position={[0, 0.28 + bodyH / 2, 0]} scale={[len, bodyH, 1.56]} geometry={boxGeo} castShadow receiveShadow>
        <meshStandardMaterial color={spec.color} metalness={0.68} roughness={0.28} />
      </mesh>
      <mesh position={[spec.suv ? -0.18 : -0.1, 0.28 + bodyH + cabinH / 2, 0]} scale={[cabinLen, cabinH, 1.36]} geometry={boxGeo} castShadow>
        <meshStandardMaterial color="#182230" metalness={0.85} roughness={0.14} />
      </mesh>
      <mesh position={[spec.suv ? -0.18 : -0.1, 0.28 + bodyH + cabinH + 0.02, 0]} scale={[cabinLen - 0.12, 0.06, 1.32]} geometry={boxGeo}>
        <meshStandardMaterial color={spec.color} metalness={0.7} roughness={0.25} />
      </mesh>
      {[-1.12, 1.12].flatMap((wx) =>
        [-0.78, 0.78].map((wz) => (
          <mesh key={`${wx}-${wz}`} position={[wx, 0.24, wz]} rotation={[Math.PI / 2, 0, 0]} geometry={wheelGeo}>
            <meshStandardMaterial color="#121316" roughness={0.85} />
          </mesh>
        ))
      )}
      {[-0.5, 0.5].map((lz) => (
        <mesh key={`h-${lz}`} position={[len / 2 + 0.01, 0.48, lz]} scale={[0.04, 0.12, 0.28]} geometry={boxGeo}>
          <meshStandardMaterial color="#FFF6DC" emissive="#FFE6B0" emissiveIntensity={headGlow} />
        </mesh>
      ))}
      {[-0.5, 0.5].map((lz) => (
        <mesh key={`t-${lz}`} position={[-len / 2 - 0.01, 0.5, lz]} scale={[0.04, 0.11, 0.3]} geometry={boxGeo}>
          <meshStandardMaterial color="#D94444" emissive="#FF4444" emissiveIntensity={tailGlow} />
        </mesh>
      ))}
    </group>
  );
}

/** Small animated pedestrian silhouette walking along tree-lined sidewalks. */
function WalkingPedestrian({
  spec,
  boxGeo,
  headGeo,
}: {
  spec: PedestrianSpec;
  boxGeo: THREE.BoxGeometry;
  headGeo: THREE.SphereGeometry;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const span = 64;
    const raw = (spec.offset + t * spec.speed * spec.dir + span / 2) % span;
    const wrapped = (raw + span) % span;
    ref.current.position.x = wrapped - span / 2;
    ref.current.position.y = 0.14 + Math.abs(Math.sin(t * 4.4 + spec.phase)) * 0.04;
  });

  return (
    <group ref={ref} position={[spec.offset, 0.14, spec.z]}>
      <mesh position={[0, 0.4, 0]} scale={[0.18, 0.8, 0.22]} geometry={boxGeo} castShadow>
        <meshStandardMaterial color="#1C1E22" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.02, 0]} scale={[0.26, 0.58, 0.34]} geometry={boxGeo} castShadow>
        <meshStandardMaterial color={spec.coat} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.48, 0]} geometry={headGeo} castShadow>
        <meshStandardMaterial color="#D6B69B" roughness={0.72} />
      </mesh>
    </group>
  );
}

/** Mature tropical date palm gently swaying in the breeze. */
function DatePalm({
  position,
  scale = 1,
  night,
  trunkGeo,
  frondGeo,
}: {
  position: [number, number, number];
  scale?: number;
  night: boolean;
  trunkGeo: THREE.CylinderGeometry;
  frondGeo: THREE.BoxGeometry;
}) {
  const crownRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.elapsedTime + position[0] * 0.35;
    crownRef.current.rotation.z = Math.sin(t * 0.85) * 0.032;
    crownRef.current.rotation.x = Math.cos(t * 0.65) * 0.02;
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.9, 0]} geometry={trunkGeo} castShadow>
        <meshStandardMaterial color="#6D543D" roughness={0.9} />
      </mesh>
      <group ref={crownRef} position={[0, 3.7, 0]}>
        {Array.from({ length: 8 }, (_, i) => {
          const ang = (i / 8) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh
                position={[0.85, i % 2 === 0 ? 0.14 : -0.1, 0]}
                rotation={[0, 0, i % 2 === 0 ? -0.32 : -0.62]}
                scale={[1.85, 0.055, 0.34]}
                geometry={frondGeo}
                castShadow
              >
                <meshStandardMaterial color={night ? '#1B3A2C' : '#3A704C'} roughness={0.78} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Distant gliding birds soaring high across the horizon sky. */
function SkyBirds({ boxGeo }: { boxGeo: THREE.BoxGeometry }) {
  const groupRef = useRef<THREE.Group>(null);
  const birds = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        radius: 26 + (i % 3) * 8,
        height: 22 + (i % 4) * 3.2,
        speed: 0.12 + (i % 3) * 0.03,
        phase: i * 1.15,
      })),
    []
  );

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime;
    birds.forEach((b, i) => {
      const child = g.children[i] as THREE.Group | undefined;
      if (!child) return;
      const ang = t * b.speed + b.phase;
      child.position.set(
        Math.cos(ang) * b.radius,
        b.height + Math.sin(t * 0.9 + b.phase) * 0.6,
        Math.sin(ang) * b.radius - 10
      );
      child.rotation.y = -ang;
      const flap = Math.sin(t * 5.2 + b.phase) * 0.35;
      if (child.children[0]) child.children[0].rotation.z = flap;
      if (child.children[1]) child.children[1].rotation.z = -flap;
    });
  });

  return (
    <group ref={groupRef}>
      {birds.map((_, i) => (
        <group key={i}>
          <mesh position={[-0.22, 0, 0]} scale={[0.45, 0.04, 0.12]} geometry={boxGeo}>
            <meshBasicMaterial color="#1E2024" />
          </mesh>
          <mesh position={[0.22, 0, 0]} scale={[0.45, 0.04, 0.12]} geometry={boxGeo}>
            <meshBasicMaterial color="#1E2024" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Rich urban boulevard, cars, pedestrians, palms, streetlamps, neighboring context & birds. */
export default function UrbanEnvironment({ light }: { light: Light }) {
  const night = light === 'night';
  const golden = light === 'golden';
  const lampGlow = night ? 4.2 : golden ? 1.8 : 0.12;
  const winGlow = night ? 1.25 : golden ? 0.35 : 0.0;

  const geos = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      wheel: new THREE.CylinderGeometry(0.24, 0.24, 0.2, 12),
      head: new THREE.SphereGeometry(0.14, 10, 10),
      palmTrunk: new THREE.CylinderGeometry(0.13, 0.24, 3.8, 10),
      pole: new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8),
      bulb: new THREE.SphereGeometry(0.16, 12, 12),
      shrub: new THREE.IcosahedronGeometry(0.55, 1),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const lamps: [number, number][] = [
    [-16, 12.2],
    [-6, 12.2],
    [6, 12.2],
    [16, 12.2],
    [-11, 19.6],
    [11, 19.6],
  ];

  const palms: { p: [number, number, number]; s: number }[] = [
    { p: [-10.5, 0, 11.4], s: 1.05 },
    { p: [10.5, 0, 11.4], s: 1.0 },
    { p: [-18.5, 0, 11.5], s: 0.92 },
    { p: [18.5, 0, 11.5], s: 0.96 },
    { p: [-14.0, 0, 20.6], s: 1.08 },
    { p: [14.0, 0, 20.6], s: 1.02 },
    { p: [-12.2, 0, -2.5], s: 0.95 },
    { p: [12.2, 0, -2.5], s: 0.98 },
  ];

  const shrubs: { p: [number, number, number]; flower?: string }[] = [
    { p: [-8.2, 0.22, 10.6], flower: '#D88276' },
    { p: [-7.1, 0.2, 10.8] },
    { p: [8.2, 0.22, 10.6], flower: '#E8DFCF' },
    { p: [7.1, 0.2, 10.8] },
    { p: [-12.5, 0.24, 10.8], flower: '#D88276' },
    { p: [12.5, 0.24, 10.8], flower: '#E8DFCF' },
  ];

  return (
    <group>
      {/* Asphalt Boulevard */}
      <mesh position={[0, 0.015, 16]} scale={[120, 0.03, 6.8]} geometry={geos.box} receiveShadow>
        <meshStandardMaterial color={night ? '#1A1E24' : '#2C3035'} roughness={0.86} />
      </mesh>
      {/* Concrete curbs */}
      {[12.55, 19.45].map((cz) => (
        <mesh key={cz} position={[0, 0.09, cz]} scale={[120, 0.16, 0.28]} geometry={geos.box} receiveShadow>
          <meshStandardMaterial color="#B8B0A2" roughness={0.78} />
        </mesh>
      ))}
      {/* Textured pedestrian sidewalks */}
      {[11.4, 20.6].map((sz) => (
        <mesh key={sz} position={[0, 0.07, sz]} scale={[120, 0.14, 2.2]} geometry={geos.box} receiveShadow>
          <meshStandardMaterial color={night ? '#403F3C' : '#CEC5B6'} roughness={0.82} />
        </mesh>
      ))}
      {/* Dashed road lane markings */}
      {Array.from({ length: 18 }, (_, i) => {
        const lx = -34 + i * 4.0;
        return (
          <mesh key={lx} position={[lx, 0.035, 16]} scale={[1.9, 0.01, 0.14]} geometry={geos.box}>
            <meshStandardMaterial color="#E6DFD2" roughness={0.7} />
          </mesh>
        );
      })}
      {/* Crosswalk stripes flanking arrival driveway */}
      {[-8.5, 8.5].flatMap((cx) =>
        [13.4, 14.3, 15.2, 16.1, 17.0, 17.9, 18.8].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, 0.035, cz]} scale={[1.8, 0.01, 0.42]} geometry={geos.box}>
            <meshStandardMaterial color="#EAE4D7" roughness={0.7} />
          </mesh>
        ))
      )}

      {/* Driveway drop-off apron connecting boulevard to entrance steps */}
      <mesh position={[0, 0.04, 11.4]} scale={[7.8, 0.08, 3.0]} geometry={geos.box} receiveShadow>
        <meshStandardMaterial color={night ? '#2A2D32' : '#4E4A44'} roughness={0.8} />
      </mesh>
      {/* Stone entrance steps ascending to podium */}
      {[0, 1, 2].map((s) => (
        <mesh
          key={s}
          position={[0, 0.06 + s * 0.04, 10.6 - s * 0.25]}
          scale={[4.6, 0.04, 0.34]}
          geometry={geos.box}
          receiveShadow
        >
          <meshStandardMaterial color="#E5DDD0" roughness={0.58} />
        </mesh>
      ))}

      {/* Vintage-contemporary streetlamps */}
      {lamps.map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.14, lz]}>
          <mesh position={[0, 2.2, 0]} geometry={geos.pole} castShadow>
            <meshStandardMaterial color="#202124" metalness={0.72} roughness={0.34} />
          </mesh>
          <mesh position={[0, 4.42, lz < 16 ? 0.32 : -0.32]} scale={[0.16, 0.09, 0.72]} geometry={geos.box}>
            <meshStandardMaterial color="#202124" metalness={0.7} roughness={0.34} />
          </mesh>
          <mesh position={[0, 4.32, lz < 16 ? 0.56 : -0.56]} geometry={geos.bulb}>
            <meshStandardMaterial color="#FFF3D2" emissive="#FFCF87" emissiveIntensity={lampGlow} />
          </mesh>
          {night && (
            <pointLight
              position={[0, 4.1, lz < 16 ? 0.56 : -0.56]}
              color="#FFCF87"
              intensity={12}
              distance={14}
              decay={1.8}
            />
          )}
        </group>
      ))}

      {/* Moving luxury vehicles */}
      {CARS.map((car, i) => (
        <MovingCar
          key={i}
          spec={car}
          night={night}
          golden={golden}
          boxGeo={geos.box}
          wheelGeo={geos.wheel}
        />
      ))}

      {/* Animated pedestrian silhouettes */}
      {PEDESTRIANS.map((ped, i) => (
        <WalkingPedestrian
          key={i}
          spec={ped}
          boxGeo={geos.box}
          headGeo={geos.head}
        />
      ))}

      {/* Lush tropical date palms */}
      {palms.map((pl, i) => (
        <DatePalm
          key={i}
          position={pl.p}
          scale={pl.s}
          night={night}
          trunkGeo={geos.palmTrunk}
          frondGeo={geos.box}
        />
      ))}

      {/* Flowering shrubs & manicured verges */}
      {shrubs.map((sh, i) => (
        <group key={i} position={sh.p}>
          <mesh geometry={geos.shrub} scale={[1.15, 0.65, 0.95]} castShadow>
            <meshStandardMaterial color={night ? '#1B3829' : '#3E6B47'} flatShading roughness={0.86} />
          </mesh>
          {sh.flower && (
            <>
              <mesh position={[0.25, 0.18, 0.22]} scale={0.22} geometry={geos.shrub}>
                <meshStandardMaterial color={sh.flower} roughness={0.75} />
              </mesh>
              <mesh position={[-0.2, 0.2, -0.15]} scale={0.18} geometry={geos.shrub}>
                <meshStandardMaterial color={sh.flower} roughness={0.75} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Neighboring buildings & urban skyline context */}
      {NEIGHBORS.map((nb, i) => (
        <group key={i} position={[nb.x, 0, nb.z]}>
          <mesh position={[0, nb.h / 2, 0]} scale={[nb.w, nb.h, nb.d]} geometry={geos.box} castShadow receiveShadow>
            <meshStandardMaterial
              color={night ? '#222834' : nb.color}
              roughness={nb.lowRise ? 0.72 : 0.48}
              metalness={nb.lowRise ? 0.08 : 0.25}
            />
          </mesh>
          <mesh position={[0, nb.h + 0.18, 0]} scale={[nb.w + 0.25, 0.36, nb.d + 0.25]} geometry={geos.box}>
            <meshStandardMaterial color={night ? '#2C323E' : '#CFC7B8'} roughness={0.65} />
          </mesh>
          {(night || golden) &&
            Array.from({ length: Math.min(6, Math.floor(nb.h / 3.1)) }, (_, fi) => (
              <mesh
                key={fi}
                position={[0, 2.2 + fi * 2.9, nb.d / 2 + 0.02]}
                scale={[nb.w * 0.76, 0.42, 0.04]}
                geometry={geos.box}
              >
                <meshStandardMaterial
                  color="#FFF2D0"
                  emissive="#FFCF87"
                  emissiveIntensity={winGlow * ((i + fi) % 3 === 0 ? 0.35 : 1.0)}
                />
              </mesh>
            ))}
        </group>
      ))}

      {/* Distant gliding birds */}
      {!night && <SkyBirds boxGeo={geos.box} />}
    </group>
  );
}
