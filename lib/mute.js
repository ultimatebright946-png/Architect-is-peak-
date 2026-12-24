'use strict';
// Per-group mutes. A muted person's messages in that group are deleted until the time runs out (or forever).
const db = require('./db');
const UNIT = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, mon: 2592000000, y: 31536000000 };
const ALIAS = [
  [/^(s|sec|secs|second|seconds)$/, 's'], [/^(m|min|mins|minute|minutes)$/, 'm'], [/^(h|hr|hrs|hour|hours)$/, 'h'],
  [/^(d|day|days)$/, 'd'], [/^(w|wk|wks|week|weeks)$/, 'w'], [/^(mo|mon|mons|month|months)$/, 'mon'], [/^(y|yr|yrs|year|years)$/, 'y'],
];
// "5m", "2 hrs", "1 mon", "3 yrs" -> milliseconds. Returns null when there is no duration (permanent mute).
function parseDuration(text) {
  const m = /(\d+)\s*([a-z]+)/i.exec(String(text || '')); if (!m) return null;
  const unit = ALIAS.find(([re]) => re.test(m[2].toLowerCase())); if (!unit) return null;
  const ms = Number(m[1]) * UNIT[unit[1]];
  return ms > 0 ? ms : null;
}
function human(ms) {
  const parts = [[UNIT.y, 'year'], [UNIT.mon, 'month'], [UNIT.w, 'week'], [UNIT.d, 'day'], [UNIT.h, 'hour'], [UNIT.m, 'minute'], [UNIT.s, 'second']];
  const out = []; let left = ms;
  for (const [size, name] of parts) { const k = Math.floor(left / size); if (k > 0) { out.push(k + ' ' + name + (k === 1 ? '' : 's')); left -= k * size; } }
  return out.slice(0, 2).join(' ') || 'a moment';
}
// Every id this person can appear as (phone id, hidden @lid id), so a mute holds whichever id WhatsApp sends.
function idsOf(...uids) {
  const out = new Set();
  for (const uid of uids.flat().filter(Boolean)) {
    out.add(uid); const r = db.resolve(uid); out.add(r);
    Object.keys(db.data.alias || {}).forEach(l => { if (db.data.alias[l] === r) out.add(l); });
  }
  return [...out];
}
function setMute(jid, uid, ms, by) {
  const g = db.groupCfg(jid); g.muted = g.muted || {};
  const ids = idsOf(uid); ids.forEach(k => delete g.muted[k]);
  g.muted[db.resolve(uid)] = { until: ms ? Date.now() + ms : 0, by: by || null, at: Date.now() };
  db.save();
}
function clearMute(jid, uid) {
  const g = db.groupCfg(jid); if (!g.muted) return false;
  let hit = false; idsOf(uid).forEach(k => { if (g.muted[k]) { delete g.muted[k]; hit = true; } });
  if (hit) db.save(); return hit;
}
// true while the person is muted here; uid may be one id or a list of the ids a message carries.
// Expired timed mutes are removed on the way.
function isMuted(jid, uid) {
  const g = db.groupCfg(jid); if (!g.muted) return false;
  for (const k of idsOf(uid)) {
    const e = g.muted[k]; if (!e) continue;
    if (e.until && Date.now() >= e.until) { delete g.muted[k]; db.save(); continue; }
    return true;
  }
  return false;
}
module.exports = { parseDuration, human, setMute, clearMute, isMuted };
