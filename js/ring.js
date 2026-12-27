// The ring: one period as a circle, 1/1 at the top, every interval at its true size going clockwise.
// Shared by Practice, Sing and Tune. The middle is a fixed space for words, so nothing moves when they change.
import { esc } from './ui.js';

const NS = 'http://www.w3.org/2000/svg', R = 134, C = 160;
const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
const arc = (from, to, r) => { const [x1, y1] = at(from, r), [x2, y2] = at(to, r), big = Math.abs(to - from) > 180 ? 1 : 0; return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${big} ${to > from ? 1 : 0} ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
export const primeVar = p => p >= 3 && p <= 13 ? `var(--prime-${p})` : 'var(--ink-muted)';

export function createRing(el, { onPick } = {}) {
  el.innerHTML = `<svg viewBox="0 0 320 320" class="ringsvg" aria-hidden="true"><circle class="rline" cx="${C}" cy="${C}" r="${R}"/><g class="strobe" hidden></g><path class="rzone"/><path class="rgap"/><path class="rhold"/><g class="rdots"></g><g class="rtext"></g><line class="rhand" hidden/><circle class="rhandtip" r="6" hidden/></svg>
    <div class="rmid"><span class="eyebrow rtop"></span><b class="rbig"></b><span class="rline1"></span><span class="rline2"></span></div>`;
  const q = s => el.querySelector(s), svg = q('svg'), dots = q('.rdots'), text = q('.rtext'), hand = q('.rhand'), tip = q('.rhandtip'), strobe = q('.strobe');
  strobe.innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="${arc(i * 30, i * 30 + 15, 108)}"/>`).join('');
  let set = null, inPlay = [], marks = {};
  const deg = c => c / set.period * 360;

  function draw() {
    if (!set) return;
    const play = new Set(inPlay), placed = [[0, 0]];
    const items = [...set.items].sort((a, b) => play.has(a.id) - play.has(b.id));
    dots.innerHTML = `<circle class="rroot" cx="${C}" cy="${C - R}" r="7"/>` + items.map(i => {
      const [x, y] = at(deg(i.cents), i.period ? R + 13 : R), m = marks[i.id];
      return `<circle class="rdot${play.has(i.id) ? ' in' : ''}${m ? ` ${m}` : ''}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${m ? 9 : play.has(i.id) ? 6 : 2.4}" style="--pc:${primeVar(i.prime)}"/>`;
    }).join('');
    // names beside the marks, marked ones first, dropped where two would touch
    const rank = i => marks[i.id] ? 2 : play.has(i.id) ? 1 : 0;
    text.innerHTML = [...set.items].filter(i => rank(i) && !i.period).sort((a, b) => rank(b) - rank(a)).map(i => {
      const [x, y] = at(deg(i.cents), R - 24);
      if (placed.some(([px, py]) => Math.abs(px - x) < 34 && Math.abs(py - y) < 13)) return '';
      placed.push([x, y]);
      return `<text class="${marks[i.id] ?? ''}" x="${x.toFixed(1)}" y="${(y + 3.8).toFixed(1)}">${esc(i.label)}</text>`;
    }).join('');
  }
  if (onPick) el.addEventListener('click', e => {
    if (!set) return;
    const b = svg.getBoundingClientRect(), k = 320 / b.width, x = (e.clientX - b.left) * k - C, y = (e.clientY - b.top) * k - C;
    if (Math.abs(Math.hypot(x, y) - R) > 34) return;
    let c = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360, best = null, d = 22;
    inPlay.map(id => set.byId.get(id)).filter(Boolean).forEach(i => { const a = Math.abs(((deg(i.cents) % 360) - c + 540) % 360 - 180) * Math.PI / 180 * R / k; if (a < d) { d = a; best = i; } });
    if (best) onPick(best.id);
  });

  const api = {
    show(s, ids) { set = s; inPlay = ids; marks = {}; api.clear(); draw(); },
    play(ids) { inPlay = ids; draw(); },
    /** { id: 'right' | 'wrong' | 'lit' | 'target' } */
    mark(m) { marks = m; draw(); },
    /** Words in the middle. top and big and the lines are markup. */
    say({ top = '', big = '', line1 = '', line2 = '', tone = '' }) {
      q('.rtop').innerHTML = top; q('.rbig').innerHTML = big; q('.rline1').innerHTML = line1; q('.rline2').innerHTML = line2;
      el.dataset.tone = tone; q('.rbig').classList.toggle('long', big.replace(/<[^>]*>/g, '').length > 7);
    },
    /** The space between two sizes, in cents. */
    gap(a, b) { q('.rgap').setAttribute('d', a == null ? '' : arc(deg(a), deg(b), R)); },
    zone(c, width) { q('.rzone').setAttribute('d', c == null ? '' : arc(deg(c - width), deg(c + width), R)); },
    hold(c, part) { q('.rhold').setAttribute('d', c == null || part <= 0 ? '' : arc(deg(c) - 0.01, deg(c) - 0.01 + 359.9 * Math.min(1, part), R + 13)); },
    hand(c, ok) {
      const off = c == null; hand.toggleAttribute('hidden', off); tip.toggleAttribute('hidden', off); if (off) return;
      const [x1, y1] = at(deg(c), R - 40), [x2, y2] = at(deg(c), R);
      hand.setAttribute('x1', x1); hand.setAttribute('y1', y1); hand.setAttribute('x2', x2); hand.setAttribute('y2', y2); tip.setAttribute('cx', x2); tip.setAttribute('cy', y2);
      hand.classList.toggle('ok', !!ok); tip.classList.toggle('ok', !!ok);
    },
    strobe(angle) { strobe.toggleAttribute('hidden', angle == null); if (angle != null) strobe.setAttribute('transform', `rotate(${angle.toFixed(2)} ${C} ${C})`); },
    clear() { api.gap(null); api.zone(null); api.hold(null); api.hand(null); api.strobe(null); },
  };
  return api;
}

/** Answer tiles: even rows, each tile at least as wide as it is tall. */
export function drawTiles(el, items, { idle = false, wide = false } = {}) {
  const W = el.clientWidth || 340, small = innerWidth <= 640, min = wide ? 120 : small ? 64 : 76, gap = small ? 8 : 10;
  const per = Math.max(1, Math.floor((W + gap) / (min + gap))), rows = Math.ceil(items.length / per), base = Math.floor(items.length / rows), extra = items.length % rows;
  let k = 0, html = '';
  for (let r = 0; r < rows; r++) {
    html += '<div class="trow">';
    for (let c = 0; c < base + (r < extra ? 1 : 0); c++, k++) {
      const i = items[k];
      html += `<button type="button" class="choice${idle ? ' hearing' : ''}" data-id="${esc(i.id)}" style="--pc:${primeVar(i.prime)};--i:${k}"><span class="r">${esc(i.label)}</span><span class="c">${i.sub}</span></button>`;
    }
    html += '</div>';
  }
  el.innerHTML = html;
}
