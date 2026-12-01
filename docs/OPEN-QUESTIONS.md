# Open Questions

Design questions awaiting a decision. Add new ones as they come up; once
decided, move them to the top of `docs/OPEN-QUESTIONS-RESOLVED.md` with
the answer. A reference like OPEN-QUESTIONS "Menu redesign" names an entry
in either file (grep both; most point to the resolved one).

## Open
These belong to later phases and get decided when that phase is built.
- Scrap rates and costs: settled in 7a (see OPEN-QUESTIONS-RESOLVED "Paper scraps");
  open only for tuning from 9c playtest data.
- Relic rarities and offer weights (provisional; tune in Phase 9
  playtests). Weights common 6 / uncommon 3 / rare 1; 12/8/4 since 7c, 13/9/4 since F1 (2.4).
  Common: Extra Crease, Spring Crease, Paper Heart, Laminate, Mender,
  Master Key, Paper Cut, Wax Coat, Sharp Edge, Compass, Sticky Tape,
  Crease Trap, Blotting Paper. Uncommon: Thick Paper, Recycled Crease, Diagonal Crease,
  Soft Landing, Folded Shield, Heavy Stamp, Scout's Eye, Lucky Scrap, Wet Ink.
  Rare: Origami Luck, Echo Fold, Pocket Fold, Rewind Charm.
- Great Crane arena layout and charges (7 since 6b; fresh sheet and lift
  tags since 9d, see OPEN-QUESTIONS-RESOLVED; tune further in playtests).

- Share preview on Android (P3): if sharing only `{title, url}` with a
  drawn favicon still shows "Sharing text" and a mail icon on the user's
  phone, that sheet is the device's and we stop there (sharing an image
  file would load `share.png`, which the game must not).

### Roadmap (docs/08-roadmap.md)
Decisions the roadmap still needs; each is settled in that stage's own
design round. The post-1.0 round (PR 64) settled the order, endless, the
2.0 headline, editor levels, the backend, `LOGIC_VERSION` and storage
(OPEN-QUESTIONS-RESOLVED "Post-1.0 direction" and the entries after it).
- **Act length** (Stage 3, decided in D3 after X2): how long the long
  mode runs and which bosses its acts get. The materials list was
  settled in D2 (Paper, Foil, Card; OPEN-QUESTIONS-RESOLVED "After 2.x
  direction (D2)").
- **Fold verbs as unlocks** (Stage 4): which verbs, and whether they're
  per spirit or global.
