// Remember only a deliberate change, and only while this tab is open.
const root = document.documentElement;
const themeButton = document.querySelector('.theme');
const preference = window.matchMedia('(prefers-color-scheme: dark)');
let choice;
try {
  choice = sessionStorage.getItem('ameliorate-scheme');
} catch { /* The toggle works without storage, too. */ }

function applyTheme() {
  const dark = choice ? choice === 'dark' : preference.matches;
  root.dataset.scheme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.content = dark ? '#130F14' : '#FAF4EC';
  });
}

applyTheme();
themeButton.hidden = false;
preference.addEventListener('change', applyTheme);
themeButton.addEventListener('click', () => {
  choice = root.dataset.scheme === 'dark' ? 'light' : 'dark';
  try { sessionStorage.setItem('ameliorate-scheme', choice); } catch {}
  applyTheme();
});
