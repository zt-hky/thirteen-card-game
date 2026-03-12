# Agents & Skills

This folder contains reusable logic modules extracted from the game engine, designed to support:
- Bot AI improvements
- Auto-suggest features in the game client
- External coding agents or tooling

---

## Folder Structure

```
agents/
├── validators/
│   └── combos.js          — Combo type detection + canBeat logic
├── generators/
│   └── hand-analyzer.js   — findAllCombos, autoSelectBest, hand scoring
└── README.md              — This file
```

---

## validators/combos.js

**Pure functions, zero dependencies.**  
Works in both Node.js (CommonJS) and the browser.

```js
const { getComboType, canBeat, rankIndex, suitIndex, cardValue } = require('./validators/combos');

// Identify what combo a selection of cards forms:
const combo = getComboType([
  { rank: '7', suit: 'H', id: 'c1' },
  { rank: '8', suit: 'D', id: 'c2' },
  { rank: '9', suit: 'S', id: 'c3' },
]);
// → { type: 'sequence', length: 3, highCard: { rank:'9', ... }, ... }

// Check if challenger beats the table:
const canPlay = canBeat(tableCombo, challengerCombo);
// → true | false
```

### Exported symbols

| Symbol | Description |
|--------|-------------|
| `getComboType(cards)` | Returns combo metadata or `null` if invalid |
| `canBeat(table, challenger)` | Returns `true` if challenger beats table |
| `rankIndex(card)` | 3→0 … 2→12 |
| `suitIndex(card)` | S→0, C→1, D→2, H→3 |
| `cardValue(card)` | Combined rank×4 + suit, used for comparisons |
| `RANKS` | `['3','4',...,'A','2']` |
| `SUITS` | `['S','C','D','H']` |

---

## generators/hand-analyzer.js

**Requires validators/combos.js.**

```js
const { findAllCombos, autoSelectBest, evaluateHandStrength, groupHandNaturally } = require('./generators/hand-analyzer');

// Find every valid play given a table combo:
const plays = findAllCombos(myHand, tableCombo);

// Pick the weakest winning play (conservative bot strategy):
const best = autoSelectBest(myHand, tableCombo);
// → { type:'pair', cards:[...], highCard:{...} } or null

// Rate hand strength 0–100:
const strength = evaluateHandStrength(myHand);

// Group for display (pairs mode sort):
const groups = groupHandNaturally(myHand);
// → { pairs:[[...],[...]], sequences:[[...]], triples:[], leftovers:[] }
```

### autoSelectBest strategy

1. Find all combos that beat the table
2. Prefer non-bomb plays over bombs
3. Among valid plays, return the one with the **lowest high card** (conservative)

Override with your own scoring by calling `findAllCombos` directly and sorting the results yourself.

---

## Adding New Agents / Skills

1. Create a new file under `agents/validators/` or `agents/generators/`
2. Export via `module.exports` (Node.js) **and** `window.AgentXxx` (browser)
3. Document it here in README.md
4. Wire it into `BotAI.js` or `game.js` as needed

---

## Integration with BotAI.js

`src/game/BotAI.js` can import these modules:

```js
const { getComboType, canBeat } = require('../../agents/validators/combos');
const { autoSelectBest } = require('../../agents/generators/hand-analyzer');
```

Replace the existing inline combo logic with calls to these shared functions to keep bot AI and client validation in sync.
