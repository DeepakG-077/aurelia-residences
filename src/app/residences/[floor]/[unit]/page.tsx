import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import UnitWalkthroughClient from '@/components/UnitWalkthroughClient';
import { floorOrdinal, UNITS } from '@/data/units';
import { listPublicAssets } from '@/lib/assets';

export function generateStaticParams() {
  return UNITS.map((u) => ({
    floor: String(u.floor),
    unit: u.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ floor: string; unit: string }>;
}): Promise<Metadata> {
  const { floor, unit: unitId } = await params;
  const found = UNITS.find((u) => String(u.floor) === floor && u.id === unitId);
  if (!found) return { title: 'Residence Not Found — Aurelia Residences' };
  return {
    title: `Unit ${found.id} · ${found.type} (${floorOrdinal(found.floor)}) — Aurelia Residences`,
    description: `Interactive 3D furnished walkthrough for Residence ${found.id} (${found.type}, ${found.sqft.toLocaleString()} sq. ft.) at Aurelia Residences.`,
  };
}

export default async function UnitPage({
  params,
}: {
  params: Promise<{ floor: string; unit: string }>;
}) {
  const { floor, unit: unitId } = await params;
  const found = UNITS.find((u) => String(u.floor) === floor && u.id === unitId);
  if (!found) {
    notFound();
  }
  const floorUnits = UNITS.filter((u) => u.floor === found.floor);
  const availableAssets = listPublicAssets();

  return (
    <UnitWalkthroughClient
      unit={found}
      floorUnits={floorUnits}
      availableAssets={availableAssets}
    />
  );
}
