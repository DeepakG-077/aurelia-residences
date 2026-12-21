'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Map as MapIcon,
  Moon,
  Pause,
  Play,
  Scan,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { AureliaBrandLink } from '@/components/AureliaBrand';
import FloorPlanSVG from '@/components/FloorPlanSVG';
import RoomCinemaModal from '@/components/RoomCinemaModal';
import BookingModal from '@/components/BookingModal';
import {
  getUnitColor,
  getWalkthroughOrder,
  inr,
  Light,
  resolveRoomMedia,
  Room,
  SLOT_COLOR_NAMES,
  SLOT_META,
  Unit,
} from '@/data/units';

const InteriorScene = dynamic(() => import('@/components/InteriorScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0F0F0E]">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          3D Residence Walkthrough
        </p>
        <p className="serif mt-2 animate-pulse-soft text-2xl text-[#F2ECE1]">
          Opening furnished suite…
        </p>
      </div>
    </div>
  ),
});

interface Props {
  unit: Unit;
  floorUnits: Unit[];
  availableAssets: string[];
}

export default function UnitWalkthroughClient({
  unit,
  floorUnits,
  availableAssets,
}: Props) {
  const walkthrough = useMemo(() => getWalkthroughOrder(unit), [unit]);
  const [activeRoom, setActiveRoom] = useState<Room>(walkthrough[0] ?? unit.rooms[0]);
  const [dollhouse, setDollhouse] = useState<boolean>(true);
  const [walking, setWalking] = useState<boolean>(false);
  const [light, setLight] = useState<Light>('golden');
  const [cinemaRoom, setCinemaRoom] = useState<Room | null>(null);
  const [bookingOpen, setBookingOpen] = useState<boolean>(false);
  const [planOpen, setPlanOpen] = useState<boolean>(false);
  const [resetKey, setResetKey] = useState<number>(0);

  const meta = SLOT_META[unit.slot];
  const unitAccent = getUnitColor(unit);
  const currentIdx = Math.max(
    0,
    walkthrough.findIndex((r) => r.id === activeRoom.id)
  );
  const media = resolveRoomMedia(activeRoom, availableAssets);

  const jumpToRoom = useCallback((r: Room) => {
    setActiveRoom(r);
    setDollhouse(false);
    setWalking(false);
  }, []);

  const stepRoom = useCallback(
    (delta: number) => {
      const next = walkthrough[(currentIdx + delta + walkthrough.length) % walkthrough.length];
      setActiveRoom(next);
      setDollhouse(false);
    },
    [currentIdx, walkthrough]
  );

  const toggleWalkthrough = useCallback((next: boolean) => {
    setWalking(next);
    if (next) {
      setDollhouse(false);
    }
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#121110] text-[#F2ECE1]">
      {/* Top Breadcrumb Navigation & Scene Controls */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#161513] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <div className="hidden sm:block">
            <AureliaBrandLink href="/" compact />
          </div>
          <Link
            href={`/residences/${unit.floor}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.12] px-3 py-1 text-[11px] text-[#F2ECE1] transition hover:border-[#D4AF37]/60 hover:text-[#E5C76B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to L0{unit.floor} Floor Plan</span>
            <span className="sm:hidden">L0{unit.floor}</span>
          </Link>

          <div className="hidden min-w-0 items-center gap-2 text-xs text-[#A8A29E] xl:flex">
            <Link href="/" className="hover:text-[#F2ECE1]">
              Home
            </Link>
            <span>/</span>
            <Link href={`/residences/${unit.floor}`} className="hover:text-[#F2ECE1]">
              L0{unit.floor}
            </Link>
            <span>/</span>
            <span className="truncate font-medium text-[#F2ECE1]">
              Unit {unit.id} · {unit.type} {unit.name}
            </span>
          </div>

          <span className="truncate font-mono text-[11px] font-semibold text-[#E5C76B] xl:hidden">
            Unit {unit.id} · {unit.type}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Day / Golden Hour / Night switcher */}
          <div
            role="group"
            aria-label="Lighting mode"
            className="flex items-center rounded-full border border-white/[0.12] bg-[#0F0F0E] p-0.5"
          >
            {(
              [
                { id: 'day', label: 'Day', Icon: Sun },
                { id: 'golden', label: 'Golden', Icon: Sunset },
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
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition sm:px-2.5 ${
                    active
                      ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/18 text-[#E5C76B]'
                      : 'border border-transparent text-[#A8A29E] hover:text-[#F2ECE1]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setWalking(false);
              setDollhouse((v) => !v);
              setResetKey((k) => k + 1);
            }}
            className={`pill px-2.5 py-1 text-[11px] ${dollhouse ? 'pill-on' : ''}`}
            title="Toggle Cutaway Dollhouse or Inside Room view"
          >
            <Box className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{dollhouse ? 'Cutaway' : 'Inside'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPlanOpen((v) => !v)}
            className={`pill p-1.5 text-[11px] lg:hidden ${planOpen ? 'pill-on' : ''}`}
            aria-label="Toggle floor plan radar"
          >
            <MapIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setBookingOpen(true)}
            className="pill pill-on px-3 py-1 text-[11px]"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Book Visit</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Radar & Unit Rail (Desktop) */}
        <aside className="luxe-scroll hidden w-[280px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/[0.08] bg-[#161513]/95 p-3 lg:flex">
          {/* Unit Overview Card */}
          <div
            className="rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3.5"
            style={{ borderLeftWidth: '3px', borderLeftColor: unitAccent }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E5C76B]">
                L0{unit.floor} · {SLOT_COLOR_NAMES[unit.slot]}
              </span>
              <span className="text-[11px] text-[#A8A29E]">{unit.facing}</span>
            </div>
            <h1 className="serif mt-1 text-2xl leading-tight text-[#F2ECE1]">
              Unit {unit.id}
            </h1>
            <p className="text-xs text-[#A8A29E]">{meta.headline}</p>
            <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.08] pt-2.5 text-xs">
              <span className="text-[#A8A29E] tabular-nums">
                {unit.sqft.toLocaleString()} sq. ft.
              </span>
              <span className="font-heading font-semibold text-[#E5C76B] tabular-nums">
                {inr(unit.price)}
              </span>
            </div>
          </div>

          {/* Mini Floor-Plan Radar */}
          <div className="rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E5C76B]">
                Floor-Plan Radar
              </span>
              <button
                type="button"
                onClick={() => {
                  setDollhouse(true);
                  setWalking(false);
                  setResetKey((k) => k + 1);
                }}
                className="text-[#A8A29E] transition hover:text-[#E5C76B]"
                title="Reset cutaway view"
              >
                <Scan className="h-3.5 w-3.5" />
              </button>
            </div>
            <FloorPlanSVG
              unit={unit}
              activeRoomId={dollhouse ? null : activeRoom.id}
              onRoom={jumpToRoom}
              availableAssets={availableAssets}
            />
          </div>

          {/* Guided Walkthrough Control Card */}
          <div className="rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#F2ECE1]">
                Guided Walkthrough
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={walking}
                aria-label="Toggle Guided Walkthrough"
                onClick={() => toggleWalkthrough(!walking)}
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  walking ? 'bg-[#D4AF37]' : 'bg-white/[0.16]'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#F2ECE1] shadow transition-transform ${
                    walking ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => stepRoom(-1)}
                className="pill flex-1 px-2 py-1 text-[11px]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => toggleWalkthrough(!walking)}
                className="pill pill-on px-3 py-1 text-[11px]"
                aria-label={walking ? 'Pause walkthrough' : 'Play walkthrough'}
              >
                {walking ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => stepRoom(1)}
                className="pill flex-1 px-2 py-1 text-[11px]"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Sibling Units on Same Floor via next/link */}
          <div className="mt-auto rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#A8A29E]">
              Other Units on L0{unit.floor}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {floorUnits.map((u) => {
                const current = u.id === unit.id;
                return (
                  <Link
                    key={u.id}
                    href={`/residences/${unit.floor}/${u.id}`}
                    className={`rounded-lg border px-2.5 py-1.5 text-center text-[11px] font-medium transition ${
                      current
                        ? 'border-[#D4AF37]/70 bg-[#D4AF37]/16 text-[#E5C76B]'
                        : 'border-white/[0.08] text-[#A8A29E] hover:border-white/[0.25] hover:text-[#F2ECE1]'
                    }`}
                  >
                    {u.id} · {u.type}
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Full-Viewport 3D Interior Canvas */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[radial-gradient(ellipse_62%_56%_at_50%_54%,rgba(196,158,86,0.16)_0%,rgba(28,25,21,0.55)_42%,#121110_82%)]">
          <InteriorScene
            unit={unit}
            light={light}
            setLight={setLight}
            onRoom={setCinemaRoom}
            onBook={() => setBookingOpen(true)}
            onBack={() => setDollhouse(true)}
            availableAssets={availableAssets}
            studioMode
            externalDollhouse={dollhouse}
            onToggleDollhouse={setDollhouse}
            externalWalking={walking}
            onToggleWalking={setWalking}
            activeRoomId={activeRoom.id}
            onActiveRoomChange={setActiveRoom}
            resetKey={resetKey}
          />

          {/* Floating Mobile Floor-Plan Radar */}
          {planOpen && (
            <div className="glass animate-fade-in-up absolute right-3 top-3 z-30 w-72 p-3.5 lg:hidden">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E5C76B]">
                  Floor-Plan Radar
                </span>
                <button
                  type="button"
                  onClick={() => setPlanOpen(false)}
                  aria-label="Close floor plan"
                  className="text-[#A8A29E] hover:text-[#F2ECE1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <FloorPlanSVG
                unit={unit}
                activeRoomId={dollhouse ? null : activeRoom.id}
                onRoom={(r) => {
                  jumpToRoom(r);
                  setPlanOpen(false);
                }}
                availableAssets={availableAssets}
              />
            </div>
          )}

          {/* Active Space + Room Cinema Modal Trigger */}
          <div className="glass absolute bottom-[4.5rem] right-3 z-20 flex items-center gap-3 px-3.5 py-2 sm:right-5">
            <div className="hidden sm:block">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#E5C76B]">
                Active Space
              </p>
              <p className="serif text-base leading-tight text-[#F2ECE1]">
                {activeRoom.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCinemaRoom(activeRoom)}
              className="pill pill-on px-3 py-1.5 text-[11px]"
            >
              {media.video ? <Film className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{media.video ? 'Watch Clip' : 'Cinema View'}</span>
            </button>
          </div>

          {/* Bottom Room Switcher Rail */}
          <nav
            aria-label={`Rooms in unit ${unit.id}`}
            className="glass luxe-scroll absolute bottom-3 left-1/2 z-20 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full p-1.5"
          >
            {walkthrough.map((r) => {
              const active = !dollhouse && activeRoom.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => jumpToRoom(r)}
                  className={`pill whitespace-nowrap px-3 py-1 text-[11px] ${
                    active ? 'pill-on' : 'border-transparent'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </nav>

          <p className="pointer-events-none absolute bottom-1 left-4 z-10 hidden text-[9.5px] text-[#A8A29E]/60 xl:block">
            Indicative architectural visualization
          </p>
        </main>
      </div>

      {cinemaRoom && (
        <RoomCinemaModal
          room={cinemaRoom}
          rooms={unit.rooms}
          title={`Unit ${unit.id} · ${unit.type}`}
          availableAssets={availableAssets}
          onSelectRoom={setCinemaRoom}
          onClose={() => setCinemaRoom(null)}
        />
      )}

      {bookingOpen && (
        <BookingModal
          unit={unit}
          initialFloor={unit.floor}
          initialUnit={unit.id}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  );
}
