'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Eye, Maximize2 } from 'lucide-react';
import { AureliaBrandLink } from '@/components/AureliaBrand';
import FloorPlanSVG from '@/components/FloorPlanSVG';
import RoomCinemaModal from '@/components/RoomCinemaModal';
import BookingModal from '@/components/BookingModal';
import {
  floorOrdinal,
  FLOORS,
  getUnitColor,
  inr,
  Room,
  SLOT_COLOR_NAMES,
  SLOT_META,
  STATUS_COLORS,
  Unit,
} from '@/data/units';

const TowerPreview = dynamic(() => import('@/components/TowerPreview'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center rounded-xl bg-[#141311]">
      <span className="text-[11px] uppercase tracking-[0.2em] text-[#A8A29E]">
        Loading tower…
      </span>
    </div>
  ),
});

interface Props {
  floor: number;
  floorUnits: Unit[];
  availableAssets: string[];
}

export default function FloorOverviewClient({
  floor,
  floorUnits,
  availableAssets,
}: Props) {
  const router = useRouter();
  const [selectedSlot, setSelectedSlot] = useState<number>(2); // Highlight X03 initially
  const [cinemaRoom, setCinemaRoom] = useState<Room | null>(null);
  const [bookingUnit, setBookingUnit] = useState<Unit | null>(null);
  const [bookingOpen, setBookingOpen] = useState<boolean>(false);

  const activeUnit =
    floorUnits.find((u) => u.slot === selectedSlot) ?? floorUnits[0];
  const activeMeta = SLOT_META[activeUnit.slot];

  return (
    <div className="luxe-scroll h-dvh w-full overflow-y-auto bg-[#0F0F0E] text-[#F2ECE1]">
      {/* Sticky Shared Architectural Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#121110]/95 px-4 backdrop-blur-md md:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <AureliaBrandLink href="/" compact />
          <div className="hidden items-center gap-2 text-xs text-[#A8A29E] sm:flex">
            <span>/</span>
            <Link href="/" className="transition hover:text-[#F2ECE1]">
              Tower
            </Link>
            <span>/</span>
            <span className="font-mono text-[#E5C76B]">
              L0{floor} · {floorOrdinal(floor)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Floor-to-floor quick navigation */}
          <nav
            aria-label="Switch floor"
            className="hidden items-center rounded-full border border-white/[0.1] bg-[#0F0F0E] p-0.5 md:flex"
          >
            {FLOORS.map((lvl) => (
              <Link
                key={lvl}
                href={`/residences/${lvl}`}
                aria-current={lvl === floor ? 'page' : undefined}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                  lvl === floor
                    ? 'bg-[#D4AF37]/20 font-semibold text-[#E5C76B] ring-1 ring-[#D4AF37]/50'
                    : 'text-[#A8A29E] hover:text-[#F2ECE1]'
                }`}
              >
                L0{lvl}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              setBookingUnit(activeUnit);
              setBookingOpen(true);
            }}
            className="pill pill-on px-3.5 py-1.5 text-[11px]"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Book Visit</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 md:px-8 md:pt-12">
        {/* Back link & Floor Heading */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#A8A29E] transition hover:text-[#E5C76B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to 3D Tower</span>
            </Link>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#E5C76B]">
              L0{floor} · {floorOrdinal(floor).toUpperCase()} RESIDENCES
            </p>
            <h1 className="serif mt-2 text-4xl font-medium tracking-tight text-[#F2ECE1] sm:text-5xl">
              {floorOrdinal(floor)} Residences
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#A8A29E]">
              Four corner-oriented residences on Level 0{floor}. Select a configuration to inspect
              its architectural CAD plan or open the dedicated furnished 3D walkthrough.
            </p>
          </div>

          {/* Mobile floor switcher */}
          <nav aria-label="Switch floor mobile" className="flex flex-wrap gap-1.5 md:hidden">
            {FLOORS.map((lvl) => (
              <Link
                key={lvl}
                href={`/residences/${lvl}`}
                className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                  lvl === floor
                    ? 'bg-[#D4AF37]/20 font-semibold text-[#E5C76B] ring-1 ring-[#D4AF37]/50'
                    : 'border border-white/[0.1] text-[#A8A29E]'
                }`}
              >
                L0{lvl}
              </Link>
            ))}
          </nav>
        </div>

        {/* Interactive Floor Zoning + Compact Tower Preview */}
        <section className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="glass flex h-full flex-col justify-between p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E5C76B]">
                    Interactive CAD Zoning · Unit {activeUnit.id}
                  </p>
                  <h2 className="serif mt-1 text-2xl text-[#F2ECE1]">
                    {activeMeta.headline}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {floorUnits.map((u) => {
                    const active = u.slot === selectedSlot;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedSlot(u.slot)}
                        className={`rounded-full border px-3 py-1 font-mono text-[10.5px] transition ${
                          active
                            ? 'border-[#D4AF37]/75 bg-[#D4AF37]/18 text-[#E5C76B]'
                            : 'border-white/[0.1] text-[#A8A29E] hover:text-[#F2ECE1]'
                        }`}
                      >
                        {u.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FloorPlanSVG
                unit={activeUnit}
                onRoom={(r) => setCinemaRoom(r)}
                availableAssets={availableAssets}
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4 text-xs">
                <p className="text-[#A8A29E]">
                  Tap any room zone to preview its architectural render or looping clip.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCinemaRoom(activeUnit.rooms[0])}
                    className="pill px-3.5 py-1.5 text-[11px]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Preview Media</span>
                  </button>
                  <Link
                    href={`/residences/${floor}/${activeUnit.id}`}
                    className="pill pill-on px-4 py-1.5 text-[11px]"
                  >
                    <span>Enter Unit {activeUnit.id}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="glass flex h-full flex-col justify-between p-5">
              <div>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#E5C76B]">
                  Tower Elevation · L0{floor} Highlighted
                </p>
                <TowerPreview
                  floor={floor}
                  unitId={activeUnit.id}
                  filter="All"
                  light="golden"
                  onSelectFloor={(lvl) => router.push(`/residences/${lvl}`)}
                  onSelectUnit={(id) => {
                    const f = Number(id[0]);
                    router.push(`/residences/${f}/${id}`);
                  }}
                />
              </div>

              <dl className="mt-4 divide-y divide-white/[0.08] border-t border-white/[0.08] text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#A8A29E]">Floor Plate</dt>
                  <dd className="font-mono text-[#F2ECE1]">4 Corner Suites</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#A8A29E]">Selected Area</dt>
                  <dd className="font-medium text-[#F2ECE1] tabular-nums">
                    {activeUnit.sqft.toLocaleString()} sq. ft.
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#A8A29E]">Indicative Price</dt>
                  <dd className="font-semibold text-[#E5C76B] tabular-nums">
                    {inr(activeUnit.price)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 4 Distinct Unit Configuration Cards */}
        <section className="mt-12">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="serif text-2xl text-[#F2ECE1] sm:text-3xl">
              Available Configurations on L0{floor}
            </h2>
            <span className="text-xs text-[#A8A29E]">
              Click any card to highlight its CAD plan
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {floorUnits.map((u) => {
              const accent = getUnitColor(u);
              const colorName = SLOT_COLOR_NAMES[u.slot] ?? '';
              const meta = SLOT_META[u.slot];
              const isSelected = u.slot === selectedSlot;

              return (
                <article
                  key={u.id}
                  onClick={() => setSelectedSlot(u.slot)}
                  className={`glass cursor-pointer p-6 transition ${
                    isSelected
                      ? 'border-[#D4AF37]/70 ring-1 ring-[#D4AF37]/30'
                      : 'hover:border-[#D4AF37]/45'
                  }`}
                  style={{ borderLeftWidth: '3px', borderLeftColor: accent }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#F2ECE1]">
                          Unit {u.id}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#0F0F0E]"
                          style={{ backgroundColor: accent }}
                        >
                          {colorName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#A8A29E]">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: STATUS_COLORS[u.status] }}
                          />
                          {u.status}
                        </span>
                      </div>
                      <h3 className="serif mt-2.5 text-2xl text-[#F2ECE1]">
                        {meta.headline}
                      </h3>
                    </div>

                    <p className="serif shrink-0 text-3xl text-[#E5C76B] tabular-nums">
                      {inr(u.price)}
                    </p>
                  </div>

                  <dl className="mt-5 grid grid-cols-2 gap-3 border-y border-white/[0.08] py-4 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-[#A8A29E]">Area</dt>
                      <dd className="mt-0.5 font-medium text-[#F2ECE1] tabular-nums">
                        {u.sqft.toLocaleString()} sq. ft.
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#A8A29E]">Ceiling Height</dt>
                      <dd className="mt-0.5 font-medium text-[#F2ECE1]">
                        {meta.ceiling}
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-[#A8A29E]">Orientation</dt>
                      <dd className="mt-0.5 font-medium text-[#F2ECE1]">
                        {u.facing}
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <dt className="text-[#A8A29E]">Material Palette</dt>
                      <dd className="mt-0.5 font-medium text-[#F2ECE1]">
                        {meta.material}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSlot(u.slot);
                        setCinemaRoom(u.rooms.find((r) => r.id === 'living') ?? u.rooms[0]);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-[#A8A29E] transition hover:text-[#F2ECE1]"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Preview room renders</span>
                    </button>

                    <Link
                      href={`/residences/${floor}/${u.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="pill pill-on px-4 py-2 text-xs"
                    >
                      <span>{meta.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="mt-12 border-t border-white/[0.08] pt-6 text-center text-[11px] text-[#A8A29E]/75">
          Indicative architectural visualizations, pricing, ceiling heights, and floor layouts for showcase purposes.
        </footer>
      </main>

      {cinemaRoom && (
        <RoomCinemaModal
          room={cinemaRoom}
          rooms={activeUnit.rooms}
          title={`Unit ${activeUnit.id} · ${activeUnit.type}`}
          availableAssets={availableAssets}
          onSelectRoom={setCinemaRoom}
          onClose={() => setCinemaRoom(null)}
        />
      )}

      {bookingOpen && (
        <BookingModal
          unit={bookingUnit ?? activeUnit}
          initialFloor={floor}
          initialUnit={(bookingUnit ?? activeUnit).id}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  );
}
