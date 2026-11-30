import { CARPET_PER_BEDROOM, CLEANING_BASE, CLEANING_BATHROOMS, CLEANING_EXTRAS, PETS, type Range } from '@/data/pricing';

const BEDROOMS: Record<string, number> = { opt_1: 1, opt_2: 2, opt_3: 3, opt_4: 4, opt_5plus: 5 };

/** The form keeps the translated label; find the option key it came from. */
function keyOf(value: unknown, keys: string[], t: (key: string) => string): string | undefined {
  return keys.find((k) => t(k) === value);
}

const roundTo10 = (n: number) => Math.round(n / 10) * 10;

/** Price range for the request so far, or null when the category has no price table or a needed answer is missing. */
export function estimate(catId: string, data: Record<string, unknown>, t: (key: string) => string): Range | null {
  if (catId !== 'cleaning') return null;
  const type = keyOf(data.cleaningType, Object.keys(CLEANING_BASE), t);
  const beds = keyOf(data.bedroomCount, Object.keys(BEDROOMS), t);
  if (!type || !beds) return null;
  let [low, high] = CLEANING_BASE[type][beds];
  const add = ([a, b]: Range, times = 1) => { low += a * times; high += b * times; };

  const bath = keyOf(data.bathroomCount, Object.keys(CLEANING_BATHROOMS), t);
  if (bath) add(CLEANING_BATHROOMS[bath]);
  const extras = Array.isArray(data.specialServices) ? data.specialServices : [];
  if (extras.includes(t('opt_carpet'))) add(CARPET_PER_BEDROOM, BEDROOMS[beds]);
  for (const [k, r] of Object.entries(CLEANING_EXTRAS)) if (extras.includes(t(k))) add(r);
  if (keyOf(data.hasPets, ['opt_cat', 'opt_dog', 'opt_other_pet'], t)) add(PETS);
  return [roundTo10(low), roundTo10(high)];
}

export const formatRange = ([low, high]: Range) => `$${low} - $${high}`;
