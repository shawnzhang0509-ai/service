import { estimate } from '@/lib/estimate';
import type { Answers } from '@/data/services';
import { FENCE_METRE, FENCE_REPAIR, FENCE_TAKE_DOWN, MOVERS_CALLOUT } from '@/data/pricing';
import type { Range } from '@/data/pricing';
import type { Job } from './gate';

export interface Suburb {
  name: string;
  people: number;
  homes: number;
  /** Percent of homes: separate houses, and joined ones (units, terraces, apartments). */
  house: number;
  joined: number;
  /** Percent of homes with 1, 2, 3, 4 and 5+ bedrooms. */
  beds: number[];
  rented: number;
  gasHeat: number;
  /** Percent of the land in a special character area. */
  character: number;
  areas: string[];
  near: string[];
}

/** One thing worth saying, and the checked claims it stands on. */
export interface Note {
  head?: string;
  text: string;
  from?: string[];
}

export interface Trade {
  /** The service in the quote tool. */
  service: string;
  /** "painting": in a sentence. */
  name: string;
  /** For the title and H1. */
  cost: string;
  worker: string;
  jobs: Job[];
  /** Prices by size of home, next to the share of homes that size here. */
  sizes?: { title: string; rows: { label: string; beds: number[]; answers: Answers }[] };
  factors: (s: Suburb) => Note[];
  rules: Note[];
  faq: (s: Suburb) => Note[];
}

const nz = (n: number) => `$${n.toLocaleString('en-NZ')}`;
export const money = ([low, high]: Range) => (low === high ? nz(low) : `${nz(low)}–${nz(high)}`);
const cost = (answers: Answers) => money(estimate(String(answers.category), answers)!.range);

const paint = (paintArea: string, bedroomCount = 'n3', more: Answers = {}): Answers =>
  ({ category: 'painting', paintArea, bedroomCount, storeys: 'storeys_1', roofType: 'roof_metal', surfaceCondition: 'cond_good', ...more });
const move = (loadSize: string, more: Answers = {}): Answers =>
  ({ category: 'moving', loadSize, moveType: 'move_local', stairsOrLongWalk: 'stairs_none', needPacking: 'pack_no', ...more });
const plumb = (issueType: string, more: Answers = {}): Answers => ({ category: 'plumbing', issueType, ...more });
const elec = (projectType: string, more: Answers = {}): Answers => ({ category: 'electrical', projectType, itemCount: 'n1', ...more });

const most = (s: Suburb) => s.beds.indexOf(Math.max(...s.beds));
const BEDS = ['one-bedroom', 'two-bedroom', 'three-bedroom', 'four-bedroom', 'five-bedroom or bigger'];

/** True of any quote, whatever the job. */
const QUOTE: Note[] = [
  {
    head: 'Quote or estimate?',
    text: 'Ask which one you are getting. Once you accept a quote, the price can only go up if you agree to extra work or the job changes. An estimate can move, but should generally land within 10 to 15 percent.',
    from: ['fact.pr1', 'fact.pr2'],
  },
  { head: 'Keep the deposit small', text: 'Consumer Protection says not to pay more than 10 percent up front.', from: ['fact.pr3'] },
];

export const trades: Record<string, Trade> = {
  painting: {
    service: 'painting',
    name: 'house painting',
    cost: 'House painting cost',
    worker: 'painter',
    jobs: [
      { key: 'paint_room', label: 'One room', answers: paint('paint_room') },
      { key: 'paint_inside_3', label: 'Inside, 3-bedroom house', answers: paint('paint_inside') },
      { key: 'paint_outside_3', label: 'Outside walls, 3-bedroom house, one storey', answers: paint('paint_outside') },
    ],
    sizes: {
      title: 'Painting the whole inside, by size of home',
      rows: [
        { label: '1–2 bedrooms', beds: [0, 1], answers: paint('paint_inside', 'n1_2') },
        { label: '3 bedrooms', beds: [2], answers: paint('paint_inside', 'n3') },
        { label: '4 bedrooms', beds: [3], answers: paint('paint_inside', 'n4') },
        { label: '5 or more', beds: [4], answers: paint('paint_inside', 'n5p') },
      ],
    },
    factors: (s) => [
      {
        head: 'House or unit',
        text: s.joined >= 35
          ? `${s.joined}% of homes in ${s.name} are joined to another one: units, terraces and apartments. Inside, you pay for your own rooms. Outside, check with your body corporate or neighbours first, because the walls may be shared.`
          : `${s.house}% of homes in ${s.name} are separate houses, so most have four outside walls to paint, and often a roof.`,
      },
      {
        head: 'One storey or two',
        text: `The outside of a 3-bedroom house goes from ${cost(paint('paint_outside'))} to ${cost(paint('paint_outside', 'n3', { storeys: 'storeys_2' }))} with a second storey, scaffolding included.`,
      },
      {
        head: 'The state of the old paint',
        text: `Peeling paint and damaged boards mean more days of preparation. The same one-storey outside job in poor condition is about ${cost(paint('paint_outside', 'n3', { surfaceCondition: 'cond_bad' }))}.`,
      },
      ...(s.character >= 10 ? [{
        head: 'Older streets',
        text: `About ${s.character}% of the land in ${s.name} is in a council special character area, which protects the look of older streets. Before you change more than the paint, ask the council what your address allows.`,
      }] : []),
    ],
    rules: [
      { head: 'Lead paint', text: 'If your home was built in the 1980s or earlier, WorkSafe says to assume it has lead-based paint. Ask how the painter will sand, contain and clean up.', from: ['fact.pt1'] },
      { head: 'Working up high', text: 'WorkSafe recommends barriers or a restraint wherever someone could fall more than a metre. If one quote is much cheaper, check it includes scaffolding.', from: ['fact.pt3'] },
      ...QUOTE,
    ],
    faq: (s) => [
      {
        head: `How much does it cost to paint a room in ${s.name}?`,
        text: `Allow ${cost(paint('paint_room'))} including GST for one normal room in good condition. This is an Auckland-wide estimate. A high ceiling, dark old colours or damaged walls push it up.`,
      },
      {
        head: 'How much is the inside of a whole house?',
        text: most(s) === 1 || most(s) === 0
          ? `Homes with one or two bedrooms make up ${s.beds[0] + s.beds[1]}% of ${s.name}. Allow ${cost(paint('paint_inside', 'n1_2'))} for one of those, and ${cost(paint('paint_inside', 'n3'))} for three bedrooms.`
          : `The most common home in ${s.name} has ${most(s) + 1} bedrooms. Allow ${cost(paint('paint_inside', most(s) >= 3 ? 'n4' : 'n3'))} for one of those in good condition.`,
      },
      { head: 'Could my house have lead paint?', text: 'Many paints sold here had a lot of lead until 1965, most of all those from before 1945. WorkSafe says to assume lead in any home from the 1980s or earlier.', from: ['fact.pt1', 'fact.pt2'] },
      { head: 'What should the quote say?', text: 'Which surfaces, how many coats, which paint, who fixes damaged boards or plaster, whether scaffolding is in, and whether the price includes GST.' },
    ],
  },

  moving: {
    service: 'moving',
    name: 'moving house',
    cost: 'Moving house cost',
    worker: 'mover',
    jobs: [
      { key: 'move_2bed', label: '2-bedroom home, within Auckland', answers: move('move_2') },
      { key: 'move_3bed', label: '3-bedroom home, within Auckland', answers: move('move_3') },
    ],
    sizes: {
      title: 'Moving within Auckland, by size of home',
      rows: [
        { label: '1 bedroom', beds: [0], answers: move('move_1') },
        { label: '2 bedrooms', beds: [1], answers: move('move_2') },
        { label: '3 bedrooms', beds: [2], answers: move('move_3') },
        { label: '4 bedrooms', beds: [3], answers: move('move_4') },
        { label: '5 or more', beds: [4], answers: move('move_5p') },
      ],
    },
    factors: (s) => [
      {
        head: 'Stairs and long walks',
        text: `A 2-bedroom move goes from ${cost(move('move_2'))} to ${cost(move('move_2', { stairsOrLongWalk: 'stairs_both' }))} with stairs, a lift or a long walk to the truck at both ends. ${s.joined >= 35 ? `That matters in ${s.name}, where ${s.joined}% of homes are units, terraces or apartments.` : `${s.house}% of homes in ${s.name} are separate houses, so look at the path and the driveway.`}`,
      },
      { head: 'Who packs', text: `Having the movers pack a 2-bedroom home, boxes included, takes it to about ${cost(move('move_2', { needPacking: 'pack_yes' }))}. Packing it yourself is the easiest saving.` },
      { head: 'The call-out fee', text: `Many movers charge by the hour and add a fee for the truck to come out. Our prices count ${money(MOVERS_CALLOUT)} for that. Ask when the clock starts and stops.` },
      ...(s.rented >= 40 ? [{ head: 'Moving dates', text: `${s.rented}% of households in ${s.name} don't own their home. If your tenancy sets your moving day, book early and tell the mover if the dates can shift.` }] : []),
    ],
    rules: [
      { head: 'If something breaks', text: 'With no written contract, "limited carrier\'s risk" applies: the mover is liable for up to $2,000 for each item or box.', from: ['fact.mo1', 'fact.mo2'] },
      { head: 'Watch for "owner\'s risk"', text: 'If you agree to owner\'s risk, the mover pays nothing for loss or damage unless they did it on purpose. Read this line before you sign.', from: ['fact.mo3'] },
      { head: 'Claim quickly', text: 'You have 30 days to claim for loss or damage, or less if your contract says so. Consumer Protection also advises getting insurance for the move.', from: ['fact.mo4', 'fact.mo5'] },
      ...QUOTE,
    ],
    faq: (s) => [
      {
        head: `How much does it cost to move out of a ${BEDS[most(s)]} home in ${s.name}?`,
        text: `Allow ${cost(move(['move_1', 'move_2', 'move_3', 'move_4', 'move_5p'][most(s)]))} including GST within Auckland, with no stairs and your own packing. That is the most common size here: ${s.beds[most(s)]}% of homes.`,
      },
      { head: 'What does a small move cost?', text: `A few big items cost about ${cost(move('move_few'))}, and a 1-bedroom home about ${cost(move('move_1'))}, both within Auckland.` },
      { head: 'What if the movers damage something?', text: 'Take photos and tell them in writing straight away. How much they owe depends on the kind of contract, so check which carrier\'s risk it names.', from: ['fact.mo1', 'fact.mo3', 'fact.mo4'] },
      { head: 'How do I keep the price down?', text: 'Pack before they arrive, take beds apart, keep a parking space free at both doors and move on a weekday if you can.' },
    ],
  },

  plumbing: {
    service: 'plumbing',
    name: 'plumbing',
    cost: 'Plumber cost',
    worker: 'plumber',
    jobs: [
      { key: 'plumb_tap', label: 'Fix a dripping tap', answers: plumb('plumb_tap') },
      { key: 'plumb_blocked', label: 'Clear a blocked drain or toilet', answers: plumb('plumb_blocked') },
      { key: 'plumb_toilet', label: 'New toilet, supplied and fitted', answers: plumb('plumb_toilet', { repairOrReplace: 'fix_replace' }) },
      { key: 'plumb_cylinder', label: 'New hot water cylinder, fitted', answers: plumb('plumb_hot', { repairOrReplace: 'fix_replace', hotWaterType: 'hot_tank' }) },
    ],
    factors: (s) => [
      { head: 'The first hour', text: `Coming out plus the first hour is about ${cost(plumb('plumb_leak'))}, before parts. Save up small jobs and have them done in one visit.` },
      {
        head: 'Your own pipes or shared ones',
        text: s.joined >= 25
          ? `${s.joined}% of homes in ${s.name} are units, terraces or apartments. A blocked drain there may be in a pipe you share, so talk to the neighbours or body corporate before you pay alone.`
          : `${s.house}% of homes in ${s.name} are separate houses, so the drain to the street is usually yours alone. Knowing where the inspection points are saves time.`,
      },
      ...(s.rented >= 40 ? [{ head: 'Renting', text: `${s.rented}% of households in ${s.name} don't own their home. If you rent, tell your landlord or property manager before you book anyone.` }] : []),
      {
        head: 'Gas or electric hot water',
        text: `A new gas unit is about ${cost(plumb('plumb_hot', { repairOrReplace: 'fix_replace', hotWaterType: 'hot_gas' }))}, against ${cost(plumb('plumb_hot', { repairOrReplace: 'fix_replace', hotWaterType: 'hot_tank' }))} for a cylinder. ${s.gasHeat}% of homes in ${s.name} are heated with gas. If yours has none, connecting it costs extra.`,
      },
    ],
    rules: [
      { head: 'They must be licensed', text: 'Only registered and licensed people can do sanitary plumbing, gasfitting and drainlaying. Look up the name on the public register at pgdb.co.nz and check the licence is current.', from: ['fact.pl1', 'fact.pl2'] },
      { head: 'Gas needs a certificate', text: 'After gas work is connected you must be given a Gas Safety Certificate. Keep it with your house papers.', from: ['fact.pl4'] },
      ...QUOTE,
    ],
    faq: (s) => [
      { head: `How much does a plumber cost in ${s.name}?`, text: `Allow ${cost(plumb('plumb_leak'))} including GST for the call-out and first hour. A dripping tap is about ${cost(plumb('plumb_tap'))} and a blockage ${cost(plumb('plumb_blocked'))}. These are Auckland-wide estimates.` },
      { head: 'How do I check a plumber is licensed?', text: 'Search their name on the register of the Plumbers, Gasfitters and Drainlayers Board at pgdb.co.nz. Do this before any work starts.', from: ['fact.pl2'] },
      { head: 'Can I do my own plumbing?', text: 'Usually not. An owner-occupier may do their own sanitary plumbing only in places the Minister has named, helped only by family who live with them.', from: ['fact.pl3'] },
      { head: 'Is it better to repair or replace a toilet?', text: `A repair is about ${cost(plumb('plumb_toilet', { repairOrReplace: 'fix_repair' }))} and a new one ${cost(plumb('plumb_toilet', { repairOrReplace: 'fix_replace' }))}. If the bowl is cracked or it keeps failing, ask for both prices.` },
    ],
  },

  electrical: {
    service: 'electrical',
    name: 'electrical work',
    cost: 'Electrician cost',
    worker: 'electrician',
    jobs: [
      { key: 'elec_light', label: 'Replace one light fitting', answers: elec('elec_light') },
      { key: 'elec_socket_new', label: 'Add one new power point', answers: elec('elec_socket', { socketJob: 'socket_new' }) },
      { key: 'elec_board', label: 'New switchboard, 3-bedroom house', answers: elec('elec_board', { bedroomCount: 'n3' }) },
    ],
    sizes: {
      title: 'A new switchboard, by size of home',
      rows: [
        { label: '1–2 bedrooms', beds: [0, 1], answers: elec('elec_board', { bedroomCount: 'n1_2' }) },
        { label: '3 bedrooms', beds: [2], answers: elec('elec_board', { bedroomCount: 'n3' }) },
        { label: '4 bedrooms', beds: [3], answers: elec('elec_board', { bedroomCount: 'n4' }) },
        { label: '5 or more', beds: [4], answers: elec('elec_board', { bedroomCount: 'n5p' }) },
      ],
    },
    factors: (s) => [
      { head: 'How many on one visit', text: `The first light is about ${cost(elec('elec_light'))}. Three on the same visit are about ${cost(elec('elec_light', { itemCount: 'n3' }))} together, because the electrician only comes out once.` },
      { head: 'New point or swap', text: `Swapping a power point is about ${cost(elec('elec_socket', { socketJob: 'socket_swap' }))}. A new one is ${cost(elec('elec_socket', { socketJob: 'socket_new' }))}, because a cable has to get there.` },
      {
        head: 'Getting the cable through',
        text: s.house >= 60
          ? `${s.house}% of homes in ${s.name} are separate houses. Space under the floor or in the roof makes cable easier to run, so say what yours has.`
          : `${s.joined}% of homes in ${s.name} are units, terraces or apartments. Concrete floors and shared walls can make cable harder to run, so send a photo.`,
      },
      { head: 'Finding a fault', text: `Nobody can price a fault before seeing it. Allow about ${cost(elec('elec_fault'))} for the call-out and first hour, then ask for a price before the repair.` },
    ],
    rules: [
      { head: 'They must be licensed', text: 'Anyone paid to do electrical work must hold an annual practising licence. Look them up on the public register at kete.mbie.govt.nz.', from: ['fact.el2', 'fact.el6'] },
      { head: 'Ask for the certificate', text: 'New fixed wiring, such as an extra power point, needs a Certificate of Compliance. Swapping an existing socket or light does not.', from: ['fact.el3'] },
      ...QUOTE,
    ],
    faq: (s) => [
      { head: `How much does an electrician cost in ${s.name}?`, text: `Allow ${cost(elec('elec_fault'))} including GST for the call-out and first hour. Replacing one light is about ${cost(elec('elec_light'))}. These are Auckland-wide estimates.` },
      {
        head: 'What does a new switchboard cost?',
        text: `About ${cost(elec('elec_board', { bedroomCount: 'n3' }))} for a 3-bedroom house, the size of ${s.beds[2]}% of homes in ${s.name}, and ${cost(elec('elec_board', { bedroomCount: 'n4' }))} for four bedrooms.`,
      },
      { head: 'Can I do my own electrical work?', text: 'Some of it, but only in a home you own and live in, and without being paid. Check the WorkSafe page for what is allowed before you start.', from: ['fact.el5'] },
      { head: 'How do I check an electrician is licensed?', text: 'Search the Electrical Workers public register for their name and check the licence is current.', from: ['fact.el6'] },
    ],
  },

  fencing: {
    service: 'fence',
    name: 'fencing',
    cost: 'Fence cost',
    worker: 'fencer',
    jobs: [
      { key: 'fence_timber', label: 'Timber paling, 1.8 m high', range: FENCE_METRE.fence_timber, unit: 'per metre' },
      { key: 'fence_steel', label: 'Steel panel, 1.8 m high', range: FENCE_METRE.fence_steel, unit: 'per metre' },
      { key: 'fence_alu', label: 'Aluminium, 1.8 m high', range: FENCE_METRE.fence_alu, unit: 'per metre' },
      { key: 'fence_repair', label: 'Small repair, such as one post', range: FENCE_REPAIR.damage_small },
    ],
    factors: (s) => [
      { head: 'Length', text: `Ten metres of new timber fence is about ${cost({ category: 'fence', serviceType: 'fence_new', fenceType: 'fence_timber', totalLength: 'len_10', fenceHeight: 'high_normal' })}, and twenty metres ${cost({ category: 'fence', serviceType: 'fence_new', fenceType: 'fence_timber', totalLength: 'len_20', fenceHeight: 'high_normal' })}.` },
      { head: 'The old fence', text: `Taking it down and away adds about ${money(FENCE_TAKE_DOWN)} a metre. Ask if the dump fee is in the price.` },
      {
        head: 'How many neighbours',
        text: s.house >= 60
          ? `${s.house}% of homes in ${s.name} are separate houses, so one section can have a neighbour on each side and one behind. Each shared boundary is its own conversation about cost.`
          : `Only ${s.house}% of homes in ${s.name} are separate houses. In a block of units or terraces, ask your body corporate who looks after the fence.`,
      },
      { head: 'Slope and ground', text: 'A sloping section needs stepped or raked panels, and roots, rock or old concrete slow the digging. Send photos along the whole line.' },
      ...(s.character >= 10 ? [{ head: 'Older streets', text: `About ${s.character}% of the land in ${s.name} is in a special character area. The plan's fence height standard there is 1.2 metres, so check your address first.`, from: ['fact.fe8'] }] : []),
    ],
    rules: [
      { head: 'Sharing the cost', text: 'If there is no adequate fence between you, neighbours must share the cost equally. To make yours pay, you have to serve a fencing notice first.', from: ['fact.fe1', 'fact.fe2'] },
      { head: 'Height limits', text: 'Fences up to 2.5 metres need no building consent, except around pools. The council\'s zone rules can be lower: in the Mixed Housing Suburban zone it is 2 metres at the side and back.', from: ['fact.fe5', 'fact.fe7'] },
      { head: 'Pools', text: 'Every home pool with water in it must have a barrier that keeps out young children on their own.', from: ['fact.fe9'] },
      ...QUOTE,
    ],
    faq: (s) => [
      { head: `How much does a fence cost in ${s.name}?`, text: `Allow ${money(FENCE_METRE.fence_timber!)} a metre for a normal 1.8 m timber fence, including GST. Steel is ${money(FENCE_METRE.fence_steel!)} and aluminium ${money(FENCE_METRE.fence_alu!)}. These are Auckland-wide estimates.` },
      { head: 'What if my neighbour doesn\'t answer?', text: 'If they get your fencing notice and send no cross-notice within 21 days, the law treats them as agreeing to it.', from: ['fact.fe3'] },
      { head: 'How high can the front fence be?', text: 'It depends on your zone. In Mixed Housing Suburban, one option is 1.4 metres, or 1.8 metres along no more than half the front. Look up your address in the Auckland Unitary Plan.', from: ['fact.fe6'] },
      { head: 'Can one broken post be fixed on its own?', text: `Often, yes. Allow ${money(FENCE_REPAIR.damage_small!)} for a small repair, or ${money(FENCE_REPAIR.damage_section!)} for a whole section.` },
    ],
  },
};
