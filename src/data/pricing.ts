import type { TKey } from '@/i18n/translations';

/**
 * Rough prices shown in the quote chat and on /home: Auckland, NZD, GST included. Edit the numbers here.
 * A range is [low, high]; the provider confirms the final price.
 * Second pass from published NZ price guides (2026-12), to be checked with the providers.
 */
export type Range = [number, number];
type Table = Partial<Record<TKey, Range>>;
type Grid = Partial<Record<TKey, Table>>;

/** Coming out plus the first hour, for jobs nobody can price before seeing them. Parts are extra. */
export const CALLOUT: Record<'plumbing' | 'electrical', Range> = { plumbing: [180, 230], electrical: [160, 230] };

/* Cleaning: by type, then bedrooms. A regular clean is per visit. */
export const CLEANING: Grid = {
  clean_move: { n1: [280, 360], n2: [350, 450], n3: [420, 550], n4: [520, 680], n5p: [620, 820] },
  clean_deep: { n1: [180, 280], n2: [240, 360], n3: [300, 450], n4: [380, 560], n5p: [460, 680] },
  clean_regular: { n1: [80, 120], n2: [100, 150], n3: [120, 180], n4: [150, 220], n5p: [180, 270] },
  clean_reno: { n1: [260, 400], n2: [320, 500], n3: [400, 650], n4: [500, 800], n5p: [600, 950] },
  unsure: { n1: [180, 360], n2: [240, 450], n3: [300, 550], n4: [380, 680], n5p: [460, 820] },
};
/** Bathrooms beyond the first. */
export const CLEANING_BATHROOMS: Table = { n2: [50, 70], n3p: [110, 140] };
export const REGULAR_BATHROOMS: Table = { n2: [15, 25], n3p: [30, 50] };
export const CLEANING_EXTRAS: Table = {
  extra_window: [80, 170], extra_oven: [75, 120], extra_fridge: [30, 50], extra_cupboard: [30, 60], extra_outdoor: [50, 100],
};
export const CARPET_PER_BEDROOM: Range = [50, 80];

/* Plumbing: a job missing here is priced as a call-out. */
export const PLUMBING: Table = { plumb_blocked: [200, 400], plumb_tap: [200, 350], plumb_burst: [250, 500] };
export const TOILET: Table = { fix_repair: [200, 400], fix_replace: [650, 1100], unsure: [200, 1100] };
export const HOT_WATER_NEW: Range = [2000, 5500];

/* Electrical: a job missing here is priced as a call-out. */
export const ELECTRICAL: Table = { elec_board: [1500, 3500], elec_check: [120, 300] };
export const LIGHTS: Table = { n1: [160, 230], n2_3: [200, 450], n4_6: [350, 900], n7p: [600, 1600] };
export const SOCKETS: Table = { n1: [160, 250], n2_3: [300, 700], n4_6: [600, 1400], n7p: [1000, 2500] };

/* Painting */
export const PAINT_ROOM: Range = [600, 1100];
export const PAINT_NEXT_ROOM: Range = [500, 900];
export const PAINT_DECK: Range = [360, 800];
/** By bedrooms in the house. */
export const PAINT_HOUSE: Grid = {
  paint_inside: { n1_2: [3500, 7000], n3: [5000, 10000], n4: [7000, 14000], n5p: [9000, 18000] },
  paint_outside: { n1_2: [5500, 10000], n3: [7000, 13000], n4: [9000, 17000], n5p: [11000, 21000] },
  paint_roof: { n1_2: [2000, 3500], n3: [3000, 5000], n4: [3800, 6500], n5p: [4500, 8000] },
};
/** Times the price, for the repairs before painting. */
export const PAINT_CONDITION: Table = { cond_good: [1, 1], cond_worn: [1.05, 1.15], cond_bad: [1.15, 1.35], unsure: [1, 1.2] };

/* Moving */
export const MOVING: Grid = {
  move_local: { move_few: [120, 300], move_1: [300, 500], move_2: [400, 700], move_3: [650, 1100], move_4p: [800, 1500] },
  move_far: { move_few: [600, 1200], move_1: [1000, 2000], move_2: [1600, 2700], move_3: [1800, 3200], move_4p: [2800, 4500] },
};
export const PACKING: Table = { move_few: [50, 100], move_1: [150, 300], move_2: [200, 400], move_3: [300, 600], move_4p: [400, 800] };

/* Furniture: each piece, then times how many. */
export const FURNITURE: Table = {
  furn_bed: [80, 180], furn_wardrobe: [100, 230], furn_desk: [60, 150], furn_shelf: [60, 150], furn_outdoor: [100, 250], furn_mix: [80, 200],
};
export const FURNITURE_COUNT: Table = { n1: [1, 1], n2_3: [1.8, 2.6], n4_6: [3.2, 5], n7p: [5.5, 8] };

/* Fence: each metre at the normal 1.8 m, then times the height. */
export const FENCE_METRE: Table = { fence_timber: [130, 180], fence_steel: [140, 230], fence_alu: [200, 380], unsure: [130, 230] };
export const FENCE_HEIGHT: Table = { high_low: [0.8, 0.85], high_normal: [1, 1], high_tall: [1.15, 1.3], unsure: [1, 1.1] };
export const FENCE_TAKE_DOWN: Range = [15, 40];
export const FENCE_LENGTH: Partial<Record<TKey, number>> = { len_5: 5, len_10: 10, len_20: 20, len_30: 30, len_40: 40 };
export const FENCE_REPAIR: Table = { damage_small: [150, 400], damage_section: [500, 2000] };
