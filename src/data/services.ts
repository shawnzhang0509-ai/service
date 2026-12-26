import type { TKey } from '@/i18n/translations';

/** What the customer has told us so far: translation keys for tapped answers, their own words for typed ones ('' = skipped). */
export type Answers = Record<string, string | string[]>;

export interface Question {
  /** Name of the detail in the Sheet and in brain. */
  name: string;
  ask: TKey;
  /** The buttons. None = the customer types the answer. */
  options?: TKey[];
  many?: boolean;
  /** Buttons in a row, for answers as short as a number. */
  cols?: 3 | 4 | 5;
  placeholder?: TKey;
  required?: boolean;
  /** Ask only when this is true. */
  when?: (a: Answers) => boolean;
}

export interface Service {
  id: string;
  name: TKey;
  emoji: string;
  questions: Question[];
  /** The example on /home; the same price table as the chat works out its price. */
  sample?: { label: TKey; answers: Answers };
}

const bedrooms: Question = { name: 'bedroomCount', ask: 'q_bedrooms', options: ['n1', 'n2', 'n3', 'n4', 'n5p'], cols: 5 };
const items: TKey[] = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10p'];
const describe = (when: Question['when']): Question => ({ name: 'description', ask: 'q_describe', placeholder: 'ph_describe', when });

/** Two to five easy questions each: only what changes the price, nothing a customer would have to look up. */
export const services: Service[] = [
  {
    id: 'cleaning',
    name: 'cat_cleaning',
    emoji: '🧹',
    questions: [
      { name: 'cleaningType', ask: 'q_clean_type', options: ['clean_move', 'clean_deep', 'clean_regular', 'clean_reno', 'unsure'] },
      bedrooms,
      { name: 'bathroomCount', ask: 'q_bathrooms', options: ['n1', 'n2', 'n3p'], cols: 3 },
      {
        name: 'frequency',
        ask: 'q_clean_often',
        options: ['often_week', 'often_2weeks', 'often_month', 'often_once'],
        when: (a) => a.cleaningType === 'clean_regular',
      },
      {
        name: 'specialServices',
        ask: 'q_clean_extras',
        options: ['extra_carpet', 'extra_window', 'extra_oven', 'extra_fridge', 'extra_cupboard', 'extra_outdoor'],
        many: true,
        when: (a) => a.cleaningType !== 'clean_regular',
      },
    ],
    sample: { label: 'sample_cleaning', answers: { cleaningType: 'clean_move', bedroomCount: 'n3', bathroomCount: 'n1' } },
  },
  {
    id: 'plumbing',
    name: 'cat_plumbing',
    emoji: '🚰',
    questions: [
      {
        name: 'issueType',
        ask: 'q_plumb',
        options: ['plumb_leak', 'plumb_blocked', 'plumb_tap', 'plumb_toilet', 'plumb_hot', 'plumb_burst', 'plumb_install', 'opt_other'],
      },
      {
        name: 'repairOrReplace',
        ask: 'q_fix',
        options: ['fix_repair', 'fix_replace', 'unsure'],
        when: (a) => a.issueType === 'plumb_toilet' || a.issueType === 'plumb_hot',
      },
      {
        name: 'hotWaterType',
        ask: 'q_hot_type',
        options: ['hot_tank', 'hot_gas'],
        when: (a) => a.issueType === 'plumb_hot' && a.repairOrReplace === 'fix_replace',
      },
      describe((a) => a.issueType === 'plumb_install' || a.issueType === 'opt_other'),
    ],
    sample: { label: 'sample_plumbing', answers: { issueType: 'plumb_tap' } },
  },
  {
    id: 'electrical',
    name: 'cat_electrical',
    emoji: '💡',
    questions: [
      {
        name: 'projectType',
        ask: 'q_elec',
        options: ['elec_fault', 'elec_light', 'elec_socket', 'elec_oven', 'elec_board', 'elec_check', 'elec_ev', 'opt_other'],
      },
      { name: 'socketJob', ask: 'q_socket', options: ['socket_new', 'socket_swap'], when: (a) => a.projectType === 'elec_socket' },
      { name: 'bedroomCount', ask: 'q_house_bedrooms', options: ['n1_2', 'n3', 'n4', 'n5p'], cols: 4, when: (a) => a.projectType === 'elec_board' },
      {
        name: 'itemCount',
        ask: 'q_items',
        options: items,
        cols: 5,
        when: (a) => a.projectType === 'elec_light' || a.projectType === 'elec_socket',
      },
      describe((a) => a.projectType === 'opt_other'),
    ],
    sample: { label: 'sample_electrical', answers: { projectType: 'elec_light', itemCount: 'n3' } },
  },
  {
    id: 'painting',
    name: 'cat_painting',
    emoji: '🎨',
    questions: [
      {
        name: 'paintArea',
        ask: 'q_paint',
        options: ['paint_room', 'paint_rooms', 'paint_inside', 'paint_outside', 'paint_roof', 'paint_deck', 'opt_other'],
      },
      { name: 'roomCount', ask: 'q_paint_rooms', options: ['n2', 'n3', 'n4', 'n5p'], cols: 4, when: (a) => a.paintArea === 'paint_rooms' },
      {
        name: 'bedroomCount',
        ask: 'q_house_bedrooms',
        options: ['n1_2', 'n3', 'n4', 'n5p'],
        cols: 4,
        when: (a) => a.paintArea === 'paint_inside' || a.paintArea === 'paint_outside' || a.paintArea === 'paint_roof',
      },
      { name: 'storeys', ask: 'q_storeys', options: ['storeys_1', 'storeys_2'], when: (a) => a.paintArea === 'paint_outside' || a.paintArea === 'paint_roof' },
      { name: 'roofType', ask: 'q_roof', options: ['roof_metal', 'roof_tile'], when: (a) => a.paintArea === 'paint_roof' },
      { name: 'deckSize', ask: 'q_deck', options: ['deck_small', 'deck_mid', 'deck_large'], when: (a) => a.paintArea === 'paint_deck' },
      describe((a) => a.paintArea === 'opt_other'),
      { name: 'surfaceCondition', ask: 'q_condition', options: ['cond_good', 'cond_worn', 'cond_bad', 'unsure'], when: (a) => a.paintArea !== 'opt_other' },
    ],
    sample: { label: 'sample_painting', answers: { paintArea: 'paint_room', surfaceCondition: 'cond_good' } },
  },
  {
    id: 'moving',
    name: 'cat_moving',
    emoji: '🚚',
    questions: [
      { name: 'loadSize', ask: 'q_move_size', options: ['move_few', 'move_1', 'move_2', 'move_3', 'move_4', 'move_5p', 'unsure'] },
      { name: 'moveType', ask: 'q_move_where', options: ['move_local', 'move_near', 'move_long', 'move_island'] },
      {
        name: 'stairsOrLongWalk',
        ask: 'q_move_stairs',
        options: ['stairs_none', 'stairs_one', 'stairs_both'],
        when: (a) => a.moveType === 'move_local',
      },
      { name: 'needPacking', ask: 'q_move_pack', options: ['pack_yes', 'pack_no'] },
    ],
    sample: { label: 'sample_moving', answers: { loadSize: 'move_2', moveType: 'move_local', stairsOrLongWalk: 'stairs_none', needPacking: 'pack_no' } },
  },
  {
    id: 'furniture',
    name: 'cat_furniture',
    emoji: '🛋️',
    questions: [
      {
        name: 'furnitureType',
        ask: 'q_furn',
        options: ['furn_bed', 'furn_wardrobe', 'furn_wardrobe_big', 'furn_desk', 'furn_shelf', 'furn_outdoor', 'furn_mix'],
      },
      { name: 'itemCount', ask: 'q_items', options: items, cols: 5 },
    ],
    sample: { label: 'sample_furniture', answers: { furnitureType: 'furn_bed', itemCount: 'n1' } },
  },
  {
    id: 'fence',
    name: 'cat_fence',
    emoji: '🪵',
    questions: [
      { name: 'serviceType', ask: 'q_fence', options: ['fence_new', 'fence_replace', 'fence_repair', 'unsure'] },
      {
        name: 'damageLevel',
        ask: 'q_fence_damage',
        options: ['damage_small', 'damage_section', 'damage_sections', 'damage_lots', 'unsure'],
        when: (a) => a.serviceType === 'fence_repair',
      },
      {
        name: 'fenceType',
        ask: 'q_fence_type',
        options: ['fence_timber', 'fence_steel', 'fence_alu', 'unsure'],
        when: (a) => a.serviceType !== 'fence_repair',
      },
      {
        name: 'totalLength',
        ask: 'q_fence_length',
        options: ['len_5', 'len_10', 'len_20', 'len_30', 'len_40', 'unsure'],
        when: (a) => a.serviceType !== 'fence_repair',
      },
      {
        name: 'fenceHeight',
        ask: 'q_fence_height',
        options: ['high_low', 'high_normal', 'high_tall', 'unsure'],
        when: (a) => a.serviceType !== 'fence_repair',
      },
    ],
    sample: {
      label: 'sample_fence',
      answers: { serviceType: 'fence_new', fenceType: 'fence_timber', totalLength: 'len_10', fenceHeight: 'high_normal' },
    },
  },
  {
    id: 'other',
    name: 'cat_other',
    emoji: '🙋',
    questions: [{ name: 'description', ask: 'q_other', placeholder: 'ph_other', required: true }],
  },
];

export const getService = (id: unknown) => services.find((s) => s.id === id);

/** Asked for every service, right after the price. */
export const WHEN: Question = {
  name: 'when',
  ask: 'q_when',
  options: ['when_asap', 'when_week', 'when_2weeks', 'when_month', 'when_flexible'],
};

/** Worth saying before anything else, right after the answer. */
export const TIPS: Partial<Record<TKey, TKey>> = { plumb_burst: 'tip_burst', elec_fault: 'tip_power' };

/** The questions for this customer, in order. */
export function questionsFor(a: Answers): Question[] {
  const own = getService(a.category)?.questions.filter((q) => !q.when || q.when(a));
  return own ? [...own, WHEN] : [];
}
