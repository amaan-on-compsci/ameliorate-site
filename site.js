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

// On the lake, the sun or moon is a second switch for people using a pointer.
document.querySelector('.dusk-switch')?.addEventListener('click', () => themeButton.click());

// The header gains a surface once the page moves under it.
let wasScrolled;
function noteScroll() {
  const scrolled = window.scrollY > 16;
  if (scrolled !== wasScrolled) root.classList.toggle('scrolled', wasScrolled = scrolled);
}
window.addEventListener('scroll', noteScroll, { passive: true });
noteScroll();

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
      status.textContent = 'Test page link copied.';
    } catch {
      manual.value = address;
      manual.hidden = false;
      status.textContent = 'Copy the selected link below.';
      manual.focus();
      manual.select();
    }
  });
}
