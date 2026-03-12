/**
 * agents/generators/hand-analyzer.js
 * ─────────────────────────────────────────────────────────────
 * Hand analysis utilities for bots and AI agents.
 * Finds all valid combos in a hand, ranks them, and picks the
 * best play to beat a given table state.
 *
 * Usage (Node.js / CommonJS):
 *   const { findAllCombos, autoSelectBest } = require('./hand-analyzer');
 *
 * Usage (browser):
 *   // Load combos.js first, then hand-analyzer.js
 *   const { findAllCombos, autoSelectBest } = window.AgentHandAnalyzer;
 */

'use strict';

// Resolve combos validator (Node.js or browser)
const _combos = (typeof require !== 'undefined')
  ? require('../validators/combos')
  : window.AgentCombos;

const { getComboType, canBeat, cardValue, RANKS } = _combos;

// ─── Find all valid combos in a hand ─────────────────────────────────────────

/**
 * Generate all combinations of `k` items from `arr`.
 * @param {Array} arr
 * @param {number} k
 * @returns {Array<Array>}
 */
function combinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [first, ...rest] = arr;
  const withFirst = combinations(rest, k - 1).map(c => [first, ...c]);
  const withoutFirst = combinations(rest, k);
  return [...withFirst, ...withoutFirst];
}

/**
 * Find every valid combo within `hand`.
 *
 * @param {Array<{rank:string, suit:string, id:string}>} hand
 * @param {{ type?:string, length?:number } | null} tableCombo
 *   When provided, only returns combos that match the table type/length.
 *   Pass `null` to get all valid combos (leading plays).
 * @returns {Array<{type:string, cards:Array, highCard:object}>}
 */
function findAllCombos(hand, tableCombo = null) {
  const results = [];
  const sizes = tableCombo
    ? [tableCombo.cards ? tableCombo.cards.length : 1]
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

  for (const size of sizes) {
    if (size > hand.length) continue;
    const combos = combinations(hand, size);
    for (const combo of combos) {
      const ct = getComboType(combo);
      if (!ct) continue;
      // If matching against table, filter by type & beat check
      if (tableCombo) {
        if (!canBeat(tableCombo, ct)) continue;
      }
      results.push(ct);
    }
  }

  // Deduplicate by sorted card IDs
  const seen = new Set();
  return results.filter(ct => {
    const key = ct.cards.map(c => c.id).sort().join(',');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Auto-select the best (lowest-value winning) combo to play.
 *
 * Strategy: "play the weakest card that still beats the table"
 *   - Prefer non-bombs over bombs
 *   - Among matching combos, pick the lowest high card
 *
 * @param {Array} hand — player's current hand
 * @param {object|null} tableCombo — current table, or null if leading
 * @returns {{ cards: Array } | null}  best combo or null if no valid play
 */
function autoSelectBest(hand, tableCombo = null) {
  const options = findAllCombos(hand, tableCombo);
  if (!options.length) return null;

  const isBomb = (t) => t === 'quad' || t === 'double-sequence';

  // Separate bombs vs normal plays
  const normal = options.filter(c => !isBomb(c.type));
  const bombs = options.filter(c => isBomb(c.type));

  // Prefer normal plays first (only bomb if necessary)
  const pool = normal.length ? normal : bombs;

  // Sort pool: lowest high card first
  pool.sort((a, b) => cardValue(a.highCard) - cardValue(b.highCard));

  return pool[0];
}

/**
 * Evaluate the strength of a hand on a 0–100 scale.
 * Useful for BotAI difficulty weighting.
 *
 * @param {Array} hand
 * @returns {number}  0 = weakest, 100 = strongest
 */
function evaluateHandStrength(hand) {
  if (!hand.length) return 0;

  // Penalty for having 2s (they're valuable but hard to keep)
  const twos = hand.filter(c => c.rank === '2').length;
  // Count pairs
  const rankGroups = {};
  hand.forEach(c => { rankGroups[c.rank] = (rankGroups[c.rank] || 0) + 1; });
  const pairs = Object.values(rankGroups).filter(v => v >= 2).length;
  const quads = Object.values(rankGroups).filter(v => v === 4).length;

  // Average card value (0–48 scale, normalize to 0–40)
  const avgVal = hand.reduce((s, c) => s + cardValue(c), 0) / hand.length;
  const normalizedAvg = (avgVal / 51) * 40;

  const score = normalizedAvg + (pairs * 6) + (quads * 20) + (twos * 8);
  return Math.min(100, Math.round(score));
}

/**
 * Group hand into "natural" combos: find best groups of pairs,
 * sequences, etc. for display hints in the sort-by-pairs mode.
 *
 * @param {Array} hand
 * @returns {{ singles: Array, pairs: Array, triples: Array, sequences: Array, leftovers: Array }}
 */
function groupHandNaturally(hand) {
  const used = new Set();
  const result = { singles: [], pairs: [], triples: [], sequences: [], leftovers: [] };

  const rankGroups = {};
  hand.forEach(c => {
    if (!rankGroups[c.rank]) rankGroups[c.rank] = [];
    rankGroups[c.rank].push(c);
  });

  // Quads / triples / pairs
  Object.values(rankGroups).forEach(group => {
    group.sort((a, b) => cardValue(a) - cardValue(b));
    if (group.length === 4) {
      group.forEach(c => used.add(c.id));
      result.triples.push(group); // treat as special
    } else if (group.length === 3) {
      group.forEach(c => used.add(c.id));
      result.triples.push(group);
    } else if (group.length === 2) {
      group.forEach(c => used.add(c.id));
      result.pairs.push(group);
    }
  });

  // Simple sequences from remaining cards
  const remaining = hand.filter(c => !used.has(c.id))
    .sort((a, b) => cardValue(a) - cardValue(b));
  // (basic greedy sequence finding — good enough for display hints)
  let i = 0;
  while (i < remaining.length) {
    let j = i + 1;
    while (j < remaining.length &&
      remaining[j].rank !== '2' &&
      cardValue(remaining[j]) === cardValue(remaining[j - 1]) + 4) {
      j++;
    }
    if (j - i >= 3) {
      const seq = remaining.slice(i, j);
      seq.forEach(c => used.add(c.id));
      result.sequences.push(seq);
      i = j;
    } else {
      i++;
    }
  }

  // Leftovers
  result.leftovers = hand.filter(c => !used.has(c.id));

  return result;
}

// ─── Exports ─────────────────────────────────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { findAllCombos, autoSelectBest, evaluateHandStrength, groupHandNaturally, combinations };
} else if (typeof window !== 'undefined') {
  window.AgentHandAnalyzer = { findAllCombos, autoSelectBest, evaluateHandStrength, groupHandNaturally, combinations };
}
