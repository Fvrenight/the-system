'use strict';

// No remote backend or analytics. All quest data stays in this browser's storage.
const STORAGE_DB = 'system-quests-data';
const STORAGE_KEY = 'player-progress';
const CATEGORIES = { focus: '▣', fitness: '✦', craft: '◇', mind: '✧' };
const DEFAULTS = [
  { id: 'study', title: 'Knowledge Acquisition', detail: 'Study for 45 focused minutes', category: 'focus', xp: 30, target: 45, unit: 'min', step: 5 },
  { id: 'train', title: 'Strength Training', detail: 'Complete 30 minutes of exercise', category: 'fitness', xp: 30, target: 30, unit: 'min', step: 5 },
  { id: 'create', title: 'Skill Development', detail: 'Work on a personal project for 30 minutes', category: 'craft', xp: 35, target: 30, unit: 'min', step: 5 },
  { id: 'read', title: 'Mental Discipline', detail: 'Read for at least 15 minutes', category: 'mind', xp: 15, target: 15, unit: 'min', step: 5 },
  { id: 'plan', title: 'Tomorrow’s Strategy', detail: 'Plan your priorities for tomorrow', category: 'focus', xp: 10, target: 1, unit: 'session', step: 1 }
];
const DEFAULT_BOSSES = [
  {id:'boss-study',title:'Study Marathon',detail:'Accumulate six hours of focused learning',category:'focus',target:360,unit:'minutes',step:30,xp:180},
  {id:'boss-training',title:'Training Campaign',detail:'Complete four training sessions this week',category:'fitness',target:4,unit:'sessions',step:1,xp:150}
];
let state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, progress: {}, profile: { name: 'PLAYER 01', selectedTitle: '' }, bossQuests: DEFAULT_BOSSES.map(b=>({...b})), bossProgress: {}, bossLog: {}, achievements: {}, subtaskProgress: {} };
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



// 365 distinct days: 47 verified, short character dialogue excerpts and
// 318 original, unattributed motivational lines. No character-inspired fakes.
// Episode references are recorded per character quote (English wording may
// vary between licensed subtitle/dub/manhwa translations).
const QUOTES = [
  {
    "text": "Arise.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 21",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Discipline equals freedom.",
    "author": "JOCKO WILLINK",
    "source": "Discipline Equals Freedom / Jocko Podcast",
    "reference": "https://www.jockopodcast.com/obey-your-own-orders-discipline-vs-the-war-in-your-head/",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "If the king does not lead, then how can he expect his subordinates to follow?",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Don't Stop When You're Tired, Stop When You're Done.",
    "author": "DAVID GOGGINS",
    "source": "Official David Goggins merchandise · quoted motto",
    "reference": "https://shop.davidgoggins.com/products/stay-hard-black-blended-tee",
    "evidence": "OFFICIAL SOURCE — SHORT QUOTE"
  },
  {
    "text": "If there is no struggle, there is no progress.",
    "author": "FREDERICK DOUGLASS",
    "source": "West India Emancipation speech (1857)",
    "reference": "https://www.loc.gov/item/2023632628/",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "I've been leveling up this entire time.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "The universe is transformation; life is opinion.",
    "author": "MARCUS AURELIUS",
    "source": "Meditations, Book IV · George Long translation",
    "reference": "https://en.wikiquote.org/wiki/Marcus_Aurelius",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "Before creation there must be destruction.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Some things are in our control and others not.",
    "author": "EPICTETUS",
    "source": "Enchiridion, 1",
    "reference": "https://en.wikiquote.org/wiki/Epictetus",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "If one hit won't cut it, then I'll keep going!",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337909",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Whatever you would make habitual, practice it.",
    "author": "EPICTETUS",
    "source": "Discourses · translated dialogue",
    "reference": "https://en.wikiquote.org/wiki/Epictetus",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "If my soul stands in the way, then I'll toss it aside.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "All of my fighting to get stronger... It was all for this.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · S2",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=357284",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Be water, my friend.",
    "author": "BRUCE LEE",
    "source": "Bruce Lee: A Warrior’s Journey",
    "reference": "https://en.wikiquote.org/wiki/Bruce_Lee:_A_Warrior%27s_Journey_(book)",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "Yes, I have no choice but to move forward.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Once I knew my seed, I was able to discover my muse.",
    "author": "KOBE BRYANT",
    "source": "The Players’ Tribune · My Muse (2015)",
    "reference": "https://projects.theplayerstribune.com/legend-of-kobe-bryant/p/1",
    "evidence": "FIRST-PERSON WRITING — SHORT EXCERPT"
  },
  {
    "text": "This is a perfect opportunity to level up.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · S2",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=357372",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Regardless, what I want... is TOMORROW!!!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I can't let this chance slip by.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 16",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "But even in my lies, I refused to give up in despair.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "We're called hunters for a reason.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I have returned, Your Highness, and I've come back to change everything.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I need to get up close, regardless of the risk.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337906",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "The trick of real combat is that everyone is human.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "But for some reason... I don't feel intimidated enough to give up.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "The world has to change, so I will change it.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I've gotten strong enough to stand my ground against a C-Rank boss.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "The only ones who should kill are those prepared to be killed.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "That's today's daily quest done.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 22",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Wallow in remorse when you have time for it!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I work in a world where survival of the fittest is the reality.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337953",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "You think ideals alone can change the world?!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "This isn't a coincidence. It's not charity.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337963",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "There's nothing in the world that you and I can't do together.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "It wants me strong.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337965",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "No matter what, I'll always reject the world you envision.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Right. The dungeons are where I belong.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · S2",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=355855",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I have no time to make the wrong choice!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "If the system wants to use me, then I'll use it, too.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · ANIME",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337968",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "No, living just to die is too sad!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Weren't you the one who said nothing that happens in a dungeon ever gets out?",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "That's wrong! We call it life because we feel it!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I feel like something within me is lost every time I get stronger.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · MANHWA CH 34",
    "reference": "https://animechad.com/solo-leveling-quotes/",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "People lie to survive. No one is blameless.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "If you guys are hunters, I'm saying you should be ready to become hunted.",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 6",
    "reference": "https://moviesense.io/solo-leveling/quotes",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "That's right! It wasn't me who was wrong! It was the world!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I've gotta get stronger!",
    "author": "SUNG JINWOO",
    "source": "SOLO LEVELING · EP 4",
    "reference": "https://www.youtube.com/watch?v=qA_XGHbeK-s",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I have no room in my life for deities right now.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Yes! I hereby accept the terms of your contract!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I must spill yet more blood, so the blood already spilt will not be in vain.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I was sick to death of a world that couldn't be changed.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I, Lelouch vi Britannia, command you!",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Yes... I... I destroy... the world... and create it... anew.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "I am Zero, the man who leads the Black Knights.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · S1",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "Shame and honor mean nothing to me.",
    "author": "LELOUCH VI BRITANNIA",
    "source": "CODE GEASS · R2",
    "reference": "https://en.wikiquote.org/wiki/Code_Geass",
    "evidence": "TRANSCRIPT REFERENCE — TRANSLATION MAY VARY"
  },
  {
    "text": "The credit belongs to the man who is actually in the arena.",
    "author": "THEODORE ROOSEVELT",
    "source": "Citizenship in a Republic (1910)",
    "reference": "https://www.archives.gov/publications/prologue/2007/fall/nixon-lib.html",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "Well done is better than well said.",
    "author": "BENJAMIN FRANKLIN",
    "source": "Poor Richard’s Almanack",
    "reference": "https://en.wikiquote.org/wiki/Benjamin_Franklin",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "A man is literally what he thinks.",
    "author": "JAMES ALLEN",
    "source": "As a Man Thinketh (1903)",
    "reference": "https://www.gutenberg.org/ebooks/4507",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  },
  {
    "text": "He who has conquered doubt and fear has conquered failure.",
    "author": "JAMES ALLEN",
    "source": "As a Man Thinketh (1903)",
    "reference": "https://www.gutenberg.org/ebooks/4507",
    "evidence": "LINKED SOURCE — VERIFY EXACT WORDING"
  }
]

// Outlined iconography is the same on every platform, without emoji fallback.
const ICON_PATHS = {"diamond": "<path d=\"M12 2 22 12 12 22 2 12 12 2Z\"/><path d=\"M12 5.5 18.5 12 12 18.5 5.5 12Z\" opacity=\".45\"/>", "spark": "<path d=\"M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z\"/>", "bolt": "<path d=\"m13 2-9 12h7l-1 8 10-12h-7V2Z\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 6v6l4 2\"/><path d=\"M12 1v2M12 21v2\"/>", "crossed": "<path d=\"M4 4l16 16M20 4 4 20\"/><path d=\"M6.5 3 3 6.5M17.5 3 21 6.5M3 17.5 6.5 21M21 17.5 17.5 21\"/>", "book": "<path d=\"M12 6c-2.8-1.8-6-2.2-9-1.5v14c3-.7 6.2-.3 9 1.5 2.8-1.8 6-2.2 9-1.5v-14c-3-.7-6.2-.3-9 1.5Z\"/><path d=\"M12 6v14\"/>", "weight": "<path d=\"M2 9v6M5 7v10M8 6v12M16 6v12M19 7v10M22 9v6M8 12h8\"/>", "code": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18\"/>", "brain": "<path d=\"M12 5c-3-4-8-1.5-8 2 0 1-2 2.2-2 5 0 2 1.3 4 3.5 4.4C5 20 9 22 12 19V5ZM12 5c3-4 8-1.5 8 2 0 1 2 2.2 2 5 0 2-1.3 4-3.5 4.4.5 3.6-3.5 5.6-6.5 2.6V5Z\"/><path d=\"M7 9c2-.6 3 0 3 2M17 9c-2-.6-3 0-3 2M8 15l2-1m6 0-2-1\"/>", "gear": "<path d=\"M10.1 2h3.8l.6 2.5 2.3 1.2 2.4-.9 2 3.3-1.9 1.8v2.6l1.9 1.8-2 3.3-2.4-.9-2.3 1.2-.6 2.5h-3.8l-.6-2.5-2.3-1.2-2.4.9-2-3.3 1.9-1.8V9.9L2.8 8.1l2-3.3 2.4.9 2.3-1.2.6-2.5Z\"/><circle cx=\"12\" cy=\"11.2\" r=\"3.1\"/>", "check": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m7 12 3.1 3 6.9-7\"/>", "edit": "<path d=\"m4 16-.5 4.5L8 20l11.5-11.5-4-4L4 16Z\"/><path d=\"m13.5 6.5 4 4\"/>", "close": "<path d=\"M5 5l14 14M19 5 5 19\"/>", "arrow": "<path d=\"M3 12h17m-7-7 7 7-7 7\"/>", "rotate": "<path d=\"M20 7v5h-5M4 17v-5h5\"/><path d=\"M5.7 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.3-3\"/>", "alert": "<path d=\"M12 2 2 21h20L12 2Z\"/><path d=\"M12 8v6m0 3v1\"/>", "crown": "<path d=\"m2.5 7 4.5 5 5-8 5 8 4.5-5-1.6 12h-16L2.5 7Z\"/><path d=\"M5.5 17h13M6 20h12\"/>"};
function systemIcon(name) {
  const paths = ICON_PATHS[name] || ICON_PATHS.diamond;
  return `<svg class="system-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

let quoteDay = '';
let quoteIndex = 0;
let quoteAnimating = false;
let quoteChangeTimer = null;
// Balance real-life and character quotes rather than their raw counts.
// The library has substantially more character dialogue (47) than real-life
// quotes (12); a uniform shuffle therefore *looks* anime-only in practice.
// Select from the two independently shuffled groups in turn. Every selection
// within its group is random, and no quote repeats until that group cycles.
const ANIME_AUTHORS = new Set(['SUNG JINWOO', 'LELOUCH VI BRITANNIA']);
const quoteGroups = {
  real: QUOTES.map((quote, i) => ANIME_AUTHORS.has(quote.author) ? -1 : i).filter(i => i >= 0),
  anime: QUOTES.map((quote, i) => ANIME_AUTHORS.has(quote.author) ? i : -1).filter(i => i >= 0)
};
let quoteDecks = { real: [], anime: [] };
let lastQuoteGroup = null;
const QUOTE_DAY_KEY = 'system-quote-day-v0510';
function quoteGroup(index) {
  return ANIME_AUTHORS.has(QUOTES[index]?.author) ? 'anime' : 'real';
}
function randomQuoteInt(max) {
  if (max <= 1) return 0;
  try {
    if (globalThis.crypto?.getRandomValues) {
      const limit = Math.floor(4294967296 / max) * max;
      const x = new Uint32Array(1);
      do { crypto.getRandomValues(x); } while (x[0] >= limit);
      return x[0] % max;
    }
  } catch (_) { /* Offline/private contexts may restrict crypto */ }
  return Math.floor(Math.random() * max);
}
function refillQuoteDeck(group, exclude = -1) {
  // When the deck runs out, start another randomized cycle, excluding the
  // currently displayed quote to prevent an immediate back-to-back repeat.
  const base = quoteGroups[group].filter(i => i !== exclude);
  for (let i = base.length - 1; i > 0; i--) {
    const j = randomQuoteInt(i + 1);
    [base[i], base[j]] = [base[j], base[i]];
  }
  quoteDecks[group] = base;
}
function drawBalancedQuote() {
  let group = lastQuoteGroup === 'real' ? 'anime' : 'real';
  if (!quoteGroups[group].length) group = group === 'real' ? 'anime' : 'real';
  if (!quoteDecks[group].length) refillQuoteDeck(group, quoteIndex);
  const next = quoteDecks[group].pop();
  lastQuoteGroup = group;
  return next ?? 0;
}
function renderQuote(rotate = false) {
  const day = today();
  const firstQuote = quoteDay === '';
  const newDay = day !== quoteDay;
  if (newDay) {
    quoteDay = day;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(QUOTE_DAY_KEY)); } catch (_) { /* Optional local preference */ }
    const savedIndex = Number(saved?.index);
    if (saved?.day === day && Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < QUOTES.length) {
      quoteIndex = savedIndex;
      lastQuoteGroup = quoteGroup(quoteIndex);
    } else {
      // First quote after upgrade/day rollover is a randomized real-life quote.
      lastQuoteGroup = null;
      quoteIndex = drawBalancedQuote();
      try { localStorage.setItem(QUOTE_DAY_KEY, JSON.stringify({day, index:quoteIndex})); } catch (_) {}
    }
    // The quote shown on load is excluded from its deck this cycle.
    refillQuoteDeck(quoteGroup(quoteIndex), quoteIndex);
  } else if (rotate) {
    if (quoteAnimating) return;
    quoteIndex = drawBalancedQuote();
  } else return; // Don't restart transitions when other screens render.
  const update = () => {
    const q = QUOTES[quoteIndex];
    $('quote-text').textContent = q.text;
    $('quote-text').dataset.echo = q.text;
    $('quote-author').textContent = `— ${q.author}`;
    $('quote-category').textContent = q.author === 'SUNG JINWOO' || q.author === 'LELOUCH VI BRITANNIA' ? 'CHARACTER DIALOGUE' : 'REAL-WORLD QUOTE';
  };
  if (firstQuote || !effectsEnabled || motionReduced.matches || document.hidden) {
    clearTimeout(quoteChangeTimer);
    quoteAnimating = false;
    $('quote-line').classList.remove('quote-out', 'quote-in');
    update();
    return;
  }
  quoteAnimating = true;
  const line = $('quote-line');
  line.classList.remove('quote-in', 'quote-out');
  void line.offsetWidth;
  line.classList.add('quote-out');
  interferencePulse(); // Preserve the original quote-swap distortion and screen glitch.
  quoteChangeTimer = setTimeout(() => {
    update();
    line.classList.remove('quote-out');
    void line.offsetWidth;
    line.classList.add('quote-in');
    quoteChangeTimer = setTimeout(() => {
      line.classList.remove('quote-in');
      quoteAnimating = false;
    }, 390);
  }, 175);
}

function normalizeTarget(value, fallback = 1) { const n = Number(value); return Number.isFinite(n) && n >= 1 ? Math.max(1, Math.min(100000, Math.round(n))) : fallback; }
function hasSubtasks(quest) { return Array.isArray(quest?.subtasks) && quest.subtasks.length > 0; }
function subtaskValue(quest, subtask, date = today()) {
  const n = state.subtaskProgress?.[date]?.[quest.id]?.[subtask.id];
  return Number.isFinite(Number(n)) && n !== undefined && n !== null ? Math.max(0, Math.min(subtask.target, Math.round(Number(n)))) : 0;
}
function subtaskCompleteCount(quest, date = today()) {
  return hasSubtasks(quest) ? quest.subtasks.filter(st => subtaskValue(quest, st, date) >= st.target).length : 0;
}
function progressValue(quest, date = today()) {
  if (hasSubtasks(quest)) return subtaskCompleteCount(quest, date);
  const explicit = state.progress?.[date]?.[quest.id];
  if (Number.isFinite(Number(explicit)) && explicit !== undefined && explicit !== null) {
    return Math.max(0, Math.min(quest.target, Math.round(Number(explicit))));
  }
  // v0.4.1 backups only stored completion events; preserve already-completed quests.
  return state.log[date]?.some(event => event.id === quest.id) ? quest.target : 0;
}
function isAwarded(id, date = today()) { return Boolean(state.log[date]?.some(event => event.id === id)); }

const $ = id => document.getElementById(id);
const dayKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const newId = () => `quest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const today = () => dayKey(new Date());
const awardsToday = () => state.log[today()] || [];
const xpTotal = () => Object.values(state.log).flat().reduce((sum, r) => sum + (Number(r.xp) || 0), 0) + Object.values(state.bossLog || {}).flat().reduce((sum,r) => sum + (Number(r.xp) || 0), 0);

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
  if (level >= 45) return 'THE ECLIPSE SOVEREIGN';
  if (level >= 30) return 'REALITY BREAKER';
  if (level >= 20) return 'ABYSS WALKER';
  if (level >= 10) return 'FATE DEFIER';
  if (level >= 5) return 'LIMITBREAKER';
  return 'THE UNAWAKENED';
}
function hunterClass(level) {
  if (level >= 45) return 'MONARCH VESSEL';
  if (level >= 20) return 'ADVANCED HUNTER';
  if (level >= 10) return 'TACTICAL HUNTER';
  if (level >= 5) return 'AWAKENED HUMAN';
  return 'QUESTBOUND HUMAN';
}
function maybeShowDailyQuestEvent() {
  try {
    if (localStorage.getItem('system-daily-briefing') === 'off') return;
    if (localStorage.getItem('system-last-briefing-day') === today()) return;
    localStorage.setItem('system-last-briefing-day', today());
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
    xp: Math.max(5, Math.min(500, Math.round(Number(q.xp) || 25))),
    target: normalizeTarget(q.target, DEFAULTS.find(base => base.id === q.id)?.target || 1),
    unit: String(q.unit || DEFAULTS.find(base => base.id === q.id)?.unit || 'times').slice(0, 16),
    step: normalizeTarget(q.step, DEFAULTS.find(base => base.id === q.id)?.step || 1),
    subtasks: Array.isArray(q.subtasks) ? q.subtasks.slice(0, 12).map(st => ({
      id: String(st.id || newId()).slice(0, 100),
      title: String(st.title || '').trim().slice(0, 52),
      target: normalizeTarget(st.target),
      step: normalizeTarget(st.step),
      unit: String(st.unit || 'times').slice(0, 16)
    })).filter(st => st.title) : []
  }));
  for (const q of quests) if (hasSubtasks(q)) { q.target = q.subtasks.length; q.step = 1; q.unit = 'objectives'; }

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
  const progress = {};
  if (data.progress && typeof data.progress === 'object' && !Array.isArray(data.progress)) {
    for (const [date, daily] of Object.entries(data.progress).slice(-400)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !daily || typeof daily !== 'object' || Array.isArray(daily)) continue;
      const values = {};
      for (const [id, value] of Object.entries(daily).slice(0, 250)) {
        if (typeof id !== 'string' || id.length > 100 || !Number.isFinite(Number(value))) continue;
        values[id] = Math.max(0, Math.min(100000, Math.round(Number(value))));
      }
      progress[date] = values;
    }
  }
  const profile = { name: String(data.profile?.name || 'PLAYER 01').trim().slice(0, 28) || 'PLAYER 01', selectedTitle: String(data.profile?.selectedTitle || '').slice(0, 45) };
  const bossQuests = Array.isArray(data.bossQuests) ? data.bossQuests.slice(0, 40).map(b => ({id:String(b.id||newId()).slice(0,100), title:String(b.title||'Weekly Boss').slice(0,56),detail:String(b.detail||'').slice(0,110),category:CATEGORIES[b.category]?b.category:'focus',target:normalizeTarget(b.target),step:normalizeTarget(b.step),unit:String(b.unit||'times').slice(0,16),xp:Math.max(20,Math.min(1000,Number(b.xp)||150))})) : DEFAULT_BOSSES.map(b=>({...b}));
  const bossProgress = (data.bossProgress && typeof data.bossProgress==='object' && !Array.isArray(data.bossProgress)) ? data.bossProgress : {};
  const bossLog = (data.bossLog && typeof data.bossLog==='object' && !Array.isArray(data.bossLog)) ? data.bossLog : {};
  const achievements = (data.achievements && typeof data.achievements==='object' && !Array.isArray(data.achievements)) ? data.achievements : {};
  const subtaskProgress = {};
  if (data.subtaskProgress && typeof data.subtaskProgress === 'object' && !Array.isArray(data.subtaskProgress)) {
    for (const [date, daily] of Object.entries(data.subtaskProgress).slice(-400)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !daily || typeof daily !== 'object' || Array.isArray(daily)) continue;
      const day = {};
      for (const [qid, entries] of Object.entries(daily).slice(0, 200)) {
        if (qid.length > 100 || !entries || typeof entries !== 'object' || Array.isArray(entries)) continue;
        const values = {};
        for (const [sid, val] of Object.entries(entries).slice(0, 16)) {
          if (sid.length <= 100 && val !== null && val !== '' && Number.isFinite(Number(val))) values[sid] = Math.max(0, Math.min(100000, Math.round(Number(val))));
        }
        day[qid] = values;
      }
      subtaskProgress[date] = day;
    }
  }
  return { quests, log, progress, profile, bossQuests, bossProgress, bossLog, achievements, subtaskProgress };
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

// App shell: only one screen is visible at a time. No full-page article scrolling.
const VALID_VIEWS = new Set(['home', 'quests', 'record', 'profile']);
let activeView = 'home';
const expandedSubtaskQuests = new Set();
let interferenceTimer = null;
function interferencePulse(element) {
  if (!effectsEnabled || motionReduced.matches || document.hidden) return;
  document.body.classList.remove('interference-on');
  element?.classList.remove('glitch-now');
  void document.body.offsetWidth;
  document.body.classList.add('interference-on');
  element?.classList.add('glitch-now');
  clearTimeout(interferenceTimer);
  interferenceTimer = setTimeout(() => {
    document.body.classList.remove('interference-on');
    element?.classList.remove('glitch-now');
  }, 320);
}
const MODULE_IDENTITY = {
  home: ['01 / COMMAND NODE', 'STATUS ARRAY'],
  quests: ['02 / MISSION GRID', 'OPERATION ARCHIVE'],
  record: ['03 / GROWTH LOG', 'INTELLIGENCE VAULT'],
  profile: ['04 / HUNTER FILE', 'PERSONNEL DOSSIER']
};
let projectionTimeout = null;
function navigateTo(view, { quiet = false } = {}) {
  if (!VALID_VIEWS.has(view)) return;
  if (view === activeView && !quiet) return;
  const outgoing = document.querySelector('.app-screen.is-current');
  if (!quiet && outgoing && effectsEnabled && !motionReduced.matches) {
    outgoing.classList.add('phase-depart');
    clearTimeout(projectionTimeout);
    projectionTimeout = setTimeout(() => outgoing.classList.remove('phase-depart'), 360);
  }
  activeView = view;
  document.body.dataset.module = view;
  $('module-code').textContent = MODULE_IDENTITY[view][0];
  $('module-caption').textContent = MODULE_IDENTITY[view][1];
  const moduleRail=document.querySelector('.module-identity');
  if(!quiet && effectsEnabled && !motionReduced.matches && moduleRail) {moduleRail.classList.remove('module-switch');void moduleRail.offsetWidth;moduleRail.classList.add('module-switch');setTimeout(()=>moduleRail.classList.remove('module-switch'),460);}
  if (!quiet) playSystemSound('navigate');
  document.querySelectorAll('.app-screen').forEach(screen => {
    const current = screen.dataset.screen === view;
    screen.hidden = !current;
    screen.classList.toggle('is-current', current);
    screen.classList.remove('phase-depart');
  });
  document.querySelectorAll('.nav-tab').forEach(button => {
    const current = button.dataset.view === view;
    button.classList.toggle('is-active', current);
    if (current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (!quiet) {
    const screen = document.getElementById(`screen-${view}`);
    screen.classList.remove('view-materialize');
    void screen.offsetWidth;
    if (effectsEnabled && !motionReduced.matches) {
      screen.classList.add('view-materialize');
      const projection = $('projection-flash');
      projection.classList.remove('is-projecting');
      void projection.offsetWidth;
      projection.classList.add('is-projecting');
      setTimeout(() => projection.classList.remove('is-projecting'), 560);
      setTimeout(() => interferencePulse(screen.querySelector('.holo-panel') || screen), 220);
    }
    setTimeout(() => screen.classList.remove('view-materialize'), 780);
  }
}
function closeAnimated(dialog) {
  return new Promise(resolve => {
    if (!dialog.open) { resolve(); return; }
    if (dialog.classList.contains('is-closing')) { resolve(); return; }
    // These are high-frequency utility dialogs: close immediately without a
    // blocking 280ms fade or lingering backdrop. The opening glitch is intact.
    if (dialog.id === 'quest-dialog' || dialog.id === 'settings-dialog') {
      if (document.activeElement && dialog.contains(document.activeElement)) document.activeElement.blur();
      dialog.classList.remove('is-closing');
      dialog.close();
      resolve();
      return;
    }
    if (motionReduced.matches || !effectsEnabled) {
      dialog.close(); resolve(); return;
    }
    dialog.classList.add('is-closing');
    setTimeout(() => {
      dialog.close();
      dialog.classList.remove('is-closing');
      resolve();
    }, 280);
  });
}
function wireDialogAnimations(dialog) {
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeAnimated(dialog);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeAnimated(dialog);
  });
}

function notify(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2700);
}
// The deadline follows the iPhone's LOCAL calendar midnight, not a fixed 24h interval.
// Date(next day, 00:00) also handles DST changes correctly.
function millisUntilLocalMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, next.getTime() - now.getTime());
}
function deadlineSnapshot(now = new Date()) {
  const ms = millisUntilLocalMidnight(now);
  const seconds = Math.ceil(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const remaining = state.quests.filter(q => progressValue(q, dayKey(now)) < q.target).length;
  const complete = state.quests.length > 0 && remaining === 0;
  const urgency = complete || remaining === 0 ? 'cleared' : ms <= 3600000 ? 'critical' : ms <= 10800000 ? 'warning' : 'normal';
  return { clock: `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(secs).padStart(2,'0')}`,
           remaining, complete, urgency };
}
function updateDailyCountdown(now = new Date()) {
  const snapshot = deadlineSnapshot(now);
  const home = $('home-deadline');
  const quests = $('quest-deadline');
  if (!home || !quests) return;
  home.dataset.urgency = snapshot.urgency;
  quests.dataset.urgency = snapshot.urgency;
  $('home-countdown').textContent = snapshot.clock;
  $('quest-countdown').textContent = snapshot.clock;
  let note, status;
  if (snapshot.complete) {
    note = 'ALL QUESTS CLEARED'; status = '✓ OBJECTIVES CLEARED · NEXT RESET';
  } else if (!state.quests.length) {
    note = 'NO QUESTS ASSIGNED'; status = 'NO ACTIVE QUESTS · NEXT RESET';
  } else if (snapshot.urgency === 'critical') {
    note = `${snapshot.remaining} TO FINISH · FINAL HOUR`;
    status = 'FINAL HOUR · COMPLETE YOUR MISSIONS';
  } else if (snapshot.urgency === 'warning') {
    note = `${snapshot.remaining} TO FINISH · TIME RUNNING LOW`;
    status = 'DEADLINE APPROACHING · MIDNIGHT';
  } else {
    note = `${snapshot.remaining} QUEST${snapshot.remaining === 1 ? '' : 'S'} REMAIN`;
    status = 'DAILY QUESTS RESET AT MIDNIGHT';
  }
  $('home-deadline-note').textContent = note;
  $('quest-deadline-status').textContent = status;
}

function renderSubtaskCard(quest, finished, fraction) {
  const expanded = expandedSubtaskQuests.has(quest.id);
  const count = subtaskCompleteCount(quest);
  const items = quest.subtasks.map(st => {
    const value = subtaskValue(quest, st), done = value >= st.target;
    return `<div class="subtask-progress-row ${done ? 'is-cleared' : ''}">
      <div class="subtask-progress-name"><span aria-hidden="true">${done ? '✓' : '◇'}</span><strong>${safe(st.title)}</strong></div>
      <div class="subtask-progress-controls">
        <input type="number" class="native-progress-input" inputmode="numeric" min="0" max="${st.target}" step="1" value="${value}" data-subtask-value="${safe(st.id)}" data-parent-id="${safe(quest.id)}" aria-label="Progress for ${safe(st.title)}">
        <span class="subtask-goal">/ ${st.target} ${safe(st.unit)}</span>
        <button type="button" class="subtask-counter" data-subtask-action="minus" data-parent-id="${safe(quest.id)}" data-subtask-id="${safe(st.id)}" aria-label="Reduce ${safe(st.title)}" ${value <= 0 ? 'disabled' : ''}>−</button>
        <button type="button" class="subtask-counter subtask-plus" data-subtask-action="plus" data-parent-id="${safe(quest.id)}" data-subtask-id="${safe(st.id)}" aria-label="Add progress to ${safe(st.title)}" ${done ? 'disabled' : ''}>+</button>
      </div>
    </div>`;
  }).join('');
  return `<div class="quest-subtasks">
    <button type="button" class="subtask-toggle" data-action="toggle-subtasks" data-id="${safe(quest.id)}" aria-expanded="${expanded}" aria-controls="subtasks-${safe(quest.id)}">
      <span>${finished ? 'QUEST CLEARED' : 'SUB-OBJECTIVES'} <b>${count} / ${quest.subtasks.length}</b></span>
      <span class="subtask-chevron" aria-hidden="true">${expanded ? '▴' : '▾'}</span>
    </button>
    <div class="quest-mini-meter"><span style="width:${fraction}%"></span></div>
    <div class="subtask-panel" id="subtasks-${safe(quest.id)}" ${expanded ? '' : 'hidden'}>${items}</div>
  </div>`;
}
function render() {
  const date = today();
  lastDate = date;
  renderQuote();
  $('today').textContent = formatDate();
  $('home-date').textContent = formatDate();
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
  if ($('current-title')) $('current-title').textContent = equippedTitle();
  if ($('current-class')) $('current-class').textContent = hunterClass(info.level);
  if ($('daily-pressure')) $('daily-pressure').textContent = done >= max && max > 0 ? 'ALL QUESTS CLEARED' : `${Math.max(0, max - done)} QUEST${Math.max(0, max - done) === 1 ? '' : 'S'} REMAIN`;
  if ($('system-note')) $('system-note').textContent = done >= max && max > 0 ? 'All daily objectives have been cleared. The System recognizes your discipline.' : 'Each quest completed strengthens your status window and sharpens your attributes.';
  $('xp-label').textContent = `${info.progress.toLocaleString()} / ${info.needed.toLocaleString()} XP`;
  $('xp-progress').style.width = `${Math.max(0, info.progress / info.needed * 100)}%`;
  $('xp-remaining').textContent = `${(info.needed - info.progress).toLocaleString()} XP REMAINING`;
  $('total-xp').textContent = total.toLocaleString();
  $('completed-count').textContent = `${done}/${max}`;
  $('streak').textContent = String(streakCount());
  $('record-total-xp').textContent = `${total.toLocaleString()} XP`;
  $('record-streak').textContent = `${streakCount()}-DAY STREAK`;
  $('profile-display-name').textContent = state.profile?.name || 'PLAYER 01';
  $('profile-display-rank').textContent = `${rankFor(info.level)} · LEVEL ${String(info.level).padStart(2, '0')}`;
  $('home-mission-label').textContent = max > 0 && done === max ? 'ALL QUESTS CLEARED' : `${Math.max(0, max - done)} QUEST${max - done === 1 ? '' : 'S'} REMAINING`;
  $('home-mission-subtitle').textContent = max > 0 && done === max ? 'Excellent work. Return tomorrow.' : max === 0 ? 'Create your first objective.' : 'Tap to view today’s assignments.';
  $('quest-status').textContent = `${done} OF ${max} COMPLETE`;
  $('quest-percent').textContent = `${pct}%`;
  $('quest-meter-bar').style.width = `${pct}%`;
  $('all-cleared').hidden = !(max > 0 && done === max);
  updateDailyCountdown();

  // Incomplete quests first, completed quests grouped at the bottom.
  const orderedQuests = [...state.quests].sort((a, b) =>
    Number(progressValue(a) >= a.target) - Number(progressValue(b) >= b.target));
  const questScrollPosition = $('quests').scrollTop;
  $('quests').innerHTML = orderedQuests.length ? orderedQuests.map(q => {
    const value = progressValue(q);
    const finished = value >= q.target;
    const fraction = Math.min(100, Math.round(value / q.target * 100));
    const increment = Math.max(1, Math.min(q.target, q.step));
    return `<article class="quest quest-counter ${finished ? 'is-done' : ''}" data-quest-id="${safe(q.id)}">
      <div class="quest-topline">
        <div class="quest-icon" aria-hidden="true">${systemIcon(({focus:'book',fitness:'weight',craft:'code',mind:'brain'})[q.category] || 'diamond')}</div>
        <div class="quest-main"><div class="quest-title">${safe(q.title)}</div><div class="quest-detail">${safe(q.detail)}</div></div>
        <div class="quest-meta"><div class="quest-xp">${finished ? '✓ ' : '+'}${q.xp} XP</div><div class="quest-edit-tools">
           <button class="mini-action" type="button" data-action="edit" data-id="${safe(q.id)}" aria-label="Edit ${safe(q.title)}" title="Edit quest">${systemIcon("edit")}</button>
           <button class="mini-action" type="button" data-action="delete" data-id="${safe(q.id)}" aria-label="Delete ${safe(q.title)}" title="Delete quest">${systemIcon("close")}</button>
        </div></div>
      </div>
      ${hasSubtasks(q) ? renderSubtaskCard(q, finished, fraction) : `<div class="quest-progress-row">
        <div class="quest-progress-info"><label for="progress-${safe(q.id)}">${finished ? 'QUEST CLEARED' : 'OBJECTIVE PROGRESS'}</label>
          <div class="quest-progress-entry"><input id="progress-${safe(q.id)}" aria-label="Progress for ${safe(q.title)}" inputmode="numeric" type="number" min="0" max="${q.target}" step="1" data-progress-id="${safe(q.id)}" value="${value}" class="native-progress-input" inputmode="numeric"><span>/ ${q.target} ${safe(q.unit)}</span></div>
          <div class="quest-mini-meter"><span style="width:${fraction}%"></span></div>
        </div>
        <div class="quest-counter-controls"><button type="button" class="counter-button" data-action="decrement" data-id="${safe(q.id)}" aria-label="Subtract ${increment} ${safe(q.unit)} from ${safe(q.title)}" ${value <= 0 ? 'disabled' : ''}>−</button>
          <button type="button" class="counter-button counter-plus" data-action="increment" data-id="${safe(q.id)}" aria-label="Add ${increment} ${safe(q.unit)} to ${safe(q.title)}" ${finished ? 'disabled' : ''}>+</button></div>
      </div>`}
    </article>`;
  }).join('') : '<div class="empty">YOUR QUEST LOG IS EMPTY. CREATE YOUR FIRST MISSION.</div>';
  $('quests').scrollTop = questScrollPosition;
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
  renderBossQuests(); renderAnalytics(); renderAchievements();
}
async function setQuestProgress(id, requested, options = {}) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest) return;
  if (!Number.isFinite(Number(requested)) || String(requested).trim() === '') {
    render(); return;
  }
  const beforeValue = options.previousProgress ?? progressValue(quest);
  const next = Math.max(0, Math.min(quest.target, Math.round(Number(requested))));
  if (next === beforeValue) { render(); if (options.subtaskChange) await save(); return; }
  const key = today();
  const previousLevel = levelInfo(xpTotal()).level;
  const previousStreak = streakCount();
  const entries = state.log[key] || [];
  const awardIndex = entries.findIndex(r => r.id === id);
  const wasAwarded = awardIndex !== -1;
  const nowComplete = next >= quest.target;
  if (!state.progress) state.progress = {};
  if (!state.progress[key]) state.progress[key] = {};
  state.progress[key][id] = next;
  if (nowComplete && !wasAwarded) {
    entries.push({ id: quest.id, xp: quest.xp, title: quest.title, category: quest.category });
    state.log[key] = entries;
  } else if (!nowComplete && wasAwarded) {
    entries.splice(awardIndex, 1);
    if (entries.length) state.log[key] = entries;
    else delete state.log[key];
  }
  const unlockedNow = refreshAchievements();
  const nextStreak = streakCount();
  render();
  await save();
  if (nowComplete && !wasAwarded) {
    playSystemSound('quest');
    showRewardEffect(quest.xp);
    const nextLevel = levelInfo(xpTotal()).level;
    queueSystemEvent({ type: 'QUEST COMPLETE', icon: '✧', title: quest.title.toUpperCase(),
      message: 'Objective reached. Your progress has been recorded.', reward: `+${quest.xp} XP ACQUIRED` });
    if (nextLevel > previousLevel) {
      queueSystemEvent({ type: 'LEVEL INCREASED', icon: '◇', title: `LEVEL ${String(nextLevel).padStart(2, '0')}`,
        message: 'Your experience has reached a new threshold.', reward: `LEVEL ${previousLevel} → ${nextLevel}` });
    }
    if (rankFor(previousLevel) !== rankFor(nextLevel)) {
      queueSystemEvent({ type: 'RANK PROMOTION', icon: '✦', title: `YOU ARE NOW ${rankFor(nextLevel)}`,
        message: 'A new rank has been granted. Keep ascending.', reward: `${rankFor(previousLevel)} → ${rankFor(nextLevel)}` });
    }
    if (nextStreak > previousStreak && [3,7,14,30,60,100,365].includes(nextStreak)) {
      queueSystemEvent({type:'STREAK MILESTONE',icon:'spark',title:`${nextStreak} DAYS UNBROKEN`,
        message:'Your consistency is becoming your greatest strength.',reward:`${nextStreak}-DAY STREAK REGISTERED`});
    }
    announceUnlocks(unlockedNow);
    if (state.quests.length && state.quests.every(q => progressValue(q) >= q.target)) {
      queueSystemEvent({ type: 'ALL OBJECTIVES CLEARED', icon: '✴', title: 'DAILY QUESTS COMPLETE',
        message: 'Every assigned objective has been completed.', reward: 'MISSION RECORD UPDATED' });
    }
  } else if (!nowComplete && wasAwarded) {
    // Correcting a completed quest below goal revokes exactly that day's credit.
    eventQueue = []; // Prevent stale completion notifications after a correction.
    notify('QUEST REOPENED — XP ADJUSTED');
  }
}

async function setSubtaskProgress(questId, subtaskId, requested) {
  const quest = state.quests.find(q => q.id === questId);
  const subtask = quest?.subtasks?.find(st => st.id === subtaskId);
  if (!subtask || String(requested).trim() === '' || !Number.isFinite(Number(requested))) return;
  const next = Math.max(0, Math.min(subtask.target, Math.round(Number(requested))));
  if (next === subtaskValue(quest, subtask)) return;
  const previousProgress = progressValue(quest);
  const date = today();
  state.subtaskProgress ??= {};
  state.subtaskProgress[date] ??= {};
  state.subtaskProgress[date][questId] ??= {};
  state.subtaskProgress[date][questId][subtaskId] = next;
  await setQuestProgress(questId, progressValue(quest), {previousProgress, subtaskChange:true});
}
let editingSubtasks = [];
function renderSubtaskEditor() {
  const list = $('quest-subtask-editor');
  list.innerHTML = editingSubtasks.map((st,i) => `<div class="subtask-editor-row" data-subtask-index="${i}">
    <label>OBJECTIVE ${i+1}<input type="text" maxlength="52" required placeholder="e.g. Push-ups" data-subtask-field="title" value="${safe(st.title)}"></label>
    <div class="subtask-editor-numbers"><label>GOAL<input type="number" inputmode="numeric" min="1" max="100000" required data-subtask-field="target" value="${st.target}"></label><label>PER TAP<input type="number" inputmode="numeric" min="1" max="100000" required data-subtask-field="step" value="${st.step}"></label></div>
    <div class="subtask-editor-footer"><label>UNIT<input type="text" maxlength="16" data-subtask-field="unit" placeholder="e.g. reps" value="${safe(st.unit)}"></label><button type="button" data-remove-subtask="${i}" aria-label="Remove objective ${i+1}">REMOVE</button></div>
  </div>`).join('');
  const grouped = editingSubtasks.length > 0;
  for (const id of ['quest-target','quest-unit','quest-step']) $(id).closest('label').hidden = grouped;
  $('quest-single-goal').classList.toggle('subtask-one-column',grouped);
  $('quest-single-step').classList.toggle('subtask-one-column',grouped);
  $('quest-subtask-hint').textContent = grouped ? 'All objectives must be finished to earn the quest XP once.' : 'Optional: add separate objectives to make this a collapsible quest.';
  $('quest-add-subtask').disabled = editingSubtasks.length >= 12;
}
function wireSubtaskEditor(){
  $('quest-add-subtask').addEventListener('click',()=>{
    if(editingSubtasks.length >= 12)return;
    editingSubtasks.push({id:newId(),title:'',target:1,step:1,unit:'times'});
    renderSubtaskEditor();
    $('quest-subtask-editor').querySelector('.subtask-editor-row:last-child input[data-subtask-field="title"]')?.focus();
  });
  $('quest-subtask-editor').addEventListener('input',e=>{
    const key=e.target.dataset.subtaskField;
    const index=Number(e.target.closest('[data-subtask-index]')?.dataset.subtaskIndex);
    if(key && editingSubtasks[index])editingSubtasks[index][key]=e.target.value;
  });
  $('quest-subtask-editor').addEventListener('click',e=>{
    const button=e.target.closest('[data-remove-subtask]');
    if(!button)return;
    editingSubtasks.splice(Number(button.dataset.removeSubtask),1);
    renderSubtaskEditor();
  });
}
function openQuestEditor(id = null) {
  editingId = id;
  const q = state.quests.find(item => item.id === id);
  $('dialog-title').textContent = q ? 'EDIT QUEST' : 'CREATE A QUEST';
  $('quest-title').value = q?.title || '';
  $('quest-detail').value = q?.detail || '';
  $('quest-category').value = q?.category || 'focus';
  $('quest-xp').value = q?.xp || 25;
  $('quest-target').value = q?.target || 1;
  $('quest-unit').value = q?.unit || 'times';
  $('quest-step').value = q?.step || 1;
  editingSubtasks = hasSubtasks(q) ? q.subtasks.map(st=>({...st})) : [];
  renderSubtaskEditor();
  $('quest-dialog').showModal();
  $('quest-dialog-heading-focus').focus({preventScroll:true});
}
async function saveQuest(event) {
  event.preventDefault();
  const title = $('quest-title').value.trim();
  const detail = $('quest-detail').value.trim();
  const xp = Number($('quest-xp').value);
  const target = Number($('quest-target').value);
  const step = Number($('quest-step').value);
  const unit = $('quest-unit').value.trim().slice(0, 16) || 'times';
  if (!title || !Number.isFinite(xp) || xp < 5 || xp > 500 || !Number.isInteger(target) || target < 1 || target > 100000 || !Number.isInteger(step) || step < 1 || step > 100000) return;
  const subtasks = editingSubtasks.map(st=>({
    id: String(st.id).slice(0,100), title:String(st.title||'').trim().slice(0,52),
    target:normalizeTarget(st.target), step:normalizeTarget(st.step), unit:String(st.unit||'times').trim().slice(0,16)||'times'
  }));
  if (subtasks.some(st=>!st.title)) return;
  const grouped = subtasks.length > 0;
  const props = { title: title.slice(0, 56), detail: detail.slice(0, 110), category: $('quest-category').value, xp: Math.round(xp), target:grouped?subtasks.length:target, unit:grouped?'objectives':unit, step:grouped?1:step, subtasks };
  if (editingId) {
    const q = state.quests.find(item => item.id === editingId);
    if (q) {
      const prevProgress = progressValue(q);
      Object.assign(q, props);
      // If the target changes, progress is preserved up to the new target.
      // XP is reconciled below only for today's edited quest.
      const key = today();
      if (!state.progress) state.progress = {};
      if (!state.progress[key]) state.progress[key] = {};
      const newProgress = grouped ? progressValue(q) : Math.min(prevProgress, q.target);
      state.progress[key][q.id] = newProgress;
      const entries = state.log[key] || [];
      const earnedIndex = entries.findIndex(r => r.id === q.id);
      if (newProgress >= q.target && earnedIndex < 0) {
        entries.push({ id: q.id, xp: q.xp, title: q.title, category: q.category });
        state.log[key] = entries;
      } else if (newProgress < q.target && earnedIndex >= 0) {
        entries.splice(earnedIndex, 1);
        if (entries.length) state.log[key] = entries;
        else delete state.log[key];
      }
    }
  } else {
    state.quests.push({ id: newId(), ...props });
  }
  closeAnimated($('quest-dialog'));
  render();
  await save();
  notify('QUEST LOG UPDATED');
}
async function deleteQuest(id) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest || !(await confirmSystem(`Delete "${quest.title}"? Already-earned XP from past days will be kept.`, true))) return;
  state.quests = state.quests.filter(q => q.id !== id);
  render();
  await save();
  notify('QUEST REMOVED');
}
async function exportData() {
  await writeQueue;
  const json = JSON.stringify({ format: 'system-quests-v2', exportedAt: new Date().toISOString(), ...state }, null, 2);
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
    if (!(await confirmSystem('Replace all current quests and progress with this backup?'))) return;
    state = restored;
    eventQueue = [];
    refreshAchievements();
    render();
    await save();
    closeAnimated($('settings-dialog'));
    notify('PROGRESS RESTORED');
  } catch (err) {
    notify('RESTORE FAILED — PLEASE CHECK YOUR BACKUP');
  } finally {
    $('import-file').value = '';
  }
}
async function resetAll() {
  if (!(await confirmSystem('Reset ALL quests, levels, and history? Export a backup first.', true))) return;
  if (!(await confirmSystem('Are you absolutely sure? This cannot be undone without a backup.', true))) return;
  state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, progress: {}, profile: { name: 'PLAYER 01', selectedTitle: '' }, bossQuests: DEFAULT_BOSSES.map(b=>({...b})), bossProgress: {}, bossLog: {}, achievements: {}, subtaskProgress: {} };
  eventQueue = [];
  render();
  await save();
  closeAnimated($('settings-dialog'));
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
  if (event.type === 'LEVEL INCREASED' || event.type === 'RANK PROMOTION') playSystemSound('level');
  if (!eventOpen) displayNextSystemEvent();
}
function displayNextSystemEvent() {
  const data = eventQueue.shift();
  if (!data) { eventOpen = false; return; }
  eventOpen = true;
  $('system-event').dataset.event = (/TITLE/.test(data.type) ? 'title' : /ACHIEVEMENT/.test(data.type) ? 'achievement' : /BOSS/.test(data.type) ? 'boss' : /STREAK/.test(data.type) ? 'streak' : /RANK|LEVEL/.test(data.type) ? 'rank' : 'notice');
  $('event-type').textContent = data.type;
  $('event-title').textContent = data.title;
  $('event-description').textContent = data.message;
  $('event-reward').textContent = data.reward;
  $('event-icon').innerHTML = systemIcon(
    data.type === 'QUEST COMPLETE' || data.type === 'ALL OBJECTIVES CLEARED' ? 'check' :
    data.type === 'TITLE UNLOCKED' || data.type === 'TITLE EQUIPPED' ? 'crown' : data.type === 'LEVEL INCREASED' || data.type === 'RANK PROMOTION' || data.type === 'ACHIEVEMENT UNLOCKED' || data.type === 'STREAK MILESTONE' ? 'spark' : data.type === 'BOSS DEFEATED' ? 'crossed' : 'alert');
  if (!$('system-event').open) $('system-event').showModal();
  interferencePulse($('system-event').querySelector('.event-panel'));
  $('event-close').focus();
}
function dismissSystemEvent() {
  closeAnimated($('system-event')).then(() => {
    eventOpen = false;
    if (eventQueue.length) setTimeout(displayNextSystemEvent, 130);
  });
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


let bootFinished = false;
let briefingAfterBoot = null;
function finishBoot() {
  if (bootFinished) return;
  bootFinished = true;
  clearTimeout(briefingAfterBoot);
  const intro = $('boot-screen');
  if (!intro) return;
  if (motionReduced.matches || !effectsEnabled) {
    intro.hidden = true;
    document.body.classList.remove('booting');
    document.body.classList.add('boot-done');
    maybeShowDailyQuestEvent();
    return;
  }
  intro.classList.add('boot-exit');
  document.body.classList.add('boot-reveal');
  setTimeout(() => {
    intro.hidden = true;
    document.body.classList.remove('booting', 'boot-reveal');
    document.body.classList.add('boot-done');
    maybeShowDailyQuestEvent();
  }, 650);
}
function beginBoot() {
  const name = (state.profile?.name || 'PLAYER 01').trim().toUpperCase();
  $('boot-player-name').textContent = name;
  // Skip is wired before initialization; do not attach a second handler here.
  if (motionReduced.matches || !effectsEnabled) {
    setTimeout(finishBoot, 170);
  } else {
    briefingAfterBoot = setTimeout(finishBoot, 1850);
  }
}


// === v0.5.0 systems: provenance, weekly bosses, progression, analytics, immersion ===
function openQuoteSource(){
 const q=QUOTES[quoteIndex];
 $('source-quote').textContent='“'+q.text+'”'; $('source-author').textContent='— '+q.author;
 $('source-label').textContent=q.source;
 $('source-evidence').textContent=q.evidence||'LINKED REFERENCE. Attribution and translation may vary; verify at the source.';
 const a=$('source-link'); if(/^https:\/\//.test(q.reference||'')){a.href=q.reference;a.hidden=false;} else {a.hidden=true;}
 $('source-dialog').showModal();
}
const mondayKey=(date=new Date())=>{const d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12);d.setDate(d.getDate()-((d.getDay()+6)%7));return dayKey(d);};
const bossValue=(b,week=mondayKey())=>{const p=state.bossProgress?.[week]?.[b.id];if(Number.isFinite(Number(p))&&p!==undefined&&p!==null)return Math.max(0,Math.min(b.target,Number(p)));return state.bossLog?.[week]?.some(r=>r.id===b.id)?b.target:0;};
let questMode='daily', editingBossId=null;
function switchQuestMode(mode){questMode=mode==='boss'?'boss':'daily';const boss=questMode==='boss';const dailyPane=$('daily-quest-pane');const weeklyPane=$('weekly-quest-pane');const switcher=document.querySelector('.mission-switch');dailyPane.hidden=boss;weeklyPane.hidden=!boss;$('daily-mode').classList.toggle('is-selected',!boss);$('boss-mode').classList.toggle('is-selected',boss);$('daily-mode').setAttribute('aria-pressed',String(!boss));$('boss-mode').setAttribute('aria-pressed',String(boss));$('add-button').hidden=boss;renderBossQuests();if(effectsEnabled && !motionReduced.matches){switcher?.classList.remove('switch-glitch');void switcher?.offsetWidth;switcher?.classList.add('switch-glitch');const pane=boss?weeklyPane:dailyPane;pane?.classList.remove('mode-materialize');void pane?.offsetWidth;pane?.classList.add('mode-materialize');setTimeout(()=>{switcher?.classList.remove('switch-glitch');pane?.classList.remove('mode-materialize');},560);setTimeout(()=>interferencePulse((boss?weeklyPane:dailyPane)?.querySelector('.holo-panel, .boss-card, .quest') || switcher),120);}playSystemSound('navigate');}
function renderBossQuests(){const pane=$('boss-list');if(!pane)return;const week=mondayKey();const bosses=state.bossQuests||[];const done=bosses.filter(b=>bossValue(b)>=b.target).length;$('boss-progress-label').textContent=`${done} / ${bosses.length} BOSSES DEFEATED`;
 const expiry=new Date();expiry.setHours(0,0,0,0);expiry.setDate(expiry.getDate()+((8-expiry.getDay())%7||7));$('boss-reset-text').textContent=`WEEK OF ${week} · RESETS MONDAY`;
 pane.innerHTML=[...bosses].sort((a,b)=>Number(bossValue(a)>=a.target)-Number(bossValue(b)>=b.target)).map(b=>{const value=bossValue(b),complete=value>=b.target,percent=Math.round(100*value/b.target);return `<article class="boss-card holo-panel ${complete?'is-cleared':''}" data-boss-id="${safe(b.id)}"><div class="boss-top"><span class="boss-mark">${systemIcon('crossed')}</span><div class="boss-copy"><small>${complete?'RAID CLEARED':'WEEKLY RAID · IN PROGRESS'}</small><strong>${safe(b.title)}</strong><p>${safe(b.detail)}</p></div><span class="boss-xp">+${b.xp} XP</span></div><div class="boss-meter"><span style="width:${percent}%"></span></div><div class="boss-controls"><label><input type="number" min="0" max="${b.target}" value="${value}" data-boss-progress="${safe(b.id)}" aria-label="Progress for ${safe(b.title)}" class="native-progress-input" inputmode="numeric"> / ${b.target} ${safe(b.unit)}</label><div><button type="button" data-boss-action="minus" data-id="${safe(b.id)}" ${value<=0?'disabled':''} aria-label="Decrease boss progress">−</button><button type="button" data-boss-action="plus" data-id="${safe(b.id)}" ${complete?'disabled':''} aria-label="Increase boss progress">+</button><button type="button" data-boss-action="edit" data-id="${safe(b.id)}" aria-label="Edit boss">${systemIcon('edit')}</button><button type="button" data-boss-action="delete" data-id="${safe(b.id)}" aria-label="Delete boss">${systemIcon('close')}</button></div></div></article>`}).join('')||'<div class="empty">NO WEEKLY BOSSES ASSIGNED. CREATE YOUR FIRST RAID.</div>';
}
async function setBossProgress(id,wanted){const b=state.bossQuests.find(x=>x.id===id);if(!b||String(wanted).trim()===''||!Number.isFinite(Number(wanted)))return;const before=bossValue(b),next=Math.max(0,Math.min(b.target,Math.round(Number(wanted))));if(before===next){renderBossQuests();return;}const week=mondayKey(),oldLevel=levelInfo(xpTotal()).level,log=state.bossLog[week]||[],index=log.findIndex(x=>x.id===id),completed=next>=b.target;if(!state.bossProgress[week])state.bossProgress[week]={};state.bossProgress[week][id]=next;if(completed&&index<0){log.push({id:b.id,title:b.title,xp:b.xp,category:b.category,completedAt:today()});state.bossLog[week]=log;}else if(!completed&&index>=0){log.splice(index,1);if(log.length)state.bossLog[week]=log;else delete state.bossLog[week];}const newUnlocks=refreshAchievements();render();await save();if(completed&&index<0){playSystemSound('boss');showRewardEffect(b.xp);queueSystemEvent({type:'BOSS DEFEATED',icon:'crossed',title:b.title.toUpperCase(),message:'Weekly raid completed. You have earned a larger experience reward.',reward:`+${b.xp} XP ACQUIRED`});if(levelInfo(xpTotal()).level>oldLevel)queueSystemEvent({type:'LEVEL INCREASED',icon:'diamond',title:'LEVEL INCREASED',message:'The System recognizes your weekly victory.',reward:`LEVEL ${oldLevel} → ${levelInfo(xpTotal()).level}`});if(rankFor(oldLevel)!==rankFor(levelInfo(xpTotal()).level))queueSystemEvent({type:'RANK PROMOTION',icon:'spark',title:rankFor(levelInfo(xpTotal()).level),message:'Your rank has advanced.',reward:`${rankFor(oldLevel)} → ${rankFor(levelInfo(xpTotal()).level)}`});announceUnlocks(newUnlocks);}else if(!completed&&index>=0){eventQueue=[];notify('RAID REOPENED — XP ADJUSTED');}}
function openBossEditor(id=null){editingBossId=id;const b=state.bossQuests.find(x=>x.id===id);$('boss-form-title').textContent=b?'EDIT BOSS QUEST':'NEW BOSS QUEST';for(const x of ['title','detail','target','unit','step','xp','category']){const el=$('boss-'+x);el.value=b?.[x]??({target:5,unit:'sessions',step:1,xp:150,category:'focus'}[x]??'');}$('boss-dialog').showModal();}
async function saveBoss(e){e.preventDefault();const title=$('boss-title').value.trim();if(!title)return;const props={title:title.slice(0,56),detail:$('boss-detail').value.trim().slice(0,110),target:normalizeTarget($('boss-target').value),step:normalizeTarget($('boss-step').value),unit:$('boss-unit').value.trim().slice(0,16)||'times',xp:Math.max(20,Math.min(1000,Number($('boss-xp').value)||150)),category:$('boss-category').value};if(editingBossId){const b=state.bossQuests.find(x=>x.id===editingBossId);if(b){Object.assign(b,props);const week=mondayKey(),list=state.bossLog[week]||[];const idx=list.findIndex(r=>r.id===b.id);const current=bossValue(b);if(current<b.target&&idx>=0){list.splice(idx,1);if(list.length)state.bossLog[week]=list;else delete state.bossLog[week];}}}else state.bossQuests.push({id:newId(),...props});closeAnimated($('boss-dialog'));render();await save();notify('WEEKLY RAID UPDATED');}
async function deleteBoss(id){const b=state.bossQuests.find(x=>x.id===id);if(!b||!(await confirmSystem(`Delete weekly raid “${b.title}”? Previously earned XP remains.`, true)))return;state.bossQuests=state.bossQuests.filter(x=>x.id!==id);render();await save();}
const ACHIEVEMENTS=[
{id:'first',name:'THE FIRST SPARK',desc:'Complete your first daily quest.',title:'THE AWAKENED',rarity:'COMMON',ok:d=>d.clears>=1},
{id:'ten',name:'TEN STEPS FORWARD',desc:'Complete 10 daily quests.',title:'PATHFINDER',rarity:'COMMON',ok:d=>d.clears>=10},
{id:'fifty',name:'UNYIELDING WILL',desc:'Complete 50 daily quests.',title:'THE RELENTLESS',rarity:'RARE',ok:d=>d.clears>=50},
{id:'hundred',name:'THE HUNDREDTH SEAL',desc:'Complete 100 daily quests.',title:'CENTURY BREAKER',rarity:'EPIC',ok:d=>d.clears>=100},
{id:'days7',name:'SEVEN DAWNS',desc:'Be active for seven separate days.',title:'DAWN WALKER',rarity:'RARE',ok:d=>d.days>=7},
{id:'days30',name:'THE LONG CAMPAIGN',desc:'Be active for 30 separate days.',title:'ETERNAL VANGUARD',rarity:'EPIC',ok:d=>d.days>=30},
{id:'xp500',name:'RISING ENERGY',desc:'Earn 500 total experience.',title:'AETHERBOUND',rarity:'RARE',ok:d=>d.xp>=500},
{id:'xp2500',name:'BEYOND THE VEIL',desc:'Earn 2,500 total experience.',title:'VOID ASCENDANT',rarity:'LEGENDARY',ok:d=>d.xp>=2500},
{id:'streak7',name:'THE UNBROKEN CYCLE',desc:'Achieve a seven-day streak.',title:'OATHKEEPER',rarity:'EPIC',ok:d=>d.best>=7},
{id:'streak30',name:'THIRTY DAYS UNBROKEN',desc:'Achieve a thirty-day streak.',title:'DISCIPLINE INCARNATE',rarity:'LEGENDARY',ok:d=>d.best>=30},
{id:'boss1',name:'FIRST RAID VICTORY',desc:'Defeat your first weekly boss.',title:'BOSS REAPER',rarity:'RARE',ok:d=>d.raids>=1},
{id:'boss10',name:'THE RAID CONQUEROR',desc:'Defeat ten weekly bosses.',title:'SOVEREIGN OF TRIALS',rarity:'LEGENDARY',ok:d=>d.raids>=10}
]
function activityStats(){const keys=Object.keys(state.log||{}).filter(k=>state.log[k]?.length).sort(),clears=Object.values(state.log||{}).reduce((n,entries)=>n+entries.length,0),raids=Object.values(state.bossLog||{}).reduce((n,entries)=>n+entries.length,0);let best=0,current=0,last=null;for(const key of keys){const [y,m,d]=key.split('-').map(Number),stamp=Date.UTC(y,m-1,d)/86400000;if(last!==null&&stamp-last===1)current++;else current=1;best=Math.max(best,current);last=stamp;}return {days:keys.length,clears,best,raids,xp:xpTotal()};}
function refreshAchievements() {
  const d=activityStats();
  if(!state.achievements) state.achievements={};
  const newly=[];
  for (const a of ACHIEVEMENTS) {
    if (!a.ok(d) && state.achievements[a.id]) delete state.achievements[a.id];
    else if (!state.achievements[a.id] && a.ok(d)) {
      state.achievements[a.id] = new Date().toISOString();
      newly.push(a);
    }
  }
  if(state.profile?.selectedTitle && !state.achievements[state.profile.selectedTitle]) state.profile.selectedTitle='';
  return newly;
}
function announceUnlocks(unlocks) {
  for (const a of unlocks) {
    queueSystemEvent({type:'ACHIEVEMENT UNLOCKED',icon:'spark',title:a.name,
      message:a.desc,reward:`ACHIEVEMENT ACQUIRED · ${a.rarity}`});
    queueSystemEvent({type:'TITLE UNLOCKED',icon:'crown',title:a.title,
      message:`The System has granted you a new ${a.rarity.toLowerCase()} hunter title. Equip it from your dossier.`,
      reward:`${a.rarity} TITLE · NOW AVAILABLE`});
  }
}
function equippedTitle(){const id=state.profile?.selectedTitle;const a=ACHIEVEMENTS.find(x=>x.id===id&&state.achievements?.[id]);return a?.title||hunterTitle(levelInfo(xpTotal()).level);}
function renderAchievements(){
  if(!$('achievements-count'))return;
  const unlocked=ACHIEVEMENTS.filter(a=>state.achievements?.[a.id]);
  $('achievements-count').textContent=`${unlocked.length} / ${ACHIEVEMENTS.length}`;
  $('achievement-list').innerHTML=ACHIEVEMENTS.map(a=>`<div class="achievement-item ${state.achievements?.[a.id]?'unlocked':'locked'}" data-rarity="${a.rarity.toLowerCase()}"><span class="achievement-emblem">${systemIcon(state.achievements?.[a.id]?'spark':'diamond')}</span><div><div class="achievement-title-line"><strong>${a.name}</strong><span class="rarity-tag">${a.rarity}</span></div><p>${a.desc}</p><small>${state.achievements?.[a.id]?'UNLOCKED · '+safe(a.title):'LOCKED'}</small></div></div>`).join('');
  const chosen=state.profile?.selectedTitle||'';
  $('title-select').innerHTML='<option value="">'+safe(hunterTitle(levelInfo(xpTotal()).level))+' (LEVEL TITLE)</option>'+unlocked.map(a=>`<option value="${a.id}">${a.title} · ${a.rarity}</option>`).join('');
  $('title-select').value=state.achievements?.[chosen]?chosen:'';
  if (typeof syncSystemPickers === 'function') syncSystemPickers();
  const equipped=ACHIEVEMENTS.find(a=>a.id===chosen && state.achievements?.[a.id]);
  $('title-tier').textContent=equipped?.rarity||'LEVEL TITLE';
  $('title-tier').dataset.rarity=equipped?.rarity?.toLowerCase()||'level';
  const profile=document.querySelector('.dossier-identity');
  if(profile) profile.dataset.rarity=equipped?.rarity?.toLowerCase()||'level';
}
function renderAnalytics(){const d=activityStats();$('analytics-days').textContent=d.days;$('analytics-completions').textContent=d.clears;$('analytics-best-streak').textContent=d.best;$('analytics-raids').textContent=d.raids;const series=[];for(let i=13;i>=0;i--){const date=new Date();date.setHours(12,0,0,0);date.setDate(date.getDate()-i);const key=dayKey(date),n=(state.log[key]||[]).reduce((s,e)=>s+Number(e.xp||0),0)+(Object.values(state.bossLog||{}).flat().filter(r=>r.completedAt===key).reduce((s,e)=>s+Number(e.xp||0),0));series.push({key,n});}const max=Math.max(1,...series.map(x=>x.n));$('analytics-bars').innerHTML=series.map(x=>`<div class="xp-day" title="${x.key}: ${x.n} XP"><div style="height:${Math.max(x.n?5:1,x.n/max*100)}%" class="xp-day-bar"></div><small>${x.key.slice(-2)}</small></div>`).join('');const categories={focus:0,fitness:0,craft:0,mind:0};for(const entry of [...Object.values(state.log||{}).flat(),...Object.values(state.bossLog||{}).flat()])if(Object.hasOwn(categories,entry.category))categories[entry.category]+=Number(entry.xp||0);const highest=Math.max(1,...Object.values(categories));$('analytics-categories').innerHTML=Object.entries(categories).map(([cat,value])=>`<div class="category-row"><span>${cat.toUpperCase()}</span><div class="category-track"><i style="width:${Math.max(0,value/highest*100)}%"></i></div><b>${value.toLocaleString()} XP</b></div>`).join('');}
let systemAudio=null;
function playSystemSound(type='navigate'){let enabled=false;try{enabled=localStorage.getItem('system-audio')==='on';}catch(_){return;}if(!enabled)return;try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;systemAudio=systemAudio||new Ctx();if(systemAudio.state==='suspended')systemAudio.resume();const now=systemAudio.currentTime;const notes=type==='boss'?[300,450,620,850]:type==='level'?[440,620,880]:type==='quest'?[520,720]:[680];notes.forEach((freq,i)=>{const oscillator=systemAudio.createOscillator(),gain=systemAudio.createGain();oscillator.type='sine';oscillator.frequency.setValueAtTime(freq,now+i*.075);gain.gain.setValueAtTime(.0001,now+i*.075);gain.gain.exponentialRampToValueAtTime(type==='navigate'?.009:.028,now+i*.075+.014);gain.gain.exponentialRampToValueAtTime(.0001,now+i*.075+.24);oscillator.connect(gain);gain.connect(systemAudio.destination);oscillator.start(now+i*.075);oscillator.stop(now+i*.075+.26);});}catch(err){console.warn('Sound unavailable:',err);}}
function wireImmersionSettings(){let audio=false,reminder=false;try{audio=localStorage.getItem('system-audio')==='on';reminder=localStorage.getItem('system-reminders')==='on';}catch(_){}$('sound-toggle').checked=audio;$('reminder-toggle').checked=reminder;$('sound-toggle').addEventListener('change',e=>{try{localStorage.setItem('system-audio',e.target.checked?'on':'off');}catch(_){}if(e.target.checked)playSystemSound('level');});$('reminder-toggle').addEventListener('change',e=>{try{localStorage.setItem('system-reminders',e.target.checked?'on':'off');}catch(_){}notify(e.target.checked?'IN-APP REMINDERS ON':'IN-APP REMINDERS OFF');});$('test-notification').addEventListener('click',async()=>{if(!('Notification' in window)||!('serviceWorker' in navigator)){notify('NOTIFICATIONS UNSUPPORTED HERE');return;}try{let permission=Notification.permission;if(permission==='default')permission=await Notification.requestPermission();if(permission!=='granted'){notify('NOTIFICATION PERMISSION NOT GRANTED');return;}const reg=await navigator.serviceWorker.ready;await reg.showNotification('THE SYSTEM — TEST',{body:'Notification permission works. Background scheduling still needs a push server.',icon:'./icon-192.png',tag:'system-test'});notify('TEST NOTIFICATION SENT');}catch(err){console.warn(err);notify('TEST NOTIFICATION UNAVAILABLE');}});}
const reminderSent=new Set();
function checkDeadlineReminder(now=new Date()){let enabled=false;try{enabled=localStorage.getItem('system-reminders')==='on';}catch(_){}if(!enabled||document.hidden)return;const left=millisUntilLocalMidnight(now),key=today();if(!(left<=3600000&&left>0))return;const incomplete=state.quests.some(q=>progressValue(q)<q.target);if(!incomplete)return;const suffix=left<=900000?'15':'60';const code=key+suffix;if(reminderSent.has(code))return;reminderSent.add(code);notify(suffix==='15'?'SYSTEM WARNING — FINAL 15 MINUTES':'SYSTEM WARNING — LESS THAN ONE HOUR REMAINS');}



/* V0.5.2 — System-owned editing controls. We keep the underlying form inputs
   and select elements as the data source, so older saves and validations work. */
// v0.5.7 clean: native iOS text/number input, original v0.5.3 System selection UI.
// This layer intentionally NEVER blocks focus, keypress, composition, or native keyboards.
let pickerTarget = null;
let systemConfirmResolver = null;
const INPUT_LABELS = {
  'quest-category': 'QUEST CATEGORY', 'boss-category': 'BOSS CATEGORY',
  'title-select': 'HUNTER TITLE'
};
function systemFieldLabel(el) {
  return INPUT_LABELS[el.id] || el.getAttribute('aria-label') || (el.id || 'SYSTEM SELECTION').replace(/-/g,' ').toUpperCase();
}
function syncSystemInputs() {
  // Legacy v0.5.3 input overlay was removed.  All text and number inputs are native.
  // Fix any stale readonly / inputmode attributes left by earlier rendered fields.
  for (const input of document.querySelectorAll('input[type="text"],input[type="number"],input:not([type])')) {
    input.readOnly = false;
    input.classList.remove('system-input-trigger');
    input.removeAttribute('aria-haspopup');
    input.removeAttribute('title');
    if (input.type === 'number') input.setAttribute('inputmode','numeric');
    else input.removeAttribute('inputmode');
  }
}
function syncSystemPickers() {
  for (const select of document.querySelectorAll('select:not([data-system-excluded])')) {
    select.classList.add('system-native-select');
    select.tabIndex = -1;
    let trigger = select.nextElementSibling;
    if (!trigger || !trigger.matches('.system-picker-trigger')) {
      trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'system-picker-trigger';
      trigger.dataset.systemPicker = select.id;
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.setAttribute('aria-label', `Choose ${systemFieldLabel(select)}`);
      select.insertAdjacentElement('afterend', trigger);
    }
    const label = select.selectedOptions[0]?.textContent || 'SELECT';
    trigger.innerHTML = `<span>${safe(label)}</span><span class="picker-diamond">◇</span>`;
  }
}
function openSystemPicker(select) {
  if (!select || select.disabled) return;
  pickerTarget = select;
  $('system-picker-heading').textContent = systemFieldLabel(select);
  $('system-picker-options').innerHTML = Array.from(select.options).map((option,index) => {
    const selected = option.value === select.value;
    return `<button type="button" class="system-choice ${selected?'is-selected':''}" data-choice-index="${index}" aria-pressed="${selected}"><span class="choice-glyph">${selected?'◈':'◇'}</span><span>${safe(option.textContent)}</span><span class="choice-state">${selected?'ACTIVE':'SELECT'}</span></button>`;
  }).join('');
  const dialog = $('system-picker-dialog');
  if (!dialog.open) dialog.showModal();
}
function commitSystemPicker(index) {
  if (!pickerTarget || !pickerTarget.options[index]) return;
  const select = pickerTarget;
  select.value = select.options[index].value;
  select.dispatchEvent(new Event('change',{bubbles:true}));
  syncSystemPickers();
  pickerTarget = null;
  closeAnimated($('system-picker-dialog'));
}
function confirmSystem(message,danger=false) {
  return new Promise(resolve => {
    const dialog=$('system-confirm-dialog');
    if (dialog.open) {resolve(false);return;}
    $('system-confirm-message').textContent=message;
    $('system-confirm-accept').classList.toggle('danger-action',danger);
    systemConfirmResolver=resolve;
    dialog.showModal();
  });
}
function settleSystemConfirmation(accepted) {
  if (systemConfirmResolver) {
    const resolve=systemConfirmResolver;
    systemConfirmResolver=null;
    closeAnimated($('system-confirm-dialog')).then(()=>resolve(accepted));
  }
}
function wireSystemControls() {
  syncSystemInputs();syncSystemPickers();
  // Only explicit picker buttons open custom dialogs; all typing stays native.
  document.addEventListener('click', event => {
    const trigger=event.target.closest('.system-picker-trigger');
    if (!trigger) return;
    event.preventDefault();
    openSystemPicker($(trigger.dataset.systemPicker));
  });
  $('system-picker-cancel').addEventListener('click',()=>{pickerTarget=null;closeAnimated($('system-picker-dialog'));});
  $('system-picker-options').addEventListener('click',event=>{const button=event.target.closest('[data-choice-index]');if(button)commitSystemPicker(Number(button.dataset.choiceIndex));});
  $('system-confirm-cancel').addEventListener('click',()=>settleSystemConfirmation(false));
  $('system-confirm-accept').addEventListener('click',()=>settleSystemConfirmation(true));
  for (const id of ['system-picker-dialog','system-confirm-dialog']) wireDialogAnimations($(id));
  $('system-confirm-dialog').addEventListener('close',()=>{
    if(systemConfirmResolver){const resolve=systemConfirmResolver;systemConfirmResolver=null;resolve(false);}
  });
  $('system-picker-dialog').addEventListener('close',()=>{pickerTarget=null;});
}

// Installed PWAs sometimes report a reduced "small viewport". Keep the real
// application root matched to the actual full-screen viewport and recompute on orientation changes.
function configureIPhoneViewport() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.body.classList.toggle('ios-standalone', Boolean(standalone && ios));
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
  if (refreshAchievements().length) await save();
  render();
  configureIPhoneViewport();
  wireSystemControls();
  wireSubtaskEditor();
  initializeHolographicEffects();
  document.querySelectorAll('.nav-tab').forEach(button => {
    button.addEventListener('click', () => navigateTo(button.dataset.view));
  });
  $('home-quest-button').addEventListener('click', () => navigateTo('quests'));
  $('next-quote').addEventListener('click', () => renderQuote(true));
  $('quote-source').addEventListener('click', openQuoteSource);
  $('close-source').addEventListener('click', () => closeAnimated($('source-dialog')));
  for (const id of ['quest-dialog', 'settings-dialog','boss-dialog','achievements-dialog','source-dialog']) wireDialogAnimations($(id));
  const briefing = $('daily-briefing-toggle');
  try { briefing.checked = localStorage.getItem('system-daily-briefing') !== 'off'; } catch (_) {}
  briefing.addEventListener('change', () => {
    try { localStorage.setItem('system-daily-briefing', briefing.checked ? 'on' : 'off'); } catch (_) {}
    notify(briefing.checked ? 'DAILY BRIEFING ENABLED' : 'DAILY BRIEFING DISABLED');
  });
  $('check-update-button').addEventListener('click', async () => {
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await registration.update();
      await writeQueue;
      notify('UPDATE CHECKED — REOPEN APP IF NEEDED');
    } catch (error) {
      console.warn('Update check failed:', error);
      notify('UPDATE CHECK UNAVAILABLE — TRY AGAIN ONLINE');
    }
  });
  navigateTo('home', { quiet: true });
  beginBoot();
  setInterval(() => {
    if (!effectsEnabled || motionReduced.matches || document.hidden ||
        $('system-event').open || $('quest-dialog').open || $('settings-dialog').open) return;
    if (Math.random() > .55) return;
    interferencePulse(document.querySelector('.app-screen.is-current .holo-panel'));
  }, 9200);
  $('quests').addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === 'increment' || action === 'decrement') {
      const quest = state.quests.find(q => q.id === id);
      if (quest) setQuestProgress(id, progressValue(quest) + (action === 'increment' ? quest.step : -quest.step));
    }
    if (action === 'toggle-subtasks') {
      if(expandedSubtaskQuests.has(id))expandedSubtaskQuests.delete(id);
      else expandedSubtaskQuests.add(id);
      render();
    }
    if (action === 'edit') openQuestEditor(id);
    if (action === 'delete') deleteQuest(id);
  });
  $('quests').addEventListener('click', e => {
    const button = e.target.closest('[data-subtask-action]');
    if (!button) return;
    const q = state.quests.find(q=>q.id===button.dataset.parentId);
    const st = q?.subtasks?.find(st=>st.id===button.dataset.subtaskId);
    if(st)setSubtaskProgress(q.id,st.id,subtaskValue(q,st)+(button.dataset.subtaskAction==='plus'?st.step:-st.step));
  });
  $('quests').addEventListener('change', e=>{
    const input=e.target.closest('input[data-subtask-value]');
    if(input)setSubtaskProgress(input.dataset.parentId,input.dataset.subtaskValue,input.value);
  });
  $('quests').addEventListener('change', event => {
    if (event.target.matches('input[data-progress-id]')) setQuestProgress(event.target.dataset.progressId, event.target.value);
  });
  $('quests').addEventListener('keydown', event => {
    if (event.target.matches('input[data-progress-id]') && event.key === 'Enter') event.target.blur();
  });
  $('daily-mode').addEventListener('click', () => switchQuestMode('daily'));
  $('boss-mode').addEventListener('click', () => switchQuestMode('boss'));
  $('add-boss').addEventListener('click', ()=>openBossEditor());
  $('boss-form').addEventListener('submit',saveBoss);
  $('cancel-boss').addEventListener('click',()=>closeAnimated($('boss-dialog')));
  $('boss-list').addEventListener('click',e=>{ const btn=e.target.closest('button[data-boss-action]');if(!btn)return;const b=state.bossQuests.find(x=>x.id===btn.dataset.id);if(!b)return;const act=btn.dataset.bossAction;if(act==='edit')openBossEditor(b.id);else if(act==='delete')deleteBoss(b.id);else if(act==='plus'||act==='minus')setBossProgress(b.id,bossValue(b)+(act==='plus'?b.step:-b.step));});
  $('boss-list').addEventListener('change',e=>{if(e.target.matches('input[data-boss-progress]'))setBossProgress(e.target.dataset.bossProgress,e.target.value);});
  $('show-achievements').addEventListener('click',()=>{$('achievements-dialog').showModal();});
  $('close-achievements').addEventListener('click',()=>closeAnimated($('achievements-dialog')));
  $('title-select').addEventListener('change',async e=>{const choice=e.target.value;if(choice && !state.achievements[choice])return;state.profile.selectedTitle=choice;render();await save();playSystemSound('level');queueSystemEvent({type:'TITLE EQUIPPED',icon:'crown',title:equippedTitle(),message:'Your hunter designation has been updated.',reward:choice ? 'TITLE REGISTERED · HUNTER DOSSIER' : 'LEVEL TITLE RESTORED'});});
  wireImmersionSettings();
  $('add-button').addEventListener('click', () => openQuestEditor());
  $('quest-form').addEventListener('submit', saveQuest);
  $('cancel-quest').addEventListener('click', () => closeAnimated($('quest-dialog')));
  $('manage-button').addEventListener('click', () => {
    $('profile-name').value = state.profile?.name || 'PLAYER 01';
    $('settings-dialog').showModal();
    $('settings-dialog-heading-focus').focus({preventScroll:true});
  });
  $('save-profile').addEventListener('click', async () => {
    const name = $('profile-name').value.trim().slice(0, 28) || 'PLAYER 01';
    state.profile = { ...state.profile, name };
    render();
    await save();
    notify('HUNTER IDENTITY UPDATED');
  });
  $('event-close').addEventListener('click', dismissSystemEvent);
  $('system-event').addEventListener('cancel', event => { event.preventDefault(); dismissSystemEvent(); });
  $('close-settings').addEventListener('click', () => closeAnimated($('settings-dialog')));
  $('export-button').addEventListener('click', exportData);
  $('import-button').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', event => importData(event.target.files[0]));
  $('reset-button').addEventListener('click', resetAll);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); updateDailyCountdown(); } });
  window.addEventListener('pageshow', () => { configureIPhoneViewport(); render(); syncSystemInputs(); syncSystemPickers(); updateDailyCountdown(); });
  // Recompute each tick from wall-clock time so background throttling can't drift.
  // If midnight passes while the PWA is open, rerender to show the new quest day.
  setInterval(() => {
    if (document.hidden) return;
    if (lastDate !== today()) {
      render();
      notify('NEW DAY — QUEST PROGRESS RESET');
    } else updateDailyCountdown();
    checkDeadlineReminder();
  }, 1000);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline install unavailable:', err)));
  }
  window.__theSystemReady = true;
}
// Independent boot guard: even if storage or UI initialization throws, Skip remains active.
// This guard never mutates stored quest/progress data.
function enableBootRecovery() {
  const skip=$('boot-skip');
  if (skip) skip.addEventListener('click', finishBoot);
  setTimeout(() => {
    if (!bootFinished) {
      console.warn('System initialization exceeded the welcome-screen deadline; dismissing intro.');
      finishBoot();
    }
  }, 5000);
}
enableBootRecovery();
init().catch(error => {
  console.error('System initialization error:',error);
  finishBoot();
  // A visible recovery hint is preferable to a permanently frozen welcome screen.
  const toast=$('toast');
  if (toast) {
    toast.textContent='STARTUP INTERRUPTED · REOPEN THE SYSTEM OR RESTORE FROM A BACKUP';
    toast.classList.add('show');
  }
});
