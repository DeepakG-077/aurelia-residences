'use client';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import Tower from './Tower';
import { Filter, FLOORS, Light } from '@/data/units';

interface TowerPreviewProps {
  floor: number;
  unitId: string | null;
  filter: Filter;
  light: Light;
  onSelectFloor: (f: number) => void;
  onSelectUnit: (id: string) => void;
}

/**
 * Compact interactive 3D residential tower preview for the left inspector panel,
 * paired with crisp clickable L05–L01 elevation labels along its right edge.
 */
export default function TowerPreview({
  floor,
  unitId,
  filter,
  light,
  onSelectFloor,
  onSelectUnit,
}: TowerPreviewProps) {
  const levels = [...FLOORS].reverse(); // L05 top -> L01 bottom

  return (
    <div className="relative flex h-[300px] w-full overflow-hidden rounded-xl bg-[radial-gradient(ellipse_75%_65%_at_42%_52%,rgba(212,175,55,0.14),rgba(20,19,17,0.92)_75%)]">
      <div className="h-full min-w-0 flex-1 pr-9">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [24, 15.5, 29], fov: 39 }}
          gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        >
          <ambientLight intensity={light === 'night' ? 0.44 : 0.96} />
          <hemisphereLight
            intensity={light === 'night' ? 0.25 : 0.68}
            color={light === 'night' ? '#8EA8D8' : '#FFF8E7'}
            groundColor="#3D3126"
          />
          <directionalLight
            position={light === 'golden' ? [20, 8, 12] : [14, 22, 14]}
            intensity={light === 'night' ? 0.78 : 2.35}
            color={light === 'golden' ? '#F4A261' : light === 'night' ? '#8EA8D8' : '#FFF8E7'}
            castShadow
          />
          <Tower
            floor={floor}
            unitId={unitId}
            filter={filter}
            light={light}
            onSelect={onSelectUnit}
          />
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            autoRotate
            autoRotateSpeed={0.35}
            minPolarAngle={0.95}
            maxPolarAngle={1.36}
            target={[0, 6.2, 0]}
          />
        </Canvas>
      </div>

      {/* Crisp right-edge floor elevation selector rail (L05 → L01) in its own clear lane */}
      <div className="pointer-events-none absolute inset-y-4 right-2 flex flex-col justify-between py-2">
        {levels.map((lvl) => {
          const active = floor === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => onSelectFloor(lvl)}
              className={`pointer-events-auto rounded px-1.5 py-0.5 font-mono text-[11px] tracking-[0.1em] transition-all ${
                active
                  ? 'bg-[#D4AF37]/20 font-semibold text-[#E5C76B] ring-1 ring-[#D4AF37]/60'
                  : 'text-[#A8A29E] hover:text-[#F2ECE1]'
              }`}
              aria-pressed={active}
            >
              L0{lvl}
            </button>
          );
        })}
      </div>
    </div>
  );
}
