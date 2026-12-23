// This demo starts over on reload. It never reads or stores contacts.
// The first lines are the app's own wording, filled in for three made-up people.
const people = [
  {
    name: 'Maya', circle: 'Friends', pace: 'about every 8 days', gap: '8 days since you talked',
    note: 'Ask how the pottery class went.',
    drafts: {
      specific: 'Hey Maya! How did the pottery class go? Been wondering.',
      light: 'Hey Maya! Something reminded me of you today. How are things?',
      deeper: 'Hey Maya, want to grab a coffee or go for a walk this week?',
      post: 'Hey Maya, I saw your post and wanted to say hi. How are you?',
    },
  },
  {
    name: 'Theo', circle: 'Family', pace: 'about every 5 days', gap: '6 days since you talked',
    note: 'He’s moving flat this weekend.',
    drafts: {
      specific: 'Hey Theo, how are you feeling about the move?',
      light: 'Hi Theo, just checking in. What have you been up to?',
      deeper: 'Hey Theo, are you free for a proper catch-up call this week? Would love to hear your voice.',
      post: 'Hi Theo, your post made me think of you. How’s your week going?',
    },
  },
  {
    name: 'Lina', circle: 'Friends', pace: 'about every 8 days', gap: '5 days since you talked',
    note: 'Ask about her new puppy.',
    drafts: {
      specific: 'Hey Lina, how’s everything going with the new puppy?',
      light: 'Hey Lina, how has your week been treating you?',
      deeper: 'Hey Lina, what’s been the best part of your week so far?',
      post: 'Hey Lina, I saw your post and wanted to say hi. How are you?',
    },
  },
];
const $ = id => document.getElementById(id);
const flowers = [...document.querySelectorAll('[data-person]')];
const tabs = [...document.querySelectorAll('[data-view]')];
const tones = [...document.querySelectorAll('[data-tone]')];
const today = $('today'), list = $('list'), draft = $('draft'), plan = $('plan');
const log = $('log'), reach = $('reach'), later = $('later'), feedback = $('feedback');
const next = $('next'), again = $('again');
const message = draft.querySelector('textarea');
const days = plan.querySelector('.days');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const historyIds = [];      // checked in, newest first
const plans = new Map();    // id → { day, note }
const edits = new Map();    // "id tone" → text typed over a suggestion
let selected = 0, tone = 'specific', nextReady = 0;
const screens = document.querySelector('.screens');
let tallest = 0, lastWidth = 0, measured = false;
function keepHeight(again) {
  if (!measured) return;
  if (again) {
    tallest = 0;
    screens.style.minHeight = '';
  }
  if (!people[selected]) return;
  tallest = Math.max(tallest, screens.offsetHeight);
  screens.style.minHeight = tallest + 'px';
}
window.addEventListener('resize', () => {
  // A phone's address bar also resizes the window. Only a new width changes the layout.
  if (!measured || window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  keepHeight(true);
});

const due = id => !historyIds.includes(id) && !plans.has(id);
const nextDue = () => people.findIndex((_, i) => due(i));
const short = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' });
function ahead(n) {
  const date = new Date();
  date.setDate(date.getDate() + n);
  return date;
}
$('date').textContent = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());

function action(text, person, onClick, what = '’s check-in') {
  const button = document.createElement('button');
  button.textContent = text;
  button.setAttribute('aria-label', text + ' ' + person.name + what);
  button.addEventListener('click', onClick);
  return button;
}

// The lake outside the phone listens for this and sends a light across.
// An Android phone also answers with a light tap, as the app does.
function tell(fresh) {
  document.dispatchEvent(new CustomEvent('ameliorate:checkin', {
    detail: { count: historyIds.length, total: people.length, fresh },
  }));
  if (fresh && !calm.matches && navigator.vibrate) navigator.vibrate(nextDue() < 0 ? [12, 80, 18] : 10);
}

function showToday(id) {
  selected = id;
  const person = people[id];
  const others = flowers.filter((button, i) => i !== id && due(i));
  flowers.forEach((button, i) => {
    button.hidden = !due(i) && !button.classList.contains('leaving');
    button.classList.toggle('right', others[1] === button || (others.length === 1 && others[0] === button));
    button.setAttribute('aria-pressed', String(i === id));
  });
  $('complete').toggleAttribute('hidden', !!person);
  const reached = historyIds.length, saved = plans.size;
  $('name').textContent = person?.name ?? (saved ? 'Done for today' : 'All set');
  $('context').querySelector('span').textContent = person ? person.circle + ' · ' + person.gap : 'That’s it for today.';
  $('context').querySelector('i').className = 'dot ' + (person?.circle === 'Family' ? 'honey' : 'coral');
  $('context').querySelector('i').hidden = !person;
  $('memory').textContent = person?.note ?? (saved
    ? reached + ' reached, ' + saved + ' saved for another day.'
    : 'You reached everyone this week. In the app, these are your own people.');
  $('start-label').hidden = $('opener').hidden = reach.hidden = log.hidden = later.hidden = !person;
  // Once everyone is reached, the card offers the real thing, and starting over sits under it.
  if (!person && next.hidden) nextReady = performance.now() + 600;
  next.hidden = again.hidden = !!person;
  if (person) {
    $('opener').textContent = edits.get(id + ' specific') ?? person.drafts.specific;
    log.setAttribute('aria-label', 'Log check-in with ' + person.name);
    reach.setAttribute('aria-label', 'Reach out to ' + person.name);
    later.setAttribute('aria-label', 'Pick another day for ' + person.name);
  }
  // The phone keeps its size once everyone is done, so the page below never jumps.
  keepHeight();
  // Let the card's words ease in again when the person changes.
  const card = today.querySelector('.person');
  card.classList.remove('swap');
  if (!calm.matches) requestAnimationFrame(() => card.classList.add('swap'));
}

function undo(id) {
  historyIds.splice(historyIds.indexOf(id), 1);
  showToday(id);
  showView('today');
  feedback.textContent = 'Undid check-in with ' + people[id].name + '.';
  log.focus({ preventScroll: true });
  tell(false);
}

function unplan(id) {
  plans.delete(id);
  showToday(id);
  showView('today');
  feedback.textContent = people[id].name + ' is back on today’s list.';
  later.focus({ preventScroll: true });
}

// A small copy of someone's flower, for lists and sheets.
function portrait(id) {
  const flower = flowers[id].cloneNode(true);
  const small = document.createElement('div');
  small.className = flower.className.replace('right', '').replace('leaving', '');
  small.setAttribute('aria-hidden', 'true');
  small.append(...flower.childNodes);
  return small;
}

function showList(view) {
  const reflect = view === 'reflect';
  const ids = reflect ? historyIds : people.map((_, i) => i);
  list.replaceChildren();
  if (reflect) {
    const heading = document.createElement('h3');
    heading.textContent = 'This week';
    const count = document.createElement('p');
    const n = historyIds.length;
    count.textContent = n
      ? n + (n === 1 ? ' check-in with 1 person' : ' check-ins with ' + n + ' people')
      : 'Log a check-in on Today to see it here.';
    list.append(heading, count);
  }
  for (const id of ids) {
    const person = people[id];
    const done = historyIds.includes(id);
    const saved = plans.get(id);
    const row = document.createElement('div');
    row.className = 'row';
    const copy = document.createElement('p');
    const name = document.createElement('strong');
    name.textContent = person.name;
    copy.append(name, reflect ? 'Checked in today · ' + person.note
      : done ? 'Checked in today'
      : saved ? 'Planned for ' + saved.day + (saved.note ? ' · ' + saved.note : '')
      : person.circle + ' · ' + person.pace);
    const button = done ? action('Undo', person, () => undo(id))
      : saved ? action('Undo', person, () => unplan(id), '’s plan')
      : action('Open', person, () => {
        showToday(id);
        showView('today');
        log.focus({ preventScroll: true });
      }, ' on Today');
    row.append(portrait(id), copy, button);
    list.append(row);
  }
}

function showView(view) {
  const count = historyIds.length;
  $('goal').textContent = count + ' of ' + people.length + ' people this week';
  const progress = $('progress');
  progress.style.transform = 'scaleX(' + count / people.length + ')';
  progress.classList.toggle('met', count === people.length);
  for (const tab of tabs) {
    if (tab.dataset.view === view) {
      tab.setAttribute('aria-current', 'page');
      $('screen-title').textContent = tab.textContent;
    } else {
      tab.removeAttribute('aria-current');
    }
  }
  feedback.replaceChildren();
  if (view === 'today' && count === 0 && !plans.size) feedback.textContent = 'Tap a flower to choose someone.';
  draft.hidden = plan.hidden = true;
  message.value = '';
  today.toggleAttribute('inert', view !== 'today');
  list.hidden = view === 'today';
  if (!list.hidden) showList(view);
}

function openSheet(sheet) {
  today.setAttribute('inert', '');
  feedback.replaceChildren();
  const who = sheet.querySelector('.who');
  who.querySelector('.charm')?.remove();
  who.prepend(portrait(selected));
  sheet.hidden = false;
}

// Reach out: a first line in four tones. Edits last until reload and go nowhere.
function showTone(next) {
  tone = next;
  tones.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tone === tone)));
  message.value = edits.get(selected + ' ' + tone) ?? people[selected].drafts[tone];
}
reach.addEventListener('click', () => {
  openSheet(draft);
  $('recipient').textContent = 'Reach out to ' + people[selected].name;
  showTone('specific');
  message.focus();
});
tones.forEach(button => button.addEventListener('click', () => showTone(button.dataset.tone)));
message.addEventListener('input', () => edits.set(selected + ' ' + tone, message.value));
function closeSheet(focus) {
  showToday(selected);
  showView('today');
  focus.focus({ preventScroll: true });
}
$('back').addEventListener('click', () => closeSheet(reach));
draft.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeSheet(reach);
});

// Another day: move someone without counting it as a miss.
later.addEventListener('click', () => {
  openSheet(plan);
  $('plan-title').textContent = 'A day for ' + people[selected].name;
  $('plan-note').value = '';
  days.replaceChildren(...[1, 3, 6].map((n, i) => {
    const date = ahead(n);
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'plan-day';
    radio.value = n === 1 ? 'tomorrow' : weekday.format(date);
    radio.checked = i === 0;
    const when = document.createElement('span');
    when.textContent = short.format(date);
    label.append(radio, n === 1 ? 'Tomorrow' : weekday.format(date), when);
    return label;
  }));
  days.querySelector('input').focus();
});
$('plan-save').addEventListener('click', () => {
  const id = selected;
  const day = days.querySelector('input:checked').value;
  plans.set(id, { day, note: $('plan-note').value.trim() });
  showToday(nextDue());
  showView('today');
  feedback.append(people[id].name + ' is saved for ' + day + '.', action('Undo', people[id], () => unplan(id), '’s plan'));
  (nextDue() < 0 ? next : later).focus({ preventScroll: true });
});
$('plan-cancel').addEventListener('click', () => closeSheet(later));
plan.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeSheet(later);
});

flowers.forEach((button, id) => {
  button.addEventListener('click', () => {
    showToday(id);
    if (!historyIds.length && !plans.size) feedback.textContent = 'Tap a flower to choose someone.';
  });
});
tabs.forEach(tab => tab.addEventListener('click', () => showView(tab.dataset.view)));
// The link arrives where “Log check-in” was just pressed, so a quick second tap
// meant for the list doesn’t leave the page.
next.addEventListener('click', event => {
  if (performance.now() < nextReady) event.preventDefault();
});
again.addEventListener('click', () => {
  historyIds.length = 0;
  plans.clear();
  edits.clear();
  showToday(0);
  showView('today');
  feedback.textContent = 'Preview restarted.';
  tell(false);
  log.focus({ preventScroll: true });
});
log.addEventListener('click', () => {
  const id = selected;
  historyIds.unshift(id);
  if (!calm.matches) {
    // The flower opens wide and fades as its person leaves today's list.
    flowers[id].classList.add('leaving');
    setTimeout(() => {
      flowers[id].classList.remove('leaving');
      flowers[id].hidden = !due(id);
    }, 560);
  }
  showToday(nextDue());
  showView('today');
  feedback.append(people[id].name + ' checked in.', action('Undo', people[id], () => undo(id)));
  tell(true);
  // The button just pressed is gone after the last person, so focus moves to what replaced it.
  if (nextDue() < 0) next.focus({ preventScroll: true });
});

showToday(0);
showView('today');
for (const button of [...tabs, ...flowers, log, reach, later]) button.disabled = false;
// The phone is first measured in the first frame, after the page has been laid out once.
// Asking for the window's width or the fonts any sooner makes the browser lay it out twice.
requestAnimationFrame(() => {
  measured = true;
  lastWidth = window.innerWidth;
  document.fonts?.ready.then(() => keepHeight(true));
  keepHeight();
});

// Who do you miss? The same hash the app uses, so a name grows the same flower here,
// and the first line is the one the app offers for a new person.
const kinds = ['bloom', 'daisy', 'bloom', 'blossom'];
function flowerFor(name) {
  const key = name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!key) return 'bloom';
  let hash = 0x811c9dd4;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return kinds[(hash ^ (hash >>> 16)) & 3];
}
// What the app would call them: “Sana” for “Sana Khan”, but “Dr Patel” and “Aunt Mary”.
const withSurname = ['dr', 'mr', 'mrs', 'ms', 'miss', 'mx', 'prof', 'professor', 'rev'];
const withName = ['aunt', 'auntie', 'aunty', 'uncle', 'grandma', 'grandpa', 'coach', 'sir'];
function firstName(name) {
  const words = name.split(' ').map(word => word.replace(/[,;:]+$/, ''));
  const title = words[0].toLowerCase().replace(/\.$/, '');
  if (words[1] && withName.includes(title)) return words[0] + ' ' + words[1];
  if (words[1] && withSurname.includes(title)) return words[0] + ' ' + words[words.length - 1];
  return words[0];
}
const grow = $('grow');
if (grow) {
  const field = $('grow-name'), portrait = grow.querySelector('.charm'), note = $('grow-note');
  const line = $('grow-line');
  let turn = 0, sent = '', pause = 0;
  grow.hidden = false;
  grow.addEventListener('submit', event => event.preventDefault());
  field.addEventListener('input', () => {
    const name = field.value.trim().replace(/\s+/g, ' ');
    const words = name.split(' ');
    const kind = flowerFor(name);
    portrait.querySelector('span').textContent =
      (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
    if (!portrait.classList.contains(kind)) {
      portrait.classList.remove(...kinds);
      portrait.classList.add(kind);
    }
    portrait.querySelector('i').style.rotate = (turn += 24) + 'deg';
    // Two sentences on two lines, so neither breaks in the middle.
    note.replaceChildren(...(name ? [name + ' would get a ' + kind + '.', document.createElement('br')] : []),
      'Nothing you type leaves this page.');
    // The app's own first hello for someone new, in its words.
    line.hidden = !name;
    line.querySelector('q').textContent = name
      ? 'Hey ' + firstName(name) + ', you crossed my mind today. Just sending a little hello.'
      : '';
    // Once the name settles, the lake behind sends a light to the far cabin.
    clearTimeout(pause);
    pause = setTimeout(() => {
      document.dispatchEvent(new CustomEvent('ameliorate:missed', {
        detail: { count: name ? 1 : 0, total: 1, fresh: !!name && name !== sent },
      }));
      sent = name;
    }, name ? 700 : 0);
  });
}
