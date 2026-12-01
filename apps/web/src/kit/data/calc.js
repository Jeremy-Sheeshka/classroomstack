// The Calculator's arithmetic: + − × ÷, brackets, decimals, a minus sign in front, and percent, worked
// out without eval. Results are rounded to 10 significant digits, so 0.1 + 0.2 shows 0.3.

const OPS = { '+': [1, (a, b) => a + b], '−': [1, (a, b) => a - b], '×': [2, (a, b) => a * b], '÷': [2, (a, b) => a / b] };

/** Tokens of an expression: numbers, operators, brackets and %. Throws on anything else. */
export function tokens(expr) {
  const out = [];
  const src = expr.replace(/\s+/g, '').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/,/g, '.');
  for (let i = 0; i < src.length;) {
    const m = /^\d*\.?\d+|^\d+\.?/.exec(src.slice(i));
    if (m) { out.push(Number(m[0])); i += m[0].length; continue; }
    const c = src[i];
    if ('+−×÷()%'.includes(c)) { out.push(c); i++; continue; }
    throw new Error('bad');
  }
  return out;
}

/** The value of an expression, or null if it can't be worked out (unfinished, or ÷ 0). */
export function evaluate(expr) {
  let ts;
  try { ts = tokens(expr); } catch { return null; }
  if (!ts.length) return null;
  let pos = 0;
  const peek = () => ts[pos];
  // primary: a number (with %), a bracket, or a minus sign in front of one
  function primary() {
    const t = ts[pos++];
    let v;
    if (t === '−') v = -primary();
    else if (t === '+') v = primary();
    else if (t === '(') { v = expression(0); if (ts[pos++] !== ')') throw new Error('bracket'); }
    else if (typeof t === 'number') v = t;
    else throw new Error('expected a number');
    while (peek() === '%') { pos++; v /= 100; }
    return v;
  }
  function expression(min) {
    let left = primary();
    for (;;) {
      const op = peek();
      if (!(op in OPS) || OPS[op][0] < min) return left;
      pos++;
      const right = expression(OPS[op][0] + 1);
      left = OPS[op][1](left, right);
    }
  }
  try {
    const v = expression(0);
    if (pos !== ts.length || !Number.isFinite(v)) return null;
    return Number.parseFloat(v.toPrecision(10));
  } catch { return null; }
}
