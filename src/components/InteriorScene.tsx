'use client';
import { ComponentRef, MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Film,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Sun,
  Sunset,
  Moon,
  ArrowLeft,
  Calendar,
} from 'lucide-react';
import { getWalkthroughOrder, Light, resolveRoomMedia, Room, Unit } from '@/data/units';
import FloorPlanSVG from './FloorPlanSVG';
import {
  Art,
  At,
  B,
  Bathroom,
  Bed,
  C,
  CoffeeTable,
  Desk,
  Dining,
  InteriorResourceProvider,
  Kitchen,
  Lamp,
  Plant,
  Rug,
  SheerCurtain,
  Sofa,
  TV,
  V,
  Wardrobe,
  WickerChair,
} from './interior/Furniture';

const H = 2.85;
const LIGHT_PRESETS: Record<
  Light,
  {
    sky: string;
    fog: string;
    amb: number;
    hemi: number;
    sunInt: number;
    sunColor: string;
    sunPos: V;
    lampOn: number;
  }
> = {
  day: {
    sky: '#DCE8F5',
    fog: '#E3EDF8',
    amb: 0.74,
    hemi: 0.66,
    sunInt: 2.25,
    sunColor: '#FFF8E7',
    sunPos: [5, 14, 10],
    lampOn: 0.16,
  },
  golden: {
    sky: '#F4A261',
    fog: '#E9C46A',
    amb: 0.48,
    hemi: 0.5,
    sunInt: 2.55,
    sunColor: '#F4A261',
    sunPos: [10, 4.2, 13],
    lampOn: 0.58,
  },
  night: {
    sky: '#0B1021',
    fog: '#0B1021',
    amb: 0.26,
    hemi: 0.18,
    sunInt: 0.34,
    sunColor: '#8EA8D8',
    sunPos: [-6, 12, -6],
    lampOn: 1.0,
  },
};

const kindOf = (r: Room) => r.id.replace(/\d/g, '');
const OPEN = ['living', 'dining', 'kitchen', 'passage'];
const DOORS = [
  'bed1|living',
  'living|bed2',
  'dining|master',
  'bed1|bath',
  'master|bath1',
  'bed2|bath2',
  'bed2|bath3',
  'utility|kitchen',
  'passage|master',
  'passage|bed2',
  'passage|bed3',
  'passage|bath2',
];

type Edge = {
  alongX: boolean;
  at: number;
  from: number;
  to: number;
  type: 'solid' | 'door' | 'window' | 'slider' | 'rail';
};

function computeEdges(rooms: Room[]): Edge[] {
  const out: Edge[] = [];
  const has = (a: Room, b: Room) => DOORS.includes(`${a.id}|${b.id}`) || DOORS.includes(`${b.id}|${a.id}`);
  for (const a of rooms) {
    for (const b of rooms) {
      for (const alongX of [false, true]) {
        if (alongX ? a.y + a.h !== b.y : a.x + a.w !== b.x) continue;
        const from = alongX ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
        const to = alongX ? Math.min(a.x + a.w, b.x + b.w) : Math.min(a.y + a.h, b.y + b.h);
        const ks = [kindOf(a), kindOf(b)];
        const door = has(a, b);
        if (to <= from || (!door && ks.every((k) => OPEN.includes(k)))) continue;
        const type = ks.includes('balcony') ? (ks.includes('living') ? 'slider' : 'solid') : door ? 'door' : 'solid';
        out.push({ alongX, at: alongX ? b.y : b.x, from, to, type });
      }
    }
    const kind = kindOf(a);
    const type = kind === 'balcony' ? 'rail' : ['living', 'master', 'bed', 'dining'].includes(kind) ? 'window' : 'solid';
    if (a.x === 0) out.push({ alongX: false, at: 0, from: a.y, to: a.y + a.h, type });
    if (a.x + a.w === 100) out.push({ alongX: false, at: 100, from: a.y, to: a.y + a.h, type });
    if (a.y === 0) out.push({ alongX: true, at: 0, from: a.x, to: a.x + a.w, type });
    if (a.y + a.h === 70) out.push({ alongX: true, at: 70, from: a.x, to: a.x + a.w, type });
  }
  return out;
}

/** Smoothly interpolated architectural lighting rig reacting to Day / Golden Hour / Night. */
function DynamicLighting({ light, transparentBg }: { light: Light; transparentBg: boolean }) {
  const { scene } = useThree();
  const bgRef = useRef(new THREE.Color(LIGHT_PRESETS[light].sky));
  const fogRef = useRef<THREE.Fog>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const targetSunColor = useRef(new THREE.Color());
  const targetSkyColor = useRef(new THREE.Color());
  const targetFogColor = useRef(new THREE.Color());
  const targetSunPos = useRef(new THREE.Vector3());

  useEffect(() => {
    scene.background = transparentBg ? null : bgRef.current;
  }, [scene, transparentBg]);

  useFrame((_, dt) => {
    const preset = LIGHT_PRESETS[light];
    const alpha = 1 - Math.exp(-3.2 * Math.min(dt, 0.05));

    if (!transparentBg) {
      targetSkyColor.current.set(preset.sky);
      bgRef.current.lerp(targetSkyColor.current, alpha);
    }

    if (fogRef.current) {
      targetFogColor.current.set(preset.fog);
      fogRef.current.color.lerp(targetFogColor.current, alpha);
    }
    if (ambRef.current) {
      const targetAmb = transparentBg ? preset.amb + 0.25 : preset.amb;
      ambRef.current.intensity = THREE.MathUtils.lerp(ambRef.current.intensity, targetAmb, alpha);
    }
    if (hemiRef.current) {
      const targetHemi = transparentBg ? preset.hemi + 0.2 : preset.hemi;
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, targetHemi, alpha);
      hemiRef.current.color.lerp(targetSkyColor.current.set(preset.sky), alpha);
    }
    if (dirRef.current) {
      targetSunColor.current.set(preset.sunColor);
      targetSunPos.current.set(...preset.sunPos);
      dirRef.current.intensity = THREE.MathUtils.lerp(dirRef.current.intensity, preset.sunInt, alpha);
      dirRef.current.color.lerp(targetSunColor.current, alpha);
      dirRef.current.position.lerp(targetSunPos.current, alpha);
    }
  });

  const init = LIGHT_PRESETS[light];
  return (
    <>
      {!transparentBg && <fog ref={fogRef} attach="fog" args={[init.fog, 28, 95]} />}
      <ambientLight ref={ambRef} intensity={transparentBg ? init.amb + 0.25 : init.amb} />
      <hemisphereLight
        ref={hemiRef}
        intensity={transparentBg ? init.hemi + 0.2 : init.hemi}
        color={init.sky}
        groundColor="#4a3a2c"
      />
      <directionalLight
        ref={dirRef}
        castShadow
        position={init.sunPos}
        intensity={init.sunInt}
        color={init.sunColor}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
    </>
  );
}

function Wall({ e, k, on, idx, cutaway = false }: { e: Edge; k: number; on: number; idx: number; cutaway?: boolean }) {
  const len = (e.to - e.from) * k;
  const mid = (e.from + e.to) / 2;
  const p: V = e.alongX ? [(mid - 50) * k, 0, (e.at - 35) * k] : [(e.at - 50) * k, 0, (mid - 35) * k];
  const wallH = cutaway ? 2.15 : H;

  const seg = (x: number, w: number, y: number, h: number, key: string) => {
    const ch = Math.max(0, Math.min(h, wallH - y));
    if (ch <= 0.02) return null;
    return (
      <group key={key}>
        <B p={[x, y + ch / 2, 0]} s={[w, ch, 0.12]} m="cream" />
        {/* Crisp architectural cutaway dark cap line on top edge */}
        {cutaway && y + ch >= wallH - 0.05 && (
          <B p={[x, wallH + 0.015, 0]} s={[w + 0.01, 0.03, 0.13]} m="stone" castShadow={false} />
        )}
        {y === 0 && <B p={[x, 0.05, 0]} s={[w, 0.1, 0.14]} m="dark" />}
      </group>
    );
  };

  const gap = e.type === 'door' ? Math.min(0.92, len - 0.2) : Math.min(e.type === 'slider' ? 2.8 : 1.7, len - 0.55);
  const side = Math.max(0.05, (len - gap) / 2);

  return (
    <At p={p} ry={e.alongX ? 0 : Math.PI / 2}>
      {e.type === 'rail' ? (
        <>
          <B p={[0, 0.55, 0]} s={[len, 0.96, 0.03]} m="glass" o={0.22} />
          <B p={[0, 1.05, 0]} s={[len, 0.045, 0.065]} m="brass" />
        </>
      ) : e.type === 'solid' ? (
        seg(0, len, 0, H, 'full')
      ) : (
        <>
          {[-1, 1].map((s) => seg((s * (gap + side)) / 2, side, 0, H, `s${s}`))}
          {seg(0, gap, 2.26, H - 2.26, 'top')}

          {e.type === 'window' && (
            <>
              {seg(0, gap, 0, 0.86, 'sill')}
              <B p={[0, 1.56, 0]} s={[gap, 1.4, 0.02]} m="glass" o={0.14} />
              <B p={[0, 1.56, 0]} s={[0.04, 1.4, 0.06]} m="brass" />
              {/* Gently swaying sheer curtains framing both sides */}
              {gap > 0.9 &&
                [-1, 1].map((s) => (
                  <group key={s}>
                    <SheerCurtain position={[s * (gap / 2 + 0.02), 1.32, -0.14]} width={0.44} height={2.38} phase={idx * 0.7 + s} />
                    <SheerCurtain position={[s * (gap / 2 + 0.02), 1.32, 0.14]} width={0.44} height={2.38} phase={idx * 0.9 - s} />
                  </group>
                ))}
            </>
          )}

          {e.type === 'slider' && (
            <>
              {[
                [-gap / 4, -0.03],
                [-gap / 5, 0.03],
              ].map(([x, z]) => (
                <group key={z}>
                  <B p={[x, 1.13, z]} s={[gap / 2, 2.22, 0.022]} m="glass" o={0.18} />
                  {[-1, 1].map((s) => (
                    <B key={s} p={[x + (s * gap) / 4, 1.13, z]} s={[0.04, 2.26, 0.04]} m="brass" />
                  ))}
                </group>
              ))}
              {/* Breeze-swept sheer drapery on balcony slider doors */}
              {[-1, 1].map((s) => (
                <SheerCurtain
                  key={s}
                  position={[s * (gap / 2 - 0.12), 1.24, -0.15]}
                  width={0.58}
                  height={2.32}
                  phase={idx * 1.1 + s * 1.4}
                />
              ))}
            </>
          )}

          {e.type === 'door' && <B p={[0, 2.28, 0]} s={[gap + 0.12, 0.06, 0.14]} m="brass" glow={on * 0.25} />}
        </>
      )}
    </At>
  );
}

/** Soft warm ceiling cove glow strip inside luxury rooms. */
function CoveCeiling({ w, d, on, kind }: { w: number; d: number; on: number; kind: string }) {
  const matRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const base = kind === 'bath' ? Math.max(0.75, on * 1.9 + 0.5) : Math.max(0.28, on * 1.65);
    const val = base * (0.92 + Math.sin(clock.elapsedTime * 1.05 + w) * 0.08);
    matRefs.current.forEach((m) => {
      if (m) m.emissiveIntensity = val;
    });
  });

  const iw = Math.max(0.4, w - 0.48);
  const id = Math.max(0.4, d - 0.48);
  const thick = 0.045;

  return (
    <group>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#f5efe4" emissive="#f2e6d0" emissiveIntensity={0.08 + on * 0.08} />
      </mesh>
      {/* Perimeter cove LED glow */}
      {[
        { p: [0, H - 0.015, -id / 2] as V, s: [iw, 0.02, thick] as V },
        { p: [0, H - 0.015, id / 2] as V, s: [iw, 0.02, thick] as V },
        { p: [-iw / 2, H - 0.015, 0] as V, s: [thick, 0.02, id] as V },
        { p: [iw / 2, H - 0.015, 0] as V, s: [thick, 0.02, id] as V },
      ].map((bar, i) => (
        <mesh key={i} position={bar.p} scale={bar.s}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            ref={(el) => {
              matRefs.current[i] = el;
            }}
            color="#fff4df"
            emissive="#ffc97a"
            emissiveIntensity={kind === 'bath' ? Math.max(0.75, on * 1.9 + 0.5) : Math.max(0.28, on * 1.65)}
          />
        </mesh>
      ))}
      <C p={[0, H - 0.012, 0]} r={0.14} h={0.02} m="cream" glow={Math.max(0.3, on * 2.2)} />
    </group>
  );
}

function Furnish({ room, k, unit, on }: { room: Room; k: number; unit: Unit; on: number }) {
  const w = room.w * k - 0.1;
  const d = room.h * k - 0.1;
  const kind = kindOf(room);
  const seats = unit.type === '3 BHK' ? 6 : 4;

  if (kind === 'kitchen') return <Kitchen w={w} d={d} on={on} />;
  if (kind === 'bath') return <Bathroom w={w} d={d} on={on} />;
  if (kind === 'dining') return <Dining seats={seats} on={on} />;
  if (kind === 'utility') {
    return (
      <group>
        <B p={[-w / 2 + 0.4, 0.45, 0]} s={[0.65, 0.9, 0.65]} m="ceramic" />
        <At p={[-w / 2 + 0.4, 0.55, 0.34]}>
          <B p={[0, 0, 0]} s={[0.35, 0.35, 0.03]} m="black" />
        </At>
        <B p={[w / 2 - 0.35, 0.9, 0]} s={[0.5, 1.8, 0.8]} m="cream" />
      </group>
    );
  }
  if (kind === 'balcony') {
    return (
      <group>
        {/* Wood-slat deck tiles across balcony floor */}
        {Array.from({ length: Math.max(4, Math.floor(w / 0.24)) }, (_, i) => (
          <B
            key={`slat-${i}`}
            p={[-w / 2 + 0.12 + i * 0.24, 0.008, 0]}
            s={[0.2, 0.016, d - 0.04]}
            m={i % 2 === 0 ? 'wood' : 'walnut'}
            castShadow={false}
          />
        ))}
        {/* Side table with coffee cups */}
        <C p={[0, 0.52, 0]} r={0.32} h={0.04} m="marble" />
        <C p={[0, 0.26, 0]} r={0.03} h={0.52} m="brass" />
        <C p={[-0.1, 0.57, 0.04]} r={0.038} h={0.07} m="ceramic" />
        <C p={[0.09, 0.57, -0.05]} r={0.038} h={0.07} m="cream" />
        {/* Wicker lounge chairs with cream cushions */}
        {[-1, 1].map((s) => (
          <At key={s} p={[s * 0.78, 0, 0]} ry={(s * Math.PI) / 2}>
            <WickerChair />
          </At>
        ))}
        {/* Gently swaying potted balcony plants */}
        {[-1, 1].map((s) => (
          <At key={s} p={[s * Math.max(0.95, w / 2 - 0.36), 0, 0]}>
            <Plant scale={1.15} breeze={1.35} phase={s * 1.4} />
          </At>
        ))}
      </group>
    );
  }
  if (kind === 'living') {
    const small = unit.type === '1 BHK';
    const z = small ? d / 2 - 2.2 : 0;
    return (
      <group>
        <At p={[0, 0, z]}>
          <At p={[-w / 2 + 0.28, 0, 0]} ry={Math.PI / 2}>
            <TV on={on} />
          </At>
          <At p={[w / 2 - 0.68, 0, 0]} ry={Math.PI / 2}>
            <Sofa w={Math.min(2.45, d - 0.85)} />
          </At>
          {!small && (
            <At p={[w / 2 - 1.58, 0, -1.16]} ry={Math.PI}>
              <Sofa w={1.35} />
            </At>
          )}
          <B p={[0, 0.01, 0]} s={[Math.min(w - 1.35, 2.9), 0.02, 2.45]} m="cream" />
          <At p={[0, 0, 0]} ry={Math.PI / 2}>
            <CoffeeTable />
          </At>
        </At>
        <At p={[w / 2 - 0.36, 0, d / 2 - 0.36]}>
          <Lamp on={Math.max(0.35, on * 1.5)} />
        </At>
        <At p={[-w / 2 + 0.38, 0, d / 2 - 0.38]}>
          <Plant scale={1.08} breeze={0.85} phase={0.6} />
        </At>
        <At p={[w / 2 - 0.09, 1.62, z]} ry={-Math.PI / 2}>
          <Art />
        </At>
        {small && (
          <At p={[0, 0, -d / 2 + 1.2]}>
            <Dining seats={4} on={on} />
          </At>
        )}
      </group>
    );
  }
  if (kind === 'passage') {
    return (
      <At p={[0, 1.55, -d / 2 + 0.09]}>
        <Art />
      </At>
    );
  }
  const bw = kind === 'master' && unit.type !== '1 BHK' ? 1.85 : 1.5;
  return (
    <group>
      <At p={[0, 0, -d / 2 + 1.2]}>
        <Rug w={Math.min(w - 0.4, bw + 0.9)} d={Math.min(d - 0.5, 2.3)} />
      </At>
      <At p={[0, 0, -d / 2 + 1.12]}>
        <Bed w={bw} on={on} />
      </At>
      <At p={[0, 0, d / 2 - 0.36]}>
        <Wardrobe w={Math.min(1.85, w - 1.1)} />
      </At>
      <At p={[-w / 2 + 0.32, 0, d / 2 - 1.3]} ry={Math.PI / 2}>
        <Desk study={room.id === 'bed2'} on={on} />
      </At>
    </group>
  );
}

/** Dubai-inspired skyline backdrop surrounding the high-rise residence. */
function Backdrop({ night }: { night: boolean }) {
  const towers = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const a = (i / 42) * Math.PI * 2;
        const r = 46 + (i % 5) * 5;
        const h = 10 + ((i * 7) % 24);
        const w = 3.2 + (i % 3) * 1.1;
        return { a, r, h, w, x: Math.cos(a) * r, z: Math.sin(a) * r };
      }),
    []
  );

  return (
    <group>
      {towers.map((t, i) => (
        <group key={i} position={[t.x, -10, t.z]}>
          <mesh position={[0, t.h / 2, 0]}>
            <boxGeometry args={[t.w, t.h, t.w]} />
            <meshStandardMaterial color={night ? '#121b30' : '#8596a8'} metalness={0.3} roughness={0.5} />
          </mesh>
          {night &&
            [0.25, 0.5, 0.72, 0.9].map((f) => (
              <mesh key={f} position={[-Math.cos(t.a) * (t.w * 0.55), t.h * f, -Math.sin(t.a) * (t.w * 0.55)]}>
                <sphereGeometry args={[0.19, 6, 6]} />
                <meshBasicMaterial color="#ffd793" />
              </mesh>
            ))}
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -10, 0]}>
        <circleGeometry args={[105, 64]} />
        <meshStandardMaterial color={night ? '#0c1522' : '#7b8c80'} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Projects 3D room callout positions directly onto crisp DOM pills outside Canvas. */
function LabelProjector({
  items,
  labelRefs,
}: {
  items: { room: Room; label: string; pos: V }[];
  labelRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
}) {
  const { camera, size } = useThree();
  const vec = useRef(new THREE.Vector3());

  useFrame(() => {
    for (const item of items) {
      const el = labelRefs.current[item.room.id];
      if (!el) continue;
      vec.current.set(item.pos[0], item.pos[1], item.pos[2]).project(camera);
      const visible = vec.current.z >= -1 && vec.current.z <= 1;
      if (!visible) {
        el.style.opacity = '0';
        continue;
      }
      const sx = (vec.current.x * 0.5 + 0.5) * size.width;
      const sy = (-vec.current.y * 0.5 + 0.5) * size.height;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

/** Smooth camera controller with eased room glides, idle architectural breathing & pause-on-drag. */
function Rig({
  room,
  k,
  dollhouse,
  walking,
  walkPaused,
  resetKey,
}: {
  room: Room;
  k: number;
  dollhouse: boolean;
  walking: boolean;
  walkPaused: boolean;
  resetKey: number;
}) {
  const camera = useThree((s) => s.camera);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flying = useRef(true);
  const dragging = useRef(false);
  const elapsedRef = useRef(0);
  const lastInteraction = useRef(0);
  const reducedMotionRef = useRef(false);
  const basePos = useRef(new THREE.Vector3());
  const baseTarget = useRef(new THREE.Vector3());
  const breathingPos = useRef(new THREE.Vector3());
  const breathingTarget = useRef(new THREE.Vector3());
  const reach = useRef(1);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const x = (room.x + room.w / 2 - 50) * k;
    const z = (room.y + room.h / 2 - 35) * k;
    reach.current = Math.max(0.45, (Math.min(room.w, room.h) * k) / 2 - 0.55);

    if (dollhouse) {
      baseTarget.current.set(0, 0.35, 0);
      // Higher isometric angle so living sofa, dining chandelier, master bed & round mirror read clearly
      basePos.current.set(-100 * k * 0.68, 100 * k * 1.18, 100 * k * 1.02);
    } else {
      const kind = kindOf(room);
      const eyeY = kind === 'bath' ? 1.48 : kind === 'balcony' ? 1.4 : 1.38;
      baseTarget.current.set(x, kind === 'bath' ? 1.15 : 1.18, z - (kind === 'balcony' ? 0.1 : 0.25));
      basePos.current.set(x + reach.current * 0.22, eyeY + reach.current * 0.16, z + reach.current * 0.94);
    }
    flying.current = true;
  }, [room, k, dollhouse, resetKey]);

  useFrame(({ clock }, dt) => {
    const c = controlsRef.current;
    if (!c) return;
    elapsedRef.current = clock.elapsedTime;
    const safeDt = Math.min(dt, 0.05);

    if (flying.current) {
      c.enabled = false;
      const t = 1 - Math.exp(-(walking ? 2.6 : 4.2) * safeDt);
      camera.position.lerp(basePos.current, t);
      c.target.lerp(baseTarget.current, t);
      camera.lookAt(c.target);

      if (camera.position.distanceTo(basePos.current) < 0.04) {
        flying.current = false;
        c.minDistance = dollhouse ? 5 : 0.28;
        c.maxDistance = dollhouse ? 32 : Math.max(0.9, reach.current * 1.35);
        c.minPolarAngle = dollhouse ? 0 : 0.95;
        c.maxPolarAngle = dollhouse ? 1.1 : 1.82;
        c.enabled = !walking;
        c.update();
      }
      return;
    }

    // Subtle idle architectural breathing / slow pan when stationary (or during walkthrough)
    const now = clock.elapsedTime;
    const idleEnough = now - lastInteraction.current > 3.2;
    if (
      !reducedMotionRef.current &&
      ((walking && !walkPaused) || (!dragging.current && idleEnough))
    ) {
      const amp = dollhouse ? 0.45 : walking ? 0.22 : 0.1;
      const swayX = Math.sin(now * 0.36) * amp;
      const swayY = Math.cos(now * 0.28) * (dollhouse ? 0.12 : 0.045);
      const swayZ = Math.sin(now * 0.24) * (amp * 0.4);

      if (walking && !walkPaused) {
        breathingPos.current.set(
          basePos.current.x + swayX,
          basePos.current.y + swayY,
          basePos.current.z + swayZ
        );
        breathingTarget.current.set(
          baseTarget.current.x + Math.sin(now * 0.26) * 0.14,
          baseTarget.current.y,
          baseTarget.current.z
        );
        const smooth = 1 - Math.exp(-1.6 * safeDt);
        camera.position.lerp(breathingPos.current, smooth);
        c.target.lerp(breathingTarget.current, smooth);
        camera.lookAt(c.target);
      } else if (!dollhouse) {
        // Gentle slow idle orbital pan around target without fighting the user
        const offset = camera.position.clone().sub(c.target);
        offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, safeDt * 0.045);
        camera.position.copy(c.target).add(offset);
        camera.lookAt(c.target);
        c.update();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      onStart={() => {
        dragging.current = true;
        flying.current = false;
      }}
      onEnd={() => {
        dragging.current = false;
        lastInteraction.current = elapsedRef.current;
      }}
    />
  );
}

interface Props {
  unit: Unit;
  light: Light;
  setLight: (l: Light) => void;
  onRoom: (r: Room) => void;
  onBook: () => void;
  onBack: () => void;
  availableAssets?: string[];
  studioMode?: boolean;
  externalWalking?: boolean;
  onToggleWalking?: (val: boolean) => void;
  externalDollhouse?: boolean;
  onToggleDollhouse?: (val: boolean) => void;
  activeRoomId?: string | null;
  onActiveRoomChange?: (r: Room) => void;
  resetKey?: number;
}

export default function InteriorScene({
  unit,
  light,
  setLight,
  onRoom,
  onBook,
  onBack,
  availableAssets,
  studioMode = false,
  externalWalking,
  onToggleWalking,
  externalDollhouse,
  onToggleDollhouse,
  activeRoomId,
  onActiveRoomChange,
  resetKey = 0,
}: Props) {
  const walkthrough = useMemo(() => getWalkthroughOrder(unit), [unit]);
  const [internalRoomId, setInternalRoomId] = useState(() => walkthrough[0]?.id ?? unit.rooms[0].id);
  const [internalDollhouse, setInternalDollhouse] = useState(studioMode);
  const [plan, setPlan] = useState(false);
  const [internalWalking, setInternalWalking] = useState(false);
  const [walkPaused, setWalkPaused] = useState(false);
  const [walkProgress, setWalkProgress] = useState(0);

  const roomId = activeRoomId ?? internalRoomId;
  const dollhouse = externalDollhouse ?? internalDollhouse;
  const walking = externalWalking ?? internalWalking;

  const setDollhouse = useCallback(
    (val: boolean) => {
      setInternalDollhouse(val);
      onToggleDollhouse?.(val);
    },
    [onToggleDollhouse]
  );

  const setWalking = useCallback(
    (val: boolean) => {
      setInternalWalking(val);
      onToggleWalking?.(val);
    },
    [onToggleWalking]
  );

  const selectRoom = useCallback(
    (r: Room) => {
      setInternalRoomId(r.id);
      onActiveRoomChange?.(r);
    },
    [onActiveRoomChange]
  );

  const room = unit.rooms.find((r) => r.id === roomId) ?? unit.rooms[0];
  const walkIndex = Math.max(0, walkthrough.findIndex((r) => r.id === room.id));
  const k = Math.sqrt((unit.sqft * 0.0929) / 7000); // metres per plan unit
  const night = light === 'night';
  const preset = LIGHT_PRESETS[light];
  const roomEdges = useMemo(() => computeEdges(unit.rooms), [unit.rooms]);
  const media = resolveRoomMedia(room, availableAssets);

  // Defer unit reset callbacks cleanly so React 19 never unmounts/updates mid-render
  useEffect(() => {
    const first = walkthrough[0] ?? unit.rooms[0];
    setInternalRoomId(first.id);
    setInternalWalking(false);
    setWalkPaused(false);
    setInternalDollhouse(studioMode);
    const id = window.setTimeout(() => {
      onActiveRoomChange?.(first);
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id]);

  const stepWalk = useCallback(
    (delta: number) => {
      const nextIdx = (walkIndex + delta + walkthrough.length) % walkthrough.length;
      const nextRoom = walkthrough[nextIdx];
      selectRoom(nextRoom);
      setDollhouse(false);
      setWalkProgress(0);
    },
    [walkIndex, walkthrough, selectRoom, setDollhouse]
  );

  // Guided Walkthrough timer advancing smoothly across every room (including bathroom!)
  useEffect(() => {
    if (!walking || walkPaused || dollhouse) return;
    const durationMs = 5600;
    const tickMs = 100;
    let elapsed = 0;
    setWalkProgress(0);
    const id = window.setInterval(() => {
      elapsed += tickMs;
      setWalkProgress(Math.min(100, (elapsed / durationMs) * 100));
      if (elapsed >= durationMs) {
        elapsed = 0;
        stepWalk(1);
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [walking, walkPaused, dollhouse, roomId, stepWalk]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') stepWalk(1);
      else if (e.key === 'ArrowLeft') stepWalk(-1);
      else if (e.key === 'Escape' && walking) {
        setWalking(false);
        setWalkPaused(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepWalk, walking]);

  const glassClass = light === 'day' ? 'glass-light' : light === 'golden' ? 'glass-golden' : 'glass';

  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const calloutRooms = useMemo(() => {
    return unit.rooms
      .map((r) => {
        const label =
          r.id === 'living'
            ? 'Living Area'
            : r.id === 'master' || r.id === 'bed1'
            ? 'Master Suite'
            : r.id === 'bath1' || r.id === 'bath'
            ? 'Ensuite Bathroom'
            : r.id === 'balcony'
            ? 'Balcony'
            : null;
        if (!label) return null;
        return {
          room: r,
          label,
          pos: [
            (r.x + r.w / 2 - 50) * k,
            r.id === 'balcony' ? 1.15 : 1.55,
            (r.y + r.h / 2 - 35) * k,
          ] as V,
        };
      })
      .filter((x): x is { room: Room; label: string; pos: V } => x !== null);
  }, [unit.rooms, k]);

  return (
    <div className="absolute inset-0 z-10">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [-100 * k * 0.68, 100 * k * 1.18, 100 * k * 1.02], fov: studioMode ? 42 : 66, near: 0.05 }}
        gl={{ antialias: true, alpha: studioMode && dollhouse, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
      >
        <DynamicLighting light={light} transparentBg={studioMode && dollhouse} />
        <InteriorResourceProvider>
          {/* Solid cutaway plinth base rim so dollhouse floats like a real maquette */}
          {studioMode && dollhouse && (
            <B p={[0, -0.18, 0]} s={[100 * k + 0.24, 0.16, 70 * k + 0.24]} m="dark" receiveShadow={false} castShadow={false} />
          )}

          {unit.rooms.map((r) => {
            const x = (r.x + r.w / 2 - 50) * k;
            const z = (r.y + r.h / 2 - 35) * k;
            const rw = r.w * k;
            const rd = r.h * k;
            const kind = kindOf(r);
            const wet = ['bath', 'kitchen', 'utility', 'balcony'].includes(kind);

            return (
              <group key={r.id} position={[x, 0, z]}>
                {/* Floor slab: travertine in baths/wet zones, wood elsewhere */}
                <B
                  p={[0, -0.05, 0]}
                  s={[rw, 0.1, rd]}
                  m={kind === 'bath' ? 'travertine' : wet ? 'marble' : 'wood'}
                />
                {/* Large-format travertine marble tile seams */}
                {wet && kind !== 'balcony' && (
                  <>
                    {Array.from({ length: Math.max(0, Math.floor(rw / 0.8)) }, (_, i) => (
                      <B key={`gx-${i}`} p={[(i + 1) * 0.8 - rw / 2, 0.002, 0]} s={[0.008, 0.002, rd]} m="stone" castShadow={false} />
                    ))}
                    {Array.from({ length: Math.max(0, Math.floor(rd / 0.8)) }, (_, i) => (
                      <B key={`gz-${i}`} p={[0, 0.002, (i + 1) * 0.8 - rd / 2]} s={[rw, 0.002, 0.008]} m="stone" castShadow={false} />
                    ))}
                  </>
                )}
                {/* Bathroom marble feature bands */}
                {kind === 'bath' &&
                  [0.62, 1.24, 1.86].map((y) => (
                    <B key={y} p={[0, y, -rd / 2 + 0.06]} s={[rw - 0.1, 0.014, 0.008]} m="brass" />
                  ))}

                <Furnish room={r} k={k} unit={unit} on={preset.lampOn} />

                {!dollhouse && kind !== 'balcony' && <CoveCeiling w={rw} d={rd} on={preset.lampOn} kind={kind} />}

                {kind !== 'balcony' && (
                  <pointLight
                    position={[0, 2.35, 0]}
                    color={kind === 'bath' ? '#fff0d6' : '#ffc882'}
                    intensity={(kind === 'bath' ? 0.8 + preset.lampOn * 4.5 : preset.lampOn * 5.2)}
                    distance={Math.max(rw, rd) + 1.8}
                    decay={1.65}
                  />
                )}
              </group>
            );
          })}

          {roomEdges.map((e, i) => (
            <Wall key={`${unit.id}-${i}`} e={e} k={k} on={preset.lampOn} idx={i} cutaway={studioMode && dollhouse} />
          ))}

          {!(studioMode && dollhouse) && <Backdrop night={night} />}
        </InteriorResourceProvider>

        {studioMode && dollhouse && (
          <LabelProjector items={calloutRooms} labelRefs={labelRefs} />
        )}

        <Rig
          room={room}
          k={k}
          dollhouse={dollhouse}
          walking={walking}
          walkPaused={walkPaused}
          resetKey={resetKey}
        />
      </Canvas>

      {/* Pure DOM projected callout pills (zero React 19 nested root unmount issues) */}
      {studioMode && dollhouse && (
        <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
          {calloutRooms.map(({ room: r, label }) => (
            <button
              key={r.id}
              ref={(el) => {
                labelRefs.current[r.id] = el;
              }}
              type="button"
              onClick={() => {
                selectRoom(r);
                setDollhouse(false);
              }}
              style={{ transform: 'translate3d(-999px, -999px, 0)' }}
              className="pointer-events-auto absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/20 bg-[#161513]/90 px-2.5 py-1 text-[10px] font-medium tracking-wide text-[#F2ECE1] shadow-lg backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:text-[#E5C76B]"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Studio mode keeps floating controls ultra-minimal; standalone mode renders full chrome */}
      {!studioMode && (
      <>
      {/* Top Left Navigation */}
      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <button className={`${glassClass} pill`} onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tower
        </button>
        <div className={`${glassClass} hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs sm:flex`}>
          <span className="serif text-base text-[#E5C76B]">Unit {unit.id}</span>
          <span className="text-[#A8A29E]/75">•</span>
          <span className="text-white/80">{unit.type} {unit.name}</span>
        </div>
      </div>

      {/* Top Right Toolbar */}
      <div className="absolute right-3 top-3 flex max-w-[65%] flex-wrap justify-end gap-1.5">
        <div className={`${glassClass} flex items-center gap-0.5 rounded-full p-1`}>
          {(
            [
              { id: 'day', label: 'Day', Icon: Sun },
              { id: 'golden', label: 'Golden', Icon: Sunset },
              { id: 'night', label: 'Night', Icon: Moon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              className={`pill border-0 px-2.5 py-1 ${light === id ? 'pill-on' : ''}`}
              onClick={() => setLight(id)}
              aria-pressed={light === id}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        <button
          className={`${glassClass} pill ${walking ? 'pill-on' : ''}`}
          onClick={() => {
            if (walking) {
              setWalking(false);
              setWalkPaused(false);
            } else {
              setDollhouse(false);
              setWalking(true);
              setWalkPaused(false);
            }
          }}
        >
          <Compass className="h-3.5 w-3.5" />
          {walking ? 'Exit Walkthrough' : 'Guided Walkthrough'}
        </button>

        <button
          className={`${glassClass} pill ${dollhouse ? 'pill-on' : ''}`}
          onClick={() => {
            setWalking(false);
            setDollhouse(!dollhouse);
          }}
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dollhouse</span>
        </button>

        <button className={`${glassClass} pill ${plan ? 'pill-on' : ''}`} onClick={() => setPlan((v) => !v)}>
          <MapIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Floor Plan</span>
        </button>

        <button className={`${glassClass} pill`} onClick={onBook}>
          <Calendar className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Book Visit</span>
        </button>
      </div>

      {/* Synchronized Floor Plan Overlay */}
      {plan && (
        <div className={`${glassClass} animate-fade-in-up absolute right-3 top-16 w-72 p-3.5`}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#E5C76B]">Interactive Floor Plan</span>
            <button className="text-[11px] text-[#A8A29E] hover:text-white" onClick={() => setPlan(false)}>
              Hide
            </button>
          </div>
          <FloorPlanSVG
            unit={unit}
            activeRoomId={dollhouse ? null : room.id}
            onRoom={(r) => {
              selectRoom(r);
              setDollhouse(false);
              setWalking(false);
            }}
            availableAssets={availableAssets}
          />
          <p className="mt-2 text-[11px] text-[#A8A29E]">
            Click any room zone to fly straight there. Open Cinema Media for animated renders.
          </p>
        </div>
      )}

      {/* Guided Walkthrough HUD Overlay */}
      {walking && !dollhouse && (
        <div className={`${glassClass} animate-fade-in-up pointer-events-auto absolute left-4 bottom-20 max-w-sm p-3.5`}>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E5C76B]">
              Guided Walkthrough · {walkIndex + 1} / {walkthrough.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous room"
                className="rounded-full p-1 text-white/75 hover:bg-white/10 hover:text-white"
                onClick={() => stepWalk(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={walkPaused ? 'Resume walkthrough' : 'Pause walkthrough'}
                className="rounded-full bg-[#D4AF37]/20 p-1 text-[#E5C76B] hover:bg-[#D4AF37]/35"
                onClick={() => setWalkPaused((p) => !p)}
              >
                {walkPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Next room"
                className="rounded-full p-1 text-white/75 hover:bg-white/10 hover:text-white"
                onClick={() => stepWalk(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <h3 className="serif mt-1 text-2xl text-[#F2ECE1]">{room.name}</h3>
          {room.caption && <p className="mt-0.5 text-xs text-white/70">{room.caption}</p>}
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#D4AF37] to-[#f2daa4] transition-[width] duration-100"
              style={{ width: `${walkProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Compact Active Room Action Pill (Cinema Media) when not in dollhouse */}
      {!dollhouse && !walking && (
        <div className={`${glassClass} absolute left-3 bottom-20 flex items-center gap-3 px-3.5 py-2`}>
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#E5C76B]">Active Space</p>
            <p className="serif text-lg leading-tight">{room.name}</p>
          </div>
          <button
            className="pill pill-on"
            onClick={() => onRoom(room)}
            title={`Inspect ${room.name} animated render`}
          >
            {media.video ? <Film className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {media.video ? 'Watch Clip' : 'Cinema View'}
          </button>
        </div>
      )}

      {/* Bottom Room Selector Rail */}
      <nav
        aria-label={`Rooms in unit ${unit.id}`}
        className={`${glassClass} luxe-scroll absolute bottom-3 left-1/2 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full p-1.5`}
      >
        {walkthrough.map((r) => {
          const active = !dollhouse && room.id === r.id;
          return (
            <button
              key={r.id}
              className={`pill whitespace-nowrap ${active ? 'pill-on' : 'border-transparent'}`}
              onClick={() => {
                selectRoom(r);
                setDollhouse(false);
                setWalkProgress(0);
              }}
            >
              {r.name}
            </button>
          );
        })}
      </nav>

      {/* Subtle architectural disclaimer */}
      <p className="pointer-events-none fixed bottom-1 right-3 hidden text-[10px] text-[#A8A29E]/75 lg:block">
        3D interiors &amp; AI renders are indicative architectural visualizations.
      </p>
      </>
      )}

      {/* Subtle guided walkthrough mini bar inside Studio Mode */}
      {studioMode && walking && !dollhouse && (
        <div className="glass animate-fade-in-up absolute bottom-20 left-5 z-20 flex items-center gap-3 px-4 py-2.5">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#E5C76B]">
              Walkthrough · {walkIndex + 1}/{walkthrough.length}
            </p>
            <p className="serif text-lg leading-tight text-[#F2ECE1]">{room.name}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous room"
              onClick={() => stepWalk(-1)}
              className="rounded-full p-1 text-[#A8A29E] hover:bg-white/10 hover:text-[#F2ECE1]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={walkPaused ? 'Resume walkthrough' : 'Pause walkthrough'}
              onClick={() => setWalkPaused((p) => !p)}
              className="rounded-full bg-[#D4AF37]/20 p-1 text-[#E5C76B]"
            >
              {walkPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Next room"
              onClick={() => stepWalk(1)}
              className="rounded-full p-1 text-[#A8A29E] hover:bg-white/10 hover:text-[#F2ECE1]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
