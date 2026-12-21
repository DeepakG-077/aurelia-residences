'use client';
import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import {
  Bell,
  Box,
  Briefcase,
  Building2,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  HelpCircle,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  Moon,
  Scan,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import FloorPlanSVG from '@/components/FloorPlanSVG';
import RoomCinemaModal from '@/components/RoomCinemaModal';
import BookingModal from '@/components/BookingModal';
import UIControls from '@/components/UIControls';
import { CamMode, Filter, getUnitColor, inr, Light, Room, UNITS } from '@/data/units';

const InteriorScene = dynamic(() => import('@/components/InteriorScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">Aurelia Residences</p>
        <p className="serif mt-2 animate-pulse-soft text-2xl text-[#F2ECE1]">
          Loading 3D residence cutaway…
        </p>
      </div>
    </div>
  ),
});

const TowerPreview = dynamic(() => import('@/components/TowerPreview'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center rounded-xl bg-[#141311]">
      <span className="text-[11px] uppercase tracking-[0.2em] text-[#A8A29E]">Loading tower…</span>
    </div>
  ),
});

const Scene = dynamic(() => import('@/components/Scene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0F0F0E]">
      <p className="serif animate-pulse-soft text-2xl text-[#F2ECE1]">Opening tower view…</p>
    </div>
  ),
});

function BrandMonogram() {
  return (
    <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M18 4L6 32H11.2L14 25H22L24.8 32H30L18 4Z" fill="url(#aurelia-gold)" />
      <path d="M15.6 20.5L18 14.2L20.4 20.5H15.6Z" fill="#121110" />
      <path d="M18 4L25 22" stroke="#F6E2A1" strokeWidth="0.6" strokeOpacity="0.6" />
      <defs>
        <linearGradient id="aurelia-gold" x1="8" y1="4" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D88C" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7824" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const SLOT_LABELS = [
  { slot: 0, text: 'X01 (1 BHK) - Warm Sand', accent: '#C9B38C' },
  { slot: 1, text: 'X02 (2 BHK) - Sage Stone', accent: '#7C9082' },
  { slot: 2, text: 'X03 (3 BHK Grand) - Champagne Gold', accent: '#D4AF37' },
  { slot: 3, text: 'X04 (3 BHK Royale) - Emerald', accent: '#3A7D6B' },
] as const;

type RailTab = 'studio' | 'tower' | 'plan' | 'cinema' | 'specs';

export default function ShowcaseClient({ availableAssets }: { availableAssets: string[] }) {
  const [floor, setFloor] = useState<number>(3);
  const [slot, setSlot] = useState<number>(2); // Default X03 (3 BHK Grand Corner) matching mockup
  const [filter, setFilter] = useState<Filter>('All');
  const [light, setLight] = useState<Light>('golden');
  const [railTab, setRailTab] = useState<RailTab>('studio');
  const [dollhouse, setDollhouse] = useState<boolean>(true);
  const [walking, setWalking] = useState<boolean>(false);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [cinemaRoom, setCinemaRoom] = useState<Room | null>(null);
  const [planExpanded, setPlanExpanded] = useState<boolean>(false);
  const [specsOpen, setSpecsOpen] = useState<boolean>(false);
  const [booking, setBooking] = useState<boolean>(false);
  const [alertsOpen, setAlertsOpen] = useState<boolean>(false);
  const [resetKey, setResetKey] = useState<number>(0);

  // Full tower mode state
  const [towerMode, setTowerMode] = useState<CamMode>('orbit');
  const [towerPaused, setTowerPaused] = useState<boolean>(false);
  const [towerFocusKey, setTowerFocusKey] = useState<number>(0);

  const unit = useMemo(
    () => UNITS.find((u) => u.floor === floor && u.slot === slot) ?? UNITS[0],
    [floor, slot]
  );

  const currentRoom = activeRoom && unit.rooms.some((r) => r.id === activeRoom.id)
    ? activeRoom
    : unit.rooms.find((r) => r.id === 'living') ?? unit.rooms[0];

  const handleSelectUnitId = useCallback((id: string | null) => {
    if (!id) return;
    const found = UNITS.find((u) => u.id === id);
    if (found) {
      setFloor(found.floor);
      setSlot(found.slot);
      setRailTab('studio');
    }
  }, []);

  const handleToggleWalkthrough = useCallback(
    (next: boolean) => {
      setWalking(next);
      if (next) {
        setRailTab('studio');
        setDollhouse(false);
      } else {
        setDollhouse(true);
        setResetKey((k) => k + 1);
      }
    },
    []
  );

  const cycleLight = useCallback(() => {
    setLight((prev) => (prev === 'day' ? 'golden' : prev === 'golden' ? 'night' : 'day'));
  }, []);

  const topTitle =
    unit.slot === 3
      ? '3 BHK Royale Corner'
      : unit.slot === 2
      ? '3 BHK Grand Corner'
      : `${unit.type} ${unit.name}`;

  const availableCount = useMemo(() => UNITS.filter((u) => u.status === 'Available').length, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#121110] text-[#F2ECE1]">
      {/* ─── TOP HEADER BAR ─── */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#161513] px-4">
        <div className="flex items-center gap-3">
          <BrandMonogram />
          <span className="serif text-2xl font-semibold tracking-tight text-[#D4AF37]">
            Aurelia Residences
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setAlertsOpen((v) => !v)}
              aria-label="Availability alerts"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.03] text-[#D4CBB9] transition hover:border-[#D4AF37]/50 hover:text-[#E5C76B]"
            >
              <Bell className="h-4 w-4" />
            </button>
            {alertsOpen && (
              <div className="glass absolute right-0 top-10 z-50 w-64 p-3.5 text-xs">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E5C76B]">
                  Live Inventory
                </p>
                <p className="mt-1.5 text-[#F2ECE1]">
                  {availableCount} of {UNITS.length} residences currently available across L01–L05.
                </p>
                <p className="mt-1 text-[#A8A29E]">
                  Active: Unit {unit.id} ({unit.status}) · {inr(unit.price)}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setBooking(true)}
            aria-label="Book a private site visit"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.03] text-[#D4CBB9] transition hover:border-[#D4AF37]/50 hover:text-[#E5C76B]"
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ─── MAIN WORKSPACE ROW ─── */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* 1. Far-Left Vertical Icon Rail */}
        <aside className="hidden w-14 shrink-0 flex-col items-center justify-between border-r border-white/[0.08] bg-[#161513] py-3 sm:flex">
          <div className="flex flex-col items-center gap-1.5">
            {(
              [
                { id: 'studio', icon: Home, label: 'Studio Cutaway', onClick: () => { setRailTab('studio'); setDollhouse(true); setWalking(false); setResetKey((k) => k + 1); } },
                { id: 'units', icon: LayoutGrid, label: 'Toggle Specs', onClick: () => setSpecsOpen((v) => !v) },
                { id: 'tower', icon: Building2, label: 'Full 3D Tower', onClick: () => setRailTab('tower') },
                { id: 'plan', icon: MapIcon, label: 'Expand Floor Plan', onClick: () => setPlanExpanded(true) },
                { id: 'cube', icon: Box, label: 'Reset Cutaway', onClick: () => { setRailTab('studio'); setDollhouse(true); setWalking(false); setResetKey((k) => k + 1); } },
                { id: 'book', icon: CreditCard, label: 'Book Site Visit', onClick: () => setBooking(true) },
                { id: 'cinema', icon: ImageIcon, label: 'Room Stills & Video', onClick: () => setCinemaRoom(currentRoom) },
                { id: 'specs', icon: Briefcase, label: 'Unit Details', onClick: () => setSpecsOpen((v) => !v) },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive =
                (item.id === 'studio' && railTab === 'studio') ||
                (item.id === 'tower' && railTab === 'tower');
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onClick={item.onClick}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    isActive
                      ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E5C76B]'
                      : 'border-transparent text-[#A8A29E] hover:bg-white/[0.04] hover:text-[#F2ECE1]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              title="Indicative visualization guide"
              aria-label="Guide"
              onClick={() => setSpecsOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A8A29E] transition hover:bg-white/[0.04] hover:text-[#F2ECE1]"
            >
              <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              title="Reset camera framing"
              aria-label="Reset view"
              onClick={() => {
                setRailTab('studio');
                setDollhouse(true);
                setWalking(false);
                setResetKey((k) => k + 1);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A8A29E] transition hover:bg-white/[0.04] hover:text-[#F2ECE1]"
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </button>
          </div>
        </aside>

        {/* 2. Left Inspector Card (3D Tower + CAD Floor Plan + Guided Walkthrough Toggle) */}
        <aside className="luxe-scroll hidden w-[295px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/[0.08] bg-[#161513]/95 p-3 lg:flex xl:w-[312px]">
          {/* Tower Preview Panel */}
          <div className="rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3">
            <button
              type="button"
              onClick={() => setRailTab(railTab === 'tower' ? 'studio' : 'tower')}
              className="mb-2 flex w-full items-center justify-between text-left"
            >
              <span className="text-[12px] font-medium tracking-wide text-[#F2ECE1]">
                3D Residential Architectural View
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-[#A8A29E]" />
            </button>

            <TowerPreview
              floor={floor}
              unitId={unit.id}
              filter={filter}
              light={light}
              onSelectFloor={(f) => setFloor(f)}
              onSelectUnit={handleSelectUnitId}
            />
          </div>

          {/* CAD Floor Plan Panel */}
          <div className="rounded-xl border border-white/[0.08] bg-[#1C1B18] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-medium tracking-wide text-[#F2ECE1]">
                CAD Floor Plan
              </span>
              <button
                type="button"
                aria-label="Expand floor plan"
                onClick={() => setPlanExpanded(true)}
                className="rounded p-1 text-[#A8A29E] transition hover:bg-white/[0.06] hover:text-[#E5C76B]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <FloorPlanSVG
              unit={unit}
              activeRoomId={currentRoom.id}
              onRoom={(r) => {
                setActiveRoom(r);
                setRailTab('studio');
                setDollhouse(false);
                setWalking(false);
              }}
              availableAssets={availableAssets}
            />
          </div>

          {/* Guided 3D Walkthrough Switch */}
          <div className="mt-auto flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1C1B18] px-3.5 py-2.5">
            <span className="text-[12px] font-medium text-[#F2ECE1]">
              Guided 3D Walkthrough
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={walking}
              aria-label="Toggle Guided 3D Walkthrough"
              onClick={() => handleToggleWalkthrough(!walking)}
              className={`relative h-5 w-9 rounded-full transition-colors duration-200 ${
                walking ? 'bg-[#D4AF37]' : 'bg-white/[0.16]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#F2ECE1] shadow transition-transform duration-200 ${
                  walking ? 'left-[18px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </aside>

        {/* 3. Main Center 3D Cutaway Stage */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[radial-gradient(ellipse_62%_56%_at_50%_54%,rgba(196,158,86,0.16)_0%,rgba(28,25,21,0.55)_42%,#121110_82%)]">
          {/* Subtle decorative orbital arc hint under the floating cutaway */}
          {railTab === 'studio' && dollhouse && (
            <svg
              className="pointer-events-none absolute inset-x-0 bottom-16 mx-auto h-40 w-[82%] max-w-4xl opacity-30"
              viewBox="0 0 900 160"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M110 20C210 130 690 130 790 20"
                stroke="#C9B38C"
                strokeWidth="1"
                strokeDasharray="2 0"
              />
              <path
                d="M35 35C180 155 720 155 865 35"
                stroke="#C9B38C"
                strokeWidth="0.6"
                strokeOpacity="0.45"
              />
            </svg>
          )}

          {/* Active 3D Viewport: Studio Cutaway Dollhouse OR Full Tower View */}
          {railTab === 'studio' ? (
            <InteriorScene
              unit={unit}
              light={light}
              setLight={setLight}
              onRoom={setCinemaRoom}
              onBook={() => setBooking(true)}
              onBack={() => setRailTab('tower')}
              availableAssets={availableAssets}
              studioMode
              externalDollhouse={dollhouse}
              onToggleDollhouse={setDollhouse}
              externalWalking={walking}
              onToggleWalking={setWalking}
              activeRoomId={currentRoom.id}
              onActiveRoomChange={setActiveRoom}
              resetKey={resetKey}
            />
          ) : (
            <div className="relative h-full w-full">
              <Scene
                floor={floor}
                unitId={unit.id}
                filter={filter}
                light={light}
                onSelect={handleSelectUnitId}
                mode={towerMode}
                paused={towerPaused}
                focusKey={towerFocusKey}
                active
              />
              <UIControls
                floor={floor}
                unit={unit}
                filter={filter}
                light={light}
                mode={towerMode}
                paused={towerPaused}
                setFloor={(f) => {
                  if (f) setFloor(f);
                  setTowerFocusKey((k) => k + 1);
                }}
                selectUnit={handleSelectUnitId}
                setFilter={setFilter}
                setLight={setLight}
                setMode={setTowerMode}
                setPaused={setTowerPaused}
                onRoom={setCinemaRoom}
                onBook={() => setBooking(true)}
                onEnter={() => {
                  setRailTab('studio');
                  setDollhouse(false);
                }}
                availableAssets={availableAssets}
              />
            </div>
          )}

          {/* Top-Left Unit Title Pill (Studio Mode) */}
          {railTab === 'studio' && (
            <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2 sm:left-6 sm:top-5">
              <button
                type="button"
                onClick={() => setSpecsOpen((v) => !v)}
                className="pointer-events-auto rounded-full border border-white/[0.14] bg-[#161513]/85 px-4 py-1.5 text-xs font-medium tracking-wide text-[#F2ECE1] backdrop-blur-md transition hover:border-[#D4AF37]/60"
              >
                {topTitle}
              </button>
              <span className="hidden rounded-full border border-white/[0.08] bg-[#161513]/75 px-3 py-1.5 font-mono text-[10px] text-[#A8A29E] sm:inline">
                L0{floor} · Unit {unit.id} · {unit.sqft.toLocaleString()} sq. ft.
              </span>
            </div>
          )}

          {/* Top-Right Segmented Lighting Switcher (Day | Golden Hour | Night) */}
          {railTab === 'studio' && (
            <div className="absolute right-4 top-4 z-20 flex items-center rounded-full border border-white/[0.14] bg-[#161513]/85 p-1 backdrop-blur-md sm:right-6 sm:top-5">
              {(
                [
                  { id: 'day', label: 'Day' },
                  { id: 'golden', label: 'Golden Hour' },
                  { id: 'night', label: 'Night' },
                ] as const
              ).map((item) => {
                const active = light === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLight(item.id)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/18 text-[#E5C76B]'
                        : 'text-[#A8A29E] hover:text-[#F2ECE1]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Floating Right-Edge Vertical Utility Pill */}
          {railTab === 'studio' && (
            <div className="absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1 rounded-full border border-white/[0.12] bg-[#161513]/88 p-1.5 shadow-xl backdrop-blur-md sm:right-6">
              {[
                { icon: Eye, label: 'Watch Room Cinema', onClick: () => setCinemaRoom(currentRoom) },
                {
                  icon: Scan,
                  label: 'Reset Cutaway Framing',
                  onClick: () => {
                    setDollhouse(true);
                    setWalking(false);
                    setResetKey((k) => k + 1);
                  },
                },
                { icon: Sun, label: 'Cycle Lighting', onClick: cycleLight },
                { icon: Maximize2, label: 'Expand Floor Plan', onClick: () => setPlanExpanded(true) },
                { icon: Clock, label: 'Toggle Guided Walkthrough', onClick: () => handleToggleWalkthrough(!walking) },
                { icon: Moon, label: 'Night Mode', onClick: () => setLight(light === 'night' ? 'golden' : 'night') },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    title={btn.label}
                    aria-label={btn.label}
                    onClick={btn.onClick}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#C9C2B6] transition hover:bg-[#D4AF37]/18 hover:text-[#E5C76B]"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom 4-Pill Unit Selector Bar (X01–X04) */}
          {railTab === 'studio' && (
            <div className="absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-center gap-2 sm:bottom-5">
              {SLOT_LABELS.map((item) => {
                const active = slot === item.slot;
                return (
                  <button
                    key={item.slot}
                    type="button"
                    onClick={() => setSlot(item.slot)}
                    aria-pressed={active}
                    className={`rounded-full border px-3.5 py-1.5 text-[11px] font-medium tracking-wide backdrop-blur-md transition ${
                      active
                        ? 'border-[#D4AF37]/80 bg-[#D4AF37]/16 text-[#F2ECE1] shadow-[0_0_24px_rgba(212,175,55,0.2)]'
                        : 'border-white/[0.1] bg-[#161513]/82 text-[#A8A29E] hover:border-white/[0.25] hover:text-[#F2ECE1]'
                    }`}
                  >
                    <span
                      className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle"
                      style={{ backgroundColor: item.accent }}
                    />
                    {item.text}
                  </button>
                );
              })}
            </div>
          )}

          {/* Subtle Disclaimer */}
          <p className="pointer-events-none absolute bottom-1 right-4 z-20 hidden text-[9.5px] text-[#A8A29E]/55 xl:block">
            Indicative architectural visualization
          </p>
        </main>
      </div>

      {/* ─── EXPANDED SPECS DRAWER ─── */}
      {specsOpen && (
        <div className="glass animate-fade-in-up fixed right-5 top-20 z-40 w-80 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E5C76B]">
                Level 0{unit.floor} · {unit.type}
              </p>
              <h2 className="serif text-2xl text-[#F2ECE1]">Unit {unit.id}</h2>
              <p className="text-xs text-[#A8A29E]">{unit.name}</p>
            </div>
            <button
              type="button"
              aria-label="Close specifications"
              onClick={() => setSpecsOpen(false)}
              className="rounded-full p-1 text-[#A8A29E] hover:bg-white/10 hover:text-[#F2ECE1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="hairline my-3 border-y py-3">
            <p className="serif text-3xl text-[#E5C76B]">{inr(unit.price)}</p>
            <p className="text-xs text-[#A8A29E]">
              {unit.sqft.toLocaleString()} sq. ft. · {unit.facing} · {unit.status}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSpecsOpen(false);
                setCinemaRoom(currentRoom);
              }}
              className="pill flex-1"
            >
              Cinema View
            </button>
            <button
              type="button"
              onClick={() => {
                setSpecsOpen(false);
                setBooking(true);
              }}
              className="pill pill-on flex-1"
            >
              Book Visit
            </button>
          </div>
          <p className="mt-3 text-[10px] text-[#A8A29E]/75">
            Indicative pricing &amp; AI-generated architectural visualizations.
          </p>
        </div>
      )}

      {/* ─── EXPANDED FLOOR PLAN MODAL ─── */}
      {planExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
          onClick={() => setPlanExpanded(false)}
        >
          <div
            className="glass w-full max-w-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E5C76B]">
                  CAD Floor Plan · {topTitle}
                </p>
                <h2 className="serif text-2xl text-[#F2ECE1]">
                  Unit {unit.id} — {unit.sqft.toLocaleString()} sq. ft.
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close floor plan"
                onClick={() => setPlanExpanded(false)}
                className="pill h-9 px-3"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            <FloorPlanSVG
              unit={unit}
              activeRoomId={currentRoom.id}
              onRoom={(r) => {
                setActiveRoom(r);
                setPlanExpanded(false);
                setRailTab('studio');
                setDollhouse(false);
                setWalking(false);
              }}
              availableAssets={availableAssets}
            />
            <p className="mt-3 text-xs text-[#A8A29E]">
              Click any room zone to fly straight into its 3D space. Colored accent:{' '}
              <span style={{ color: getUnitColor(unit) }}>{unit.type}</span>.
            </p>
          </div>
        </div>
      )}

      {/* ─── ROOM CINEMA MODAL ─── */}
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

      {/* ─── BOOKING MODAL ─── */}
      {booking && (
        <BookingModal
          unit={unit}
          initialFloor={floor}
          initialUnit={unit.id}
          onClose={() => setBooking(false)}
        />
      )}
    </div>
  );
}
