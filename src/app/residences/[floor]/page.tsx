import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import FloorOverviewClient from '@/components/FloorOverviewClient';
import { floorOrdinal, FLOORS, UNITS } from '@/data/units';
import { listPublicAssets } from '@/lib/assets';

export function generateStaticParams() {
  return FLOORS.map((f) => ({ floor: String(f) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ floor: string }>;
}): Promise<Metadata> {
  const { floor: raw } = await params;
  const num = Number(raw);
  if (!FLOORS.includes(num)) return { title: 'Floor Not Found — Aurelia Residences' };
  return {
    title: `L0${num} · ${floorOrdinal(num)} Configurations — Aurelia Residences`,
    description: `Compare 1 BHK, 2 BHK, and 3 BHK corner residences on ${floorOrdinal(num)} of Aurelia Residences.`,
  };
}

export default async function FloorPage({
  params,
}: {
  params: Promise<{ floor: string }>;
}) {
  const { floor: raw } = await params;
  const floorNum = Number(raw);
  if (!Number.isInteger(floorNum) || !FLOORS.includes(floorNum)) {
    notFound();
  }
  const floorUnits = UNITS.filter((u) => u.floor === floorNum);
  const availableAssets = listPublicAssets();

  return (
    <FloorOverviewClient
      floor={floorNum}
      floorUnits={floorUnits}
      availableAssets={availableAssets}
    />
  );
}
