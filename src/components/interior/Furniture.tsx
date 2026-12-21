'use client';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type V = [number, number, number];

const PALETTE = {
  wood: { color: '#9A6B43', roughness: 0.52, metalness: 0.04 },
  walnut: { color: '#543622', roughness: 0.46, metalness: 0.06 },
  taupe: { color: '#8C8175', roughness: 0.72, metalness: 0.03 },
  wicker: { color: '#7A5B3E', roughness: 0.88, metalness: 0.02 },
  dark: { color: '#241D18', roughness: 0.45, metalness: 0.08 },
  fabric: { color: '#B7AEA0', roughness: 0.94, metalness: 0 },
  boucle: { color: '#DDD5C7', roughness: 0.96, metalness: 0 },
  cream: { color: '#F2ECE1', roughness: 0.86, metalness: 0 },
  travertine: { color: '#E4DBCA', roughness: 0.34, metalness: 0.04 },
  rust: { color: '#A86448', roughness: 0.88, metalness: 0 },
  sage: { color: '#7C9082', roughness: 0.9, metalness: 0 },
  emerald: { color: '#1E4D40', roughness: 0.82, metalness: 0.04 },
  brass: { color: '#D4AF37', roughness: 0.22, metalness: 0.92 },
  metal: { color: '#B8BCC2', roughness: 0.24, metalness: 0.88 },
  black: { color: '#121316', roughness: 0.24, metalness: 0.46 },
  ceramic: { color: '#F7F5F0', roughness: 0.1, metalness: 0.04 },
  marble: { color: '#EFEAE2', roughness: 0.14, metalness: 0.06 },
  stone: { color: '#454950', roughness: 0.28, metalness: 0.12 },
  leaf: { color: '#2F6644', roughness: 0.78, metalness: 0 },
  leafLight: { color: '#4C845E', roughness: 0.76, metalness: 0 },
  glass: { color: '#D6EAF2', roughness: 0.06, metalness: 0.12 },
} as const;

export type MatName = keyof typeof PALETTE;

interface ResourceRegistry {
  materials: Record<MatName, THREE.MeshStandardMaterial>;
  boxGeo: THREE.BoxGeometry;
  cylGeo: THREE.CylinderGeometry;
  sphereGeo: THREE.SphereGeometry;
  icoGeo: THREE.IcosahedronGeometry;
}

const ResourceCtx = createContext<ResourceRegistry | null>(null);

export function InteriorResourceProvider({ children }: { children: ReactNode }) {
  const registry = useMemo<ResourceRegistry>(() => {
    const materials = {} as Record<MatName, THREE.MeshStandardMaterial>;
    (Object.keys(PALETTE) as MatName[]).forEach((key) => {
      const spec = PALETTE[key];
      materials[key] = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: spec.roughness,
        metalness: spec.metalness,
      });
    });
    return {
      materials,
      boxGeo: new THREE.BoxGeometry(1, 1, 1),
      cylGeo: new THREE.CylinderGeometry(1, 1, 1, 20),
      sphereGeo: new THREE.SphereGeometry(1, 16, 12),
      icoGeo: new THREE.IcosahedronGeometry(1, 1),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(registry.materials).forEach((mat) => mat.dispose());
      registry.boxGeo.dispose();
      registry.cylGeo.dispose();
      registry.sphereGeo.dispose();
      registry.icoGeo.dispose();
    };
  }, [registry]);

  return <ResourceCtx.Provider value={registry}>{children}</ResourceCtx.Provider>;
}

function useRes(): ResourceRegistry {
  const ctx = useContext(ResourceCtx);
  if (!ctx) {
    throw new Error('Furniture components must be rendered inside InteriorResourceProvider');
  }
  return ctx;
}

/** Shared box primitive using memoized unit box geometry & cached/disposed material. */
export function B({
  p,
  s,
  m = 'wood',
  glow = 0,
  o = 1,
  emissive = '#ffcb86',
  castShadow = true,
  receiveShadow = true,
}: {
  p: V;
  s: V;
  m?: MatName;
  glow?: number;
  o?: number;
  emissive?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const res = useRes();
  const isCustom = glow > 0 || o < 1;

  if (!isCustom) {
    return (
      <mesh
        position={p}
        scale={s}
        geometry={res.boxGeo}
        material={res.materials[m]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />
    );
  }

  const spec = PALETTE[m];
  return (
    <mesh position={p} scale={s} geometry={res.boxGeo} castShadow={o === 1 && castShadow} receiveShadow={receiveShadow}>
      <meshStandardMaterial
        color={spec.color}
        roughness={spec.roughness}
        metalness={spec.metalness}
        emissive={emissive}
        emissiveIntensity={glow}
        transparent={o < 1}
        opacity={o}
        depthWrite={o > 0.5}
      />
    </mesh>
  );
}

/** Shared cylinder primitive. Supports tapered cones when `top !== r`. */
export function C({
  p,
  r,
  h,
  m = 'metal',
  top = r,
  glow = 0,
  emissive = '#ffcb86',
}: {
  p: V;
  r: number;
  h: number;
  m?: MatName;
  top?: number;
  glow?: number;
  emissive?: string;
}) {
  const res = useRes();
  const spec = PALETTE[m];
  const tapered = Math.abs(top - r) > 0.001;

  if (!tapered && glow <= 0) {
    return (
      <mesh
        position={p}
        scale={[r, h, r]}
        geometry={res.cylGeo}
        material={res.materials[m]}
        castShadow
        receiveShadow
      />
    );
  }

  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[top, r, h, 20]} />
      <meshStandardMaterial
        color={spec.color}
        roughness={spec.roughness}
        metalness={spec.metalness}
        emissive={emissive}
        emissiveIntensity={glow}
      />
    </mesh>
  );
}

export const At = ({ p, ry = 0, children }: { p: V; ry?: number; children: ReactNode }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {children}
  </group>
);

const legs = (w: number, d: number, h: number, m: MatName = 'dark') =>
  [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => <C key={`${x}${z}`} p={[(x * w) / 2, h / 2, (z * d) / 2]} r={0.022} h={h} m={m} />)
  );

/** Gentle continuous breeze-swaying potted plant (used on balcony & indoor corners). */
export function Plant({ scale = 1, breeze = 1, phase = 0 }: { scale?: number; breeze?: number; phase?: number }) {
  const foliageRef = useRef<THREE.Group>(null);
  const res = useRes();

  useFrame(({ clock }) => {
    if (!foliageRef.current) return;
    const t = clock.elapsedTime + phase;
    foliageRef.current.rotation.z = Math.sin(t * 1.15) * 0.042 * breeze + Math.sin(t * 2.3) * 0.012 * breeze;
    foliageRef.current.rotation.x = Math.cos(t * 0.9) * 0.028 * breeze;
  });

  return (
    <group scale={scale}>
      {/* Fluted ceramic planter with brass base rim */}
      <C p={[0, 0.02, 0]} r={0.14} h={0.04} m="brass" />
      <C p={[0, 0.2, 0]} r={0.13} top={0.185} h={0.36} m="cream" />
      <C p={[0, 0.37, 0]} r={0.16} h={0.03} m="dark" />
      {/* Swaying foliage canopy */}
      <group ref={foliageRef} position={[0, 0.38, 0]}>
        <C p={[0, 0.14, 0]} r={0.018} top={0.012} h={0.28} m="walnut" />
        <mesh position={[0, 0.36, 0]} scale={0.2} geometry={res.icoGeo} material={res.materials.leaf} castShadow />
        <mesh position={[0.13, 0.24, 0.05]} scale={0.15} geometry={res.icoGeo} material={res.materials.leafLight} castShadow />
        <mesh position={[-0.12, 0.26, -0.08]} scale={0.16} geometry={res.icoGeo} material={res.materials.leaf} castShadow />
        <mesh position={[0.04, 0.44, -0.08]} scale={0.13} geometry={res.icoGeo} material={res.materials.leafLight} castShadow />
      </group>
    </group>
  );
}

/** Gently swaying sheer ivory curtain panel for living, master bedroom, and balcony windows. */
export function SheerCurtain({
  position,
  width = 0.44,
  height = 2.38,
  phase = 0,
}: {
  position: V;
  width?: number;
  height?: number;
  phase?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(width, height, 6, 14), [width, height]);
  const basePositions = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime + phase;
    const attr = geo.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = basePositions[i];
      const y = basePositions[i + 1];
      // Pin the top edge to the curtain track; lower portion gently billows
      const drop = Math.max(0, (height / 2 - y) / height);
      const fold = Math.sin(x * 26) * 0.032;
      const sway = Math.sin(t * 1.1 + y * 1.4 + x * 4) * 0.045 * drop * drop;
      const drift = Math.cos(t * 0.65 + y * 0.8) * 0.018 * drop;
      arr[i] = x + drift;
      arr[i + 2] = fold + sway;
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} position={position} geometry={geo}>
      <meshStandardMaterial
        color="#f5efe4"
        roughness={0.92}
        metalness={0}
        transparent
        opacity={0.72}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/** Warm sculptural floor or bedside lamp with gentle breathing glow pulse. */
export function Lamp({
  on,
  h = 1.5,
  pulsePhase = 0,
  table = false,
}: {
  on: number;
  h?: number;
  pulsePhase?: number;
  table?: boolean;
}) {
  const shadeMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const mat = shadeMatRef.current;
    if (!mat) return;
    const base = Math.max(0.18, on * 1.65);
    const pulse = 1 + Math.sin(clock.elapsedTime * 1.2 + pulsePhase) * (on > 0 ? 0.14 : 0.06);
    mat.emissiveIntensity = base * pulse;
  });

  return (
    <group>
      <C p={[0, 0.015, 0]} r={table ? 0.075 : 0.13} h={0.03} m="brass" />
      <C p={[0, h / 2, 0]} r={0.014} h={h} m="brass" />
      <mesh position={[0, h, 0]} castShadow>
        <cylinderGeometry args={[table ? 0.09 : 0.13, table ? 0.13 : 0.2, table ? 0.19 : 0.26, 20]} />
        <meshStandardMaterial
          ref={shadeMatRef}
          color="#f7efe0"
          roughness={0.75}
          emissive="#ffbe6b"
          emissiveIntensity={Math.max(0.2, on * 1.65)}
        />
      </mesh>
    </group>
  );
}

export const Chair = () => (
  <group>
    <B p={[0, 0.45, 0]} s={[0.45, 0.07, 0.45]} m="boucle" />
    <B p={[0, 0.72, 0.2]} s={[0.45, 0.46, 0.05]} m="walnut" />
    <B p={[0, 0.72, 0.17]} s={[0.38, 0.34, 0.03]} m="boucle" />
    {legs(0.36, 0.36, 0.43, 'brass')}
  </group>
);

/** Wicker balcony lounge chair with plush cream seat & back cushions. */
export const WickerChair = () => (
  <group>
    {/* Wicker base tub */}
    <B p={[0, 0.22, 0]} s={[0.56, 0.34, 0.56]} m="wicker" />
    {/* Woven side armrests */}
    {[-1, 1].map((s) => (
      <B key={s} p={[s * 0.25, 0.49, 0]} s={[0.06, 0.24, 0.56]} m="wicker" />
    ))}
    {/* Curved wicker backrest */}
    <B p={[0, 0.58, 0.24]} s={[0.56, 0.42, 0.07]} m="wicker" />
    {/* Cream cushions */}
    <B p={[0, 0.41, -0.02]} s={[0.44, 0.09, 0.48]} m="cream" />
    <B p={[0, 0.62, 0.18]} s={[0.42, 0.3, 0.07]} m="cream" />
    {/* Subtle emerald accent pillow */}
    <B p={[0.08, 0.54, 0.11]} s={[0.22, 0.18, 0.05]} m="emerald" />
    {legs(0.46, 0.46, 0.08, 'dark')}
  </group>
);

/** Soft woven floor rug (bedrooms / living lounge). */
export const Rug = ({ w, d, m = 'cream' }: { w: number; d: number; m?: MatName }) => (
  <group>
    <B p={[0, 0.008, 0]} s={[w, 0.016, d]} m={m} castShadow={false} />
    <B p={[0, 0.011, 0]} s={[Math.max(0.2, w - 0.16), 0.012, Math.max(0.2, d - 0.16)]} m="travertine" castShadow={false} />
  </group>
);

/** Luxury bouclé sofa (back faces +z). */
export const Sofa = ({ w }: { w: number }) => (
  <group>
    <B p={[0, 0.08, 0]} s={[w - 0.08, 0.04, 0.8]} m="brass" />
    <B p={[0, 0.27, 0]} s={[w, 0.32, 0.88]} m="boucle" />
    <B p={[0, 0.64, 0.34]} s={[w, 0.5, 0.22]} m="boucle" />
    {[-1, 1].map((x) => (
      <B key={x} p={[x * (w / 2 - 0.085), 0.48, 0]} s={[0.17, 0.3, 0.88]} m="boucle" />
    ))}
    {[-1, 0, 1].map((x) => (
      <B
        key={x}
        p={[x * w * 0.28, 0.58, 0.15]}
        s={[w * 0.21, 0.32, 0.13]}
        m={x === 0 ? 'brass' : x > 0 ? 'emerald' : 'sage'}
      />
    ))}
  </group>
);

/** Frameless OLED TV & floating walnut console with warm bias backlight (screen faces +z). */
export function TV({ on }: { on: number }) {
  const glowRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!glowRef.current) return;
    const base = Math.max(0.25, on * 1.9);
    glowRef.current.emissiveIntensity = base * (1 + Math.sin(clock.elapsedTime * 0.9) * 0.08);
  });

  return (
    <group>
      <B p={[0, 0.38, 0]} s={[2.0, 0.3, 0.42]} m="walnut" />
      <B p={[0, 0.54, 0]} s={[2.02, 0.03, 0.44]} m="marble" />
      <B p={[0, 0.6, 0.06]} s={[0.9, 0.07, 0.12]} m="black" />
      {/* Fluted walnut accent wall panel flanking the marble slab */}
      {[-1.32, -1.2, 1.2, 1.32].map((fx) => (
        <B key={fx} p={[fx, 1.35, -0.19]} s={[0.07, 1.66, 0.05]} m="walnut" />
      ))}
      {[-1.08, 1.08].map((fx) => (
        <B key={fx} p={[fx, 1.35, -0.195]} s={[0.03, 1.66, 0.04]} m="brass" />
      ))}
      {/* Wall marble panel behind TV */}
      <B p={[0, 1.35, -0.19]} s={[2.06, 1.62, 0.03]} m="marble" />
      {/* TV screen */}
      <B p={[0, 1.28, -0.13]} s={[1.58, 0.9, 0.04]} m="black" />
      {/* Warm brass edge glow strip */}
      <mesh position={[0, 0.23, -0.15]}>
        <boxGeometry args={[1.85, 0.025, 0.035]} />
        <meshStandardMaterial ref={glowRef} color="#ffe8bf" emissive="#ffcf87" emissiveIntensity={Math.max(0.25, on * 1.9)} />
      </mesh>
    </group>
  );
}

/** Marble & brass coffee table with curated books and sculptural vase. */
export const CoffeeTable = () => (
  <group>
    <B p={[0, 0.38, 0]} s={[1.05, 0.055, 0.6]} m="marble" />
    <B p={[0, 0.345, 0]} s={[1.06, 0.02, 0.61]} m="brass" />
    {legs(0.84, 0.44, 0.34, 'brass')}
    <B p={[-0.22, 0.425, 0.02]} s={[0.3, 0.04, 0.22]} m="dark" />
    <B p={[-0.2, 0.46, 0.02]} s={[0.24, 0.03, 0.18]} m="cream" />
    <C p={[0.26, 0.5, -0.02]} r={0.075} top={0.04} h={0.2} m="ceramic" />
    <C p={[0.26, 0.58, -0.02]} r={0.042} h={0.025} m="brass" />
  </group>
);

export const Art = () => (
  <group>
    <B p={[0, 0, 0]} s={[0.96, 0.7, 0.04]} m="brass" />
    <B p={[0, 0, 0.022]} s={[0.88, 0.62, 0.014]} m="cream" />
    <B p={[-0.12, -0.04, 0.034]} s={[0.32, 0.32, 0.006]} m="rust" />
    <B p={[0.16, 0.08, 0.036]} s={[0.24, 0.22, 0.006]} m="sage" />
  </group>
);

/** Luxury marble dining salon with animated brass chandelier specular highlights. */
export function Dining({ seats, on }: { seats: number; on: number }) {
  const n = seats / 2;
  const len = n * 0.64 + 0.32;
  const ringRef = useRef<THREE.Group>(null);
  const bulbRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) {
      // Very gentle chandelier sway/specular shimmer rotation
      ringRef.current.rotation.y = Math.sin(t * 0.38) * 0.16;
      ringRef.current.rotation.z = Math.sin(t * 0.55) * 0.015;
    }
    bulbRefs.current.forEach((mat, i) => {
      if (!mat) return;
      const base = Math.max(0.6, on * 2.4 + 0.45);
      mat.emissiveIntensity = base * (0.9 + Math.sin(t * 1.9 + i * 1.4) * 0.22);
    });
  });

  return (
    <group>
      <B p={[0, 0.75, 0]} s={[len, 0.055, 0.94]} m={seats > 4 ? 'marble' : 'wood'} />
      <B p={[0, 0.715, 0]} s={[len + 0.02, 0.018, 0.96]} m="brass" />
      {legs(len - 0.36, 0.66, 0.71, 'brass')}
      {Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 0.62).flatMap((x) =>
        [-1, 1].map((z) => (
          <group key={`${x}${z}`}>
            <At p={[x, 0, z * 0.62]} ry={z > 0 ? 0 : Math.PI}>
              <Chair />
            </At>
            <C p={[x, 0.79, z * 0.26]} r={0.125} h={0.015} m="ceramic" />
            <C p={[x, 0.785, z * 0.26]} r={0.145} h={0.008} m="brass" />
          </group>
        ))
      )}
      {/* Sculptural centerpiece */}
      <C p={[0, 0.89, 0]} r={0.09} top={0.05} h={0.23} m="stone" />
      <C p={[0, 1.0, 0]} r={0.055} h={0.02} m="brass" />
      {/* Hanging brass chandelier */}
      <C p={[0, 2.38, 0]} r={0.01} h={0.86} m="brass" />
      <group ref={ringRef} position={[0, 1.9, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.38, 0.018, 12, 32]} />
          <meshStandardMaterial color="#e0be78" metalness={0.95} roughness={0.16} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.38, -0.02, Math.sin(a) * 0.38]}>
              <mesh>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial
                  ref={(el) => {
                    bulbRefs.current[i] = el;
                  }}
                  color="#fff7e6"
                  emissive="#ffca7a"
                  emissiveIntensity={Math.max(0.6, on * 2.2)}
                  roughness={0.15}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Primary or guest bed with layered pillows, brass trim, and animated warm bedside lamps (headboard at -z). */
export const Bed = ({ w, on }: { w: number; on: number }) => (
  <group>
    <B p={[0, 0.09, 0]} s={[w + 0.04, 0.05, 2.02]} m="brass" />
    <B p={[0, 0.22, 0]} s={[w, 0.28, 2]} m="walnut" />
    <B p={[0, 0.45, 0]} s={[w - 0.08, 0.22, 1.92]} m="ceramic" />
    <B p={[0, 0.78, -1.03]} s={[w + 0.16, 1.24, 0.1]} m="fabric" />
    <B p={[0, 1.4, -1.02]} s={[w + 0.2, 0.03, 0.12]} m="brass" />
    {[-1, 1].map((x) => (
      <group key={x}>
        <B p={[(x * w) / 4, 0.62, -0.68]} s={[w / 2 - 0.18, 0.14, 0.38]} m="cream" />
        <B p={[(x * w) / 4, 0.68, -0.52]} s={[w / 2 - 0.32, 0.11, 0.24]} m="boucle" />
      </group>
    ))}
    <B p={[0, 0.585, 0.55]} s={[w - 0.02, 0.08, 0.72]} m="rust" />
    {[-1, 1].map((x) => (
      <At key={x} p={[x * (w / 2 + 0.29), 0, -0.75]}>
        <B p={[0, 0.25, 0]} s={[0.42, 0.48, 0.42]} m="walnut" />
        <B p={[0, 0.5, 0]} s={[0.44, 0.03, 0.44]} m="marble" />
        <At p={[0, 0.52, 0]}>
          <Lamp on={Math.max(0.35, on * 1.45)} h={0.28} table pulsePhase={x > 0 ? 1.5 : 0} />
        </At>
      </At>
    ))}
  </group>
);

/** Full-height tinted-glass wardrobe with warm interior LED strips (doors face -z). */
export const Wardrobe = ({ w }: { w: number }) => (
  <group>
    <B p={[0, 1.22, 0]} s={[w, 2.44, 0.6]} m="walnut" />
    {/* Warm glowing interior vertical LED strips */}
    {[-w * 0.24, w * 0.24].map((lx, i) => (
      <B
        key={i}
        p={[lx, 1.22, -0.24]}
        s={[0.025, 2.18, 0.015]}
        m="cream"
        glow={0.95}
        emissive="#FFCF87"
      />
    ))}
    {/* Subtle interior hanging shelf */}
    <B p={[0, 1.68, -0.12]} s={[w - 0.14, 0.025, 0.34]} m="taupe" />
    {/* Tinted smoked glass doors framed in brushed brass */}
    {[-1, 1].map((x) => (
      <group key={x}>
        <B p={[(x * w) / 4, 1.22, -0.315]} s={[w / 2 - 0.03, 2.34, 0.018]} m="black" o={0.42} />
        <B p={[x * 0.06, 1.15, -0.34]} s={[0.022, 0.56, 0.022]} m="brass" />
      </group>
    ))}
  </group>
);

/** Study desk or backlit vanity dresser (faces +z). */
export const Desk = ({ study, on }: { study: boolean; on: number }) => (
  <group>
    <B p={[0, 0.74, 0]} s={[1.05, 0.055, 0.46]} m="walnut" />
    <B p={[0, 0.77, 0]} s={[1.05, 0.02, 0.46]} m="marble" />
    {legs(0.92, 0.36, 0.72, 'brass')}
    {study ? (
      <>
        <B p={[0, 1.07, -0.12]} s={[0.54, 0.34, 0.03]} m="black" />
        <B p={[0, 0.8, 0.08]} s={[0.36, 0.02, 0.13]} m="stone" />
      </>
    ) : (
      <>
        <B p={[0, 1.32, -0.2]} s={[0.64, 0.94, 0.04]} m="brass" />
        <B p={[0, 1.32, -0.17]} s={[0.56, 0.86, 0.015]} m="metal" glow={Math.max(0.12, on * 0.3)} />
        <C p={[0.32, 0.87, 0]} r={0.04} h={0.16} m="rust" />
      </>
    )}
    <At p={[0, 0, 0.48]}>
      <Chair />
    </At>
  </group>
);

/** Designer kitchen with matte taupe cabinetry, brushed gold handles, backlit fluted glass uppers & crockery. */
export function Kitchen({ w, d, on }: { w: number; d: number; on: number }) {
  const side = Math.min(d - 0.7, 2.4);
  const nz = -d / 2 + 0.35;
  const wx = -w / 2 + 0.35;
  const hob = -w / 2 + 1.15;
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!ledRef.current) return;
    const base = Math.max(0.75, on * 2.45 + 0.55);
    ledRef.current.emissiveIntensity = base * (0.94 + Math.sin(clock.elapsedTime * 1.1) * 0.08);
  });

  return (
    <group>
      {/* Matte taupe base cabinets with brushed brass pulls */}
      <B p={[-0.35, 0.43, nz]} s={[w - 0.8, 0.86, 0.6]} m="taupe" />
      <B p={[-0.35, 0.89, nz]} s={[w - 0.76, 0.06, 0.64]} m="marble" />
      <B p={[wx, 0.43, -d / 2 + 0.65 + side / 2]} s={[0.6, 0.86, side]} m="taupe" />
      <B p={[wx, 0.89, -d / 2 + 0.65 + side / 2]} s={[0.64, 0.06, side]} m="marble" />
      {/* Brushed gold cabinet handles */}
      {[-0.95, -0.35, 0.25].map((hx) => (
        <B key={hx} p={[hx, 0.76, nz + 0.31]} s={[0.24, 0.02, 0.02]} m="brass" />
      ))}
      {/* Marble backsplash */}
      <B p={[-0.35, 1.24, -d / 2 + 0.06]} s={[w - 0.78, 0.66, 0.025]} m="marble" />
      {/* Backlit fluted-glass upper cabinets */}
      <B p={[-0.35, 1.88, -d / 2 + 0.2]} s={[w - 0.8, 0.62, 0.34]} m="walnut" />
      <B p={[-0.35, 1.88, -d / 2 + 0.37]} s={[w - 0.88, 0.52, 0.022]} m="glass" o={0.44} glow={Math.max(0.35, on * 1.1)} emissive="#FFCF87" />
      {/* Fluted vertical brass ribs across upper glass */}
      {[-0.85, -0.55, -0.25, 0.05, 0.35].map((fx) => (
        <B key={fx} p={[fx, 1.88, -d / 2 + 0.388]} s={[0.015, 0.52, 0.012]} m="brass" />
      ))}
      {/* Warm under-cabinet LED strip */}
      <mesh position={[-0.35, 1.55, -d / 2 + 0.2]}>
        <boxGeometry args={[Math.max(0.4, w - 0.92), 0.025, 0.22]} />
        <meshStandardMaterial
          ref={ledRef}
          color="#fff1d2"
          emissive="#ffcf87"
          emissiveIntensity={Math.max(0.75, on * 2.3)}
        />
      </mesh>
      {/* Induction hob & chimney hood */}
      <B p={[hob, 0.93, nz]} s={[0.62, 0.02, 0.5]} m="black" />
      {[-0.15, 0.15].flatMap((x) =>
        [-0.12, 0.12].map((z) => <C key={`${x}${z}`} p={[hob + x, 0.95, nz + z]} r={0.07} h={0.02} m="brass" />)
      )}
      <B p={[hob, 1.56, nz - 0.05]} s={[0.72, 0.14, 0.5]} m="metal" />
      <B p={[hob, 2.2, nz - 0.2]} s={[0.25, 1.15, 0.25]} m="metal" />
      {/* Sink & arched brass faucet */}
      <B p={[wx, 0.925, 0]} s={[0.45, 0.02, 0.6]} m="metal" />
      <C p={[wx - 0.22, 1.07, 0]} r={0.02} h={0.3} m="brass" />
      <B p={[wx - 0.12, 1.22, 0]} s={[0.22, 0.03, 0.03]} m="brass" />
      {/* Integrated stainless refrigerator & built-in oven/microwave */}
      <B p={[w / 2 - 0.4, 0.98, nz]} s={[0.7, 1.96, 0.65]} m="metal" />
      <B p={[w / 2 - 0.65, 1.12, nz + 0.35]} s={[0.026, 0.62, 0.026]} m="brass" />
      <B p={[w / 2 - 1.05, 1.07, nz]} s={[0.5, 0.3, 0.38]} m="black" />
      {/* Crockery plates, ceramic mugs & wooden cutting board */}
      {[0, 1, 2, 3, 4].map((i) => (
        <C key={i} p={[wx, 0.935 + i * 0.022, -d / 2 + 0.85]} r={0.125} h={0.018} m="ceramic" />
      ))}
      {[0, 1].map((i) => (
        <C key={`mug-${i}`} p={[wx + 0.14, 0.97, 0.32 + i * 0.12]} r={0.038} h={0.095} m={i === 0 ? 'cream' : 'emerald'} />
      ))}
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <C p={[wx, 0.98, 0.56 + i * 0.14]} r={0.048} h={0.11} m={i % 2 ? 'rust' : 'ceramic'} />
          <C p={[0.05 + i * 0.16, 1.02, nz - 0.1]} r={0.055} h={0.2} m="cream" />
        </group>
      ))}
      <B p={[wx, 0.94, -0.55]} s={[0.32, 0.03, 0.42]} m="wood" />
    </group>
  );
}

/** Spa-inspired bathroom with pulsing backlit LED mirror, marble vanity, cove glow & glass water-sheen shimmer. */
export function Bathroom({ w, d, on }: { w: number; d: number; on: number }) {
  const wx = -w / 2 + 0.3;
  const sx = w / 2 - 0.5;
  const sz = d / 2 - 0.5;

  const mirrorGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const glassSheenRef = useRef<THREE.MeshBasicMaterial>(null);
  const glassSheenMeshRef = useRef<THREE.Mesh>(null);
  const marbleSheenRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // Soft backlit LED mirror glow pulse
    if (mirrorGlowRef.current) {
      const base = Math.max(0.85, on * 2.5 + 0.65);
      mirrorGlowRef.current.emissiveIntensity = base * (0.86 + Math.sin(t * 1.4) * 0.2);
    }
    // Subtle moving glass shimmer streak across the frameless shower enclosure
    if (glassSheenMeshRef.current && glassSheenRef.current) {
      const wave = Math.sin(t * 0.85);
      glassSheenMeshRef.current.position.z = sz + wave * 0.28;
      glassSheenRef.current.opacity = 0.08 + (Math.sin(t * 1.7) * 0.5 + 0.5) * 0.12;
    }
    // Soft water-sheen shimmer across the marble vanity counter
    if (marbleSheenRef.current) {
      marbleSheenRef.current.opacity = 0.07 + (Math.cos(t * 1.3) * 0.5 + 0.5) * 0.09;
    }
  });

  return (
    <group>
      {/* Sculptural WC */}
      <At p={[w / 2 - 0.36, 0, -d / 2 + 0.42]}>
        <C p={[0, 0.2, 0.05]} r={0.14} top={0.21} h={0.4} m="ceramic" />
        <C p={[0, 0.42, 0.05]} r={0.22} h={0.04} m="ceramic" />
        <B p={[0, 0.66, -0.22]} s={[0.42, 0.44, 0.18]} m="ceramic" />
        <B p={[0, 0.72, -0.12]} s={[0.14, 0.05, 0.02]} m="brass" />
      </At>

      {/* Floating walnut & Calacatta marble vanity + animated backlit LED mirror */}
      <At p={[wx, 0, -0.1]}>
        <B p={[0, 0.54, 0]} s={[0.46, 0.48, 0.84]} m="walnut" />
        <B p={[0, 0.8, 0]} s={[0.49, 0.05, 0.88]} m="marble" />
        {/* Marble vanity shimmer overlay */}
        <mesh position={[0.02, 0.827, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.44, 0.8]} />
          <meshBasicMaterial ref={marbleSheenRef} color="#fffaf0" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        {/* Vessel basin & brushed brass mixer */}
        <C p={[0.04, 0.89, 0]} r={0.14} top={0.2} h={0.13} m="ceramic" />
        <C p={[-0.17, 0.96, 0]} r={0.018} h={0.26} m="brass" />
        <B p={[-0.08, 1.07, 0]} s={[0.18, 0.025, 0.025]} m="brass" />
        {/* Pulsing backlit round LED mirror halo */}
        <mesh position={[-0.295, 1.56, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.39, 0.028, 16, 48]} />
          <meshStandardMaterial
            ref={mirrorGlowRef}
            color="#fff6e4"
            emissive="#ffcf87"
            emissiveIntensity={Math.max(0.95, on * 2.5)}
          />
        </mesh>
        {/* Round mirror glass */}
        <mesh position={[-0.272, 1.56, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.365, 0.365, 0.02, 48]} />
          <meshPhysicalMaterial
            color="#dbe4ea"
            metalness={0.94}
            roughness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.03}
          />
        </mesh>
        {/* Folded white spa towels on floating side edge */}
        <B p={[0.04, 0.86, 0.3]} s={[0.26, 0.055, 0.18]} m="ceramic" />
        <B p={[0.04, 0.915, 0.3]} s={[0.22, 0.05, 0.16]} m="cream" />
      </At>

      {/* Frameless glass shower enclosure with water-sheen shimmer */}
      <mesh position={[sx - 0.48, 1.06, sz]}>
        <boxGeometry args={[0.032, 2.12, 0.98]} />
        <meshPhysicalMaterial
          color="#d9eef5"
          transparent
          opacity={0.28}
          roughness={0.06}
          metalness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.03}
          depthWrite={false}
        />
      </mesh>
      {/* Moving specular water-sheen reflection stripe */}
      <mesh ref={glassSheenMeshRef} position={[sx - 0.498, 1.06, sz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.24, 2.02]} />
        <meshBasicMaterial ref={glassSheenRef} color="#e8f7ff" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {/* Shower brass frame trim & rain head */}
      <B p={[sx - 0.48, 2.13, sz]} s={[0.045, 0.03, 0.99]} m="brass" />
      <C p={[w / 2 - 0.1, 2.15, sz]} r={0.015} h={0.3} m="brass" />
      <C p={[sx + 0.1, 2.25, sz]} r={0.17} h={0.03} m="brass" />
      <B p={[sx + 0.25, 2.29, sz]} s={[0.4, 0.024, 0.024]} m="brass" />
      <C p={[sx, 0.015, sz]} r={0.085} h={0.01} m="black" />

      {/* Heated brass towel bar & folded spa linen */}
      <B p={[-w / 4, 1.32, d / 2 - 0.1]} s={[0.62, 0.024, 0.024]} m="brass" />
      <B p={[-w / 4, 1.1, d / 2 - 0.11]} s={[0.42, 0.46, 0.03]} m="cream" />
    </group>
  );
}
