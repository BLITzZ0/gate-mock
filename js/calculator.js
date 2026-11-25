/* On-screen scientific calculator (like the one in the GATE exam). Draggable. */
window.GPCalc = (function () {
  let deg = true, expr = '';
  const keys = [['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['ln(', 'ln'], ['log(', 'log'],
    ['sqrt(', '√'], ['π', 'π'], ['e', 'e'], ['^', 'xʸ'], ['!', 'n!'],
    ['(', '('], [')', ')'], ['%', 'mod'], ['DEL', '⌫'], ['AC', 'AC'],
    ['7', '7'], ['8', '8'], ['9', '9'], ['/', '÷'], ['DEG', 'Deg'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['*', '×'], ['NEG', '±'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['-', '−'], ['INV', '1/x'],
    ['0', '0'], ['.', '.'], ['E10', '×10ⁿ'], ['+', '+'], ['=', '=']];
  const fact = n => { n = Math.round(n); if (n < 0 || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  function evaluate(s) {
    s = s.replace(/π/g, '(3.141592653589793)').replace(/(\d|\))e(?=[-+]?\d)/g, '$1*10**').replace(/e/g, '(2.718281828459045)')
      .replace(/sin\(/g, 'S(').replace(/cos\(/g, 'C(').replace(/tan\(/g, 'T(').replace(/ln\(/g, 'L(').replace(/log\(/g, 'G(').replace(/sqrt\(/g, 'Q(')
      .replace(/(\d+(?:\.\d+)?|\))!/g, 'F($1)').replace(/\^/g, '**');
    if (!/^[0-9+\-*/().%\sSCTLGQF]*$/.test(s)) throw 0;
    const k = deg ? Math.PI / 180 : 1;
    return new Function('S', 'C', 'T', 'L', 'G', 'Q', 'F', 'return (' + s + ')')(x => Math.sin(x * k), x => Math.cos(x * k), x => Math.tan(x * k), Math.log, Math.log10, Math.sqrt, fact);
  }
  const show = () => { const d = document.getElementById('cdisp'); if (d) d.value = expr || '0'; };
  function press(k) {
    if (k === 'AC') expr = '';
    else if (k === 'DEL') expr = expr.replace(/(sin\(|cos\(|tan\(|ln\(|log\(|sqrt\(|.)$/, '');
    else if (k === 'DEG') { deg = !deg; const b = document.querySelector('[data-ck=DEG]'); if (b) b.textContent = deg ? 'Deg' : 'Rad'; }
    else if (k === 'NEG') expr = expr.startsWith('-') ? expr.slice(1) : '-' + expr;
    else if (k === 'INV') expr = '1/(' + (expr || '1') + ')';
    else if (k === 'E10') expr += 'e';
    else if (k === '=') { try { const v = evaluate(expr); expr = isFinite(v) ? String(+v.toPrecision(12)) : 'Error'; } catch (e) { expr = 'Error'; } if (expr === 'Error') { show(); expr = ''; document.getElementById('cdisp').value = 'Error'; return; } }
    else expr += k;
    show();
  }
  function open() {
    if (document.getElementById('calc')) return;
    const d = document.createElement('div'); d.id = 'calc'; d.className = 'calc';
    d.innerHTML = `<div class="calc-head"><span>Scientific Calculator</span><button data-ck="CLOSE">×</button></div><input id="cdisp" readonly value="0"><div class="ckeys">${keys.map(([k, l]) => `<button data-ck="${k}" class="${'+-*/^'.includes(k) ? 'op' : k === '=' ? 'eq' : ''}">${l}</button>`).join('')}</div>`;
    d.addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.ck; if (!k) return; k === 'CLOSE' ? close() : press(k); });
    const head = d.firstChild; let ox, oy, drag = false;
    head.addEventListener('mousedown', e => { drag = true; ox = e.clientX - d.offsetLeft; oy = e.clientY - d.offsetTop; });
    document.addEventListener('mousemove', e => { if (drag) { d.style.left = (e.clientX - ox) + 'px'; d.style.top = (e.clientY - oy) + 'px'; d.style.right = 'auto'; } });
    document.addEventListener('mouseup', () => drag = false);
    document.body.appendChild(d); show();
  }
  const close = () => { const d = document.getElementById('calc'); if (d) d.remove(); };
  return { open, close, toggle: () => document.getElementById('calc') ? close() : open() };
})();
