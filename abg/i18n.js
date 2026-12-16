// Arabic / English toggle. Every translated element carries its English text in data-en;
// the Arabic stays in the page as written, so the page reads fine without this script.
(() => {
  const root = document.documentElement;
  const text = [...document.querySelectorAll('[data-en]')];
  const labels = [...document.querySelectorAll('[data-en-label]')];
  const alts = [...document.querySelectorAll('[data-en-alt]')];
  text.forEach((el) => { el.dataset.ar = el.innerHTML; });
  labels.forEach((el) => { el.dataset.arLabel = el.getAttribute('aria-label'); });
  alts.forEach((el) => { el.dataset.arAlt = el.alt; });
  const btn = document.querySelector('.lang');
  const titles = { ar: document.title, en: 'ABG · A security gateway for AI agents' };

  const set = (lang) => {
    const en = lang === 'en';
    root.lang = en ? 'en' : 'ar';
    root.dir = en ? 'ltr' : 'rtl';
    text.forEach((el) => { el.innerHTML = en ? el.dataset.en : el.dataset.ar; });
    labels.forEach((el) => el.setAttribute('aria-label', en ? el.dataset.enLabel : el.dataset.arLabel));
    alts.forEach((el) => { el.alt = en ? el.dataset.enAlt : el.dataset.arAlt; });
    document.title = titles[root.lang];
    btn.textContent = en ? 'العربية' : 'English';
    btn.lang = en ? 'ar' : 'en';
    try { localStorage.setItem('abg-lang', root.lang); } catch (e) { /* private mode */ }
  };

  btn.addEventListener('click', () => set(root.lang === 'en' ? 'ar' : 'en'));
  let start = new URLSearchParams(location.search).get('lang');
  if (!start) { try { start = localStorage.getItem('abg-lang'); } catch (e) { /* private mode */ } }
  if (start === 'en') set('en');
})();
