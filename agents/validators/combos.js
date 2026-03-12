/**
 * agents/validators/combos.js
 * ─────────────────────────────────────────────────────────────
 * Pure combo-validation helpers extracted from GameLogic.js.
 * Use these in bots, AI agents, or auto-suggest features without
 * importing the full game module.
 *
 * Usage (Node.js / CommonJS):
 *   const { getComboType, canBeat, rankIndex, suitIndex } = require('./combos');
 *
 * Usage (browser / ESM):
 *   import { getComboType, canBeat } from '/agents/validators/combos.js';
 */

'use strict';

// ─── Card constants ───────────────────────────────────────────────────────────
const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
const SUITS = ['S', 'C', 'D', 'H']; // Spades < Clubs < Diamonds < Hearts

/**
 * Rank index: 3 → 0, …, A → 11, 2 → 12
 */
function rankIndex(card) {
  return RANKS.indexOf(card.rank);
}

/**
 * Suit index: S → 0, C → 1, D → 2, H → 3
 */
function suitIndex(card) {
  return SUITS.indexOf(card.suit);
}

/**
 * Full sort value — higher = stronger card.
 * Rank is primary (×4 weight), suit secondary.
 */
function cardValue(card) {
  return rankIndex(card) * 4 + suitIndex(card);
}

/**
 * Determine the combo type and metadata for a set of cards.
 *
 * @param {Array<{rank:string, suit:string, id:string}>} cards
 * @returns {{ type: string, cards: Array, rank?: string, highCard?: object } | null}
 */
function getComboType(cards) {
  if (!cards || cards.length === 0) return null;

  const sorted = [...cards].sort((a, b) => cardValue(a) - cardValue(b));
  const n = sorted.length;
  const ranks = sorted.map(c => c.rank);
  const uniqueRanks = [...new Set(ranks)];

  // ── Single ────────────────────────────────────────────────
  if (n === 1) {
    return { type: 'single', cards: sorted, rank: sorted[0].rank, highCard: sorted[0] };
  }

  // ── Pair ──────────────────────────────────────────────────
  if (n === 2 && uniqueRanks.length === 1) {
    return { type: 'pair', cards: sorted, rank: ranks[0], highCard: sorted[1] };
  }

  // ── Triple ────────────────────────────────────────────────
  if (n === 3 && uniqueRanks.length === 1) {
    return { type: 'triple', cards: sorted, rank: ranks[0], highCard: sorted[2] };
  }

  // ── Quad (Four of a Kind) — bomb ──────────────────────────
  if (n === 4 && uniqueRanks.length === 1) {
    return { type: 'quad', cards: sorted, rank: ranks[0], highCard: sorted[3] };
  }

  // ── Sequence (3+ consecutive, no 2s) ─────────────────────
  if (n >= 3 && uniqueRanks.length === n) {
    const indices = sorted.map(c => rankIndex(c));
    const has2 = indices.includes(12);
    if (!has2) {
      let isSeq = true;
      for (let i = 1; i < indices.length; i++) {
        if (indices[i] !== indices[i - 1] + 1) { isSeq = false; break; }
      }
      if (isSeq) {
        return { type: 'sequence', cards: sorted, length: n, rank: sorted[n - 1].rank, highCard: sorted[n - 1] };
      }
    }
  }

  // ── Double Sequence (pairs of consecutive ranks) — bomb ───
  if (n >= 6 && n % 2 === 0) {
    const pairGroups = {};
    ranks.forEach(r => { pairGroups[r] = (pairGroups[r] || 0) + 1; });
    const isPairs = Object.values(pairGroups).every(v => v === 2);
    if (isPairs) {
      const pairRanks = Object.keys(pairGroups).sort((a, b) => RANKS.indexOf(a) - RANKS.indexOf(b));
      const has2 = pairRanks.includes('2');
      if (!has2) {
        let isSeq = true;
        for (let i = 1; i < pairRanks.length; i++) {
          if (RANKS.indexOf(pairRanks[i]) !== RANKS.indexOf(pairRanks[i - 1]) + 1) {
            isSeq = false; break;
          }
        }
        if (isSeq) {
          const highCard = sorted[n - 1];
          return { type: 'double-sequence', cards: sorted, length: n, rank: pairRanks[pairRanks.length - 1], highCard };
        }
      }
    }
  }

  return null; // invalid combo
}

/**
 * Determine whether `challenger` can beat `table` under Tiến Lên rules.
 *
 * Bombs (quad / double-sequence) can beat anything.
 * Challenger must match combo type (and length for sequences).
 * High card comparison determines winner within same combo type.
 *
 * @param {{ type:string, highCard:object, length?:number }} table  — current table combo
 * @param {{ type:string, highCard:object, length?:number }} challenger — the play to check
 * @returns {boolean}
 */
function canBeat(table, challenger) {
  if (!table || !challenger) return false;

  const tType = table.type;
  const cType = challenger.type;

  // Bombs always win unless a higher bomb
  const isBomb = (t) => t === 'quad' || t === 'double-sequence';

  if (isBomb(cType)) {
    if (!isBomb(tType)) return true; // bomb beats non-bomb
    // Both bombs — compare by high card (or sequence length)
    if (cType === tType) {
      if (cType === 'double-sequence') {
        // Longer double-sequence wins; same length → higher high card
        if (challenger.length !== table.length) return challenger.length > table.length;
      }
      return cardValue(challenger.highCard) > cardValue(table.highCard);
    }
    // quad vs double-sequence: quad wins (rule variant — adjust as needed)
    return cType === 'quad';
  }

  // Non-bomb vs bomb — loses
  if (isBomb(tType)) return false;

  // Must match type
  if (cType !== tType) return false;

  // Sequences must match length
  if (cType === 'sequence' && challenger.length !== table.length) return false;

  // Compare high cards
  return cardValue(challenger.highCard) > cardValue(table.highCard);
}

// ─── Exports ─────────────────────────────────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getComboType, canBeat, rankIndex, suitIndex, cardValue, RANKS, SUITS };
} else if (typeof window !== 'undefined') {
  window.AgentCombos = { getComboType, canBeat, rankIndex, suitIndex, cardValue, RANKS, SUITS };
}
