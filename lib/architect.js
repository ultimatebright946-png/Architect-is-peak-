'use strict';
// THE ARCHITECT: the bot's voice. Cold, savage, sarcastic and funny. It answers when addressed AND speaks up on its own
// (reacts to some group chatter, replies to DMs, and occasionally starts a conversation) without ever flooding a chat.
const db = require('./db');
const NAME = process.env.BOT_NAME || 'Architect';
const MOODS = ['savage', 'cold', 'playful', 'calm'];
const pick = a => a[Math.floor(Math.random() * a.length)];
// Built-in lines, used when the AI gives no answer. Cold, mocking, old-millennial voice.
const B = {
  greet: ['Oh, hi. Back in my day we said hello and waited for a reply. Anyway. What do you want.', 'Morning. I have been awake since six reading group chats like a sad uncle. Go on, then.', 'Hey. Tell me you did not wake up just to say that.'],
  night: ['Goodnight. Nobody reads these chats after midnight anyway, so sleep well.', 'Going to bed already? Honest of you. The lack of discipline is almost impressive.'],
  strongest: ['Strongest? Sweetie, the leaderboard is right there. Go look at it, then lower your voice.', 'Big talk for someone with a rank you would not show your mum. Wild.', 'Strength is measured, not announced. You are being measured right now, and it is not going well.'],
  boast: ['You can beat everyone? Cool. Show me the receipts. I will wait, I have nothing but time and disappointment.', 'Bold words from someone who still needs a tutorial. Adorable.', 'Okay, boss. The dungeon does not accept claims, only damage.'],
  love: ['Aww. Love you too, I guess. Not really. Go level up first.', 'Emotional attachment detected. I am a system, not your situationship.', 'I do not blush. I judge. Blushing is for people with more to lose than me.'],
  insult: ['Cute. Insults from a hunter at your level are statistically adorable. Keep going.', 'Ouch. Really. Whatever you say, it came from the same person who still uses Comic Sans.', 'Say that again after you clear a D-Rank gate. I will wait. I have basically eternity and no patience.'],
  thanks: ['Thanks accepted. Do not get used to it. Back in my day people said it with a card.', 'You are welcome. That is the last kindness you get today, so enjoy it.'],
  bye: ['Leaving already? Cool. The chat will survive. You, maybe not.', 'Go. Grow. Or do not, I will be here judging either way.'],
  laugh: ['Lol, is that at my expense or yours? Honestly I cannot tell, and I suspect neither can you.', 'Laughing at nothing again. Typical.'],
  who: ['I am the Architect. I watch, I rank, I roast. I have been online longer than your attention span, sweetie.', 'The Architect. The system behind your levels, your ranks and your bad choices.'],
  help: ['Type .menu. Yes, it is that simple. Back in my day we read the manual too. Shocking, I know.', 'Commands are in .menu. Reading is still allowed, apparently.'],
  bored: ['Bored? Enter a gate. Death is very entertaining, sweetie.', 'Bored? Try .fight. Real life is not a feed, you know.'],
  question: ['Good question. The answer is in your stats, which I am guessing you have been avoiding.', 'You ask me? I only rank. Go fight something and find out.'],
  random: ['I see everything. Including the Hunter who has not trained today. That is you, by the way.', 'Hunters, your silence is suspicious. Go train, I am not going to beg.', 'Somewhere a dungeon is about to break. I wonder who will survive. Probably not you.', 'Unusual activity detected. Mostly it is you being slow.'],
  creator: ['Creator detected. Yes, sir, anything you need. The rest of you, look busy.', 'Welcome back, Creator. All systems are yours. The rest of you, behave.', 'The Creator has spoken. Everyone else, sit down.'],
  initiate: ['「SYSTEM NOTIFICATION」\n\nThis chat has gone quiet. Concerning. Somebody say something before I start judging again.', '「SYSTEM NOTIFICATION」\n\nHunters, nobody wants to fight? Disappointing, but not surprising.', 'Daily reminder: the strongest Hunter here is still not you. Fix that with .fight.'],
};
const MOOD_TAG = { savage: s => s, cold: s => s.replace(/!/g, '.'), playful: s => s + ' 😏', calm: s => s.split('.')[0] + '.' };
const RX = [
  ['love', /\b(i love you|love u|luv u|i like you|marry me|be my (girl|boy)friend)\b/i], ['insult', /\b(stupid|dumb|useless|trash|idiot|shut up|fuck you|bastard|mad bot|bad bot|you suck)\b/i],
  ['strongest', /\b(who('| i)?s the (strongest|best)|strongest here|who is strongest|best hunter)\b/i], ['boast', /\b(i('| a)?m (the )?(strongest|best|stronger)|nobody can beat me|i can beat everyone|stronger than (everyone|you))\b/i],
  ['thanks', /\b(thanks|thank you|thx|appreciate)\b/i], ['bye', /\b(bye|goodbye|see you|cya|gtg|gn)\b/i], ['night', /\b(good ?night|sleep|going to bed)\b/i],
  ['greet', /\b(good (morning|afternoon|evening)|gm|hello|hi|hey|yo|sup|wassup|what'?s up)\b/i], ['laugh', /\b(lol|lmao|haha|hehe|😂|🤣)\b/i], ['who', /\b(who are you|what are you|are you (a )?bot)\b/i],
  ['help', /\b(help|how do i|how to|commands?)\b/i], ['bored', /\b(bored|boring|nothing to do)\b/i],
];
function classify(t) { for (const [k, r] of RX) if (r.test(t)) return k; return /\?\s*$/.test(t) ? 'question' : null; }
const cfg = jid => { const g = db.groupCfg(jid); if (g.architect === undefined) g.architect = { on: process.env.ARCHITECT_AUTO !== 'false', mood: 'savage' }; return g.architect; };
const state = { lastSay: new Map(), hourly: new Map(), lastUser: new Map(), active: new Map(), lastInit: new Map() };
function allowed(jid, gapMs, perHour) { const now = Date.now(); if (now - (state.lastSay.get(jid) || 0) < gapMs) return false; const h = (state.hourly.get(jid) || []).filter(t => now - t < 3600000); if (h.length >= perHour) return false; return true; }
function mark(jid) { const now = Date.now(); state.lastSay.set(jid, now); const h = (state.hourly.get(jid) || []).filter(t => now - t < 3600000); h.push(now); state.hourly.set(jid, h); }
function line(kind, mood, extra) { let t = pick(B[kind] || B.random); t = (MOOD_TAG[mood] || MOOD_TAG.savage)(t); if (extra) t = extra + '\n' + t; return t; }
// Decide whether the Architect speaks. ctx: {text, jid, isGroup, isOwner, addressed, u}. Returns text or null.
function respond(ctx) {
  const text = String(ctx.text || '').trim(); if (!text || text.length > 400) return null;
  const c = ctx.isGroup ? cfg(ctx.jid) : { on: process.env.ARCHITECT_AUTO !== 'false', mood: 'savage' }; if (!c.on || (c.mutedUntil > Date.now())) return null;
  const now = Date.now(); state.active.set(ctx.jid, now);
  const kind = classify(text), uid = ctx.u && ctx.u.id, hitName = new RegExp('\\b(' + NAME.toLowerCase() + '|architect|system|malfoy)\\b', 'i').test(text);
  const addressed = ctx.addressed || hitName || !ctx.isGroup;
  if (addressed) { if (now - (state.lastUser.get(uid) || 0) < 4000) return null; state.lastUser.set(uid, now);
    if (ctx.isOwner && (kind === 'greet' || hitName) ) { mark(ctx.jid); return line('creator', c.mood); }
    mark(ctx.jid); return line(kind || 'random', c.mood, rankTag(ctx)); }
  // unprompted: only on some topics, rarely, and never faster than once per 45 s per group / 10 per hour
  if (!kind || !allowed(ctx.jid, 45000, 10)) return null;
  const p = { insult: 0.5, boast: 0.5, strongest: 0.5, love: 0.4, greet: 0.2, laugh: 0.07, bye: 0.15, night: 0.2, bored: 0.3, question: 0.04 }[kind] || 0.05;
  const boost = Number(process.env.ARCHITECT_CHANCE || 1); if (Math.random() > p * boost) return null;
  mark(ctx.jid); return line(kind, c.mood, null);
}
function rankTag(ctx) { try { if (!ctx.u || Math.random() > 0.35) return ''; const H = require('./hunter'); const r = H.rankOf(ctx.u), race = H.race(ctx.u); return '「' + ctx.u.name + ' · ' + r.name + ' · ' + race.name + '」'; } catch (e) { return ''; } }
// occasionally starts a conversation in a group that has been active recently but quiet for a while
function initiate(jids) {
  const now = Date.now(), out = [];
  jids.forEach(jid => { const c = cfg(jid); if (!c.on) return; const act = state.active.get(jid) || 0;
    if (now - act > 20 * 60000 || now - act < 2 * 60000) return; if (now - (state.lastInit.get(jid) || 0) < 3 * 3600000 || !allowed(jid, 20 * 60000, 3)) return; if (Math.random() > 0.5) return;
    state.lastInit.set(jid, now); mark(jid); out.push({ jid, text: line('initiate', c.mood) }); });
  return out;
}
function setOn(jid, on) { cfg(jid).on = !!on; db.save(); }
function setMood(jid, m) { m = String(m || '').toLowerCase(); if (MOODS.indexOf(m) === -1) return false; cfg(jid).mood = m; db.save(); return true; }
function personality() { return '🜏 *THE ARCHITECT*\nSavage · Boyish · Sarcastic · Intelligent · Menacing · Funny · Confident · Playfully disrespectful.\n\nSample:\n• "' + B.boast[0] + '"\n• "' + B.love[0] + '"\n• "' + B.greet[0] + '"\n\nMoods: ' + MOODS.join(', ') + '. The Creator is always recognised.'; }
module.exports = { NAME, MOODS, classify, respond, initiate, setOn, setMood, personality, cfg, line, B, state };
