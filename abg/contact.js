// "Try ABG with us" form. It is ready to send each request to a Google Sheet through a
// Google Apps Script web app: deploy the script, then paste its /exec URL into ENDPOINT.
// Until then the form checks the fields and tells the visitor it isn't open yet.
(() => {
  const ENDPOINT = '';

  const form = document.querySelector('.ask');
  const status = form.querySelector('.status');
  const btn = form.querySelector('button[type=submit]');
  const msg = {
    missing: { ar: 'أكمل الحقول المطلوبة من فضلك.', en: 'Please fill in the required fields.' },
    sending: { ar: 'جارٍ الإرسال…', en: 'Sending…' },
    done: { ar: 'وصلنا طلبك، شكرًا لك. سنتواصل معك قريبًا.', en: 'Thank you, we have your request. We will be in touch soon.' },
    failed: { ar: 'تعذّر الإرسال. حاول مرة أخرى بعد قليل.', en: "We couldn't send it. Please try again in a moment." },
    closed: { ar: 'النموذج غير مفعّل بعد. يمكنك التواصل معنا عبر لينكدإن من بطاقات الفريق.', en: "This form isn't open yet. You can reach us on LinkedIn from the team badges." },
  };
  const say = (k) => { status.textContent = msg[k][document.documentElement.lang === 'en' ? 'en' : 'ar']; };

  form.addEventListener('input', (e) => e.target.classList.remove('bad'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = [...form.querySelectorAll('[required]')];
    const bad = fields.filter((f) => !f.checkValidity());
    fields.forEach((f) => f.classList.toggle('bad', bad.includes(f)));
    if (bad.length) { say('missing'); bad[0].focus(); return; }
    if (form.website.value) { say('done'); form.reset(); return; } // a bot filled the hidden field
    if (!ENDPOINT) { say('closed'); return; }

    const data = new URLSearchParams(new FormData(form));
    data.delete('website');
    data.append('lang', document.documentElement.lang);
    data.append('sent_at', new Date().toISOString());
    btn.disabled = true;
    say('sending');
    try {
      // Apps Script doesn't send CORS headers, so the reply can't be read; a network error still throws.
      await fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: data });
      say('done');
      form.reset();
    } catch (err) {
      say('failed');
    } finally {
      btn.disabled = false;
    }
  });
})();
