// Shared page pieces: elements, toasts, sheets.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** title and text are markup from this app; escape anything that came from a file first. */
export function toast(title, text = '') {
  const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = `<b>${title}</b><span>${text}</span>`;
  $('toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
}

let open = null, opener = null;
const behind = on => document.querySelectorAll('.hud, main, .ctrlbar').forEach(el => el.toggleAttribute('inert', on));
export const sheetOpen = () => open;
export function openSheet(id, from = document.activeElement) {
  if (open) closeSheet(false);
  open = $(id); opener = from; open.hidden = false; $('scrim').hidden = false; behind(true);
  requestAnimationFrame(() => open?.classList.add('in'));
  open.dispatchEvent(new Event('sheet-open'));
  open.querySelector('[data-close]').focus();
}
export function closeSheet(refocus = true) {
  if (!open) return;
  const s = open; open = null; s.classList.remove('in'); $('scrim').hidden = true; behind(false);
  setTimeout(() => { if (open !== s) s.hidden = true; }, 230);
  s.dispatchEvent(new Event('sheet-close'));
  if (refocus) opener?.focus?.();
}
export function wireSheets() {
  $('scrim').addEventListener('click', () => closeSheet());
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
}

/** A two-tap button for something that can't be undone. */
export function confirmTap(b, label, armed, act) {
  if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = armed; setTimeout(() => { if (b.dataset.arm) { delete b.dataset.arm; b.textContent = label; } }, 3000); return; }
  delete b.dataset.arm; b.textContent = label; act();
}
export const markSeg = (el, val) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(val))));
