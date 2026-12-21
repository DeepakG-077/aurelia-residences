'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Compass,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { AureliaBrandLink } from '@/components/AureliaBrand';
import BookingModal from '@/components/BookingModal';
import {
  CamMode,
  Filter,
  floorOrdinal,
  FLOORS,
  getUnitColor,
  inr,
  Light,
  SLOT_COLOR_NAMES,
  SLOT_META,
  STATUS_COLORS,
  UNITS,
} from '@/data/units';

const Scene = dynamic(() => import('@/components/Scene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0F0F0E]">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Aurelia Residences
        </p>
        <p className="serif mt-2 animate-pulse-soft text-2xl text-[#F2ECE1]">
          Preparing architectural tower…
        </p>
      </div>
    </div>
  ),
});

export default function TowerShowcaseClient() {
  const [floor, setFloor] = useState<number | null>(3);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [filter, setFilter] = useState<Filter>('All');
  const [light, setLight] = useState<Light>('golden');
  const [mode, setMode] = useState<CamMode>('orbit');
  const [paused, setPaused] = useState<boolean>(false);
  const [focusKey, setFocusKey] = useState<number>(0);
  const [booking, setBooking] = useState<boolean>(false);

  const activeFloor = floor ?? 3;
  const floorUnits = useMemo(
    () => UNITS.filter((u) => u.floor === activeFloor),
    [activeFloor]
  );
  const selectedUnit = useMemo(
    () => UNITS.find((u) => u.id === selectedUnitId) ?? null,
    [selectedUnitId]
  );

  // Clicking the 3D tower opens the Explore Residences drawer for that floor (no direct interior jump)
  const handleTowerSelect = useCallback((id: string) => {
    const found = UNITS.find((u) => u.id === id);
    if (!found) return;
    setFloor(found.floor);
    setSelectedUnitId(found.id);
    setDrawerOpen(true);
    setFocusKey((k) => k + 1);
  }, []);

  const handleFloorClick = useCallback((f: number | null) => {
    setFloor(f);
    if (f !== null) {
      setSelectedUnitId(null);
      setDrawerOpen(true);
    } else {
      setDrawerOpen(false);
    }
    setFocusKey((k) => k + 1);
  }, []);

  const glassClass =
    light === 'day' ? 'glass-light' : light === 'golden' ? 'glass-golden' : 'glass';
  const levels = [...FLOORS].reverse();

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#0F0F0E] text-[#F2ECE1]">
      {/* Slim Shared Architectural Header */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#121110]/92 px-4 backdrop-blur-md md:px-6">
        <div className="flex items-center gap-6">
          <AureliaBrandLink href="/" compact />
          <nav aria-label="Primary" className="hidden items-center gap-5 text-xs md:flex">
            <Link
              href="/"
              className="font-medium text-[#E5C76B]"
              aria-current="page"
            >
              Tower
            </Link>
            <Link
              href={`/residences/${activeFloor}`}
              className="text-[#A8A29E] transition-colors hover:text-[#F2ECE1]"
            >
              Floor L0{activeFloor}
            </Link>
            <Link
              href="/residences/3"
              className="text-[#A8A29E] transition-colors hover:text-[#F2ECE1]"
            >
              Residences
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Day / Golden Hour / Night switcher */}
          <div
            role="group"
            aria-label="Lighting mode"
            className="flex items-center rounded-full border border-white/[0.12] bg-[#0F0F0E]/85 p-0.5"
          >
            {(
              [
                { id: 'day', label: 'Day', Icon: Sun },
                { id: 'golden', label: 'Golden Hour', Icon: Sunset },
                { id: 'night', label: 'Night', Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = light === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLight(id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/18 text-[#E5C76B]'
                      : 'border border-transparent text-[#A8A29E] hover:text-[#F2ECE1]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setBooking(true)}
            className="pill pill-on hidden px-3.5 py-1.5 text-[11px] sm:inline-flex"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Book Visit</span>
          </button>
        </div>
      </header>

      {/* Full-Viewport 3D Tower Stage */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <div className="absolute inset-0">
          <Scene
            floor={floor}
            unitId={selectedUnitId}
            filter={filter}
            light={light}
            onSelect={handleTowerSelect}
            mode={mode}
            paused={paused}
            focusKey={focusKey}
            active
          />
        </div>

        {/* Left Editorial Title & Subtle Type Filter inside smoked glass */}
        <div className="glass pointer-events-auto absolute left-4 top-5 z-20 max-w-[19rem] p-4 sm:left-6 sm:top-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E5C76B]">
            5-Storey Signature Tower
          </p>
          <h1 className="serif mt-1 text-3xl leading-[1.06] text-[#F2ECE1]">
            Aurelia Residences
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#F2ECE1]/80">
            Select any floor or residence on the tower to inspect configurations and step inside.
          </p>

          <div className="mt-3 flex flex-wrap gap-1">
            {(['All', '1 BHK', '2 BHK', '3 BHK'] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`pill px-2.5 py-1 text-[10px] ${
                  filter === f ? 'pill-on' : 'bg-[#0F0F0E]/60'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Subtle Right-Edge Floor Markers (L05 → L01) */}
        <div
          aria-label="Select tower floor"
          className={`${glassClass} absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1 rounded-full p-1.5 sm:right-6`}
        >
          {levels.map((lvl) => {
            const active = floor === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleFloorClick(lvl)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.08em] transition ${
                  active
                    ? 'bg-[#D4AF37]/25 text-[#E5C76B] ring-1 ring-[#D4AF37]/60'
                    : 'text-[#A8A29E] hover:bg-white/[0.05] hover:text-[#F2ECE1]'
                }`}
              >
                L0{lvl}
              </button>
            );
          })}
          <div className="mx-auto my-0.5 h-px w-5 bg-white/[0.12]" />
          <button
            type="button"
            onClick={() => handleFloorClick(null)}
            title="Show all levels"
            className={`rounded-full px-2 py-1 font-mono text-[9.5px] uppercase tracking-wider transition ${
              floor === null
                ? 'text-[#E5C76B]'
                : 'text-[#A8A29E] hover:text-[#F2ECE1]'
            }`}
          >
            All
          </button>
        </div>

        {/* Bottom Command Dock */}
        <div
          className={`${glassClass} absolute bottom-5 left-1/2 z-20 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1.5 rounded-full p-1.5`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pill pill-on px-4 py-1.5 text-xs"
          >
            <span>Explore Residences</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <Link
            href={`/residences/${activeFloor}`}
            className="pill hidden border-transparent px-3.5 py-1.5 text-xs sm:inline-flex"
          >
            <span>Floor L0{activeFloor}</span>
          </Link>

          <span className="h-5 w-px bg-[#D4AF37]/20" />

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'tour' ? 'orbit' : 'tour');
              setPaused(false);
            }}
            aria-pressed={mode === 'tour'}
            className={`pill px-3 py-1.5 text-xs ${mode === 'tour' ? 'pill-on' : 'border-transparent'}`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{mode === 'tour' ? 'Stop Orbit' : 'Orbit'}</span>
          </button>

          {mode === 'tour' && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume orbit' : 'Pause orbit'}
              className="pill border-transparent p-1.5"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setFloor(3);
              setSelectedUnitId(null);
              setDrawerOpen(false);
              setMode('orbit');
              setFocusKey((k) => k + 1);
            }}
            aria-label="Reset camera"
            className="pill border-transparent p-1.5 sm:px-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>

        {/* Explore Residences Drawer / Modal (triggered by clicking tower or floor) */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-end bg-black/50 p-3 backdrop-blur-[2px] sm:p-5"
            onClick={() => setDrawerOpen(false)}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={`Explore residences on Floor L0${activeFloor}`}
              onClick={(e) => e.stopPropagation()}
              className="glass luxe-scroll animate-fade-in-up flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-y-auto p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E5C76B]">
                    Explore Residences · L0{activeFloor}
                  </p>
                  <h2 className="serif mt-0.5 text-2xl leading-tight text-[#F2ECE1]">
                    {floorOrdinal(activeFloor)}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#A8A29E]">
                    Choose a configuration to inspect plans or step inside its 3D suite.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="pill h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Floor selector tabs inside drawer */}
              <div className="mt-3 flex gap-1.5">
                {FLOORS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setFloor(lvl);
                      setSelectedUnitId(null);
                      setFocusKey((k) => k + 1);
                    }}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                      activeFloor === lvl
                        ? 'bg-[#D4AF37]/25 font-semibold text-[#E5C76B] ring-1 ring-[#D4AF37]/60'
                        : 'border border-white/[0.1] text-[#A8A29E] hover:text-[#F2ECE1]'
                    }`}
                  >
                    L0{lvl}
                  </button>
                ))}
              </div>

              {/* 4 Residence Configurations linking via next/link to dedicated walkthrough routes */}
              <div className="mt-3.5 space-y-2">
                {floorUnits.map((u) => {
                  const accent = getUnitColor(u);
                  const colorName = SLOT_COLOR_NAMES[u.slot] ?? '';
                  const meta = SLOT_META[u.slot];
                  const isHighlighted = selectedUnitId === u.id;
                  return (
                    <Link
                      key={u.id}
                      href={`/residences/${u.floor}/${u.id}`}
                      className={`group block rounded-xl border p-2.5 transition ${
                        isHighlighted
                          ? 'border-[#D4AF37]/75 bg-[#D4AF37]/12'
                          : 'border-white/[0.08] bg-[#161513]/85 hover:border-[#D4AF37]/45 hover:bg-[#1C1B18]'
                      }`}
                      style={{ borderLeftWidth: '3px', borderLeftColor: accent }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10.5px] font-semibold text-[#F2ECE1]">
                              Unit {u.id}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[9px] font-semibold text-[#0F0F0E]"
                              style={{ backgroundColor: accent }}
                            >
                              {colorName}
                            </span>
                          </div>
                          <p className="mt-0.5 font-heading text-xs font-semibold text-[#F2ECE1]">
                            {meta.headline}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-[#A8A29E]">
                            {u.sqft.toLocaleString()} sq. ft. · {u.facing} · {meta.ceiling}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-heading text-xs font-semibold text-[#E5C76B] tabular-nums">
                            {inr(u.price)}
                          </p>
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#A8A29E]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: STATUS_COLORS[u.status] }}
                            />
                            {u.status}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between border-t border-white/[0.06] pt-1.5 text-[10.5px] text-[#E5C76B]">
                        <span>Open 3D walkthrough</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Dedicated Floor Configuration Page link */}
              <div className="mt-3.5 flex flex-col gap-1.5 border-t border-white/[0.08] pt-3">
                <Link
                  href={`/residences/${activeFloor}`}
                  className="pill pill-on w-full py-2 text-xs"
                >
                  <span>View All L0{activeFloor} Configurations</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setBooking(true)}
                  className="pill w-full py-2 text-xs"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Book a Private Site Visit</span>
                </button>
              </div>

              <p className="mt-2.5 text-center text-[10px] text-[#A8A29E]/75">
                Indicative pricing, floor layouts &amp; architectural visualizations.
              </p>
            </aside>
          </div>
        )}

        {/* Minimal Compass Badge & Indicative Disclaimer */}
        <div
          aria-label="Compass North"
          className="glass pointer-events-none absolute bottom-5 left-4 z-20 flex h-9 w-9 flex-col items-center justify-center rounded-full sm:left-6"
        >
          <span className="h-1.5 w-0 border-b-[5px] border-l-[3px] border-r-[3px] border-b-[#E5C76B] border-l-transparent border-r-transparent" />
          <span className="font-mono text-[9px] font-bold leading-none text-[#F2ECE1]">N</span>
        </div>
        <p className="pointer-events-none absolute bottom-1.5 right-4 z-10 hidden text-[10px] text-[#A8A29E]/75 lg:block">
          Indicative architectural visualization
        </p>
      </main>

      {booking && (
        <BookingModal
          unit={selectedUnit}
          initialFloor={activeFloor}
          initialUnit={selectedUnitId}
          onClose={() => setBooking(false)}
        />
      )}
    </div>
  );
}
