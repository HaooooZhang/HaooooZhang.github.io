(() => {
  const refs = document.querySelectorAll('.post-content [data-footnote-ref]');
  if (!refs.length) return;

  const preview = document.createElement('div');
  preview.className = 'footnote-preview';
  preview.hidden = true;
  preview.setAttribute('aria-hidden', 'true');
  document.body.appendChild(preview);

  function show(ref) {
    const id = decodeURIComponent(ref.hash.slice(1));
    const note = document.getElementById(id);
    if (!note) return;
    const copy = note.cloneNode(true);
    copy.querySelectorAll('[data-footnote-backref]').forEach(link => link.remove());
    preview.replaceChildren(...copy.childNodes);
    preview.hidden = false;
    const anchor = ref.getBoundingClientRect();
    const box = preview.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchor.left, window.innerWidth - box.width - 12));
    const top = anchor.top >= box.height + 12 ? anchor.top - box.height - 8 : anchor.bottom + 8;
    preview.style.left = `${left}px`;
    preview.style.top = `${Math.max(8, Math.min(top, window.innerHeight - box.height - 8))}px`;
  }
  function hide() { preview.hidden = true; }
  refs.forEach(ref => {
    ref.addEventListener('mouseenter', () => show(ref));
    ref.addEventListener('mouseleave', hide);
    ref.addEventListener('focus', () => show(ref));
    ref.addEventListener('blur', hide);
    ref.addEventListener('click', hide);
    ref.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
})();
