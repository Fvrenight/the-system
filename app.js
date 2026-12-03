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
let state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, progress: {}, profile: { name: 'PLAYER 01' } };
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
  { text: "Arise.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 21", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Do the work your future self will be glad you started.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Discipline begins when the easy option stops being enough.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "The hardest promise to keep is the one you make in private.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Consistency is a quiet form of courage.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "You do not need permission to become more capable.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "The routine is your training ground, not your prison.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "A completed promise is worth more than a perfect plan.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "If the king does not lead, then how can he expect his subordinates to follow?", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "When your mood changes, let your standard remain.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Master the ordinary day and the extraordinary will follow.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Small acts of control build a life you can trust.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Your discipline is strongest when no one is keeping score.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Start with one step. Momentum does not demand a grand entrance.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "You can build a great day out of a few honest minutes.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "A single task completed is one less obstacle in your path.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "I've been leveling up this entire time.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Do not chase a perfect streak; build a reason to return.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "Progress is the sum of ordinary actions repeated well.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "The next five minutes are yours to shape.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "Action turns distant goals into something you can measure.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "Begin before you feel ready. Readiness grows through doing.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "A slow day can still be a step forward.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "Before creation there must be destruction.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "One more page, one more rep, one more attempt: keep moving.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "The first task is the gate. The next task is your ascent.", author: "THE SYSTEM", source: "MOMENTUM" },
  { text: "Knowledge grows every time you return to a hard question.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Study until the unfamiliar becomes something you can explain.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Your future skill is hiding inside today's confusion.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "A focused hour is an investment in every hour that follows.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Ask better questions and your understanding will deepen.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "If one hit won't cut it, then I'll keep going!", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337909" },
  { text: "Patience with the basics creates freedom with the advanced.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "You are allowed to be a beginner and still be ambitious.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Each mistake reveals a place your knowledge can expand.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Learn the rule, then learn when the rule matters.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Practice is how talent becomes something dependable.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "An open book is a doorway. Walk through it with intention.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Build the rough version. Perfection has no first draft.", author: "THE SYSTEM", source: "CREATION" },
  { text: "If my soul stands in the way, then I'll toss it aside.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Your ideas deserve the chance to become real.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Create something small today that yesterday did not have.", author: "THE SYSTEM", source: "CREATION" },
  { text: "A finished prototype teaches more than an imagined masterpiece.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Make, test, improve. That is how ambitious work gets done.", author: "THE SYSTEM", source: "CREATION" },
  { text: "The project becomes possible one solved problem at a time.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Do not confuse a slow build with a failed build.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Skill is built in the edits nobody sees.", author: "THE SYSTEM", source: "CREATION" },
  { text: "All of my fighting to get stronger... It was all for this.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 S2", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=357284" },
  { text: "One clean improvement is still a victory for your craft.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Keep your vision large and your next action concrete.", author: "THE SYSTEM", source: "CREATION" },
  { text: "The strongest creations survive many imperfect beginnings.", author: "THE SYSTEM", source: "CREATION" },
  { text: "The body remembers the effort you choose to repeat.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Train to become capable, not merely to look capable.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "One steady rep can begin a lifelong transformation.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Yes, I have no choice but to move forward.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Recovery is part of strength, not a retreat from it.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Your pace can be modest while your commitment stays fierce.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Respect the limits of today while expanding those of tomorrow.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Show up for the workout you can do, not the one you imagined.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Strength is built by returning, not by never resting.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Each honest session adds another layer of confidence.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "A stronger version of you is shaped by ordinary training.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "This is a perfect opportunity to level up.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 S2", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=357372" },
  { text: "Progress lives in good form and consistent effort.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Fear can travel with you. It does not have to lead.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "The brave choice is often the small one made on time.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Walk into difficulty with a plan, not a guarantee.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Your next attempt does not need to resemble your last failure.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Courage is choosing the task even while doubt speaks.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "You can be uncertain and still move with purpose.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Regardless, what I want... is TOMORROW!!!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "The obstacle is real; so is your ability to learn.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Do not let a temporary feeling make a permanent decision.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Step toward what matters before comfort talks you away.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "A challenging path can reveal a more resourceful you.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Confidence follows evidence. Give yourself something to prove.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Choose the mission that moves the day forward most.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "A clear priority is worth more than a crowded to-do list.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "I can't let this chance slip by.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 16", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Plan with ambition. Execute with precision.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Protect your attention like the resource it is.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "What you decline can matter as much as what you pursue.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "The best strategy includes time to adapt.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Measure what matters, then improve one thing at a time.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Solve the next bottleneck instead of fearing the whole climb.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "But even in my lies, I refused to give up in despair.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "A realistic schedule can outperform a heroic promise.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Good decisions compound when you review them honestly.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Lead your day before the day starts leading you.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "A missed day is an interruption, not an identity.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Begin again without turning the restart into a punishment.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "You have already survived days you once thought impossible.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "A setback can teach you how to return wiser.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "We're called hunters for a reason.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Be patient with the process and demanding of your effort.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "The next chapter is not required to repeat the last one.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Persistence is the art of returning with better tools.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "You do not lose your potential when you lose your rhythm.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Repair the routine. Keep the dream.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "A difficult week does not define a determined year.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Rest, recalibrate, and continue the mission.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "I have returned, Your Highness, and I've come back to change everything.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Lead yourself with the standards you ask of others.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Responsibility begins long before anyone gives you a title.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Earn trust through the actions you repeat.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "The strongest leader listens before choosing a direction.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "An ambitious goal deserves a calm mind and a clear plan.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Build the kind of character that can carry bigger success.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Leadership is visible in your choices before your achievements.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "I need to get up close, regardless of the risk.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337906" },
  { text: "Your example is a message that needs no announcement.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Make the difficult decision easier by preparing early.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "People grow when you help them discover what they can do.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Success becomes meaningful when you use it to lift others.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "A sustainable pace is one you can return to tomorrow.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Keep room in your life for the people behind your goals.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "The trick of real combat is that everyone is human.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Growth is not measured only by how tired you become.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Celebrate the step without forgetting the destination.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Let ambition challenge you without consuming you.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Make time to notice the life you are working to improve.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "A good system leaves space for being human.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "A lighter day can protect the strength of the next one.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Your worth is larger than any streak, score, or title.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "But for some reason... I don't feel intimidated enough to give up.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Take pride in the process, not just the result.", author: "THE SYSTEM", source: "BALANCE" },
  { text: "Let discipline decide what motivation cannot.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "One clear objective beats a hundred competing ambitions.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Push through the final honest repetition, not through injury.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "A difficult concept becomes manageable when you return to it.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Make the next move serve the larger objective.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Fear is information, not a final instruction.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "The world has to change, so I will change it.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Build the draft that gives your idea a shape.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Yesterday is data, not a sentence.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Choose goals large enough to demand a better process.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Lead with the habits you want others to trust.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "The tree grows while nobody can see its roots.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Know what the effort is meant to protect.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Prove your commitment before asking for recognition.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "I've gotten strong enough to stand my ground against a C-Rank boss.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Delete the distraction before it becomes your plan.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Train the body you have while building the one you want.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Ask the question that reveals what you still misunderstand.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "A plan needs a starting point, not endless refinement.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "The first attempt is allowed to be imperfect.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "An unfinished feature cannot teach you what users feel.", author: "THE SYSTEM", source: "CREATION" },
  { text: "You can restart without erasing what you learned.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "The only ones who should kill are those prepared to be killed.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "A powerful future requires ordinary days used well.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "The first person you must manage is yourself.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Practice the fundamentals until they become reliable.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Your scoreboard should serve your life, not define it.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Show up especially when the result feels distant.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Focus is a decision to leave lesser things unfinished.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "That's today's daily quest done.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 22", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Leave the session stronger in habit, not just fatigue.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Study for understanding, not the illusion of recognition.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Know which battles are worth your attention today.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Walk toward what matters with open eyes.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Make something small, then make it undeniable.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Missed progress calls for adjustment, not self-contempt.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Your ambitions should stretch your skill, not erase your life.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Wallow in remorse when you have time for it!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Listen long enough to learn what the room needs.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Long projects are built from short sessions kept faithfully.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Choose work that makes your values more visible.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Stop renegotiating the promise you made yesterday.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Give your sharpest hour to your hardest problem.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Controlled effort is more impressive than reckless intensity.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "The page you reread carefully may change everything.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "I work in a world where survival of the fittest is the reality.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337953" },
  { text: "An advantage means little if you never use it.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "You can act bravely without feeling fearless.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Ship the useful version before dreaming of the perfect one.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Find the lesson; leave the unnecessary shame behind.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Work toward the position by practicing the responsibilities.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Authority without accountability is a fragile shortcut.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "A slow result can still be a correct result.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "You think ideals alone can change the world?!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Meaning gives persistence a direction worth defending.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Every excuse spends time you could invest in action.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Clarity turns a mountain into a sequence of steps.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Recovery is how yesterday's training becomes tomorrow's strength.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Turn confusion into a list of specific questions.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Prepare an alternative before the original plan fails.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "This isn't a coincidence. It's not charity.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337963" },
  { text: "The difficult conversation may be the honest next quest.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Your best creative tool is regular practice.", author: "THE SYSTEM", source: "CREATION" },
  { text: "One difficult day cannot explain your whole story.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Learn what success costs before promising to pay it.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Give credit generously and take responsibility seriously.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Do not demand instant proof from a lifelong skill.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Let gratitude keep ambition from becoming empty.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "There's nothing in the world that you and I can't do together.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Choose a standard that survives an inconvenient morning.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Guard the first hour; it sets the tone for everything.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Your future endurance starts with today's manageable challenge.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Your knowledge grows where your patience meets difficulty.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "See the costs, then choose with conviction.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Confidence grows when you collect evidence of courage.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Progress can be ugly before it becomes beautiful.", author: "THE SYSTEM", source: "CREATION" },
  { text: "It wants me strong.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337965" },
  { text: "Keep the goal; change the route when reality requires it.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Opportunity favors preparation you cannot always display.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Be clear when decisions are difficult.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "It is fine to be a beginner at something important.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Do not trade every good thing for one distant achievement.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Leave fewer promises unfinished than you did yesterday.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "The task in front of you deserves your full attention.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "No matter what, I'll always reject the world you envision.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Let your form show the same discipline as your ambition.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "One solved problem is better than ten skimmed solutions.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "If the route is blocked, protect the destination.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "It takes strength to begin again without applause.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Let the prototype answer a question imagination cannot.", author: "THE SYSTEM", source: "CREATION" },
  { text: "You become resilient by practicing the return.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Right. The dungeons are where I belong.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 S2", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=355855" },
  { text: "The next level demands new habits, not louder promises.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Your consistency sets a standard before your words do.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Trust the process, but inspect the evidence.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "A successful day can include kindness and rest.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Your routine should answer to your purpose, not your mood.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "A quiet desk can be a powerful training ground.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Measure improvement in capability, not just appearance.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "I have no time to make the wrong choice!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/" },
  { text: "Explain the lesson aloud; discover what you truly know.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Winning a minute means nothing if you lose the day.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Doubt does not get the final vote.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Fix one rough edge; the whole design gets sharper.", author: "THE SYSTEM", source: "CREATION" },
  { text: "A broken schedule can be repaired one decision at a time.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Think beyond applause and build something that lasts.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Protect the team from avoidable chaos.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "If the system wants to use me, then I'll use it, too.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 ANIME", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?line_id=337968" },
  { text: "Patient work is not passive work.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Remember who you hope to help with your strength.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Small obligations completed faithfully create uncommon freedom.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Do not reward distraction with the best part of your day.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Each session is a vote for a stronger everyday life.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "You earn confidence by testing understanding honestly.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Choose the move that creates better moves tomorrow.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "No, living just to die is too sad!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/" },
  { text: "Let preparation turn anxiety into a workable plan.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Creative work needs both freedom and deadlines.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Endurance is built from honest rest and renewed effort.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Do not let the destination excuse carelessness on the way.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "A good leader improves the system, not just the outcome.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "The strongest foundation is rarely the most exciting part.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Build a future that your present self would recognize.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Weren't you the one who said nothing that happens in a dungeon ever gets out?", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://www.animecharactersdatabase.com/quotesbycharacter.php?cid=126865" },
  { text: "Make your next action louder than your next excuse.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Concentration is a skill; train it deliberately.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Do not confuse pain with proof of progress.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Review the mistake until it becomes useful information.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "The strongest plan accounts for your human limits.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Not every risk is wise; choose the ones worth taking.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "That's wrong! We call it life because we feel it!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://codegeassepisodetranscripts.wordpress.com/15-the-cs-world/" },
  { text: "Your first version is a doorway, not a verdict.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Your next attempt deserves an updated plan.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Make the future concrete enough to work on today.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Explain the mission so others can move with confidence.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Good things need time and deliberate attention.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "What matters deserves attention beyond the urgent.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Self-respect grows when your actions match your intentions.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "I feel like something within me is lost every time I get stronger.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 MANHWA CH 34", reference: "https://animechad.com/solo-leveling-quotes/" },
  { text: "Pick the next action, then let everything else wait.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "A stronger body is built from repeated sensible decisions.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Deep curiosity stronger than the fear of being wrong.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Clarity is a competitive advantage you can practice.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Accept uncertainty without surrendering your direction.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Better systems emerge from honest tests and revisions.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Treat a setback as a report from the field.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "People lie to survive. No one is blameless.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Your ambition is strongest when paired with patience.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Confidence is strongest when it makes room for questions.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Let the timeline be honest rather than impressive.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Victory is richer when you know what it was for.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Keep the commitment even when nobody will ask about it.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Your attention builds the world your habits inhabit.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Consistency trains the mind alongside the muscles.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "If you guys are hunters, I'm saying you should be ready to become hunted.", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 6", reference: "https://moviesense.io/solo-leveling/quotes" },
  { text: "Knowledge compounds when you revisit it before forgetting.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Do not confuse activity with strategic movement.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "The next door opens when you try the handle.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "If a task is too large, make its smallest real component.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Get back to the work while the lesson is fresh.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Success is easier to carry with character underneath it.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "That's right! It wasn't me who was wrong! It was the world!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Choose honesty when the easier story would flatter you.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "You can move slowly without moving backward.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Let your convictions travel with your opportunities.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Consistency is ambition without an audience.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Leave noise outside the room where you do meaningful work.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "The final rep matters; so does knowing when to stop.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "The best study plan includes a reason to think.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "I've gotta get stronger!", author: "SUNG JINWOO", source: "SOLO LEVELING \u00b7 EP 4", reference: "https://www.youtube.com/watch?v=qA_XGHbeK-s" },
  { text: "The right question can overturn an entire bad plan.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Action exposes fears that imagination makes enormous.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Finished work creates evidence that potential never can.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Response matters more than the drama of the obstacle.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Develop the judgment your future role will require.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Great teamwork is built in the small reliable moments.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Choose a pace that respects both ambition and reality.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "I have no room in my life for deities right now.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Your character is part of the result.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "The clock does not negotiate; neither should your priorities.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Find the difficult question and stay until it yields.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Practice until movement feels like confidence.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Build the skill, not merely the score.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Good judgment is often patient before it is decisive.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Your past hesitation does not own your next decision.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Yes! I hereby accept the terms of your contract!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Make room for experiments that might not succeed.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Not every defeat needs to become a personal identity.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Let your skills catch up to your vision.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Hold the standard and remember the human being.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "The first week cannot reveal the final potential.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "The journey should strengthen more than your résumé.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "I must spill yet more blood, so the blood already spilt will not be in vain.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Choose effort before comfort chooses for you.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Every interruption asks for a piece of your future.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "The hardest workout is sometimes the one you begin.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Stay with the problem longer than your first frustration.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Plan with evidence and execute without endless hesitation.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Take the step you can defend, not the one that impresses.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Do not protect an idea from the feedback it needs.", author: "THE SYSTEM", source: "CREATION" },
  { text: "I was sick to death of a world that couldn't be changed.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Let the next step be simple enough to take today.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Today's standards determine tomorrow's range of choices.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Prepare others to succeed without your constant presence.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Mastery hides inside repeated correction.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Choose standards that make success worth having.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "A discipline practiced quietly becomes strength used confidently.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Learn to be unreachable to things that do not matter.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "I, Lelouch vi Britannia, command you!", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "A purposeful walk counts when it keeps momentum alive.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "A better question can save an hour of guessing.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Your resources are finite; allocate them deliberately.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Being new is temporary; refusing to begin can last years.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "The work becomes yours when you stop only imagining it.", author: "THE SYSTEM", source: "CREATION" },
  { text: "You can lose momentum without losing direction.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Make your goals accountable to a real calendar.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "Yes... I... I destroy... the world... and create it... anew.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Let your decisions earn the trust your title cannot.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Finish today's portion without demanding tomorrow's reward.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Progress means more when you can share its benefits.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Create rules that protect the version of yourself you value.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "The fastest progress often begins by doing fewer things.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "Rest with intention; return with determination.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "I am Zero, the man who leads the Black Knights.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 S1", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Strong foundations make complex work feel lighter.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "A brilliant idea still needs a completed first step.", author: "THE SYSTEM", source: "STRATEGY" },
  { text: "Bravery includes asking for help when you need it.", author: "THE SYSTEM", source: "COURAGE" },
  { text: "Take pride in how carefully you solve the little problems.", author: "THE SYSTEM", source: "CREATION" },
  { text: "Growth survives the days when progress is invisible.", author: "THE SYSTEM", source: "RESILIENCE" },
  { text: "Create opportunities by becoming useful before you are noticed.", author: "THE SYSTEM", source: "AMBITION" },
  { text: "The strongest teams can disagree without losing respect.", author: "THE SYSTEM", source: "LEADERSHIP" },
  { text: "Shame and honor mean nothing to me.", author: "LELOUCH VI BRITANNIA", source: "CODE GEASS \u00b7 R2", reference: "https://en.wikiquote.org/wiki/Code_Geass" },
  { text: "Give progress the time it needs to become durable.", author: "THE SYSTEM", source: "PATIENCE" },
  { text: "Be ambitious enough to improve and grounded enough to appreciate.", author: "THE SYSTEM", source: "PURPOSE" },
  { text: "Win the ordinary morning before chasing an extraordinary life.", author: "THE SYSTEM", source: "DISCIPLINE" },
  { text: "Your most valuable work rarely shouts for attention.", author: "THE SYSTEM", source: "FOCUS" },
  { text: "The strongest habit is one your future can sustain.", author: "THE SYSTEM", source: "STRENGTH" },
  { text: "Learning becomes power when it changes what you can do.", author: "THE SYSTEM", source: "LEARNING" },
  { text: "Progress rewards adaptation more than stubbornness.", author: "THE SYSTEM", source: "STRATEGY" },
];

// Outlined iconography is the same on every platform, without emoji fallback.
const ICON_PATHS = {"diamond": "<path d=\"M12 2 22 12 12 22 2 12 12 2Z\"/><path d=\"M12 5.5 18.5 12 12 18.5 5.5 12Z\" opacity=\".45\"/>", "spark": "<path d=\"M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z\"/>", "bolt": "<path d=\"m13 2-9 12h7l-1 8 10-12h-7V2Z\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 6v6l4 2\"/><path d=\"M12 1v2M12 21v2\"/>", "crossed": "<path d=\"M4 4l16 16M20 4 4 20\"/><path d=\"M6.5 3 3 6.5M17.5 3 21 6.5M3 17.5 6.5 21M21 17.5 17.5 21\"/>", "book": "<path d=\"M12 6c-2.8-1.8-6-2.2-9-1.5v14c3-.7 6.2-.3 9 1.5 2.8-1.8 6-2.2 9-1.5v-14c-3-.7-6.2-.3-9 1.5Z\"/><path d=\"M12 6v14\"/>", "weight": "<path d=\"M2 9v6M5 7v10M8 6v12M16 6v12M19 7v10M22 9v6M8 12h8\"/>", "code": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18\"/>", "brain": "<path d=\"M12 5c-3-4-8-1.5-8 2 0 1-2 2.2-2 5 0 2 1.3 4 3.5 4.4C5 20 9 22 12 19V5ZM12 5c3-4 8-1.5 8 2 0 1 2 2.2 2 5 0 2-1.3 4-3.5 4.4.5 3.6-3.5 5.6-6.5 2.6V5Z\"/><path d=\"M7 9c2-.6 3 0 3 2M17 9c-2-.6-3 0-3 2M8 15l2-1m6 0-2-1\"/>", "gear": "<path d=\"M10.1 2h3.8l.6 2.5 2.3 1.2 2.4-.9 2 3.3-1.9 1.8v2.6l1.9 1.8-2 3.3-2.4-.9-2.3 1.2-.6 2.5h-3.8l-.6-2.5-2.3-1.2-2.4.9-2-3.3 1.9-1.8V9.9L2.8 8.1l2-3.3 2.4.9 2.3-1.2.6-2.5Z\"/><circle cx=\"12\" cy=\"11.2\" r=\"3.1\"/>", "check": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m7 12 3.1 3 6.9-7\"/>", "edit": "<path d=\"m4 16-.5 4.5L8 20l11.5-11.5-4-4L4 16Z\"/><path d=\"m13.5 6.5 4 4\"/>", "close": "<path d=\"M5 5l14 14M19 5 5 19\"/>", "arrow": "<path d=\"M3 12h17m-7-7 7 7-7 7\"/>", "rotate": "<path d=\"M20 7v5h-5M4 17v-5h5\"/><path d=\"M5.7 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.3-3\"/>", "alert": "<path d=\"M12 2 2 21h20L12 2Z\"/><path d=\"M12 8v6m0 3v1\"/>"};
function systemIcon(name) {
  const paths = ICON_PATHS[name] || ICON_PATHS.diamond;
  return `<svg class="system-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

let quoteDay = '';
let quoteIndex = 0;
let quoteAnimating = false;
let quoteChangeTimer = null;
function renderQuote(rotate = false) {
  const day = today();
  const firstQuote = quoteDay === '';
  const newDay = day !== quoteDay;
  if (newDay) {
    quoteDay = day;
    const [y, m, d] = day.split('-').map(Number);
    const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    quoteIndex = ((dayNumber % QUOTES.length) + QUOTES.length) % QUOTES.length;
  } else if (rotate) {
    if (quoteAnimating) return;
    quoteIndex = (quoteIndex + 1) % QUOTES.length;
  } else return; // Do not re-trigger a transition on unrelated app renders.
  const update = () => {
    const q = QUOTES[quoteIndex];
    $('quote-text').textContent = q.text;
    $('quote-text').dataset.echo = q.text;
    $('quote-author').textContent = `— ${q.author}`;
    $('quote-category').textContent = q.source;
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
  interferencePulse(); // Global scan interference without overriding quote swap keyframes.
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
function progressValue(quest, date = today()) {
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
    step: normalizeTarget(q.step, DEFAULTS.find(base => base.id === q.id)?.step || 1)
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
  const profile = { name: String(data.profile?.name || 'PLAYER 01').trim().slice(0, 28) || 'PLAYER 01' };
  return { quests, log, progress, profile };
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
function navigateTo(view, { quiet = false } = {}) {
  if (!VALID_VIEWS.has(view)) return;
  if (view === activeView && !quiet) return;
  activeView = view;
  document.querySelectorAll('.app-screen').forEach(screen => {
    const current = screen.dataset.screen === view;
    screen.hidden = !current;
    screen.classList.toggle('is-current', current);
  });
  document.querySelectorAll('.nav-tab').forEach(button => {
    const current = button.dataset.view === view;
    button.classList.toggle('is-active', current);
    if (current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  // Keep each screen's independent list position when switching tabs.
  // The outer app viewport is intentionally non-scrollable.
  if (!quiet) {
    const screen = document.getElementById(`screen-${view}`);
    screen.classList.remove('view-materialize');
    void screen.offsetWidth;
    screen.classList.add('view-materialize');
    setTimeout(() => screen.classList.remove('view-materialize'), 710);
    if (effectsEnabled && !motionReduced.matches) {
      setTimeout(() => interferencePulse(screen.querySelector('.holo-panel')), 170);
    }
  }
}
function closeAnimated(dialog) {
  return new Promise(resolve => {
    if (!dialog.open) { resolve(); return; }
    if (dialog.classList.contains('is-closing')) { resolve(); return; }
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
      <div class="quest-progress-row">
        <div class="quest-progress-info"><label for="progress-${safe(q.id)}">${finished ? 'QUEST CLEARED' : 'OBJECTIVE PROGRESS'}</label>
          <div class="quest-progress-entry"><input id="progress-${safe(q.id)}" aria-label="Progress for ${safe(q.title)}" inputmode="numeric" type="number" min="0" max="${q.target}" step="1" data-progress-id="${safe(q.id)}" value="${value}"><span>/ ${q.target} ${safe(q.unit)}</span></div>
          <div class="quest-mini-meter"><span style="width:${fraction}%"></span></div>
        </div>
        <div class="quest-counter-controls"><button type="button" class="counter-button" data-action="decrement" data-id="${safe(q.id)}" aria-label="Subtract ${increment} ${safe(q.unit)} from ${safe(q.title)}" ${value <= 0 ? 'disabled' : ''}>−</button>
          <button type="button" class="counter-button counter-plus" data-action="increment" data-id="${safe(q.id)}" aria-label="Add ${increment} ${safe(q.unit)} to ${safe(q.title)}" ${finished ? 'disabled' : ''}>+</button></div>
      </div>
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
async function setQuestProgress(id, requested) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest) return;
  if (!Number.isFinite(Number(requested)) || String(requested).trim() === '') {
    render(); return;
  }
  const beforeValue = progressValue(quest);
  const next = Math.max(0, Math.min(quest.target, Math.round(Number(requested))));
  if (next === beforeValue) { render(); return; }
  const key = today();
  const previousLevel = levelInfo(xpTotal()).level;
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
  render();
  await save();
  if (nowComplete && !wasAwarded) {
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
  $('quest-dialog').showModal();
  $('quest-title').focus();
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
  const props = { title: title.slice(0, 56), detail: detail.slice(0, 110), category: $('quest-category').value, xp: Math.round(xp), target, unit, step };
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
      const newProgress = Math.min(prevProgress, q.target);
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
  if (!quest || !confirm(`Delete "${quest.title}"? Already-earned XP from past days will be kept.`)) return;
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
    if (!confirm('Replace all current quests and progress with this backup?')) return;
    state = restored;
    eventQueue = [];
    render();
    await save();
    closeAnimated($('settings-dialog'));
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
  state = { quests: DEFAULTS.map(q => ({ ...q })), log: {}, progress: {}, profile: { name: 'PLAYER 01' } };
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
  $('event-icon').innerHTML = systemIcon(
    data.type === 'QUEST COMPLETE' || data.type === 'ALL OBJECTIVES CLEARED' ? 'check' :
    data.type === 'LEVEL INCREASED' || data.type === 'RANK PROMOTION' ? 'spark' : 'alert');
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
  $('boot-skip').addEventListener('click', finishBoot, { once:true });
  if (motionReduced.matches || !effectsEnabled) {
    setTimeout(finishBoot, 170);
  } else {
    briefingAfterBoot = setTimeout(finishBoot, 1850);
  }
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
  document.querySelectorAll('.nav-tab').forEach(button => {
    button.addEventListener('click', () => navigateTo(button.dataset.view));
  });
  $('home-quest-button').addEventListener('click', () => navigateTo('quests'));
  $('next-quote').addEventListener('click', () => renderQuote(true));
  for (const id of ['quest-dialog', 'settings-dialog']) wireDialogAnimations($(id));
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
    if (action === 'edit') openQuestEditor(id);
    if (action === 'delete') deleteQuest(id);
  });
  $('quests').addEventListener('change', event => {
    if (event.target.matches('input[data-progress-id]')) setQuestProgress(event.target.dataset.progressId, event.target.value);
  });
  $('quests').addEventListener('keydown', event => {
    if (event.target.matches('input[data-progress-id]') && event.key === 'Enter') event.target.blur();
  });
  $('add-button').addEventListener('click', () => openQuestEditor());
  $('quest-form').addEventListener('submit', saveQuest);
  $('cancel-quest').addEventListener('click', () => closeAnimated($('quest-dialog')));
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
  $('close-settings').addEventListener('click', () => closeAnimated($('settings-dialog')));
  $('export-button').addEventListener('click', exportData);
  $('import-button').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', event => importData(event.target.files[0]));
  $('reset-button').addEventListener('click', resetAll);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); updateDailyCountdown(); } });
  window.addEventListener('pageshow', () => { render(); updateDailyCountdown(); });
  // Recompute each tick from wall-clock time so background throttling can't drift.
  // If midnight passes while the PWA is open, rerender to show the new quest day.
  setInterval(() => {
    if (document.hidden) return;
    if (lastDate !== today()) {
      render();
      notify('NEW DAY — QUEST PROGRESS RESET');
    } else updateDailyCountdown();
  }, 1000);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline install unavailable:', err)));
  }
}
init();
