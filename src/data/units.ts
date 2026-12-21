export type UnitType = '1 BHK' | '2 BHK' | '3 BHK';
export type Filter = 'All' | UnitType;
export type Light = 'day' | 'golden' | 'night';
export type CamMode = 'orbit' | 'tour';
export type Status = 'Available' | 'Reserved' | 'Sold';

export interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Primary still image filename in public/assets/ */
  photo?: string;
  /** Guaranteed or preferred looping video clip filename in public/assets/ */
  video?: string;
  /** Optional room description shown in the cinema modal & walkthrough overlay */
  caption?: string;
}

export interface Unit {
  id: string;
  floor: number;
  slot: number;
  type: UnitType;
  name: string;
  sqft: number;
  facing: string;
  price: number;
  status: Status;
  rooms: Room[];
}

export const COLORS: Record<UnitType, string> = {
  '1 BHK': '#C9B38C', // Warm Sand (X01)
  '2 BHK': '#7C9082', // Sage Stone (X02)
  '3 BHK': '#D4AF37', // Champagne Gold (X03/X04 base)
};

export const SLOT_COLORS: readonly string[] = [
  '#C9B38C', // X01 (1 BHK): Warm Sand
  '#7C9082', // X02 (2 BHK): Sage Stone
  '#D4AF37', // X03 (3 BHK Grand Corner West): Champagne Gold
  '#3A7D6B', // X04 (3 BHK Royale Corner East): Deep Emerald highlight
];

export const SLOT_BASE_COLORS: readonly string[] = [
  '#C9B38C',
  '#7C9082',
  '#D4AF37',
  '#1E4D40',
];

export const SLOT_COLOR_NAMES: readonly string[] = [
  'Warm Sand',
  'Sage Stone',
  'Champagne Gold',
  'Emerald',
];

export interface UnitSpecMeta {
  ceiling: string;
  material: string;
  shortLabel: string;
  headline: string;
  ctaLabel: string;
}

export const SLOT_META: readonly UnitSpecMeta[] = [
  {
    ceiling: '10.6 ft clear span',
    material: 'Warm Sand Plaster & Oak',
    shortLabel: '1 BHK',
    headline: '1 BHK · Compact Studio-Luxe',
    ctaLabel: 'Explore 1 BHK',
  },
  {
    ceiling: '11.0 ft clear span',
    material: 'Sage Stone, Walnut & Brass',
    shortLabel: '2 BHK',
    headline: '2 BHK · Classic Residence',
    ctaLabel: 'Explore 2 BHK',
  },
  {
    ceiling: '11.6 ft clear span',
    material: 'Travertine Marble & Champagne Brass',
    shortLabel: '3 BHK Grand',
    headline: '3 BHK · Grand Corner West',
    ctaLabel: 'Explore 3 BHK Grand',
  },
  {
    ceiling: '12.2 ft corner span',
    material: 'Deep Emerald Slate, Smoked Glass & Walnut',
    shortLabel: '3 BHK Royale',
    headline: '3 BHK · Royale Corner East',
    ctaLabel: 'Explore 3 BHK Royale',
  },
];

export function floorOrdinal(floor: number): string {
  if (floor === 1) return '1st Floor';
  if (floor === 2) return '2nd Floor';
  if (floor === 3) return '3rd Floor';
  return `${floor}th Floor`;
}

export function getUnitColor(unit: Pick<Unit, 'slot' | 'type'>): string {
  return SLOT_COLORS[unit.slot] ?? COLORS[unit.type];
}

export const STATUS_COLORS: Record<Status, string> = {
  Available: '#3A7D6B',
  Reserved: '#D4AF37',
  Sold: '#B86B6B',
};

export const OPTIONAL_VIDEOS = [
  '3bhk-living.mp4',
  '3bhk-dining.mp4',
  '3bhk-kitchen.mp4',
  '3bhk-master-bedroom.mp4',
  '3bhk-bathroom.mp4',
  '3bhk-balcony.mp4',
] as const;

const r = (
  id: string,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  photo?: string,
  video?: string,
  caption?: string
): Room => ({ id, name, x, y, w, h, photo, video, caption });

// Plan units: 100 x 70, balcony on the south edge (+z). Both FloorPlanSVG and InteriorScene read these.
const LIV = '3bhk-living.jpg';
const LIVV = '3bhk-living.mp4';
const DIN = '3bhk-dining.jpg';
const DINV = '3bhk-dining.mp4';
const K3 = '3bhk-kitchen.jpg';
const K3V = '3bhk-kitchen.mp4';
const K2 = '2bhk-kitchen.jpg';
const MAS = '3bhk-master-bedroom.jpg';
const MASV = '3bhk-master-bedroom.mp4';
const BED = '3bhk-bedroom-2.jpg';
const BA = '3bhk-bathroom.jpg';
const BAV = '3bhk-bathroom.mp4';
const BA2 = '3bhk-bathroom-2.jpg';
const BAL = '3bhk-balcony.jpg';
const BALV = '3bhk-balcony.mp4';

const one: Room[] = [
  r('kitchen', 'Kitchen', 0, 0, 26, 56, K2, undefined, 'Stone-topped modular galley with warm under-cabinet LEDs'),
  r('living', 'Living & Dining', 26, 0, 40, 56, LIV, LIVV, 'Full-height glazed salon opening to the private terrace'),
  r('bed1', 'Bedroom', 66, 0, 34, 44, BED, undefined, 'Serene suite framed with bespoke millwork and soft sconces'),
  r('bath', 'Bathroom', 66, 44, 34, 26, BA2, undefined, 'Spa-inspired marble bath with frameless rain shower'),
  r('balcony', 'Balcony', 0, 56, 66, 14, BAL, BALV, 'Glass-balustraded sky terrace overlooking the skyline'),
];

const two: Room[] = [
  r('kitchen', 'Kitchen', 0, 0, 24, 30, K2, K3V, 'Chef-grade stone counters with integrated appliances'),
  r('dining', 'Dining', 24, 0, 26, 30, DIN, DINV, 'Intimate dining alcove beneath a brushed brass pendant'),
  r('living', 'Living', 0, 30, 50, 28, LIV, LIVV, 'Open-plan living lounge with flowing sheer drapery'),
  r('master', 'Master Bedroom', 50, 0, 32, 40, MAS, MASV, 'Corner primary suite with warm ambient cove lighting'),
  r('bath1', 'Master Bath', 82, 0, 18, 40, BA, BAV, 'Backlit LED mirror vanity and sculpted stone finishes'),
  r('bed2', 'Bedroom 2', 50, 40, 32, 30, BED, undefined, 'Guest suite with dedicated study desk and wardrobe'),
  r('bath2', 'Bathroom 2', 82, 40, 18, 30, BA2, undefined, 'Walk-in glass enclosure with warm architectural lighting'),
  r('balcony', 'Balcony', 0, 58, 50, 12, BAL, BALV, 'Private sunset deck with lush planter accents'),
];

const big: Room[] = [
  r('dining', 'Dining', 22, 0, 24, 28, DIN, DINV, 'Six-seat marble dining salon under a sculpted brass chandelier'),
  r('living', 'Living', 0, 28, 46, 30, LIV, LIVV, 'Panoramic corner lounge wrapped in sheer ivory curtains'),
  r('master', 'Master Bedroom', 46, 0, 32, 28, MAS, MASV, 'Primary sanctuary with upholstered headboard and soft lamps'),
  r('bath1', 'Master Bath', 78, 0, 22, 28, BA, BAV, 'Backlit LED vanity mirror, cove ceiling glow & rain shower'),
  r('passage', 'Gallery Passage', 46, 28, 54, 10, DIN, undefined, 'Private art-lined gallery connecting the bedroom wing'),
  r('bed3', 'Bedroom 3', 46, 38, 22, 32, BED, undefined, 'Quiet third suite with tailored storage and dressing desk'),
  r('bath2', 'Bathroom 2', 68, 38, 12, 32, BA2, undefined, 'Frameless glass shower and honed marble surfaces'),
  r('bed2', 'Bedroom 2', 80, 38, 20, 20, BED, undefined, 'Second bedroom with study alcove and soft bedside lighting'),
  r('bath3', 'Bathroom 3', 80, 58, 20, 12, BA, BAV, 'En-suite bath with backlit mirror and brushed brass fixtures'),
  r('balcony', 'Wide Balcony', 0, 58, 46, 12, BAL, BALV, 'Wrap-around sky terrace with bistro seating and breeze-swept greenery'),
];

const west: Room[] = [
  r('kitchen', 'Kitchen', 0, 0, 22, 28, K3, K3V, 'Honed stone island, chimney hood, and warm task LED lighting'),
  ...big,
];

const east: Room[] = [
  r('utility', 'Utility', 0, 0, 22, 10, K2, undefined, 'Concealed laundry and vertical linen storage alcove'),
  r('kitchen', 'Kitchen', 0, 10, 22, 18, K3, K3V, 'Designer modular kitchen with warm under-cabinet illumination'),
  ...big,
];

const specs = [
  { type: '1 BHK' as const, name: 'Compact Studio-Luxe', sqft: 840, facing: 'North-West', rooms: one },
  { type: '2 BHK' as const, name: 'Classic Residence', sqft: 1420, facing: 'North-East', rooms: two },
  { type: '3 BHK' as const, name: 'Grand Corner West', sqft: 2150, facing: 'South-West', rooms: west },
  { type: '3 BHK' as const, name: 'Royale Corner East', sqft: 2480, facing: 'South-East', rooms: east },
];

const STATUS: Status[][] = [
  ['Sold', 'Available', 'Reserved', 'Available'],
  ['Available', 'Sold', 'Available', 'Available'],
  ['Reserved', 'Available', 'Available', 'Sold'],
  ['Available', 'Available', 'Sold', 'Available'],
  ['Available', 'Reserved', 'Available', 'Available'],
];

export const FLOORS = [1, 2, 3, 4, 5];

// Indicative pricing: ₹9,500 per sq. ft. with a 4% floor-rise premium
export const UNITS: Unit[] = FLOORS.flatMap((floor) =>
  specs.map((s, slot) => ({
    ...s,
    floor,
    slot,
    id: `${floor}0${slot + 1}`,
    status: STATUS[floor - 1][slot],
    price: Math.round(s.sqft * 9500 * (1 + 0.04 * (floor - 1))),
  }))
);

export const inr = (n: number) =>
  n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : `₹${(n / 1e5).toFixed(1)} L`;

/** Logical room-by-room guided walkthrough order for any residence. */
export function getWalkthroughOrder(unit: Unit): Room[] {
  const priority = [
    'living',
    'dining',
    'kitchen',
    'master',
    'bath1',
    'bed2',
    'bath2',
    'bed3',
    'bath3',
    'bed1',
    'bath',
    'balcony',
  ];
  const byId = new Map(unit.rooms.map((rm) => [rm.id, rm]));
  const ordered: Room[] = [];
  for (const id of priority) {
    const found = byId.get(id);
    if (found) ordered.push(found);
  }
  return ordered.length > 0 ? ordered : unit.rooms;
}

/** Resolve which photo/video files exist in public/assets/ for a room. */
export function resolveRoomMedia(
  room: Room,
  availableAssets?: readonly string[]
): { photo?: string; video?: string; hasMedia: boolean } {
  const hasList = Array.isArray(availableAssets) && availableAssets.length > 0;
  const set = hasList ? new Set(availableAssets) : null;

  let photo = room.photo;
  if (photo && set && !set.has(photo)) {
    const alt = photo.endsWith('.jpg')
      ? photo.replace(/\.jpg$/, '.png')
      : photo.endsWith('.png')
      ? photo.replace(/\.png$/, '.jpg')
      : undefined;
    photo = alt && set.has(alt) ? alt : undefined;
  }

  let video = room.video;
  if (video && set && !set.has(video)) {
    video = undefined;
  }

  return { photo, video, hasMedia: Boolean(photo || video) };
}
