'use strict';
// System loans, staked on a card from your deck. The card's rarity sets its loan tier. While a loan is open the
// card is locked; it returns to your deck when the loan is repaid in full. One loan at a time.
// After the due date a late fee of 5% of the principal is added per day (10 days at most), and half of everything
// you earn goes to the debt. While in debt you cannot send Yul or cards to others.
const db = require('./db'), K = require('./deck');
const HOUR = 3600000, DAY = 24 * HOUR;
const TIERS = {
  1: { max: 10000, rate: 0.05, days: 1 },
  2: { max: 25000, rate: 0.06, days: 2 },
  3: { max: 60000, rate: 0.08, days: 3 },
  4: { max: 150000, rate: 0.10, days: 7 },
  5: { max: 350000, rate: 0.12, days: 10 },
  6: { max: 800000, rate: 0.13, days: 12 },
  S: { max: 1500000, rate: 0.15, days: 21 },
};
// Card rarity -> loan tier. Ruler cards deserve tier S whatever their rarity.
const TIER_OF = { common: '1', uncommon: '2', rare: '3', epic: '4', legendary: '5', mythic: '6' };
const tierOf = card => (card.kind === 'Ruler' ? 'S' : TIER_OF[card.rarity]);
const CFG = { MIN: 100, LATE: 0.05, LATE_DAYS: 10, COOLDOWN: HOUR };
const num = n => (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? +(n / 1e3).toFixed(2) + 'K' : String(n));

// Cards you can stake: one entry per distinct card you own, sorted by tier then name. Index shown by .loan cards.
function stakeable(u) {
  return K.owned(u).filter(x => tierOf(x.card))
    .map(x => ({ card: x.card, tier: tierOf(x.card) }))
    .sort((a, b) => (Number(a.tier) || 99) - (Number(b.tier) || 99) || a.card.name.localeCompare(b.card.name));
}
function state(u) {
  const l = u.loan; if (!l) return null;
  const days = Math.min(CFG.LATE_DAYS, Math.max(0, Math.floor((Date.now() - l.due) / DAY)));
  if (days > (l.late || 0)) { l.owed += Math.ceil(l.base * CFG.LATE * (days - (l.late || 0))); l.late = days; db.save(); }
  return l;
}
const overdue = u => { const l = state(u); return !!l && Date.now() > l.due; };

function take(u, amount, index) {
  if (state(u)) return { ok: false, msg: 'Repay your current loan first (.loan repay).' };
  const wait = (u.loanAt || 0) + CFG.COOLDOWN - Date.now(); if (wait > 0) return { ok: false, msg: 'The System needs ' + Math.ceil(wait / 60000) + ' more minutes before lending again.' };
  const list = stakeable(u), pick = list[Number(index) - 1];
  if (!pick) return { ok: false, msg: list.length ? 'Choose a card index from .loan cards (1 to ' + list.length + ').' : 'You have no card to stake. Get one with .carddaily or .cardpack.' };
  const T = TIERS[pick.tier];
  const n = String(amount || '').toLowerCase() === 'max' ? T.max : Math.floor(Number(String(amount || '').replace(/[,_]/g, '')));
  if (!(n >= CFG.MIN) || n > T.max) return { ok: false, msg: 'A tier ' + pick.tier + ' card lends ' + CFG.MIN + ' to ' + num(T.max) + ' Yul.' };
  const owed = Math.ceil(n * (1 + T.rate));
  u.deck[pick.card.id] -= 1; if (u.deck[pick.card.id] <= 0) delete u.deck[pick.card.id];
  u.loan = { base: n, owed, at: Date.now(), due: Date.now() + T.days * DAY, late: 0, tier: pick.tier, card: pick.card.id };
  db.money(u, n, 'loan', 'Loan from the System (tier ' + pick.tier + ')'); db.save();
  return { ok: true, msg: 'Staked ' + pick.card.name + ' (tier ' + pick.tier + ') and borrowed ' + n + ' Yul. Repay ' + owed + ' within ' + T.days + ' day(s) with .loan repay' };
}
function repay(u, v) {
  const l = state(u); if (!l) return { ok: false, msg: 'You have no loan.' };
  const raw = String(v || 'all').toLowerCase();
  let n = raw === 'all' ? Math.min(l.owed, u.coins) : Math.floor(Number(raw.replace(/[,_]/g, '')));
  if (!(n >= 1)) return { ok: false, msg: 'Nothing to repay with. You have ' + u.coins + ' Yul. Use .loan repay <amount|all>' };
  n = Math.min(n, l.owed); if (n > u.coins) return { ok: false, msg: 'You only have ' + u.coins + ' Yul in your wallet.' };
  db.money(u, -n, 'repay', 'Loan repayment'); const left = settle(u, n); db.save();
  return { ok: true, msg: 'Repaid ' + n + ' Yul. ' + (left ? 'Still owed: ' + left + '.' : 'Debt cleared. Your card is back in your deck.') };
}
// Applies a payment. When the debt reaches zero the staked card goes back into the deck.
function settle(u, n) {
  const l = u.loan; l.owed -= n; if (l.owed > 0) return l.owed;
  u.deck = u.deck || {}; u.deck[l.card] = (u.deck[l.card] || 0) + 1;
  delete u.loan; u.loanAt = Date.now(); return 0;
}
const blocked = u => (state(u) ? 'Repay your loan first (.loan repay). You cannot move Yul or cards to others while in debt.' : null);

function menu(P) {
  return '💸 *Loan Command Usage*\n' +
    '• *`' + P + 'loan request <amount> <card index>`* — Request a loan.\n' +
    '• *`' + P + 'loan repay`* — Repay your current loan.\n' +
    '• *`' + P + 'loan status`* — Check your active loan details.\n' +
    '• *`' + P + 'loan cards`* — List the cards you can stake, with their index.\n\n' +
    '🔒 You need to stake a card of the matching tier to request up to its maximum loan amount.\n\n' +
    '*Per-Tier Maximums*\n' +
    Object.keys(TIERS).map(t => '• Tier ' + t + ': up to ' + num(TIERS[t].max) + ' | ' + TIERS[t].rate * 100 + '% interest over ' + TIERS[t].days + ' day(s)').join('\n');
}
function status(u) {
  const l = state(u); if (!l) return '✅ You have no active loan. Use ' + '.loan request <amount> <card index>';
  const left = l.due - Date.now();
  return '🧾 *YOUR LOAN*\nTier ' + l.tier + ' · staked ' + (K.BY[l.card] ? K.BY[l.card].name : 'a card') + '\nBorrowed: *' + l.base + '* Yul\nOwed: *' + l.owed + '* Yul\n' +
    (left > 0 ? '⏳ Due in ' + Math.ceil(left / HOUR) + 'h' : '⚠️ OVERDUE by ' + Math.ceil(-left / HOUR) + 'h (late fees apply)') + '\n.loan repay';
}
function cardList(u) {
  const list = stakeable(u); if (!list.length) return 'You have no card that can be staked. Get one with .carddaily or .cardpack.';
  return '🃏 *STAKEABLE CARDS*\n' + list.map((x, i) => (i + 1) + '. ' + K.label(x.card) + ' → tier ' + x.tier).join('\n');
}

module.exports = { TIERS, TIER_OF, CFG, stakeable, state, overdue, take, repay, settle, blocked, menu, status, cardList };
