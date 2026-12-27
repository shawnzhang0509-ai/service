import type { Note } from './trades';

/** What is worth knowing about one job in one suburb, from checked facts. The number of facts decides if the page can go in Google. */
export const local: Record<string, Note[]> = {
  'painting/mt-eden': [
    { text: 'Some Mt Eden streets are in a residential parking zone, where residents need a permit. A painter can be there for days, so ask where the van will go.', from: ['fact.me4'] },
  ],
  'moving/ponsonby': [
    { text: 'Ponsonby has a parking zone. An older Auckland Transport review put the limit at 120 minutes, Monday to Friday, 8am to 6pm, which is shorter than most moves. Check the signs on your street and tell the mover.', from: ['fact.po4'] },
  ],
  'electrical/henderson': [
    { text: 'A lot of low-cost housing went up in Henderson in the 1950s and 1960s. If yours is from then, ask the electrician to look at the switchboard and wiring while they are there.', from: ['fact.he1'] },
    { text: 'There is plenty of new housing too: one development on Henderson Valley Road added 116 townhouses and apartments in 2023. In a complex, ask who looks after the shared wiring.', from: ['fact.he3'] },
  ],
  'fencing/glenfield': [
    { text: 'OneRoof says most Glenfield homes were built in the 1970s. If the fence is as old as the house, ask for a price to replace it as well as to repair it.', from: ['fact.gl3'] },
  ],
};
