// Remember only a deliberate change, and only while this tab is open.
const root = document.documentElement;
const themeButton = document.querySelector('.theme');
const preference = window.matchMedia('(prefers-color-scheme: dark)');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
let choice;
try {
  choice = sessionStorage.getItem('ameliorate-scheme');
} catch { /* The toggle works without storage, too. */ }
root.classList.add('js');

function applyTheme() {
  const dark = choice ? choice === 'dark' : preference.matches;
  root.dataset.scheme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.content = dark ? '#130F14' : '#FAF4EC';
  });
  // Pictures follow the chosen theme, not only the system one.
  document.querySelectorAll('source[data-night]').forEach(source => {
    source.media = dark ? 'all' : 'not all';
  });
}

// Fetch the other time of day before showing it, so the lake never arrives in pieces.
const home = new URL('.', document.currentScript.src);
function paintings(time) {
  if (!document.querySelector('.lake')) return Promise.resolve();
  const size = window.matchMedia('(max-width: 700px)').matches ? '-s' : '';
  const loads = ['sky', 'ridge', 'island', 'shore-l', 'shore-r', 'meadow'].map(layer => {
    const image = new Image();
    image.src = new URL('art/' + time + '-' + layer + size + '.webp', home);
    return image.decode().catch(() => {});
  });
  return Promise.race([Promise.all(loads), new Promise(done => setTimeout(done, 1800))]);
}

applyTheme();
themeButton.hidden = false;
preference.addEventListener('change', applyTheme);
themeButton.addEventListener('click', async () => {
  const dark = root.dataset.scheme !== 'dark';
  choice = dark ? 'dark' : 'light';
  try { sessionStorage.setItem('ameliorate-scheme', choice); } catch {}
  await paintings(dark ? 'dusk' : 'dawn');
  if (!document.startViewTransition || still.matches) return applyTheme();
  // Night comes down from the top of the sky. Morning comes up from the water.
  root.classList.add(dark ? 'nightfall' : 'daybreak');
  document.startViewTransition(applyTheme).finished.finally(() => {
    root.classList.remove('nightfall', 'daybreak');
  });
});

// Which phone. Each page's head has already set data-phone, so the right side is showing
// before this runs. Here the choosers work, and a choice lasts while the tab is open.
const choosers = document.querySelectorAll('.phones button');
function showPhone(phone) {
  if (phone) root.dataset.phone = phone;
  const shown = root.dataset.phone === 'iphone' ? 'iphone' : 'android';
  choosers.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pick === shown)));
}
showPhone();
choosers.forEach(button => button.addEventListener('click', () => {
  try { sessionStorage.setItem('ameliorate-phone', button.dataset.pick); } catch {}
  // A link that opened one side shouldn't bring it back on reload after the other was chosen.
  if (/^#(iphone|android)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  root.classList.add('picked');
  showPhone(button.dataset.pick);
}));
// A link on the page to #iphone or #android turns to that side, then goes to it.
window.addEventListener('hashchange', () => {
  const side = /^#(iphone|android)$/.test(location.hash) && document.getElementById(location.hash.slice(1));
  if (!side) return;
  root.classList.add('picked');
  showPhone(side.id);
  side.scrollIntoView();
});

// Asking is a message across the water: a button that opens a request sends a light
// from the near cabin to the far one, and its window stays lit.
document.querySelectorAll('a.btn[href^="mailto:"]').forEach(ask => ask.addEventListener('click', () => {
  for (const lake of ['checkin', 'missed']) {
    document.dispatchEvent(new CustomEvent('ameliorate:' + lake, { detail: { count: 1, total: 1, fresh: true } }));
  }
}));

// On the lake, the sun or moon is a second switch for people using a pointer.
document.querySelector('.dusk-switch')?.addEventListener('click', () => themeButton.click());

// The header gains a surface once the page moves under it.
let wasScrolled;
function noteScroll() {
  const scrolled = window.scrollY > 16;
  if (scrolled !== wasScrolled) root.classList.toggle('scrolled', wasScrolled = scrolled);
}
window.addEventListener('scroll', noteScroll, { passive: true });
// The first look waits for the first frame. Asking where the page sits any sooner
// makes the browser lay the whole page out, then again after the scripts' changes.
requestAnimationFrame(noteScroll);

// The header turns to evening as the sunset's hills pass under it.
const seam = document.querySelector('.sunset');
const header = document.querySelector('.nav');
if (seam) {
  const dusk = () => {
    const box = seam.getBoundingClientRect();
    header.classList.toggle('evening', box.bottom - box.height * 0.45 < header.offsetHeight * 0.6);
  };
  window.addEventListener('scroll', dusk, { passive: true });
  requestAnimationFrame(() => {
    window.addEventListener('resize', dusk);
    dusk();
  });
}

// A look inside: on a wide screen the four screens become one large phone and its
// four moments. It turns by itself until someone points at a moment or picks one.
const inside = document.querySelector('.inside');
const wide = window.matchMedia('(min-width: 901px)');
if (inside) {
  const moments = [...inside.querySelectorAll('.shelf li')];
  const titles = moments.map(moment => moment.querySelector('h3'));
  const names = titles.map(title => title.textContent);
  let picks = [];
  moments.forEach((moment, i) => {
    const caption = moment.querySelector('figcaption');
    caption.addEventListener('pointerenter', () => wide.matches && show(i, true));
    caption.addEventListener('click', () => wide.matches && show(i, true));
  });
  // The titles are only buttons while there is something for them to switch.
  function label() {
    picks = titles.map((title, i) => {
      if (!wide.matches) return void (title.textContent = names[i]);
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'pick';
      pick.textContent = names[i];
      pick.addEventListener('click', () => show(i, true));
      pick.addEventListener('focus', () => show(i, true));
      title.replaceChildren(pick);
      return pick;
    });
  }
  let current = -1, timer = 0, inView = false;
  function show(i, byHand) {
    if (byHand) hold();
    if (i === current) return;
    current = i;
    moments.forEach((moment, n) => moment.classList.toggle('on', n === i));
    picks.forEach((pick, n) => pick?.setAttribute('aria-pressed', String(n === i)));
  }
  function hold() {
    clearInterval(timer);
    timer = 0;
    inside.classList.remove('auto');
  }
  function turn() {
    const should = wide.matches && inView && !still.matches && !document.hidden && inside.classList.contains('auto');
    if (should && !timer) timer = setInterval(() => show((current + 1) % moments.length), 5200);
    if (!should && timer) { clearInterval(timer); timer = 0; }
  }
  function arrange() {
    inside.classList.toggle('focus', wide.matches);
    if (!wide.matches) hold();
    label();
    current = -1;
    show(0);
    turn();
  }
  inside.classList.add('auto');
  wide.addEventListener('change', arrange);
  document.addEventListener('visibilitychange', turn);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    turn();
  }, { threshold: 0.35 }).observe(inside);
  arrange();
}

// A row of screens only needs keyboard focus while it scrolls sideways.
function tendShelves() {
  for (const shelf of document.querySelectorAll('.shelf')) {
    if (wide.matches) shelf.removeAttribute('tabindex');
    else shelf.tabIndex = 0;
    shelf.setAttribute('aria-label', wide.matches ? 'App screens' : 'App screens. Scroll sideways for more.');
  }
}
wide.addEventListener('change', tendShelves);
tendShelves();

// Sections ease in the first time they are seen.
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !still.matches) {
  const seen = new IntersectionObserver(entries => {
    let n = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.style.setProperty('--n', n++);
      entry.target.classList.add('seen');
      seen.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach(el => seen.observe(el));
} else {
  reveals.forEach(el => el.classList.add('seen'));
}

// The mist and the fireflies among the pines only move while they are on screen.
if ('IntersectionObserver' in window) {
  const awake = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('awake', entry.isIntersecting);
  });
  document.querySelectorAll('.pines').forEach(el => awake.observe(el));
}

// Always copy the public invitation. A personal email draft, hash or query
// in the address bar should never accompany a forwarded test page.
const copyTest = document.getElementById('copy-test');
if (copyTest) {
  const status = document.getElementById('copy-status');
  const manual = document.getElementById('test-link');
  const address = document.querySelector('link[rel="canonical"]').href;
  copyTest.hidden = false;
  copyTest.addEventListener('click', async () => {
    manual.hidden = true;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = 'Link copied. Send it to them.';
    } catch {
      manual.value = address;
      manual.hidden = false;
      status.textContent = 'Copy the selected link below.';
      manual.focus();
      manual.select();
    }
  });
}
