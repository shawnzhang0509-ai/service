import type { TKey } from '@/i18n/translations';
import type { Answers } from '@/data/services';
import * as price from '@/data/pricing';
import type { Crew, Range } from '@/data/pricing';

export interface Estimate {
  range: Range;
  /** What the range covers when it is not the whole job. */
  per?: 'per_callout' | 'per_visit' | 'per_metre';
  /** No top end: only the low price is shown. */
  andUp?: boolean;
  /** A move charged by the hour: who comes, and for how long. */
  crew?: Crew;
  /** What else to say under a move's price. */
  notes?: TKey[];
}

const BEDROOMS: Partial<Record<TKey, number>> = { n1: 1, n2: 2, n3: 3, n4: 4, n5p: 5 };
const HARD_ENDS: Partial<Record<TKey, number>> = { stairs_none: 0, stairs_one: 1, stairs_both: 2 };

const plus = ([a, b]: Range, [c, d]: Range = [0, 0], times = 1): Range => [a + c * times, b + d * times];
const by = ([a, b]: Range, [c, d]: Range = [1, 1]): Range => [a * c, b * d];
/** Prices people say out loud: $420, $1,250, $7,400. */
const round = (n: number) => {
  const step = n < 1000 ? 10 : n < 5000 ? 50 : 100;
  return Math.round(n / step) * step;
};

/** One tapped answer as the key into a price table. */
const key = (a: Answers, name: string) => a[name] as TKey;

const byService: Record<string, (a: Answers) => Estimate | null> = {
  cleaning(a) {
    const beds = key(a, 'bedroomCount');
    const base = price.CLEANING[key(a, 'cleaningType')]?.[beds];
    if (!base) return null;
    const baths = key(a, 'bathroomCount');
    if (a.cleaningType === 'clean_regular') return { range: plus(base, price.REGULAR_BATHROOMS[baths]), per: 'per_visit' };
    let range = plus(base, price.CLEANING_BATHROOMS[baths]);
    for (const extra of (a.specialServices ?? []) as TKey[]) {
      range = extra === 'extra_carpet' ? plus(range, price.CARPET_PER_BEDROOM, BEDROOMS[beds]) : plus(range, price.CLEANING_EXTRAS[extra]);
    }
    return { range };
  },

  plumbing(a) {
    const job = key(a, 'issueType');
    const fix = key(a, 'repairOrReplace');
    const range = job === 'plumb_toilet' ? price.TOILET[fix]
      : job === 'plumb_hot' && fix === 'fix_replace' ? price.HOT_WATER_NEW
      : price.PLUMBING[job];
    return range ? { range } : { range: price.CALLOUT.plumbing, per: 'per_callout' };
  },

  electrical(a) {
    const job = key(a, 'projectType');
    if (job === 'elec_ev') return null; // depends on the wiring from the switchboard to the car
    const count = key(a, 'itemCount');
    const range = job === 'elec_light' ? price.LIGHTS[count] : job === 'elec_socket' ? price.SOCKETS[count] : price.ELECTRICAL[job];
    return range ? { range } : { range: price.CALLOUT.electrical, per: 'per_callout' };
  },

  painting(a) {
    const area = key(a, 'paintArea');
    const range = area === 'paint_room' ? price.PAINT_ROOM
      : area === 'paint_rooms' ? plus(price.PAINT_ROOM, price.PAINT_NEXT_ROOM, (BEDROOMS[key(a, 'roomCount')] ?? 2) - 1)
      : area === 'paint_deck' ? price.PAINT_DECK
      : price.PAINT_HOUSE[area]?.[key(a, 'bedroomCount')];
    return range ? { range: by(range, price.PAINT_CONDITION[key(a, 'surfaceCondition')]) } : null;
  },

  moving(a) {
    const size = key(a, 'loadSize');
    const local = a.moveType === 'move_local' ? price.MOVING_LOCAL[size] : undefined;
    const crew = local && { movers: local.movers, hours: plus(local.hours, [local.stairs, local.stairs], HARD_ENDS[key(a, 'stairsOrLongWalk')]) };
    const range = crew ? plus(by(crew.hours, price.MOVERS_HOUR[crew.movers]), price.MOVERS_CALLOUT) : price.MOVING_FAR[key(a, 'moveType')]?.[size];
    if (!range) return null;
    const packing = a.needPacking === 'pack_yes';
    const notes: TKey[] = [];
    if (!crew && size === 'move_few') notes.push('truck_shared');
    if (a.moveType === 'move_island') notes.push('to_christchurch');
    if (packing) notes.push('packing_in');
    return { range: packing ? plus(range, price.PACKING[size]) : range, crew, notes };
  },

  furniture(a) {
    const each = price.FURNITURE[key(a, 'furnitureType')];
    return each ? { range: by(each, price.FURNITURE_COUNT[key(a, 'itemCount')]) } : null;
  },

  fence(a) {
    if (a.serviceType === 'fence_repair') {
      const range = price.FENCE_REPAIR[key(a, 'damageLevel')];
      return range ? { range } : null;
    }
    const metre = price.FENCE_METRE[key(a, 'fenceType')];
    if (!metre) return null;
    const built = by(metre, price.FENCE_HEIGHT[key(a, 'fenceHeight')]);
    const range = a.serviceType === 'fence_new' ? built : plus(built, a.serviceType === 'fence_replace' ? price.FENCE_TAKE_DOWN : [0, price.FENCE_TAKE_DOWN[1]]);
    const metres = price.FENCE_LENGTH[key(a, 'totalLength')];
    return metres ? { range: by(range, [metres, metres]), andUp: a.totalLength === 'len_40' } : { range, per: 'per_metre' };
  },
};

/** Rough price for the finished set of answers, or null when it depends too much on the job to say. */
export function estimate(service: string, answers: Answers): Estimate | null {
  const e = byService[service]?.(answers);
  return e ? { ...e, range: [round(e.range[0]), round(e.range[1])] } : null;
}

const dollars = (n: number) => `$${n.toLocaleString('en-NZ')}`;

export const priceText = ({ range: [low, high], andUp }: Estimate, t: (key: TKey) => string) =>
  andUp ? `${dollars(low)} ${t('price_from')}` : `${dollars(low)} – ${dollars(high)}`;

/** Out to the half hour: 1.75–2.25 is said as 1.5–2.5. */
const halves = ([a, b]: Range) => `${Math.floor(a * 2) / 2}–${Math.ceil(b * 2) / 2}`;

/** What a move's price pays for, a line each: "3 movers + truck, about 5–7 hours", then the notes. */
export const moveLines = ({ crew, notes = [] }: Estimate, t: (key: TKey) => string): string[] => [
  ...(crew ? [t(crew.movers === 2 ? 'crew_2' : 'crew_3').replace('{h}', halves(crew.hours))] : []),
  ...notes.map((note) => t(note)),
];
