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
// Card Brute (it can't be pinned) with a void, steering a Creaseling's
// slide onto a plate (2.3: replaced LONG SHOT, a second void drop),
// leading a Mite onto a plate, a Spore Bloom's sprout holding a gate, and
// the finale: folding a lock onto a Lockjaw for its key, then folding back.
// Chapter 3, ink and tacks (2.3, C3): folding the exit over ink, soaking
// a Mite, riding a plate over ink, a Mite left behind on its tack, a
// tacked key the lock has to visit, and a finale with both.
// Chapter 4, Paper Moths (2.6, M1; filled in 2.7, C4): pinning Moths in
// mid-air as they fly over the void, a holed bank that drops a Mite but
// only lifts a Moth, soaking a Mite while the Moth flies over the ink,
// timing plain paper (not a hole) over a Moth, a tacked Mite left behind
// while the Moth is pinned, and a finale that rolls the bank over twice.
// Chapter 5, Card and Foil (2.10, X2; core/materials.js): folding your own
// bank because only it is scored, a scored diagonal (no diagonal creases
// needed), LIFT THE FLAP on foil (roll instead of lifting), a scored bank
// whose far row pins a Mite, KEY KEEPER on foil (drop the Lockjaw, as
// there's no folding back), and a finale with a straight and a diagonal
// score. Level code version 3 (the material and scores).
// Chapter 6, Fold verbs (3.9, VL2; core/verbs.js): each level lends one
// verb (two each: tuck, flip, pleat) and has no win without it. Tucking
// an edge row away so a fold fits, then the same with a key and lock;
// flipping a wall face down into floor, then flipping a Wasp under its
// own sheet; pleating a bank one step so it misses you, then pleating a
// key onto its lock in the void. Level code version 4 (the verb).

export const CAMPAIGN = Object.freeze([
  { id: 'c1-1', chapter: 1, code: 'FL-25A8-5191-2J9S-0MWB-1J40-0884-4221-10GG-0202-0N90-AB' }, // FIRST FOLD: 1f 2t
  { id: 'c1-2', chapter: 1, code: 'FL-25A8-64RW-942G-2681-0398-GGA0-0GGA-0482-G2GG-A02G-0GGA-02G0-GGA0-0651-VXZ' }, // THE FAR BANK: 1f 3t
  { id: 'c1-3', chapter: 1, code: 'FL-25A8-84HW-8240-1E83-22S1-A48P-622H-18GG-G886-22H1-8GGG-8868-2K18-0GG8-2622-G0GG-404G-G0PG-XG2R-R' }, // SPECIAL DELIVERY: 1f 5t
  { id: 'c1-4', chapter: 1, code: 'FL-25C8-7GG1-2HC9-2CE4-J3SC-0K28-8523-418G-GG88-5238-18GG-G088-4422-110G-G025-0G0H-AAN4-0N6' }, // CARRY THE PLATE: 1f 5t
  { id: 'c1-5', chapter: 1, code: 'FL-25AC-6JS0-AKJ4-RW94-2JR0-Y882-4088-110G-G884-4220-8810-1880-5M4E-GPMG-3C0' }, // LIFT THE FLAP: 3f 5t
  { id: 'c1-6', chapter: 1, code: 'FL-25AG-649R-PBJ2-2E8E-AH26-0GGG-CC48-0GG4-2221-10GG-8844-0GG2-02GG-0FAE-59N0-N13F-S4' }, // ROLL IT OVER: 4f 7t
  { id: 'c2-1', chapter: 2, code: 'FL-25A4-5KR0-Y48N-GGG6-3MS2-0102-4422-110G-G880-1010-AMW2-10' }, // PAPERWEIGHT: 1f 2t
  { id: 'c2-2', chapter: 2, code: 'FL-25A8-70T4-WFJ4-RW94-0MAH-64G8-8448-2110-GG88-4211-0GG8-8440-J110-G440-8081-QAE4-R8' }, // DROP THE BRUTE: 1f 3t
  { id: 'c2-3', chapter: 2, code: 'FL-25J4-54HC-G329-258B-2311-J0R8-819G-GT0C-4044-2502-21GG-4051-01G1-T107-S8' }, // SLIDE RULE: 1f 6t
  { id: 'c2-4', chapter: 2, code: 'FL-25C8-52RG-T3J0-4GP4-3C46-8311-GGR8-C46G-311G-GR83-50G1-0884-4221-10GG-0G0J-29AN-G00Y-8' }, // LEND A LEG: 1f 8t
  { id: 'c2-5', chapter: 2, code: 'FL-25CC-5HG1-2323-CGC0-9H62-341G-GGG6-2381-GGGG-81RG-G8M0-GG44-2211-0GG8-8101-0SAN-G000-C' }, // GARDEN GATE: 1f 6t
  { id: 'c2-6', chapter: 2, code: 'FL-25A8-52GH-H451-0GY4-8W45-22H1-10GG-C452-2H11-0GGC-G562-G110-G3C4-5011-0809-101K-2GRA-3N18' }, // KEY KEEPER: 2f 6t
  { id: 'c3-1', chapter: 3, code: 'FL-25A4-5191-2J9S-04PE-9J40-9C4P-2B15-GJR9-C4P2-B15G-JR9C-4P2B-15GJ-R202-0N90-KC' }, // FIRST BLOT: 1f 2t
  { id: 'c3-2', chapter: 3, code: 'FL-25C4-34HR-0A20-W221-120G-8844-2211-02G8-8442-2115-GG88-4442-215G-GG88-0101-0CAJ-0XC' }, // SOAKED: 1f 3t
  { id: 'c3-3', chapter: 3, code: 'FL-25C4-40HS-A48S-2GZG-GS0C-4623-11GG-T0C4-6231-15GJ-R9C4-P2B1-5GJR-9C4P-2B15-GJR9-C4P2-B0H8-2026-95AJ-0PB' }, // COVER UP: 1f 6t
  { id: 'c3-4', chapter: 3, code: 'FL-25C4-5MR0-4A20-WG6E-B3C2-2112-0G88-4422-1162-G884-4422-110G-G884-4221-10GG-8842-210G-8844-2211-01G8-840C-AJ15-M' }, // TACKED DOWN: 1f 3t
  { id: 'c3-5', chapter: 3, code: 'FL-25A8-54R0-4A20-WGM4-CC45-22H1-10GG-C452-2H11-0GGC-G562-G110-K4C4-5011-0809-101K-2GRA-3MT8' }, // TACKED KEY: 2f 6t
  { id: 'c3-6', chapter: 3, code: 'FL-25C8-4HSR-P3J1-814K-8G40-8GG8-84P2-2110-JR9C-4P2B-15G0-9G0G-0G21-A5AE-XN8' }, // HOLD FAST: 2f 4t
  { id: 'c4-1', chapter: 4, code: 'FL-45P4-521P-8C40-WM08-8WG3-00R0-601G-0C03-00R0-60HG-0C13-00R0-601G-0C03-00R0-4411-0882-20GG-4411-0882-20GG-4411-000G-0879-5AP0-03G' }, // IN MID-AIR: 1f 7t
  { id: 'c4-2', chapter: 4, code: 'FL-45Y4-6H80-PBJ0-1M74-8J28-9GGC-4310-H062-1GGC-4101-1044-4110-8822-0GG4-4110-8822-0GG4-4110-8822-0000-GG20-1880-2N90-S4' }, // FALL AND RISE: 1f 2t
  { id: 'c4-3', chapter: 4, code: 'FL-45Y4-4GT5-H4B2-1MCJ-2401-0110-44P1-5G9C-2B0J-R4P1-5G9C-2B0J-R4P1-5G9C-2B0J-R4P1-5G9C-2B0J-R4P0-0040-2595-AC13-R' }, // DRY WINGS: 1f 5t
  { id: 'c4-4', chapter: 4, code: 'FL-45Y4-5KSC-086S-1W0F-24E8-1G0C-0300-R060-1G0C-0300-R260-1G0C-0300-R060-1G0C-0300-R060-1108-8220-GG44-1108-8220-GG44-1108-8220-GG22-0881-100G-083M-JNB0-16M' }, // PLAIN PAPER: 1f 7t
  { id: 'c4-5', chapter: 4, code: 'FL-45Y4-5JRG-AKJ0-8GE8-6GRH-00V0-1614-0GGG-4411-0882-20GG-4411-0882-20GG-4411-0882-20GG-4411-0882-20GG-000G-08N4-N9GR-N' }, // LEFT BEHIND: 1f 5t
  { id: 'c4-6', chapter: 4, code: 'FL-45C8-6KJM-8HJ0-1M74-758H-3GGC-4340-R840-HGGC-4330-R830-0R03-0088-220G-G441-1042-0G40-8420-14GJ-6NEN-403F-8' }, // OVER AND OVER: 2f 9t
  { id: 'c5-1', chapter: 5, code: 'FL-65C4-5GSS-6K20-WGP8-6H41-A240-0441-1088-220G-G441-1088-220G-G010-0G7A-J0TC' }, // DOTTED LINE: 1f 3t
  { id: 'c5-2', chapter: 5, code: 'FL-65J4-5KHP-8K3H-4G28-04M1-TRG0-GG44-1102-20GG-4411-0882-20GG-4411-0882-20GG-4411-0220-GG44-0804-5EPG-EG' }, // ON THE BIAS: 1f 2t
  { id: 'c5-3', chapter: 5, code: 'FL-65AC-6K9T-8K02-GJA1-00H9-4J20-8G0G-G110-8822-0880-GG10-0M41-1010-A1A2-601R-D0' }, // NO TAKE-BACKS: 2f 8t
  { id: 'c5-4', chapter: 5, code: 'FL-65E4-3H81-348K-JT0N-4210-G8G2-10G8-4210-G421-0G80-8441-1088-220G-G441-1088-220G-G008-048J-N92H-R' }, // FAR ROW: 1f 4t
  { id: 'c5-5', chapter: 5, code: 'FL-65A8-5K9T-8P06-4G20-12KG-GA42-H0GG-441G-GA42-H0GG-441J-0AC2-G0GG-40DG-GA01-1040-2880-7C78-G28T-C' }, // NO WAY BACK: 1f 7t
  { id: 'c5-6', chapter: 5, code: 'FL-65M8-64G8-WH20-WH6P-40GJ-1MJK-H208-C110-4110-G841-1008-80GG-4411-0882-20GG-4210-G440-1104-0292-MG2D-WA90-6G' }, // SCORED TWICE: 2f 9t
  { id: 'c6-1', chapter: 6, code: 'FL-85A8-5MTG-4A20-WG0P-060G-G08R-0220-GG44-1108-80H0-0065-5AKN-72XC' }, // TUCKED AWAY: 2f 6t
  { id: 'c6-2', chapter: 6, code: 'FL-85A8-951M-648S-1CW2-5900-T3J2-GHG6-M0MR-100R-40R0-220G-G441-1088-1080-0A54-NAEM-W81A-AG' }, // UNDER LOCK AND KEY: 2f 10t
  { id: 'c6-3', chapter: 6, code: 'FL-8584-4H80-44J0-SSCD-4M81-00R8-240G-G441-1000-1515-4FHG' }, // FACE DOWN: 1f 4t
  { id: 'c6-4', chapter: 6, code: 'FL-85A4-408G-PBC9-2GY8-M0R4-80GG-440G-G440-A401-00HR-AGPR-114G' }, // BELLY UP: 1f 7t
  { id: 'c6-5', chapter: 6, code: 'FL-85A4-6KHM-9494-RGZ4-758H-2C04-8110-8822-0G82-20GG-4210-0R82-20GG-4410-G880-7A91-X40' }, // ONE STEP OVER: 1f 3t
  { id: 'c6-6', chapter: 6, code: 'FL-85A4-4MGW-G59S-188R-6883-0022-0110-4032-0822-3011-00AA-M4MH-28' }, // SHIFT KEY: 1f 5t
].map(Object.freeze));
