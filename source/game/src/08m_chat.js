// ============================================================================
//  CHAT — text chat between co-op players, with a word filter that is always on.
//  Everything is checked twice: before it is sent, and again when it arrives,
//  so an altered copy of the game can't get words past the other players.
// ============================================================================
const CHAT = (() => {
  // the blocked words, scrambled so nobody has to read them here
  const un = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)).split(' ');
  const WORDS = new Set(un('nff nefr nffrf nefrf nefrubyr nffubyr nffubyrf onfgneq onfgneqf ovgpu ovgpurf ovgpul obyybpxf ohttre ohyyfuvg pyvg pbpx pbpxf pbba pbbaf penc phz phzzvat phag phagf qvpx qvpxf qvpxurnq qvyqb qlxr snt sntf snttbg tbqqnza tbbx ubr ubeal wnpxnff wnc wvmm xvxr xabo xabournq xlf zvatr anmv avt avttn avttnf ahqr ahqrf cnxv cnxvf cravf cvff cvffrq cevpx cevpxf chor chffl dhrrs encr encrq encvfg ergneq ergneqrq frk frkl funt fuvg fuvgf fuvggl fuvgr fynt fyhg fyhgf fcnfgvp fcvp gvg gvgf gvggvrf gvggl gbffre genaal gheq gjng gjngf intvan jnax jnaxre jnaxref juber juberf jbc phpx vapry')), STEMS = un('shpx shx spx cuhpx zbgures avttre avtt snttbg phag fuvgurnq fuvgsnpr oybjwbo unaqwbo cbea uvgyre cnrqb crqbcu crqb zbyrfg pbpxfhpx qvpxurnq jnax wvmm qvyqb xvyylbhef ovgpu juber');
  const SWAP = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g', '(': 'c', '€': 'e', '£': 'l' };
  const plain = w => w.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[01!|34@5$7+89(€£]/g, c => SWAP[c]).replace(/[^a-z]/g, '');
  const squeeze = w => w.replace(/(.)\1+/g, '$1');
  const SQ = new Set([...WORDS].map(squeeze)), SQS = STEMS.map(squeeze);
  const SHORT = new Set(['as', 'has', 'pas', 'clas']), OKAY = new Set(['hoe', 'scunthorpe', 'snigger', 'sniggered', 'sniggering', 'niggle', 'niggling', 'swank', 'swanky', 'torpedo', 'torpedoe', 'torpedoed', 'pedometer', 'speedo', 'shitake', 'shiitake', 'peacock', 'cocktail', 'cucumber', 'document']); // a hoe is a farm tool
  const bad = w => {
    const p = plain(w); if (p.length < 2 || OKAY.has(p) || OKAY.has(p.replace(/s$/, ''))) return false; if (WORDS.has(p) || STEMS.some(s => p.includes(s))) return true;
    const q = squeeze(p); return q !== p && q.length > 2 && !SHORT.has(q) && !OKAY.has(q) && (SQ.has(q) && /(.)\1\1/.test(p) || SQS.some(s => s.length > 3 && q.includes(s)));
  };
  const stars = w => '*'.repeat(Math.max(3, Math.min(8, w.length)));
  function clean(text) {
    let t = String(text ?? '').replace(/\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|gg|io|ru|xyz|me|tv|co|uk|info|link|live|app)(?:\/\S*)?\b/gi, '[link removed]');
    t = t.split(/(\s+)/).map(w => /\S/.test(w) && bad(w) ? stars(w) : w).join('');
    // letters spelled out with gaps: "b a d"
    t = t.replace(/(?:^|(?<=\s))(?:\S[\s._-]+){2,}\S(?=\s|$)/g, m => { const p = plain(m); return WORDS.has(p) || STEMS.some(s => p.includes(s)) ? stars(p) : m; });
    return t;
  }
  const C = { log: [], muted: new Set(), last: 0, clean, bad,
    add(name, text, mine) { this.log.push({ name, text, mine, t: Date.now() }); if (this.log.length > 60) this.log.shift(); UI.msg(`💬 ${name}: ${text}`, mine ? '#d8f0ff' : '#bfe8ff'); if (!mine && typeof AUDIO !== 'undefined' && AUDIO.ui) AUDIO.ui('tab'); if (UI.panel === 'mp' && UI._chatList) UI._chatList(); },
    // a message from another player
    take(r, p, ev) { if (this.muted.has(r.peer)) return; const now = performance.now(); if (now - (r.chatT || -1e9) < 700) return; r.chatT = now; const t = clean(String(ev[1] ?? '').replace(/[\u0000-\u001f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, 120)).trim(); if (t) this.add(cleanName(p.name), t, false); },
  };
  const nameNow = cleanName; cleanName = s => { const n = nameNow(s); return bad(n) || n.split(/[\s_.-]+/).some(bad) ? 'Player' : n; };
  NET.sendChat = function (text) {
    text = String(text).replace(/[\u0000-\u001f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 120); if (!text || !this.online()) return;
    const now = performance.now(); if (now - C.last < 1200) { UI.msg('One message at a time, please.', '#ffd34a'); return; } C.last = now;
    const t = clean(text); this.chat = [++this.seq, t]; this.sendNow(); C.add(cleanName(P.name), t, true);
  };
  // the chat card in the multiplayer menu
  C.card = () => { const d = h('div', 'mpcard chatcard'); d.innerHTML = '<div class="mph">💬 Chat</div>'; const list = h('div', 'chatlog'); list.style.cssText = 'max-height:150px;overflow:auto;text-align:left;font-size:13px;line-height:1.5;margin:4px 0 8px'; d.appendChild(list);
    UI._chatList = () => { list.innerHTML = C.log.length ? C.log.slice(-30).map(m => `<div><b style="color:${m.mine ? '#ffd34a' : '#8fd4ff'}">${esc(m.name)}</b> ${esc(m.text)}</div>`).join('') : '<div class="dim">No messages yet. Swearing and links are removed automatically.</div>'; list.scrollTop = 1e6; }; UI._chatList();
    d.appendChild(UI.btn('✏️ Write a message', () => UI.openChat(), 'gold')); return d; };
  return C;
})();

