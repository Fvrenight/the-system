'use strict';

// No remote backend or analytics. All quest data stays in this browser's storage.
const STORAGE_DB = 'system-quests-data';
const STORAGE_KEY = 'player-progress';
const CATEGORIES = { focus: '▣', fitness: '✦', craft: '◇', mind: '✧' };
const DEFAULTS = [
  { id: 'study', title: 'Knowledge Acquisition', detail: 'Study for 45 focused minutes', category: 'focus', xp: 30 },
  { id: 'train', title: 'Strength Training', detail: 'Complete 30 minutes of exercise', category: 'fitness', xp: 30 },
  { id: 'create', title: 'Skill Development', detail: 'Work on a personal project for 30 minutes', category: 'craft', xp: 35 },
  { id: 'read', title: 'Mental Discipline', detail: 'Read for at least 15 minutes', category: 'mind', xp: 15 },
  { id: 'plan', title: 'Tomorrow’s Strategy', detail: 'Plan your priorities for tomorrow', category: 'focus', xp: 10 }
];
let state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, profile: { name: 'PLAYER 01' } };
let db = null;
let writeQueue = Promise.resolve();
let editingId = null;
let toastTimeout = null;
let lastDate = '';
const rankMilestones = [
  { label: 'E', level: 1 }, { label: 'D', level: 5 },
  { label: 'C', level: 10 }, { label: 'B', level: 20 },
  { label: 'A', level: 30 }, { label: 'S', level: 45 }
];
let eventQueue = [];
let eventOpen = false;
let effectsEnabled = true;
let particlesActive = false;
let animationHandle = null;
let particles = [];
let particleCanvas, particleContext;
let canvasWidth = 0, canvasHeight = 0;
const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)');


const $ = id => document.getElementById(id);
const dayKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const newId = () => `quest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const today = () => dayKey(new Date());
const awardsToday = () => state.log[today()] || [];
const xpTotal = () => Object.values(state.log).flat().reduce((sum, r) => sum + (Number(r.xp) || 0), 0);

function levelInfo(total) {
  let level = 1, remaining = Math.max(0, total), cost = 100;
  while (remaining >= cost && level < 10000) {
    remaining -= cost;
    level++;
    cost = 100 + (level - 1) * 25;
  }
  return { level, progress: remaining, needed: cost };
}
function rankFor(level) {
  if (level >= 45) return 'S-RANK';
  if (level >= 30) return 'A-RANK';
  if (level >= 20) return 'B-RANK';
  if (level >= 10) return 'C-RANK';
  if (level >= 5) return 'D-RANK';
  return 'E-RANK';
}

function hunterTitle(level) {
  if (level >= 45) return 'SHADOW MONARCH CANDIDATE';
  if (level >= 30) return 'NATIONAL-RANK THREAT';
  if (level >= 20) return 'ELITE ASCENDANT';
  if (level >= 10) return 'FIELD DOMINATOR';
  if (level >= 5) return 'EMERGING HUNTER';
  return 'NOVICE CHALLENGER';
}
function hunterClass(level) {
  if (level >= 45) return 'MONARCH VESSEL';
  if (level >= 20) return 'ADVANCED HUNTER';
  if (level >= 10) return 'TACTICAL HUNTER';
  if (level >= 5) return 'AWAKENED HUMAN';
  return 'QUESTBOUND HUMAN';
}
function maybeShowDailyQuestEvent() {
  const key = `system-daily-event-${today()}`;
  try {
    if (sessionStorage.getItem(key) === 'shown') return;
    sessionStorage.setItem(key, 'shown');
  } catch (_) {}
  if (!state.quests.length) return;
  queueSystemEvent({
    type: 'DAILY QUEST HAS ARRIVED',
    icon: '!',
    title: 'THE SYSTEM HAS ISSUED NEW OBJECTIVES',
    message: 'Complete your daily quests to earn experience, increase your attributes, and continue your ascension.',
    reward: `TODAY'S ASSIGNMENTS: ${state.quests.length} QUEST${state.quests.length === 1 ? '' : 'S'}`
  });
}

function streakCount() {
  const d = new Date();
  if (!state.log[dayKey(d)]?.length) d.setDate(d.getDate() - 1);
  let count = 0;
  while (state.log[dayKey(d)]?.length) {
    count++;
    d.setDate(d.getDate() - 1);
    if (count > 50000) break;
  }
  return count;
}
function formatDate() {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase();
}
function normalize(data) {
  if (!data || !Array.isArray(data.quests) || !data.log || typeof data.log !== 'object' || Array.isArray(data.log)) throw new Error('Invalid backup format.');
  const quests = data.quests.slice(0, 200).map(q => ({
    id: String(q.id || newId()).slice(0, 100),
    title: String(q.title || 'Untitled').slice(0, 56),
    detail: String(q.detail || '').slice(0, 110),
    category: CATEGORIES[q.category] ? q.category : 'focus',
    xp: Math.max(5, Math.min(500, Math.round(Number(q.xp) || 25)))
  }));
  const log = {};
  for (const [date, entries] of Object.entries(data.log).slice(0, 50000)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(entries)) continue;
    log[date] = entries.slice(0, 200).map(r => ({
      id: String(r.id ?? '').slice(0, 100),
      xp: Math.max(0, Math.min(500, Number(r.xp) || 0)),
      title: String(r.title || '').slice(0, 56),
      category: CATEGORIES[r.category] ? r.category : ''
    }));
  }
  const profile = { name: String(data.profile?.name || 'PLAYER 01').trim().slice(0, 28) || 'PLAYER 01' };
  return { quests, log, profile };
}
function openDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('No IndexedDB')); return; }
    const request = indexedDB.open(STORAGE_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('data');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function readDB(database) {
  return new Promise((resolve, reject) => {
    const req = database.transaction('data', 'readonly').objectStore('data').get(STORAGE_KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function writeDB(database, value) {
  return new Promise((resolve, reject) => {
    const tx = database.transaction('data', 'readwrite');
    tx.objectStore('data').put(value, STORAGE_KEY);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
function save() {
  const snapshot = JSON.parse(JSON.stringify(state));
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    if (db) await writeDB(db, snapshot);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }).catch(err => { console.error('Could not save progress:', err); notify('STORAGE ERROR — EXPORT A BACKUP'); });
  return writeQueue;
}
function notify(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2700);
}
function render() {
  const date = today();
  lastDate = date;
  $('today').textContent = formatDate();
  const total = xpTotal();
  const info = levelInfo(total);
  const entries = awardsToday();
  const cleared = new Set(entries.map(a => a.id));
  const done = state.quests.filter(q => cleared.has(q.id)).length;
  const max = state.quests.length;
  const pct = max ? Math.round(done / max * 100) : 0;
  $('rank').textContent = rankFor(info.level);
  $('player-name').textContent = state.profile?.name || 'PLAYER 01';
  $('level').textContent = String(info.level).padStart(2, '0');
  if ($('current-title')) $('current-title').textContent = hunterTitle(info.level);
  if ($('current-class')) $('current-class').textContent = hunterClass(info.level);
  if ($('daily-pressure')) $('daily-pressure').textContent = done >= max && max > 0 ? 'ALL QUESTS CLEARED' : `${Math.max(0, max - done)} QUEST${Math.max(0, max - done) === 1 ? '' : 'S'} REMAIN`;
  if ($('system-note')) $('system-note').textContent = done >= max && max > 0 ? 'All daily objectives have been cleared. The System recognizes your discipline.' : 'Each quest completed strengthens your status window and sharpens your attributes.';
  $('xp-label').textContent = `${info.progress.toLocaleString()} / ${info.needed.toLocaleString()} XP`;
  $('xp-progress').style.width = `${Math.max(0, info.progress / info.needed * 100)}%`;
  $('xp-remaining').textContent = `${(info.needed - info.progress).toLocaleString()} XP REMAINING`;
  $('total-xp').textContent = total.toLocaleString();
  $('completed-count').textContent = `${done}/${max}`;
  $('streak').textContent = String(streakCount());
  $('quest-status').textContent = `${done} OF ${max} COMPLETE`;
  $('quest-percent').textContent = `${pct}%`;
  $('quest-meter-bar').style.width = `${pct}%`;
  $('all-cleared').hidden = !(max > 0 && done === max);

  $('quests').innerHTML = state.quests.length ? state.quests.map(q => {
    const finished = cleared.has(q.id);
    return `<article class="quest ${finished ? 'is-done' : ''}">
      <div class="quest-icon" aria-hidden="true">${CATEGORIES[q.category] || '◇'}</div>
      <div class="quest-main"><div class="quest-title">${safe(q.title)}</div><div class="quest-detail">${safe(q.detail)}</div></div>
      <div class="quest-xp">+${q.xp} XP</div>
      <div class="quest-actions"><button class="quest-toggle" type="button" data-action="toggle" data-id="${safe(q.id)}" aria-label="${finished ? 'Undo' : 'Complete'} ${safe(q.title)}" title="${finished ? 'Undo completion' : 'Complete quest'}">${finished ? '◉' : '◯'}</button><button class="mini-action" type="button" data-action="edit" data-id="${safe(q.id)}" aria-label="Edit ${safe(q.title)}" title="Edit quest">✎</button><button class="mini-action" type="button" data-action="delete" data-id="${safe(q.id)}" aria-label="Delete ${safe(q.title)}" title="Delete quest">×</button></div>
    </article>`;
  }).join('') : '<div class="empty">YOUR QUEST LOG IS EMPTY. CREATE YOUR FIRST MISSION.</div>';

  let weekHtml = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const active = Boolean(state.log[key]?.length);
    const name = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d).toUpperCase();
    weekHtml += `<div class="day"><div class="day-name">${name}</div><div class="day-mark ${active ? 'active' : ''} ${i === 0 ? 'today' : ''}" title="${key}: ${state.log[key]?.length || 0} completions">${active ? '✧' : '·'}</div></div>`;
  }
  $('week-strip').innerHTML = weekHtml;
  $('history-note').textContent = streakCount() ? `${streakCount()} DAY STREAK` : 'BEGIN YOUR STREAK';
  renderAttributes();
  renderRankProgress(info.level);
}
async function toggleQuest(id) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest) return;
  const previousLevel = levelInfo(xpTotal()).level;
  const key = today();
  const entries = state.log[key] || [];
  const position = entries.findIndex(r => r.id === id);
  const added = position < 0;
  if (!added) {
    entries.splice(position, 1);
    if (!entries.length) delete state.log[key];
    else state.log[key] = entries;
  } else {
    entries.push({ id: quest.id, xp: quest.xp, title: quest.title, category: quest.category });
    state.log[key] = entries;
  }
  render();
  await save();
  if (!added) { notify('QUEST COMPLETION UNDONE'); return; }
  showRewardEffect(quest.xp);
  const nextLevel = levelInfo(xpTotal()).level;
  queueSystemEvent({ type: 'QUEST COMPLETE', icon: '✧', title: quest.title.toUpperCase(),
    message: 'Objective accomplished. Your progress has been recorded.', reward: `+${quest.xp} XP ACQUIRED` });
  if (nextLevel > previousLevel) {
    queueSystemEvent({ type: 'LEVEL INCREASED', icon: '◇', title: `LEVEL ${String(nextLevel).padStart(2, '0')}`, message: 'Your experience has reached a new threshold.', reward: `LEVEL ${previousLevel} → ${nextLevel}` });
  }
  if (rankFor(previousLevel) !== rankFor(nextLevel)) {
    queueSystemEvent({ type: 'RANK PROMOTION', icon: '✦', title: `YOU ARE NOW ${rankFor(nextLevel)}`, message: 'A new rank has been granted. Keep ascending.', reward: `${rankFor(previousLevel)} → ${rankFor(nextLevel)}` });
  }
  if (state.quests.length > 0 && state.quests.every(q => state.log[key].some(entry => entry.id === q.id))) {
    queueSystemEvent({ type: 'ALL OBJECTIVES CLEARED', icon: '✴', title: 'DAILY QUESTS COMPLETE', message: 'Every assigned objective has been completed.', reward: 'MISSION RECORD UPDATED' });
  }
}
function openQuestEditor(id = null) {
  editingId = id;
  const q = state.quests.find(item => item.id === id);
  $('dialog-title').textContent = q ? 'EDIT QUEST' : 'CREATE A QUEST';
  $('quest-title').value = q?.title || '';
  $('quest-detail').value = q?.detail || '';
  $('quest-category').value = q?.category || 'focus';
  $('quest-xp').value = q?.xp || 25;
  $('quest-dialog').showModal();
  $('quest-title').focus();
}
async function saveQuest(event) {
  event.preventDefault();
  const title = $('quest-title').value.trim();
  const detail = $('quest-detail').value.trim();
  const xp = Number($('quest-xp').value);
  if (!title || !Number.isFinite(xp) || xp < 5 || xp > 500) return;
  const props = { title: title.slice(0, 56), detail: detail.slice(0, 110), category: $('quest-category').value, xp: Math.round(xp) };
  if (editingId) {
    const q = state.quests.find(item => item.id === editingId);
    if (q) Object.assign(q, props);
  } else {
    state.quests.push({ id: newId(), ...props });
  }
  $('quest-dialog').close();
  render();
  await save();
  notify('QUEST LOG UPDATED');
}
async function deleteQuest(id) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest || !confirm(`Delete "${quest.title}"? Already-earned XP from past days will be kept.`)) return;
  state.quests = state.quests.filter(q => q.id !== id);
  render();
  await save();
  notify('QUEST REMOVED');
}
async function exportData() {
  await writeQueue;
  const json = JSON.stringify({ format: 'system-quests-v1', exportedAt: new Date().toISOString(), ...state }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `system-quests-backup-${today()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  notify('BACKUP EXPORTED');
}
async function importData(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const restored = normalize(parsed);
    if (!confirm('Replace all current quests and progress with this backup?')) return;
    state = restored;
    eventQueue = [];
    render();
    await save();
    $('settings-dialog').close();
    notify('PROGRESS RESTORED');
  } catch (err) {
    alert(`Could not restore backup: ${err.message}`);
  } finally {
    $('import-file').value = '';
  }
}
async function resetAll() {
  if (!confirm('Reset ALL quests, levels, and history? Export a backup first.')) return;
  if (!confirm('Are you absolutely sure? This cannot be undone without a backup.')) return;
  state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, profile: { name: 'PLAYER 01' } };
  eventQueue = [];
  render();
  await save();
  $('settings-dialog').close();
  notify('SYSTEM RESET COMPLETE');
}

function renderAttributes() {
  // Earned XP is counted from actual completed quests, not fictional stat points.
  const xpByCategory = { focus: 0, fitness: 0, craft: 0, mind: 0 };
  for (const entries of Object.values(state.log)) {
    for (const entry of entries) {
      const category = entry.category || state.quests.find(q => q.id === entry.id)?.category;
      if (Object.hasOwn(xpByCategory, category)) xpByCategory[category] += entry.xp;
    }
  }
  for (const [abbr, category] of Object.entries({ str: 'fitness', int: 'focus', crf: 'craft', wil: 'mind' })) {
    const value = 10 + Math.floor(xpByCategory[category] / 75);
    $(`attr-${abbr}`).textContent = String(value);
    $(`attr-${abbr}-bar`).style.width = `${Math.min(100, 12 + (xpByCategory[category] % 750) / 750 * 88)}%`;
  }
}
function renderRankProgress(level) {
  $('rank-steps').innerHTML = rankMilestones.map(m => {
    const earned = level >= m.level;
    const current = rankFor(level) === `${m.label}-RANK`;
    return `<div class="rank-step ${earned ? 'earned' : ''} ${current ? 'current' : ''}" title="${m.label}-Rank unlocks at Level ${m.level}"><b>${m.label}</b><span>LV ${String(m.level).padStart(2, '0')}</span></div>`;
  }).join('');
}
function showRewardEffect(xp) {
  if (!effectsEnabled || motionReduced.matches) return;
  const flash = $('screen-flash');
  const popup = $('xp-float');
  flash.classList.remove('flash');
  popup.classList.remove('pop');
  void flash.offsetWidth;
  flash.classList.add('flash');
  popup.textContent = `+${xp} XP`;
  popup.classList.add('pop');
  if (navigator.vibrate) navigator.vibrate(35);
}
function queueSystemEvent(event) {
  eventQueue.push(event);
  if (!eventOpen) displayNextSystemEvent();
}
function displayNextSystemEvent() {
  const data = eventQueue.shift();
  if (!data) { eventOpen = false; return; }
  eventOpen = true;
  $('event-type').textContent = data.type;
  $('event-title').textContent = data.title;
  $('event-description').textContent = data.message;
  $('event-reward').textContent = data.reward;
  $('event-icon').textContent = data.icon;
  if (!$('system-event').open) $('system-event').showModal();
  $('event-close').focus();
}
function dismissSystemEvent() {
  if ($('system-event').open) $('system-event').close();
  eventOpen = false;
  if (eventQueue.length) setTimeout(displayNextSystemEvent, 120);
}

// Lightweight canvas particles; drawing is suspended when the app is hidden.
function initializeHolographicEffects() {
  let pref;
  try { pref = localStorage.getItem('system-visual-effects'); } catch (_) {}
  effectsEnabled = pref !== 'off';
  document.body.classList.toggle('effects-off', !effectsEnabled);
  $('effects-toggle').checked = effectsEnabled;
  $('effects-toggle').addEventListener('change', event => {
    effectsEnabled = event.target.checked;
    document.body.classList.toggle('effects-off', !effectsEnabled);
    try { localStorage.setItem('system-visual-effects', effectsEnabled ? 'on' : 'off'); } catch (_) {}
    updateParticles();
  });
  particleCanvas = $('particle-field');
  particleContext = particleCanvas.getContext('2d');
  if (!particleContext) return;
  window.addEventListener('resize', () => { resizeParticles(); updateParticles(); }, { passive: true });
  document.addEventListener('visibilitychange', updateParticles);
  if (motionReduced.addEventListener) motionReduced.addEventListener('change', updateParticles);
  resizeParticles();
  updateParticles();
}
function resizeParticles() {
  if (!particleContext) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  particleCanvas.width = Math.max(1, Math.round(canvasWidth * density));
  particleCanvas.height = Math.max(1, Math.round(canvasHeight * density));
  particleContext.setTransform(density, 0, 0, density, 0, 0);
  particles = Array.from({ length: canvasWidth < 550 ? 20 : 42 }, () => ({
    x: Math.random() * canvasWidth,
    y: Math.random() * canvasHeight,
    radius: .3 + Math.random() * 1.2,
    velocity: .12 + Math.random() * .27,
    alpha: .1 + Math.random() * .5
  }));
}
function drawParticles() {
  if (!particlesActive) return;
  particleContext.clearRect(0, 0, canvasWidth, canvasHeight);
  for (const p of particles) {
    p.y -= p.velocity;
    if (p.y < -4) { p.y = canvasHeight + 4; p.x = Math.random() * canvasWidth; }
    particleContext.fillStyle = `rgba(84,191,255,${p.alpha})`;
    particleContext.shadowColor = 'rgba(38,170,255,.6)';
    particleContext.shadowBlur = 9;
    particleContext.beginPath();
    particleContext.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    particleContext.fill();
  }
  animationHandle = requestAnimationFrame(drawParticles);
}
function updateParticles() {
  if (!particleContext) return;
  const shouldRun = effectsEnabled && !motionReduced.matches && !document.hidden;
  if (shouldRun === particlesActive) return;
  particlesActive = shouldRun;
  if (!shouldRun) {
    cancelAnimationFrame(animationHandle);
    particleContext.clearRect(0, 0, canvasWidth, canvasHeight);
  } else drawParticles();
}

async function init() {
  try {
    db = await openDB();
    const stored = await readDB(db);
    if (stored) state = normalize(stored);
  } catch (err) {
    console.warn('IndexedDB unavailable, trying localStorage:', err);
    db = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) state = normalize(JSON.parse(stored));
    } catch (err2) { console.warn('Could not load saved data:', err2); }
  }
  render();
  initializeHolographicEffects();
  setTimeout(maybeShowDailyQuestEvent, 280);
  $('quests').addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === 'toggle') toggleQuest(id);
    if (action === 'edit') openQuestEditor(id);
    if (action === 'delete') deleteQuest(id);
  });
  $('add-button').addEventListener('click', () => openQuestEditor());
  $('quest-form').addEventListener('submit', saveQuest);
  $('cancel-quest').addEventListener('click', () => $('quest-dialog').close());
  $('manage-button').addEventListener('click', () => {
    $('profile-name').value = state.profile?.name || 'PLAYER 01';
    $('settings-dialog').showModal();
  });
  $('save-profile').addEventListener('click', async () => {
    const name = $('profile-name').value.trim().slice(0, 28) || 'PLAYER 01';
    state.profile = { name };
    render();
    await save();
    notify('HUNTER IDENTITY UPDATED');
  });
  $('event-close').addEventListener('click', dismissSystemEvent);
  $('system-event').addEventListener('cancel', event => { event.preventDefault(); dismissSystemEvent(); });
  $('close-settings').addEventListener('click', () => $('settings-dialog').close());
  $('export-button').addEventListener('click', exportData);
  $('import-button').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', event => importData(event.target.files[0]));
  $('reset-button').addEventListener('click', resetAll);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  window.addEventListener('pageshow', render);
  setInterval(() => { if (lastDate !== today()) render(); }, 60_000);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline install unavailable:', err)));
  }
}
init();
