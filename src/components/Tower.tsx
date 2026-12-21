'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Filter, getUnitColor, Light, SLOT_BASE_COLORS, UNITS } from '@/data/units';

export interface TowerProps {
  floor: number | null;
  unitId: string | null;
  filter: Filter;
  light: Light;
  onSelect: (id: string) => void;
}

type V = [number, number, number];
// X01 (1 BHK NW), X02 (2 BHK NE), X03 (3 BHK SW), X04 (3 BHK SE); +z is south, +x is east
const POS: [number, number][] = [
  [-3.05, -2.05],
  [3.05, -2.05],
  [-3.05, 2.05],
  [3.05, 2.05],
];

const unitGeoCache = new THREE.BoxGeometry(1, 1, 1);

function Slab({
  p,
  s,
  c,
  o = 1,
  e = '#000000',
  i = 0,
  rough = 0.42,
  metal = 0.18,
  cast = true,
}: {
  p: V;
  s: V;
  c: string;
  o?: number;
  e?: string;
  i?: number;
  rough?: number;
  metal?: number;
  cast?: boolean;
}) {
  return (
    <mesh position={p} scale={s} geometry={unitGeoCache} castShadow={o === 1 && cast} receiveShadow>
      <meshStandardMaterial
        color={c}
        transparent={o < 1}
        opacity={o}
        depthWrite={o > 0.5}
        emissive={e}
        emissiveIntensity={i}
        roughness={rough}
        metalness={metal}
      />
    </mesh>
  );
}

/** Stylized olive/palm architectural planter on the podium deck. */
function PodiumPlanter({
  position,
  kind = 'olive',
  night,
  planterGeo,
  trunkGeo,
  crownGeo,
  frondGeo,
}: {
  position: V;
  kind?: 'olive' | 'palm';
  night: boolean;
  planterGeo: THREE.CylinderGeometry;
  trunkGeo: THREE.CylinderGeometry;
  crownGeo: THREE.IcosahedronGeometry;
  frondGeo: THREE.BoxGeometry;
}) {
  const foliageRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!foliageRef.current) return;
    const t = clock.elapsedTime + position[0] * 0.4;
    foliageRef.current.rotation.z = Math.sin(t * 0.9) * 0.025;
  });

  return (
    <group position={position}>
      {/* Honed travertine planter box */}
      <mesh position={[0, 0.28, 0]} geometry={planterGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#DFD6C5" roughness={0.62} metalness={0.05} />
      </mesh>
      {/* Brushed brass planter collar */}
      <mesh position={[0, 0.52, 0]} scale={[0.56, 0.04, 0.56]} geometry={planterGeo}>
        <meshStandardMaterial color="#D4AF37" roughness={0.26} metalness={0.9} />
      </mesh>
      {/* Dark mulch bed */}
      <mesh position={[0, 0.54, 0]} scale={[0.48, 0.03, 0.48]} geometry={planterGeo}>
        <meshStandardMaterial color="#2A241E" roughness={0.95} />
      </mesh>

      <group ref={foliageRef} position={[0, 0.55, 0]}>
        <mesh position={[0, 0.58, 0]} geometry={trunkGeo} castShadow>
          <meshStandardMaterial color="#5A4533" roughness={0.88} />
        </mesh>
        {kind === 'olive' ? (
          <>
            <mesh position={[0, 1.32, 0]} scale={0.56} geometry={crownGeo} castShadow>
              <meshStandardMaterial color={night ? '#263B32' : '#6A7F70'} flatShading roughness={0.84} />
            </mesh>
            <mesh position={[0.28, 1.18, 0.14]} scale={0.38} geometry={crownGeo} castShadow>
              <meshStandardMaterial color={night ? '#1E332B' : '#7C9082'} flatShading roughness={0.84} />
            </mesh>
            <mesh position={[-0.24, 1.24, -0.15]} scale={0.36} geometry={crownGeo} castShadow>
              <meshStandardMaterial color={night ? '#1F362C' : '#586D5F'} flatShading roughness={0.84} />
            </mesh>
          </>
        ) : (
          [0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            return (
              <group key={i} position={[0, 1.16, 0]} rotation={[0, ang, 0]}>
                <mesh
                  position={[0.48, 0.08, 0]}
                  rotation={[0, 0, -0.38]}
                  scale={[0.92, 0.035, 0.24]}
                  geometry={frondGeo}
                  castShadow
                >
                  <meshStandardMaterial color={night ? '#1B3D32' : '#3A7D6B'} roughness={0.78} />
                </mesh>
              </group>
            );
          })
        )}
      </group>
    </group>
  );
}

export default function Tower({ floor, unitId, filter, light, onSelect }: TowerProps) {
  const night = light === 'night';
  const golden = light === 'golden';
  const targetGlow = night ? 1.05 : golden ? 0.38 : 0.05;
  const targetStripGlow = night ? 1.65 : golden ? 0.68 : 0.08;

  const lobbyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const stripRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const bollardRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const poolMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const glowVal = useRef(targetGlow);
  const stripVal = useRef(targetStripGlow);

  const groundGeo = useMemo(() => new THREE.CircleGeometry(38, 64), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.18, 1.45, 10), []);
  const crownGeo = useMemo(() => new THREE.IcosahedronGeometry(1.1, 1), []);
  const orbGeo = useMemo(() => new THREE.SphereGeometry(0.1, 12, 12), []);
  const planterGeo = useMemo(() => new THREE.CylinderGeometry(0.55, 0.48, 0.56, 16), []);
  const frondGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const poolGeo = useMemo(() => new THREE.PlaneGeometry(2.8, 6.4), []);
  const windowStripGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  useEffect(() => {
    return () => {
      groundGeo.dispose();
      trunkGeo.dispose();
      crownGeo.dispose();
      orbGeo.dispose();
      planterGeo.dispose();
      frondGeo.dispose();
      poolGeo.dispose();
      windowStripGeo.dispose();
    };
  }, [groundGeo, trunkGeo, crownGeo, orbGeo, planterGeo, frondGeo, poolGeo, windowStripGeo]);

  useFrame(({ clock }, dt) => {
    const a = 1 - Math.exp(-3.0 * Math.min(dt, 0.05));
    glowVal.current = THREE.MathUtils.lerp(glowVal.current, targetGlow, a);
    stripVal.current = THREE.MathUtils.lerp(stripVal.current, targetStripGlow, a);

    if (lobbyMatRef.current) {
      lobbyMatRef.current.emissiveIntensity = glowVal.current * 1.15;
    }
    stripRefs.current.forEach((mat) => {
      if (mat) mat.emissiveIntensity = stripVal.current;
    });
    const targetBollard = night ? 3.4 : golden ? 1.55 : 0.18;
    bollardRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetBollard, a);
    });
    if (poolMatRef.current) {
      poolMatRef.current.roughness = 0.14 + Math.sin(clock.elapsedTime * 1.15) * 0.05;
    }
  });

  const trees: [number, number][] = [
    [-12.2, 4.6],
    [-10.8, -6.2],
    [11.8, 5.4],
    [10.8, -6.8],
    [-8.4, 11.8],
    [8.4, 12.0],
    [0, -13.0],
  ];

  const planters: { pos: V; kind: 'olive' | 'palm' }[] = [
    { pos: [-5.6, 0.12, 6.0], kind: 'palm' },
    { pos: [5.6, 0.12, 6.0], kind: 'palm' },
    { pos: [-5.6, 0.12, 9.2], kind: 'olive' },
    { pos: [5.6, 0.12, 9.2], kind: 'olive' },
  ];

  return (
    <group>
      {/* 5 floors × 4 luxury residences */}
      {UNITS.map((u) => {
        const [x, z] = POS[u.slot];
        const y = u.floor * 2.1;
        const match = filter === 'All' || filter === u.type;
        const dim = (floor !== null && floor !== u.floor) || !match;
        const hot = !dim && (floor === u.floor || filter !== 'All');
        const sel = unitId === u.id;
        const front = Math.sign(z);
        const side = Math.sign(x);
        const unitAccent = getUnitColor(u);
        const unitBase = SLOT_BASE_COLORS[u.slot] ?? unitAccent;

        return (
          <group key={u.id}>
            <group
              onClick={(e) => {
                e.stopPropagation();
                onSelect(u.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'default';
              }}
            >
              {/* Glass residence volume with dynamic warm night/golden glow */}
              <Slab
                p={[x, y + 1.05, z]}
                s={[5.82, 1.82, 3.84]}
                c={sel ? '#E5C76B' : hot ? unitBase : night ? '#2A3548' : '#7E96AA'}
                o={dim ? 0.16 : 0.9}
                e={sel || hot ? unitAccent : '#FFCF87'}
                i={dim ? 0 : sel ? 0.92 : hot ? 0.42 : targetGlow}
                rough={0.16}
                metal={0.5}
              />

              {/* Subtle glowing interior horizontal window bands */}
              <mesh position={[x, y + 1.15, z + front * 1.94]} scale={[5.0, 0.28, 0.03]} geometry={windowStripGeo}>
                <meshStandardMaterial
                  color="#FFF2D4"
                  emissive="#FFCF87"
                  emissiveIntensity={dim ? 0 : night ? 1.45 : golden ? 0.55 : 0.06}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[x, y + 0.65, z + front * 1.94]} scale={[4.4, 0.18, 0.03]} geometry={windowStripGeo}>
                <meshStandardMaterial
                  color="#F2ECE1"
                  emissive="#FFCF87"
                  emissiveIntensity={dim ? 0 : night ? 1.05 : golden ? 0.35 : 0.04}
                  roughness={0.25}
                />
              </mesh>

              {/* Brushed bronze vertical corner mullions */}
              <Slab
                p={[x + side * 2.92, y + 1.05, z]}
                s={[0.05, 1.84, 3.64]}
                c="#B59141"
                metal={0.88}
                rough={0.24}
                o={dim ? 0.2 : 0.95}
              />
              {[-1.4, 0, 1.4].map((mx) => (
                <Slab
                  key={mx}
                  p={[x + mx, y + 1.05, z + front * 1.93]}
                  s={[0.04, 1.82, 0.06]}
                  c="#9A7D38"
                  metal={0.86}
                  rough={0.26}
                  o={dim ? 0.15 : 0.9}
                />
              ))}
            </group>

            {/* Cantilevered travertine balcony deck, tinted glass rail & brushed bronze handrail */}
            <Slab p={[x, y + 0.12, z + front * 2.42]} s={[5.48, 0.14, 0.98]} c="#EAE2D3" rough={0.5} metal={0.08} />
            <mesh position={[x, y + 0.56, z + front * 2.88]} scale={[5.48, 0.72, 0.045]} geometry={unitGeoCache}>
              <meshPhysicalMaterial
                color={night ? '#6C84A8' : '#C8E0EC'}
                transparent
                opacity={0.34}
                roughness={0.06}
                metalness={0.25}
                clearcoat={1}
                clearcoatRoughness={0.05}
                depthWrite={false}
              />
            </mesh>
            <Slab p={[x, y + 0.93, z + front * 2.88]} s={[5.48, 0.045, 0.075]} c="#C9A238" metal={0.9} rough={0.22} />
            <Slab p={[x, y + 1.98, z + front * 2.38]} s={[5.62, 0.09, 0.88]} c="#5D412C" rough={0.54} metal={0.12} />
          </group>
        );
      })}

      {/* Travertine floor plates + recessed warm glowing architectural facade strips + active-floor champagne glow rim */}
      {[1, 2, 3, 4, 5, 6].map((f) => {
        const isActiveFloor = floor === f;
        return (
          <group key={f}>
            <Slab
              p={[0, f * 2.1, 0]}
              s={[12.84, 0.19, 8.74]}
              c={isActiveFloor ? '#F2ECE1' : '#DED6C6'}
              rough={0.46}
              metal={0.08}
            />
            {/* Brushed Champagne Brass + subtle Emerald accent perimeter trim */}
            <Slab
              p={[0, f * 2.1, 4.38]}
              s={[12.88, 0.075, 0.05]}
              c={isActiveFloor ? '#E5C76B' : '#D4AF37'}
              metal={0.92}
              rough={0.2}
              e={isActiveFloor ? '#E5C76B' : '#000000'}
              i={isActiveFloor ? 1.5 : 0}
            />
            {isActiveFloor && (
              <Slab
                p={[3.2, f * 2.1 + 0.06, 4.39]}
                s={[6.4, 0.035, 0.05]}
                c="#3A7D6B"
                metal={0.75}
                rough={0.22}
                e="#3A7D6B"
                i={1.1}
              />
            )}
            <Slab
              p={[0, f * 2.1, -4.38]}
              s={[12.88, 0.075, 0.05]}
              c={isActiveFloor ? '#E5C76B' : '#D4AF37'}
              metal={0.92}
              rough={0.2}
              e={isActiveFloor ? '#E5C76B' : '#000000'}
              i={isActiveFloor ? 1.5 : 0}
            />
            {/* Warm recessed facade light strip underneath each slab overhang */}
            {[4.32, -4.32].map((fz, si) => (
              <mesh
                key={si}
                position={[0, f * 2.1 - 0.11, fz]}
                scale={[12.4, 0.032, 0.04]}
                geometry={unitGeoCache}
              >
                <meshStandardMaterial
                  ref={(el) => {
                    stripRefs.current[(f - 1) * 2 + si] = el;
                  }}
                  color="#FFF2D6"
                  emissive="#FFCF87"
                  emissiveIntensity={targetStripGlow}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Vertical brushed champagne-bronze architectural fins */}
      {[-6.36, -0.04, 6.36].flatMap((x) =>
        [-4.38, 4.38].map((z) => (
          <Slab key={`${x}-${z}`} p={[x, 7.35, z]} s={[0.2, 11.25, 0.56]} c="#B08A38" metal={0.86} rough={0.26} />
        ))
      )}

      {/* Ground-level landscaped podium plinth */}
      <Slab p={[0, 0.06, 1.8]} s={[15.6, 0.12, 17.4]} c="#D6CEC0" rough={0.62} metal={0.05} cast={false} />
      <Slab p={[0, 0.12, 10.52]} s={[15.64, 0.03, 0.06]} c="#D4AF37" metal={0.9} rough={0.22} />

      {/* Double-height arrival lobby */}
      <mesh position={[0, 1.05, 0]} scale={[10.4, 2.0, 6.6]} geometry={unitGeoCache} receiveShadow>
        <meshStandardMaterial
          ref={lobbyMatRef}
          color="#9AB6C4"
          transparent
          opacity={0.64}
          emissive="#FFCF87"
          emissiveIntensity={targetGlow * 1.15}
          roughness={0.14}
          metalness={0.38}
        />
      </mesh>
      {[-5.8, -2.1, 2.1, 5.8].map((x) => (
        <Slab key={x} p={[x, 1.05, 3.9]} s={[0.32, 2.1, 0.32]} c="#C9A238" metal={0.9} rough={0.22} />
      ))}
      <Slab p={[0, 1.9, 4.85]} s={[4.8, 0.16, 1.95]} c="#3A2D24" metal={0.32} rough={0.38} />
      <Slab p={[0, 1.82, 5.79]} s={[4.84, 0.045, 0.05]} c="#E5C76B" metal={0.94} rough={0.18} />

      {/* Rooftop sky terrace, crown trim & timber pergola */}
      <Slab p={[0, 12.78, 0]} s={[12.4, 0.16, 8.3]} c="#7A5638" rough={0.64} metal={0.06} />
      <Slab p={[0, 13.22, 4.2]} s={[12.4, 0.68, 0.045]} c="#C8E0EC" o={0.34} rough={0.06} cast={false} />
      <Slab p={[0, 13.22, -4.2]} s={[12.4, 0.68, 0.045]} c="#C8E0EC" o={0.34} rough={0.06} cast={false} />
      <Slab p={[0, 13.58, 4.2]} s={[12.44, 0.05, 0.08]} c="#D4AF37" metal={0.92} rough={0.2} />
      {[-4.6, -1.6].flatMap((x) =>
        [-2.1, 1.1].map((z) => (
          <Slab key={`${x}-${z}`} p={[x, 13.65, z]} s={[0.14, 1.7, 0.14]} c="#27221E" metal={0.5} rough={0.35} />
        ))
      )}
      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
        <Slab key={n} p={[-4.6 + n * 0.5, 14.52, -0.5]} s={[0.12, 0.1, 3.6]} c="#8D603B" rough={0.6} />
      ))}
      <Slab p={[3.6, 13.08, -1.1]} s={[3.4, 0.48, 1.15]} c="#1E4D40" rough={0.84} />
      {/* Illuminated crown sign band */}
      <Slab
        p={[0, 12.88, 4.28]}
        s={[4.2, 0.24, 0.06]}
        c="#D4AF37"
        metal={0.92}
        rough={0.18}
        e="#FFCF87"
        i={night ? 0.85 : golden ? 0.28 : 0.06}
      />

      {/* Ground plaza, walkway & reflective twin water pools */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} geometry={groundGeo} receiveShadow>
        <meshStandardMaterial color={night ? '#0E151B' : golden ? '#5E634D' : '#6F8068'} roughness={0.94} />
      </mesh>
      <Slab p={[0, 0.13, 7.6]} s={[3.5, 0.04, 8.8]} c="#EFEAE0" rough={0.58} cast={false} />
      {[-3.6, 3.6].map((x) => (
        <mesh key={x} position={[x, 0.145, 7.6]} rotation={[-Math.PI / 2, 0, 0]} geometry={poolGeo} receiveShadow>
          <meshStandardMaterial
            ref={x < 0 ? poolMatRef : undefined}
            color={night ? '#12283A' : golden ? '#42707E' : '#356E80'}
            roughness={0.16}
            metalness={0.84}
          />
        </mesh>
      ))}

      {/* Stylized 3D olive & palm podium planters */}
      {planters.map((pl, idx) => (
        <PodiumPlanter
          key={idx}
          position={pl.pos}
          kind={pl.kind}
          night={night}
          planterGeo={planterGeo}
          trunkGeo={trunkGeo}
          crownGeo={crownGeo}
          frondGeo={frondGeo}
        />
      ))}

      {/* Warm brass pathway bollard lights */}
      {[5.2, 7.6, 10.0].flatMap((z, zi) =>
        [-2.05, 2.05].map((x, xi) => (
          <group key={`${x}-${z}`} position={[x, 0.12, z]}>
            <Slab p={[0, 0.28, 0]} s={[0.14, 0.56, 0.14]} c="#211F1D" metal={0.62} rough={0.34} />
            <mesh position={[0, 0.6, 0]} geometry={orbGeo}>
              <meshStandardMaterial
                ref={(el) => {
                  bollardRefs.current[zi * 2 + xi] = el;
                }}
                color="#FFF5DE"
                emissive="#FFCF87"
                emissiveIntensity={night ? 3.4 : 0.2}
              />
            </mesh>
          </group>
        ))
      )}

      {night &&
        [-2.05, 2.05].map((x) => (
          <pointLight key={x} position={[x, 1.12, 7.6]} color="#FFCF87" intensity={7.5} distance={9} />
        ))}

      {/* Sculptural landscape trees */}
      {trees.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.72, 0]} geometry={trunkGeo}>
            <meshStandardMaterial color="#58422F" roughness={0.86} />
          </mesh>
          <mesh position={[0, 2.1, 0]} geometry={crownGeo} castShadow>
            <meshStandardMaterial color={night ? '#1A3429' : '#3A684C'} flatShading roughness={0.86} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
