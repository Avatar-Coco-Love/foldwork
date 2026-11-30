// The Puzzle-mode campaign (2.0, L4): hand-made levels as level codes
// (core/level.js), in chapters of 6 (core/puzzles.js reads them). Each
// code carries its title and its proof line, so the par is the line's.
// Pure data; no DOM.
//
// Source: tools/puzzle-campaign.js builds every level from map rows,
// proves it with the editor's solver (core/prove.js PROVE_CAPS) and
// prints these codes; change a level there, not here. Each level has one
// idea (written beside it in the tool). tests/puzzleCampaign.test.js
// checks each line still wins, a fair opening, and that folding is needed.
//
// Chapter 1, folding and keys (no enemies): covering a void, folding the
// far side when yours is too thick, delivering a key by fold, riding a
// plate to its gate, lifting a flap back so a later fold fits, and a
// four-fold finale that rolls a column of paper to the lock.
// Chapter 2, enemies: pinning a Scrap Mite by landing on it, dropping a
// Card Brute (it can't be pinned) and a Paper Wasp with a void, leading a
// Mite onto a plate, a Spore Bloom's sprout holding a gate, and the
// finale: folding a lock onto a Lockjaw for its key, then folding back.

export const CAMPAIGN = Object.freeze([
  { id: 'c1-1', chapter: 1, code: 'FL-25A8-5191-2J9S-0MWB-1J40-0884-4221-10GG-0202-0N90-AB' }, // FIRST FOLD: 1f 2t
  { id: 'c1-2', chapter: 1, code: 'FL-25A8-64RW-942G-2681-0398-GGA0-0GGA-0482-G2GG-A02G-0GGA-02G0-GGA0-0651-VXZ' }, // THE FAR BANK: 1f 3t
  { id: 'c1-3', chapter: 1, code: 'FL-25A8-84HW-8240-1E83-22S1-A48P-622H-18GG-G886-22H1-8GGG-8868-2K18-0GG8-2622-G0GG-404G-G0PG-XG2R-R' }, // SPECIAL DELIVERY: 1f 5t
  { id: 'c1-4', chapter: 1, code: 'FL-25C8-7GG1-2HC9-2CE4-J3SC-0K28-8523-418G-GG88-5238-18GG-G088-4422-110G-G025-0G0H-AAN4-0N6' }, // CARRY THE PLATE: 1f 5t
  { id: 'c1-5', chapter: 1, code: 'FL-25AC-6JS0-AKJ4-RW94-2JR0-Y882-4088-110G-G884-4220-8810-1880-5M4E-GPMG-3C0' }, // LIFT THE FLAP: 3f 5t
  { id: 'c1-6', chapter: 1, code: 'FL-25AG-649R-PBJ2-2E8E-AH26-0GGG-CC48-0GG4-2221-10GG-8844-0GG2-02GG-0FAE-59N0-N13F-S4' }, // ROLL IT OVER: 4f 7t
  { id: 'c2-1', chapter: 2, code: 'FL-25A4-5KR0-Y48N-GGG6-3MS2-0102-4422-110G-G880-1010-AMW2-10' }, // PAPERWEIGHT: 1f 2t
  { id: 'c2-2', chapter: 2, code: 'FL-25A8-70T4-WFJ4-RW94-0MAH-64G8-8448-2110-GG88-4211-0GG8-8440-J110-G440-8081-QAE4-R8' }, // DROP THE BRUTE: 1f 3t
  { id: 'c2-3', chapter: 2, code: 'FL-25C4-4JSR-T6J4-GWWK-R8C4-6831-1GGG-8882-210G-G888-2210-G044-0G0R-440E-1040-3CAN-0678' }, // LONG SHOT: 1f 8t
  { id: 'c2-4', chapter: 2, code: 'FL-25C8-52RG-T3J0-4GP4-3C46-8311-GGR8-C46G-311G-GR83-50G1-0884-4221-10GG-0G0J-29AN-G00Y-8' }, // LEND A LEG: 1f 8t
  { id: 'c2-5', chapter: 2, code: 'FL-25CC-5HG1-2323-CGC0-9H62-341G-GGG6-2381-GGGG-81RG-G8M0-GG44-2211-0GG8-8101-0SAN-G000-C' }, // GARDEN GATE: 1f 6t
  { id: 'c2-6', chapter: 2, code: 'FL-25A8-52GH-H451-0GY4-8W45-22H1-10GG-C452-2H11-0GGC-G562-G110-G3C4-5011-0809-101K-2GRA-3N18' }, // KEY KEEPER: 2f 6t
].map(Object.freeze));
