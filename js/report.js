// The progress sheet: what you can name, sing and tune, what gets mixed up, and the file to keep it in.
import { $, esc, toast, confirmTap, closeSheet } from './ui.js';
import { itemFromId } from './sets.js';
import { exportAll, importAll } from './progress.js';

const bar = (p, title) => `<span class="mini" title="${title}"><i style="width:${Math.round(p * 100)}%"></i></span>`;

export function startReport({ progress, scope, openPractice, beforeReload }) {
  let all = false;
  function render() {
    const n = progress.today(), d = progress.streak(), due = scope.dueRatios().length;
    $('r-today').textContent = n; $('r-streak').textContent = d; $('r-days').textContent = d === 1 ? 'day in a row' : 'days in a row'; $('r-due').textContent = due;
    $('r-review').disabled = !due || scope.coveredRatios().length < 2; $('r-review').textContent = due ? `Review ${due} now` : 'Nothing due for review';
    const rows = Object.entries(progress.data.items).filter(([, r]) => r.n || r.sing || r.tune).map(([id, r]) => { try { return { id, r, i: itemFromId(id), a: progress.recent(id, 8) }; } catch { return null; } }).filter(Boolean)
      .sort((x, y) => (x.a ?? 2) - (y.a ?? 2) || x.i.cents - y.i.cents);
    $('r-table').innerHTML = rows.length ? `<thead><tr><th>Interval</th><th>Name</th><th>Sing</th><th>Tune</th></tr></thead><tbody>${(all ? rows : rows.slice(0, 12)).map(({ r, i, a }) => `<tr><th scope="row"><b>${esc(i.label)}</b><small>${esc(i.name)}</small></th>
      <td>${a == null ? '–' : `${bar(a, `${r.ok} of ${r.n} right in all`)}${Math.round(a * 100)}%`}</td><td>${r.sing?.n ? `±${(r.sing.err / r.sing.n).toFixed(1)}¢` : '–'}</td><td>${r.tune?.n ? `±${(r.tune.err / r.tune.n).toFixed(1)}¢` : '–'}</td></tr>`).join('')}</tbody>` : '<tbody><tr><td class="none">Your intervals appear here after the first round, weakest first.</td></tr></tbody>';
    $('r-more').hidden = rows.length <= 12; $('r-more').textContent = all ? 'Show fewer' : `Show all ${rows.length}`;
    const pairs = progress.pairs(), name = id => { try { return itemFromId(id).label; } catch { return id; } };
    $('r-pairs').innerHTML = pairs.length ? pairs.slice(0, 12).map(([k, c]) => { const [a, b] = k.split('|'); return `<div class="crow"><span class="m">${esc(name(a))} · ${esc(name(b))}</span><small>${c}×</small><button type="button" data-p="${esc(k)}">Duel</button></div>`; }).join('') : '<p class="none">No mix-ups yet.</p>';
  }
  $('reportSheet').addEventListener('sheet-open', render);
  $('r-more').addEventListener('click', () => { all = !all; render(); });
  $('r-review').addEventListener('click', () => { closeSheet(); scope.review(); openPractice(); });
  $('r-pairs').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.p; if (!k) return; closeSheet(); scope.visit({ kind: 'list', name: 'pair', title: k.split('|').map(id => itemFromId(id).label).join(' or '), ids: k.split('|') }); openPractice(); });
  $('r-save').addEventListener('click', async () => {
    const text = exportAll(), name = `XenEar progress ${new Date().toISOString().slice(0, 10)}.json`;
    const dl = await window.claude?.use?.('downloads').catch(() => null);   // inside a Claude artifact, plain downloads are blocked
    if (dl) { try { await dl.save({ filename: name, data: text }); } catch { toast('Not saved', 'The download was refused.'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  $('r-file').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { importAll(await f.text()); beforeReload(); location.reload(); } catch (err) { toast('That file didn’t load', esc(err.message)); e.target.value = ''; }
  });
  $('r-reset').addEventListener('click', e => confirmTap(e.currentTarget, 'Clear practice records', 'Tap again to clear', () => { progress.reset(); render(); toast('Records cleared', 'Your place on the path is unchanged.'); }));
  return { render };
}
