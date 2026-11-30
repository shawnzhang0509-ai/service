/**
 * Instant price estimate for cleaning (Auckland, NZD). Edit the numbers here — the quote form and the
 * submitted request use them as they are. A range is [low, high]; the provider confirms the final price.
 * First pass from common Auckland prices (2026-11), to be checked with the providers.
 */
export type Range = [number, number];

/** Base price by cleaning type, then by bedrooms. A type missing here (e.g. "Other") gets no estimate. */
export const CLEANING_BASE: Record<string, Record<string, Range>> = {
  opt_move_out: { opt_1: [280, 360], opt_2: [350, 450], opt_3: [420, 550], opt_4: [520, 680], opt_5plus: [620, 820] },
  opt_move_in: { opt_1: [280, 360], opt_2: [350, 450], opt_3: [420, 550], opt_4: [520, 680], opt_5plus: [620, 820] },
  opt_deep: { opt_1: [250, 330], opt_2: [310, 400], opt_3: [380, 490], opt_4: [460, 600], opt_5plus: [550, 730] },
  opt_post_reno: { opt_1: [360, 470], opt_2: [450, 590], opt_3: [550, 720], opt_4: [680, 880], opt_5plus: [800, 1070] },
  opt_regular: { opt_1: [120, 160], opt_2: [150, 200], opt_3: [180, 240], opt_4: [220, 290], opt_5plus: [260, 340] },
};

/** Bathrooms beyond the first. */
export const CLEANING_BATHROOMS: Record<string, Range> = {
  opt_1: [0, 0], opt_1_5bath: [30, 40], opt_2: [50, 70], opt_2_5bath: [80, 100], opt_3plus_bath: [110, 140],
};

/** Extras; carpet is per bedroom. */
export const CLEANING_EXTRAS: Record<string, Range> = {
  opt_window: [60, 120], opt_oven: [60, 90], opt_fridge: [30, 50], opt_cupboard: [30, 60], opt_outdoor: [50, 100],
};
export const CARPET_PER_BEDROOM: Range = [40, 60];
export const PETS: Range = [20, 40];
