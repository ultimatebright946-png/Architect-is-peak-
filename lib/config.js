'use strict';
// Conversation timing and limits. Each can be changed with an ARCH_* environment variable.
const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? Number(process.env[k]) : d);
const CFG = () => ({
  dmMs: env('ARCH_DM_WAIT_MS', 1400), groupMs: env('ARCH_GROUP_WAIT_MS', 2800), capMs: env('ARCH_CAP_MS', 8000),
  ratePerMin: env('ARCH_RATE_PER_MIN', 6), followUpMs: env('ARCH_FOLLOWUP_MS', 90000), maxFollowUps: env('ARCH_MAX_FOLLOWUPS', 4),
  involvement: env('ARCH_INVOLVEMENT', 14), staleMs: 120000, keep: 30, maxBubbles: 3, maxChars: 420, repeatWindow: 6,
});
module.exports = { CFG };
