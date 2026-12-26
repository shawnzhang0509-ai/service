import type { TKey } from '@/i18n/translations';

/**
 * Rough prices shown in the quote chat and on /home: Auckland, NZD, GST included. Edit the numbers here.
 * A range is [low, high]; the provider confirms the final price.
 * From prices published by Auckland companies and NZ cost guides, read 2026-12-23 to 12-27; still to be checked with our providers.
 */
export type Range = [number, number];
type Table = Partial<Record<TKey, Range>>;
type Grid = Partial<Record<TKey, Table>>;
/** The first one, then each one more on the same visit. */
type Each = Record<'first' | 'next', Range>;

/** Coming out plus the first hour, for jobs nobody can price before seeing them. Parts are extra. */
export const CALLOUT: Record<'plumbing' | 'electrical', Range> = { plumbing: [180, 230], electrical: [150, 260] };

/* Cleaning: by type, then bedrooms. A regular clean is per visit. */
export const CLEANING: Grid = {
  clean_move: { n1: [220, 350], n2: [260, 450], n3: [320, 550], n4: [400, 680], n5p: [500, 820] },
  clean_deep: { n1: [200, 320], n2: [250, 400], n3: [300, 480], n4: [400, 600], n5p: [460, 750] },
  clean_regular: { n1: [80, 120], n2: [90, 150], n3: [120, 180], n4: [160, 250], n5p: [190, 290] },
  clean_reno: { n1: [300, 450], n2: [350, 580], n3: [420, 720], n4: [550, 900], n5p: [700, 1150] },
  unsure: { n1: [200, 350], n2: [250, 450], n3: [300, 550], n4: [400, 680], n5p: [460, 820] },
};
/** Bathrooms beyond the first. */
export const CLEANING_BATHROOMS: Table = { n2: [50, 70], n3p: [110, 140] };
export const REGULAR_BATHROOMS: Table = { n2: [15, 25], n3p: [30, 50] };
export const CLEANING_EXTRAS: Table = {
  extra_window: [80, 200], extra_oven: [60, 120], extra_fridge: [50, 100], extra_cupboard: [30, 60], extra_outdoor: [50, 100],
};
export const CARPET_PER_BEDROOM: Range = [60, 90];

/* Plumbing: a job missing here is priced as a call-out. */
export const PLUMBING: Table = { plumb_blocked: [200, 400], plumb_tap: [200, 350], plumb_burst: [250, 500] };
/** Not sure whether to repair or replace: a call-out. */
export const TOILET: Table = { fix_repair: [200, 400], fix_replace: [650, 1100] };
export const HOT_WATER_NEW: Table = { hot_tank: [2300, 3500], hot_gas: [3400, 5400] };

/* Electrical: a job missing here is priced as a call-out. */
export const ELECTRICAL: Table = { elec_check: [170, 260] };
/** A new switchboard, by bedrooms in the house. */
export const SWITCHBOARD: Table = { n1_2: [1700, 2600], n3: [2000, 3100], n4: [2400, 3700], n5p: [2800, 4400] };
export const LIGHTS: Each = { first: [180, 280], next: [100, 160] };
export const SOCKETS: Partial<Record<TKey, Each>> = {
  socket_swap: { first: [160, 250], next: [60, 100] },
  socket_new: { first: [280, 450], next: [170, 280] },
};

/* Painting */
export const PAINT_ROOM: Range = [700, 1500];
export const PAINT_NEXT_ROOM: Range = [550, 900];
export const PAINT_DECK: Table = { deck_small: [400, 650], deck_mid: [700, 1150], deck_large: [1200, 2000] };
/** By bedrooms in the house. Outside walls and the roof: one storey, a metal roof. */
export const PAINT_HOUSE: Grid = {
  paint_inside: { n1_2: [4500, 7500], n3: [8000, 12500], n4: [10000, 15500], n5p: [13000, 20000] },
  paint_outside: { n1_2: [7000, 10500], n3: [9000, 13500], n4: [11000, 16500], n5p: [13500, 20000] },
  paint_roof: { n1_2: [2800, 4500], n3: [3800, 6200], n4: [4800, 7700], n5p: [6000, 9600] },
};
/** Times the price of the outside walls, scaffolding included. */
export const PAINT_TWO_STOREYS: Range = [1.4, 1.4];
/** Times the price of a metal roof. */
export const PAINT_TILE_ROOF: Range = [1.75, 1.75];
/** Times the price, for the repairs before painting. */
export const PAINT_CONDITION: Table = { cond_good: [1, 1], cond_worn: [1.1, 1.15], cond_bad: [1.3, 1.45], unsure: [1.05, 1.1] };

/* Moving in the same city: hours, times a truck and its movers by the hour, plus the call-out. */
export interface Crew {
  movers: 2 | 3;
  hours: Range;
}
export const MOVERS_HOUR: Record<Crew['movers'], Range> = { 2: [135, 170], 3: [190, 230] };
export const MOVERS_CALLOUT: Range = [80, 80];
/** Hours with the truck at the door. Stairs, a lift or a long walk add `stairs` hours at each end. */
export const MOVING_LOCAL: Partial<Record<TKey, Crew & { stairs: number }>> = {
  move_few: { movers: 2, hours: [1.5, 2], stairs: 0.25 },
  move_1: { movers: 2, hours: [2, 3], stairs: 0.5 },
  move_2: { movers: 2, hours: [3, 4], stairs: 0.5 },
  move_3: { movers: 2, hours: [5, 7], stairs: 1 },
  move_4: { movers: 3, hours: [5, 7], stairs: 1 },
  move_5p: { movers: 3, hours: [8, 10], stairs: 1 },
};
/* To another city, the whole move: 1–3 hours' drive, further on the same island, or across Cook Strait (to Christchurch). */
export const MOVING_FAR: Grid = {
  move_near: { move_few: [300, 500], move_1: [850, 1350], move_2: [1150, 1750], move_3: [1500, 2400], move_4: [2200, 3400], move_5p: [2800, 4300] },
  move_long: { move_few: [350, 600], move_1: [1250, 2000], move_2: [1900, 3000], move_3: [2700, 4200], move_4: [3400, 5300], move_5p: [4200, 6600] },
  move_island: { move_few: [400, 650], move_1: [1700, 2700], move_2: [2500, 4000], move_3: [4200, 6600], move_4: [5300, 8400], move_5p: [6500, 10200] },
};
/** Packing by the movers, boxes included. */
export const PACKING: Table = {
  move_few: [120, 180], move_1: [550, 800], move_2: [750, 1100], move_3: [1100, 1600], move_4: [1600, 2400], move_5p: [2000, 3000],
};

/* Furniture: the first piece; each one more costs a share of it. */
export const FURNITURE: Table = {
  furn_bed: [90, 150], furn_wardrobe: [110, 180], furn_wardrobe_big: [210, 350], furn_desk: [75, 125], furn_shelf: [65, 110], furn_outdoor: [100, 170],
  furn_mix: [90, 155],
};
export const FURNITURE_NEXT = 0.65;

/* Fence: each metre at the normal 1.8 m, then times the height. */
export const FENCE_METRE: Table = { fence_timber: [150, 240], fence_steel: [180, 290], fence_alu: [250, 400] };
export const FENCE_HEIGHT: Table = { high_low: [0.75, 0.8], high_normal: [1, 1], high_tall: [1.2, 1.25] };
export const FENCE_TAKE_DOWN: Range = [20, 35];
export const FENCE_LENGTH: Partial<Record<TKey, number>> = { len_5: 5, len_10: 10, len_20: 20, len_30: 30, len_40: 40 };
export const FENCE_REPAIR: Table = { damage_small: [180, 300], damage_section: [350, 600], damage_sections: [750, 1250] };
