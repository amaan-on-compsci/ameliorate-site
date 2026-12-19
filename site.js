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
