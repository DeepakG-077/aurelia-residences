'use client';
import { Calendar, Compass, Moon, Pause, Play, RotateCcw, Sun, Sunset, X } from 'lucide-react';
import {
  CamMode,
  Filter,
  FLOORS,
  getUnitColor,
  inr,
  Light,
  Room,
  STATUS_COLORS,
  Unit,
  UNITS,
} from '@/data/units';
import FloorPlanSVG from './FloorPlanSVG';

interface Props {
  floor: number | null;
  unit: Unit | null;
  filter: Filter;
  light: Light;
  mode: CamMode;
  paused: boolean;
  setFloor: (f: number | null) => void;
  selectUnit: (id: string | null) => void;
  setFilter: (f: Filter) => void;
  setLight: (l: Light) => void;
  setMode: (m: CamMode) => void;
  setPaused: (p: boolean) => void;
  onRoom: (r: Room) => void;
  onBook: () => void;
  onEnter: () => void;
  availableAssets?: readonly string[];
}

export default function UIControls(p: Props) {
  const activeFloor = p.floor ?? 1;
  const list = UNITS.filter(
    (u) => u.floor === activeFloor && (p.filter === 'All' || u.type === p.filter)
  );
  const glassClass =
    p.light === 'day' ? 'glass-light' : p.light === 'golden' ? 'glass-golden' : 'glass';

  return (
    <>
      {/* Brand Wordmark */}
      <header className="pointer-events-none absolute left-4 top-3.5 z-10 select-none">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#E5C76B]/90 drop-shadow">
          Signature Collection
        </p>
        <h1 className="serif text-3xl leading-none text-[#F2ECE1] drop-shadow-lg md:text-4xl">
          Aurelia Residences
        </h1>
      </header>

      {/* Left Residence Selector Rail */}
      <aside
        aria-label="Filter floors and residences"
        className={`${glassClass} luxe-scroll absolute bottom-20 left-3 z-10 max-h-[38vh] w-68 overflow-y-auto p-3.5 md:bottom-auto md:top-20 md:max-h-[72vh]`}
      >
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5C76B]/85">
          Residence Type
        </p>
        <div className="flex flex-wrap gap-1">
          {(['All', '1 BHK', '2 BHK', '3 BHK'] as Filter[]).map((f) => (
            <button
              key={f}
              className={`pill px-2.5 py-1 text-[11px] ${p.filter === f ? 'pill-on' : ''}`}
              onClick={() => p.setFilter(f)}
              aria-pressed={p.filter === f}
            >
              {f}
            </button>
          ))}
        </div>

        <p className="mb-1.5 mt-3.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5C76B]/85">
          Level
        </p>
        <div className="flex flex-wrap gap-1">
          <button
            className={`pill px-2.5 py-1 text-[11px] ${p.floor === null ? 'pill-on' : ''}`}
            onClick={() => p.setFloor(null)}
            aria-pressed={p.floor === null}
          >
            All
          </button>
          {FLOORS.map((f) => (
            <button
              key={f}
              aria-label={`Floor ${f}`}
              aria-pressed={p.floor === f}
              className={`pill px-2.5 py-1 text-[11px] ${p.floor === f ? 'pill-on' : ''}`}
              onClick={() => p.setFloor(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="hairline mt-3.5 border-t pt-3">
          <p className="mb-2 text-[10px] uppercase tracking-[0.18em] text-[#A8A29E]">
            Floor {activeFloor} · {list.length} {list.length === 1 ? 'Residence' : 'Residences'}
          </p>
          <div className="space-y-1.5">
            {list.map((u) => {
              const selected = p.unit?.id === u.id;
              return (
                <button
                  key={u.id}
                  onClick={() => p.selectUnit(u.id)}
                  className={`group block w-full rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-[#E5C76B]/65 bg-[#D4AF37]/16'
                      : 'border-white/8 bg-[#F2ECE1]/[0.03] hover:border-[#D4AF37]/40 hover:bg-[#F2ECE1]/[0.07]'
                  }`}
                  style={{ borderLeftWidth: '3px', borderLeftColor: getUnitColor(u) }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F2ECE1]">
                      {u.id} · {u.type}
                    </span>
                    <span className="font-medium text-[#E5C76B]">{inr(u.price)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#A8A29E]">
                    <span>{u.sqft.toLocaleString()} sq. ft. · {u.facing}</span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[u.status] }}
                      />
                      {u.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[10px] leading-relaxed text-[#A8A29E]/80">
            Select any residence on the tower or list to enter its furnished 3D interior.
          </p>
        </div>
      </aside>

      {/* Right Selected Residence Drawer */}
      {p.unit && (
        <section
          aria-label={`Residence ${p.unit.id} details`}
          className={`${glassClass} luxe-scroll animate-fade-in-up absolute inset-y-3 right-3 z-20 w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto p-4`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E5C76B]">
                Floor {p.unit.floor} · {p.unit.type}
              </p>
              <h2 className="serif text-3xl leading-tight text-[#F2ECE1]">Unit {p.unit.id}</h2>
              <p className="text-xs text-white/70">{p.unit.name}</p>
            </div>
            <button
              aria-label="Close unit inspector"
              className="pill h-8 w-8 p-0"
              onClick={() => p.selectUnit(null)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="hairline my-3 border-y py-3">
            <p className="serif text-4xl text-[#E5C76B]">{inr(p.unit.price)}</p>
            <p className="mt-0.5 text-xs text-white/65">
              {p.unit.sqft.toLocaleString()} sq. ft. · {p.unit.facing} facing ·{' '}
              <span style={{ color: STATUS_COLORS[p.unit.status] }}>{p.unit.status}</span>
            </p>
          </div>

          <button className="pill pill-on mb-3.5 w-full py-2.5 text-xs" onClick={p.onEnter}>
            <Compass className="h-4 w-4" />
            Enter 3D Furnished Interior
          </button>

          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E5C76B]/80">
            Interactive Floor Plan
          </p>
          <FloorPlanSVG unit={p.unit} onRoom={p.onRoom} availableAssets={p.availableAssets} />
          <p className="my-2 text-[11px] text-[#A8A29E]">
            Tap any room to view its animated render. Gold ring marks a looping clip.
          </p>

          <ul className="mb-4 grid grid-cols-2 gap-1 text-xs">
            {p.unit.rooms.map((r) => (
              <li key={r.id}>
                <button
                  className="w-full truncate rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1.5 text-left text-white/80 transition hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/12 hover:text-white"
                  onClick={() => p.onRoom(r)}
                >
                  {r.name}
                </button>
              </li>
            ))}
          </ul>

          <button className="pill w-full py-2.5 text-xs" onClick={p.onBook}>
            <Calendar className="h-3.5 w-3.5" />
            Book a Private Site Visit
          </button>

          <p className="mt-3 text-center text-[10px] text-[#A8A29E]/75">
            Indicative pricing, floor plan &amp; AI-generated architectural renders.
          </p>
        </section>
      )}

      {/* Bottom Floating Command Dock */}
      <nav
        aria-label="Scene lighting and camera controls"
        className={`${glassClass} absolute bottom-3 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-full p-1.5`}
      >
        {(
          [
            { id: 'day', label: 'Day', Icon: Sun },
            { id: 'golden', label: 'Golden Hour', Icon: Sunset },
            { id: 'night', label: 'Night', Icon: Moon },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`pill ${p.light === id ? 'pill-on' : 'border-transparent'}`}
            onClick={() => p.setLight(id)}
            aria-pressed={p.light === id}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}

        <span className="mx-0.5 hidden h-5 w-px bg-[#D4AF37]/20 sm:block" />

        <button
          className={`pill ${p.mode === 'tour' ? 'pill-on' : 'border-transparent'}`}
          onClick={() => p.setMode(p.mode === 'tour' ? 'orbit' : 'tour')}
          aria-pressed={p.mode === 'tour'}
        >
          <Compass className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{p.mode === 'tour' ? 'Stop Orbit' : 'Tower Orbit'}</span>
        </button>

        {p.mode === 'tour' && (
          <button
            className={`pill ${p.paused ? 'pill-on' : ''}`}
            onClick={() => p.setPaused(!p.paused)}
            aria-label={p.paused ? 'Resume tower orbit' : 'Pause tower orbit'}
          >
            {p.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        )}

        <button className="pill border-transparent" onClick={() => p.setFloor(null)}>
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>

        <button className="pill pill-on" onClick={p.onBook}>
          <Calendar className="h-3.5 w-3.5" />
          <span>Book Visit</span>
        </button>
      </nav>

      {/* Subtle architectural visualization disclaimer */}
      <p className="pointer-events-none fixed bottom-1 right-3 z-10 hidden text-[10px] text-[#A8A29E]/75 lg:block">
        Indicative architectural showcase · AI renders alongside SVG floor plans.
      </p>
    </>
  );
}
