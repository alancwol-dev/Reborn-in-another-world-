// ============================================================================
//  INPUT — action bindings for keyboard and gamepad (Xbox / PlayStation),
//  configurable in Settings → Controls. Menu navigation stays fixed
//  (stick/D-pad, A/✕ confirm, B/○ back) so you can never lock yourself out.
// ============================================================================
const ACTIONS = [
  ['attack', 'Attack'], ['skill1', 'Skill 1'], ['skill2', 'Skill 2'], ['skill3', 'Skill 3'], ['skill4', 'Skill 4'],
  ['interact', 'Interact / talk / gather'], ['contract', 'Contract beast'], ['potionHP', 'Health potion'], ['potionMP', 'Mana potion'],
  ['pause', 'Pause menu'], ['bag', 'Bag'], ['map', 'Map'], ['miniSize', 'Minimap size'], ['beasts', 'Beasts / Build (home)'], ['stats', 'Character'], ['skills', 'Skills'], ['quests', 'Quests'], ['achievements', 'Achievements'],
  ['ult1', 'Ultimate 1 (level 70)'], ['ult2', 'Ultimate 2 (level 70)'], ['sprint', 'Sprint (hold — controller: click to toggle)'], ['camMode', 'Switch camera (top-down / over-the-shoulder)'], ['lockOn', 'Lock on to target'], ['camLeft', 'Rotate camera left'], ['camRight', 'Rotate camera right'], ['zoomIn', 'Zoom in'], ['zoomOut', 'Zoom out'],
  ['rotatePiece', 'Rotate piece (building)'], ['realm', 'Pocket Realm'], ['chat', 'Chat (online)'], ['quickSave', 'Quick save'],
];
const DEFAULT_KB = { attack: ' ', skill1: '1', skill2: '2', skill3: '3', skill4: '4', interact: 'e', contract: 'f', potionHP: 'q', potionMP: 'z', pause: 'escape', bag: 'i', map: 'm', miniSize: 'n', beasts: 'b', stats: 'c', skills: 'k', quests: 'j', achievements: 'h', ult1: 'g', ult2: 'x', sprint: 'shift', camMode: 'v', lockOn: 'tab', camLeft: ',', camRight: '.', zoomIn: '=', zoomOut: '-', rotatePiece: 'r', realm: 'p', chat: 't', quickSave: 'f5' };
const DEFAULT_PAD = { attack: 7, skill1: 2, skill2: 3, skill3: 1, skill4: 5, interact: 0, contract: 4, potionHP: 12, potionMP: 13, pause: 9, bag: 8, map: 17, miniSize: -1, beasts: -1, ult1: 14, ult2: 15, sprint: 10, camMode: -1, lockOn: 11, stats: -1, skills: -1, quests: -1, achievements: -1, camLeft: -1, camRight: -1, zoomIn: -1, zoomOut: -1, rotatePiece: 5, realm: -1, chat: -1, quickSave: -1 };
const PAD_GLYPHS = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D↑', 'D↓', 'D←', 'D→', 'Xbox', 'Share'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Pad'],
};
const PAD_COLORS = { xbox: { 0: '#4caf50', 1: '#e53935', 2: '#1e88e5', 3: '#fdd835' }, ps: { 0: '#6a9eff', 1: '#ff5a6a', 2: '#ff7ad0', 3: '#3ad8a0' } };
const SETTINGS = { padType: 'auto', shake: true, dmgNums: true, hints: true, camSpeed: 1, invertCam: false, camMode: 'top', mouseSens: 1, invertY: false, mouseLook: 'drag', miniSize: 'small', kb: {}, pad: {} };
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem('isekai_settings') || '{}')); } catch (e) { }
// L3 used to switch camera; it now sprints (camera switch stays on V / Settings)
if (SETTINGS.pad.camMode === 10 && SETTINGS.pad.sprint === undefined) delete SETTINGS.pad.camMode;
function saveSettings() { try { localStorage.setItem('isekai_settings', JSON.stringify(SETTINGS)); } catch (e) { } }
const kbBind = a => (SETTINGS.kb[a] !== undefined ? SETTINGS.kb[a] : DEFAULT_KB[a]);
const padBind = a => (SETTINGS.pad[a] !== undefined ? SETTINGS.pad[a] : DEFAULT_PAD[a]);
function detectPadType() {
  if (SETTINGS.padType !== 'auto') return SETTINGS.padType;
  const id = (pad.id || '').toLowerCase();
  if (/dualsense|dualshock|054c|playstation|wireless controller|ps5|ps4/.test(id)) return 'ps';
  return 'xbox';
}
function keyLabel(k) {
  if (k === undefined || k === null || k === '') return '—';
  const names = { ' ': 'Space', escape: 'Esc', enter: 'Enter', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', tab: 'Tab', shift: 'Shift', control: 'Ctrl', alt: 'Alt', backspace: 'Bksp' };
  return names[k] || (k.length === 1 ? k.toUpperCase() : k.toUpperCase());
}
function padLabel(i, type = detectPadType()) { return i < 0 || i === undefined ? '—' : (PAD_GLYPHS[type][i] || 'B' + i); }
// HTML badge for an action in the current input mode
function glyph(a, forcePad) {
  if (UI.padMode || forcePad) { const i = padBind(a), t = detectPadType(), col = PAD_COLORS[t][i]; return `<span class="gl${col ? ' face' : ''}"${col ? ` style="--gc:${col}"` : ''}>${esc(padLabel(i, t))}</span>`; }
  return `<span class="gl">${esc(keyLabel(kbBind(a)))}</span>`;
}
function glyphText(a) { return UI.padMode ? padLabel(padBind(a)) : keyLabel(kbBind(a)); }
function aHit(a) { const k = kbBind(a); if (k && keysHit[k]) return true; const b = padBind(a); return b >= 0 && pHit(b); }
function aHeld(a) { const k = kbBind(a); if (k && keys[k]) return true; const b = padBind(a); return b >= 0 && pHeld(b); }
// rebinding capture
const REBIND = { action: null, device: null };
function startRebind(action, device) { REBIND.action = action; REBIND.device = device; }
function finishRebind(value) {
  const { action, device } = REBIND; REBIND.action = null;
  if (!action) return;
  const map = device === 'kb' ? SETTINGS.kb : SETTINGS.pad;
  // swap with any action that already used this input
  for (const [a] of ACTIONS) { const cur = device === 'kb' ? kbBind(a) : padBind(a); if (a !== action && cur === value) map[a] = device === 'kb' ? kbBind(action) : padBind(action); }
  map[action] = value; saveSettings();
  UI.controls && UI.controls();
  if (P && G.started) UI.buildHUD();
}
