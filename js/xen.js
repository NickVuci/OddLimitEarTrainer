// Interval facts for the whole app. Exact work (ratios, limits, MOS, equal steps) comes from XenCore;
// this file only names intervals and wraps XenCore for plain numbers. Pure: no DOM, storage or audio.
import * as X from 'xencore';

export { X };
export const frac = (n, d = 1) => X.parseFraction(`${n}/${d}`);
export const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
export const cents = (n, d = 1) => 1200 * Math.log2(n / d);
export const oddLimit = (n, d) => Number(X.oddLimitOfBigRational(frac(n, d)));
export const primeLimit = (n, d) => Number(X.primeLimitOfBigRational(frac(n, d)));

/** n/d moved by octaves into (1/1, 2/1], in lowest terms. */
export function octaveReduce(n, d) {
  while (n > 2 * d) d *= 2;
  while (n <= d) n *= 2;
  const g = gcd(n, d);
  return [n / g, d / g];
}

const NAMES = {
  '1/1': 'unison', '2/1': 'octave', '3/1': 'tritave', '3/2': 'perfect fifth', '4/3': 'perfect fourth', '5/4': 'major third', '6/5': 'minor third',
  '5/3': 'major sixth', '8/5': 'minor sixth', '9/8': 'major tone', '10/9': 'minor tone', '16/9': 'Pythagorean minor seventh',
  '9/5': 'just minor seventh', '15/8': 'just major seventh', '16/15': 'diatonic semitone', '7/4': 'harmonic seventh',
  '7/6': 'septimal minor third', '8/7': 'septimal tone', '9/7': 'septimal major third', '7/5': 'septimal tritone',
  '10/7': "Euler's tritone", '12/7': 'septimal major sixth', '14/9': 'septimal minor sixth', '15/14': 'septimal semitone',
  '11/8': 'undecimal superfourth', '16/11': 'undecimal subfifth', '11/9': 'undecimal neutral third',
  '18/11': 'undecimal neutral sixth', '12/11': 'undecimal neutral second', '11/6': 'undecimal neutral seventh',
  '13/8': 'tridecimal neutral sixth', '16/13': 'tridecimal neutral third',
};
const PRIME_ADJ = { 3: 'Pythagorean', 5: '5-limit', 7: 'septimal', 11: 'undecimal', 13: 'tridecimal' };
const ET = ['unison', 'minor second', 'major second', 'minor third', 'major third', 'perfect fourth', 'tritone', 'perfect fifth',
  'minor sixth', 'major sixth', 'minor seventh', 'major seventh', 'octave'];

/** The name of a just interval inside the octave: the conventional one, else prime colour + size class. */
export function ratioName(n, d) {
  const key = `${n}/${d}`;
  if (NAMES[key]) return NAMES[key];
  const p = primeLimit(n, d), c = cents(n, d);
  if (c > 1200) return '';
  return PRIME_ADJ[p] ? `${PRIME_ADJ[p]} ${ET[Math.round(c / 100)]}` : ET[Math.round(c / 100)];
}

/** Every just interval of an odd limit inside (1/1, 2/1), sorted by size. The octave is not included. */
export function oddLimitRatios(limit, prime = Infinity) {
  const found = new Map();
  for (let a = 1; a <= limit; a += 2) for (let b = 1; b <= limit; b += 2) {
    if (a === b) continue;
    const [n, d] = octaveReduce(a, b), key = `${n}/${d}`;
    if (found.has(key) || primeLimit(n, d) > prime) continue;
    found.set(key, ratio(n, d));
  }
  return [...found.values()].sort((x, y) => x.cents - y.cents);
}
export const ratio = (n, d) => ({ key: `${n}/${d}`, n, d, ratio: n / d, cents: cents(n, d), ol: oddLimit(n, d), prime: primeLimit(n, d) });

const JI15 = [ratio(1, 1), ...oddLimitRatios(15), ratio(2, 1)];
/** The 15-odd-limit ratio nearest to a size in cents, octaves kept (a tenth is near 5/2). */
export function nearestJust(c) {
  const oct = Math.floor(c / 1200), r = c - oct * 1200;
  const near = JI15.reduce((b, x) => Math.abs(x.cents - r) < Math.abs(b.cents - r) ? x : b);
  const g = gcd(near.n * 2 ** oct, near.d), n = near.n * 2 ** oct / g, d = near.d / g;
  return { key: `${n}/${d}`, n, d, prime: near.prime, dev: c - cents(n, d), name: oct === 0 || c === 1200 * oct ? ratioName(near.n, near.d) : '' };
}

/** The ratio a tempered size is heard as: near, but simple counts for more than a cent or two. Used for names and order, never shown as the nearest. */
export function heardAs(c) {
  const oct = Math.floor(c / 1200), r = c - oct * 1200, cost = x => Math.log2(x.n * x.d) + Math.abs(x.cents - r) / 6;
  const x = JI15.slice(1, -1).reduce((b, y) => cost(y) < cost(b) ? y : b), step = Math.round(c / 100);
  const plain = Math.abs(c - step * 100) < 0.01 && c <= 1200.01;
  return { cost: cost(x), prime: x.prime, name: plain ? ET[step] : oct === 0 && Math.abs(x.cents - r) < 35 ? ratioName(x.n, x.d) : '' };
}

export const signed = (x, digits = 2) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(digits)}¢`;
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** A chord above one root as whole numbers, 4:5:6, or null when the numbers stop being readable. */
export function chordRatio(ratios, max = 60) {
  let l = 1;
  for (const { d } of ratios) { l = l / gcd(l, d) * d; if (l > max) return null; }
  const out = [l, ...ratios.map(({ n, d }) => n * l / d)];
  const g = out.reduce(gcd), r = out.map(x => x / g).sort((a, b) => a - b);
  return r[r.length - 1] <= max ? r.join(':') : null;
}
