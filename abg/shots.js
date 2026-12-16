// Opens a demo screenshot large. Used by the screen-name buttons, the plain-page images,
// and clicks on the floating screens in the 3D scene (scene.js calls window.ABGOpenShot).
(() => {
  const SRC = ['img/alert.jpg', 'img/investigation.jpg', 'img/log.jpg'];
  const box = document.querySelector('.lightbox');
  const img = box.querySelector('img');
  const cap = box.querySelector('figcaption');
  const close = box.querySelector('.lb-close');
  const names = [...document.querySelectorAll('.shot-links button')];
  const alts = [...document.querySelectorAll('.static-shots img')];
  let opener = null;

  const open = (i) => {
    opener = document.activeElement;
    img.src = SRC[i];
    img.alt = alts[i].alt;
    cap.textContent = alts[i].alt;
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    close.focus();
  };
  const shut = () => {
    box.hidden = true;
    document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  };

  window.ABGOpenShot = open;
  names.forEach((b) => b.addEventListener('click', () => open(+b.dataset.shot)));
  alts.forEach((im) => im.addEventListener('click', () => open(+im.dataset.shot)));
  close.addEventListener('click', shut);
  box.addEventListener('click', (e) => { if (e.target === box) shut(); });
  addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') shut();
    if (e.key === 'Tab') { e.preventDefault(); close.focus(); } // the close button is the only control inside
  });
})();
