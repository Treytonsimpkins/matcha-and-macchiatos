import type { PassportSpotMeta, SpotStatusKind } from '../types';

export const PASSPORT_SPOTS: PassportSpotMeta[] = [
  {
    spotKey: 'jpl-3rd-floor',
    name: 'JPL 3rd Floor',
    venue: 'John Peace Library Quiet Zone',
    campus: 'Main Campus',
    kind: 'study',
    stampMotif: 'library',
    stampColor: '#2C4B52',
    hint: 'Quiet study tables by the arched windows with outlets for long sessions.',
  },
  {
    spotKey: 'java-hut-jpl',
    name: 'Union Perk',
    venue: 'Student Union 1st Floor · by Rowdy Store',
    campus: 'Main Campus',
    kind: 'cafe',
    stampMotif: 'matcha',
    stampColor: '#3F5E3A',
    hint: 'Friends-themed coffee bar with macchiatos, matcha, boba, frappés & El Folklor pan dulce.',
  },
  {
    spotKey: 'starbucks-su',
    name: 'JPL Starbucks',
    venue: 'John Peace Library, 1st Floor',
    campus: 'Main Campus',
    kind: 'cafe',
    stampMotif: 'espresso',
    stampColor: '#6A4A33',
    hint: 'Shaken espressos, cold brew, matcha, chai & seasonal lattes right downstairs from studying.',
  },
  {
    spotKey: 'einstein-bse',
    name: 'Einstein Bros. Bagels',
    venue: 'BSE Building, Main Campus',
    campus: 'Main Campus',
    kind: 'dining',
    stampMotif: 'croissant',
    stampColor: '#8C6820',
    hint: 'Fresh bagels paired with Classic Cold Brew, Cream Cold Brews, Cold Brew Shakes & lattes.',
  },
  {
    spotKey: 'buena-vista-cafe',
    name: 'Java City (Downtown)',
    venue: 'Frio Street Building, Downtown',
    campus: 'Downtown Campus',
    kind: 'cafe',
    stampMotif: 'leaf',
    stampColor: '#7A5434',
    hint: 'Brewed coffee, flavored lattes, mochas, cold brew & teas in the Frio Street Food Court.',
  },
  {
    spotKey: 'north-paseo',
    name: 'Java City (Guadalupe Hall)',
    venue: 'Guadalupe Hall, Main Campus',
    campus: 'Main Campus',
    kind: 'cafe',
    stampMotif: 'compass',
    stampColor: '#4E604A',
    hint: 'Quick drip coffee, cold brew, espresso & organic teas right between classes.',
  },
  {
    spotKey: 'roadrunner-cafe',
    name: 'Rising Roll Gourmet Café',
    venue: 'Student Union Food Court',
    campus: 'Main Campus',
    kind: 'dining',
    stampMotif: 'croissant',
    stampColor: '#9C542B',
    hint: 'Serves a full Starbucks coffee menu alongside breakfast sandwiches & gourmet lunches.',
  },
  {
    spotKey: 'local-roastery',
    name: 'Local Roastery',
    venue: 'Off-Campus San Antonio Spot',
    campus: 'Off-Campus',
    kind: 'cafe',
    stampMotif: 'espresso',
    stampColor: '#5B4B7D',
    hint: 'Share your favorite off-campus cafe find when you need a weekend study change.',
  },
];

export const BATTLE_TEAMS: { name: string; category: 'Major'; color: string }[] = [
  { name: 'Computer Science', category: 'Major', color: '#3F5E3A' },
  { name: 'Engineering', category: 'Major', color: '#9C542B' },
  { name: 'Architecture', category: 'Major', color: '#2C4B52' },
  { name: 'Business', category: 'Major', color: '#6E5C1B' },
  { name: 'Biology & Pre-Med', category: 'Major', color: '#3D6A42' },
  { name: 'Design & Arts', category: 'Major', color: '#A05B67' },
  { name: 'Humanities', category: 'Major', color: '#5B4B7D' },
];

export const STATUS_OPTIONS: {
  id: SpotStatusKind;
  label: string;
  idleClass: string;
  activeClass: string;
}[] = [
  {
    id: 'quiet',
    label: 'Quiet',
    idleClass: 'bg-white border-[#E5E2DC] text-[#6B625B] hover:border-[#3F5E3A] hover:text-[#3F5E3A]',
    activeClass: 'bg-[#EEF3E8] border-[#3F5E3A] text-[#3F5E3A]',
  },
  {
    id: 'moderate',
    label: 'Moderate',
    idleClass: 'bg-white border-[#E5E2DC] text-[#6B625B] hover:border-[#8C6820] hover:text-[#8C6820]',
    activeClass: 'bg-[#FDF6E7] border-[#8C6820] text-[#8C6820]',
  },
  {
    id: 'packed',
    label: 'Packed',
    idleClass: 'bg-white border-[#E5E2DC] text-[#6B625B] hover:border-[#9C542B] hover:text-[#9C542B]',
    activeClass: 'bg-[#FCF0E8] border-[#9C542B] text-[#9C542B]',
  },
  {
    id: 'outlets',
    label: 'Outlets open',
    idleClass: 'bg-white border-[#E5E2DC] text-[#6B625B] hover:border-[#2C4B52] hover:text-[#2C4B52]',
    activeClass: 'bg-[#EEF2F5] border-[#2C4B52] text-[#2C4B52]',
  },
];

export const TOMORROW_TEASER_HINTS: string[] = [
  'Hint: An iced white chocolate mocha favorite inside the Student Union.',
  'Hint: Slow-steeped cold brew topped with velvet cream in the BSE building.',
  'Hint: A cinnamon-dusted shaken espresso waiting on the 1st floor of JPL.',
  'Hint: A smooth hazelnut latte at Java City inside Frio Street Building.',
  'Hint: A beginner-friendly blended cold brew shake for warm afternoons.',
];

export function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyMysteryId(poolIds: string[], dateKey: string): string {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 17 + dateKey.charCodeAt(i)) >>> 0;
  }
  return poolIds[seed % poolIds.length];
}

export function getDailyDrinkIds(poolIds: string[], dateKey: string, count = 4): string[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...poolIds];
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function getMsUntilNext8AM(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(8, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return Math.max(0, next.getTime() - now.getTime());
}
