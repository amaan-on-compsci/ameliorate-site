// This demo starts over on reload. It never reads or stores contacts.
const people = [
  { name: 'Maya', context: 'Friends · 8 days since you talked', note: 'Ask how the pottery class went.', draft: 'Hey Maya! How did pottery go? Did you get to try the wheel?' },
  { name: 'Sam', context: 'Family · 6 days since you talked', note: 'Find a day for a walk together.', draft: 'Hey Sam, are you free to go for a walk this weekend?' },
  { name: 'Lina', context: 'Friends · 5 days since you talked', note: 'Ask about her new puppy.', draft: 'Hey Lina! How’s the new puppy settling in?' }
];
const flowers = [...document.querySelectorAll('[data-person]')];
const tabs = [...document.querySelectorAll('[data-view]')];
const today = document.querySelector('#today');
const log = document.querySelector('#log');
const feedback = document.querySelector('#feedback');
const list = document.querySelector('#list');
const reach = document.querySelector('#reach');
const draft = document.querySelector('#draft');
const message = draft.querySelector('textarea');
const historyIds = [];
let selected = 0;

function action(text, person, onClick) {
  const button = document.createElement('button');
  button.textContent = text;
  button.setAttribute('aria-label', text + ' ' + person.name + '’s check-in');
  button.addEventListener('click', onClick);
  return button;
}

function showToday(id) {
  selected = id;
  const person = people[id];
  const others = flowers.filter((button, i) => i !== id && !historyIds.includes(i));
  flowers.forEach((button, i) => {
    button.hidden = historyIds.includes(i);
    button.classList.toggle('right', others[1] === button);
    button.setAttribute('aria-pressed', String(i === id));
  });
  document.querySelector('#complete').toggleAttribute('hidden', !!person);
  document.querySelector('#name').textContent = person?.name ?? 'All set';
  document.querySelector('#context').textContent = person?.context ?? 'That’s it for today.';
  document.querySelector('#memory').textContent = person?.note ?? 'You reached everyone this week.';
  reach.hidden = !person;
  log.querySelector('span').textContent = person ? 'Log check-in' : 'Try again';
  log.querySelector('svg').toggleAttribute('hidden', !person);
  log.setAttribute('aria-label', person ? 'Log check-in with ' + person.name : 'Try again');
  if (person) reach.setAttribute('aria-label', 'Reach out to ' + person.name);
}

function undo(id) {
  historyIds.splice(historyIds.indexOf(id), 1);
  showToday(id);
  showView('today');
  feedback.textContent = 'Undid check-in with ' + people[id].name + '.';
  log.focus({ preventScroll: true });
}

function showList(view) {
  const reflect = view === 'reflect';
  const ids = reflect ? historyIds : people.map((_, i) => i);
  list.replaceChildren();
  if (!ids.length) {
    const heading = document.createElement('h3');
    heading.textContent = 'Your week so far';
    const hint = document.createElement('p');
    hint.textContent = 'Log a check-in on Today to see it here.';
    list.append(heading, hint);
  }
  for (const id of ids) {
    const person = people[id];
    const done = historyIds.includes(id);
    const row = document.createElement('div');
    row.className = 'row';
    const copy = document.createElement('p');
    const name = document.createElement('strong');
    name.textContent = person.name;
    copy.append(name, reflect ? person.note : done ? 'Checked in today' : person.context.split(' · ')[0]);
    const button = done ? action('Undo', person, () => undo(id)) : action('Open', person, () => {
      showToday(id);
      showView('today');
      log.focus({ preventScroll: true });
    });
    row.append(copy, button);
    list.append(row);
  }
}

function showView(view) {
  const count = historyIds.length;
  document.querySelector('#goal').textContent = count + ' of ' + people.length + ' people this week';
  const progress = document.querySelector('#progress');
  progress.style.transform = 'scaleX(' + count / people.length + ')';
  progress.classList.toggle('met', count === people.length);
  for (const tab of tabs) {
    if (tab.dataset.view === view) {
      tab.setAttribute('aria-current', 'page');
      document.querySelector('#screen-title').textContent = tab.textContent;
    } else {
      tab.removeAttribute('aria-current');
    }
  }
  feedback.replaceChildren();
  if (view === 'today' && count === 0) feedback.textContent = 'Tap a flower to choose someone.';
  draft.hidden = true;
  message.value = '';
  today.toggleAttribute('inert', view !== 'today');
  list.hidden = view === 'today';
  if (!list.hidden) showList(view);
}

reach.addEventListener('click', () => {
  const person = people[selected];
  today.setAttribute('inert', '');
  feedback.replaceChildren();
  draft.hidden = false;
  document.querySelector('#recipient').textContent = 'Reach out to ' + person.name;
  message.value = person.draft;
  message.focus();
});

function closeDraft() {
  showView('today');
  reach.focus({ preventScroll: true });
}
document.querySelector('#back').addEventListener('click', closeDraft);
draft.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeDraft();
});

flowers.forEach((button, id) => {
  button.addEventListener('click', () => {
    showToday(id);
    if (!historyIds.length) feedback.textContent = 'Tap a flower to choose someone.';
  });
});
tabs.forEach(tab => tab.addEventListener('click', () => showView(tab.dataset.view)));
log.addEventListener('click', () => {
  if (historyIds.length === people.length) {
    historyIds.length = 0;
    showToday(0);
    showView('today');
    feedback.textContent = 'Preview restarted.';
    return;
  }
  const id = selected;
  historyIds.unshift(id);
  showToday(people.findIndex((_, i) => !historyIds.includes(i)));
  showView('today');
  feedback.append(people[id].name + ' checked in.', action('Undo', people[id], () => undo(id)));
});

showToday(0);
showView('today');
for (const button of [...tabs, ...flowers, log, reach]) button.disabled = false;
