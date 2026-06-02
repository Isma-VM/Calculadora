/* ============================================================
   app.js  —  Calculadora con Historial  (ES5)
   ============================================================ */

/* ──────────────────────────────────────────
   Estado de la calculadora
────────────────────────────────────────── */
var state = {
  current:     '0',
  previous:    '',
  operator:    null,
  freshResult: false
};

var STORAGE_KEY = 'calc_history_v1';

/* ──────────────────────────────────────────
   Actualizar pantalla
────────────────────────────────────────── */
function updateDisplay() {
  var r = document.getElementById('result');
  var e = document.getElementById('expr');

  r.classList.remove('error');
  r.textContent = state.current;

  if (state.operator && state.previous !== '') {
    e.textContent = state.previous + ' ' + opSymbol(state.operator);
  } else {
    e.textContent = '\u00a0';  /* espacio de no quiebre */
  }
}

/* Devuelve el símbolo visual del operador */
function opSymbol(op) {
  return op === '*' ? '×' : op === '/' ? '÷' : op;
}

/* ──────────────────────────────────────────
   Acciones del teclado en pantalla
────────────────────────────────────────── */

/* Agrega un dígito */
function appendNum(n) {
  if (state.freshResult) {
    state.current    = n;
    state.freshResult = false;
  } else {
    state.current = state.current === '0' ? n : state.current + n;
  }
  /* Límite de 14 caracteres */
  if (state.current.length > 14) {
    state.current = state.current.slice(0, 14);
  }
  updateDisplay();
}

/* Agrega el punto decimal */
function appendDot() {
  if (state.freshResult) {
    state.current    = '0.';
    state.freshResult = false;
    updateDisplay();
    return;
  }
  if (state.current.indexOf('.') === -1) {
    state.current += '.';
  }
  updateDisplay();
}

/* Establece el operador */
function setOp(op) {
  /* Si ya hay operador pendiente y no se acaba de calcular, ejecutar primero */
  if (state.operator && !state.freshResult) {
    calculate(true);
  }
  state.previous    = state.current;
  state.operator    = op;
  state.freshResult = true;
  updateDisplay();
}

/* Ejecuta el cálculo */
function calculate(chained) {
  if (!state.operator || state.previous === '') return;

  var a       = parseFloat(state.previous);
  var b       = parseFloat(state.current);
  var result;
  var exprStr = state.previous + ' ' + opSymbol(state.operator) + ' ' + state.current;

  if      (state.operator === '+') { result = a + b; }
  else if (state.operator === '-') { result = a - b; }
  else if (state.operator === '*') { result = a * b; }
  else if (state.operator === '/') {
    if (b === 0) {
      /* División por cero */
      state.current = 'Error';
      document.getElementById('result').classList.add('error');
      document.getElementById('expr').textContent = exprStr + ' =';
      state.operator    = null;
      state.previous    = '';
      state.freshResult = true;
      return;
    }
    result = a / b;
  }

  /* Redondear para evitar errores de punto flotante */
  result = parseFloat(result.toPrecision(12));

  /* Solo guardar en historial si no es parte de un cálculo encadenado */
  if (!chained) {
    addToHistory(exprStr, result);
  }

  state.current     = String(result);
  state.previous    = '';
  state.operator    = null;
  state.freshResult = true;
  updateDisplay();
}

/* Limpia toda la pantalla */
function clearAll() {
  state.current     = '0';
  state.previous    = '';
  state.operator    = null;
  state.freshResult = false;
  updateDisplay();
}

/* Cambia el signo del número actual */
function toggleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.charAt(0) === '-'
    ? state.current.slice(1)
    : '-' + state.current;
  updateDisplay();
}

/* Convierte el número actual a porcentaje */
function percent() {
  var n = parseFloat(state.current);
  if (isNaN(n)) return;
  state.current = String(parseFloat((n / 100).toPrecision(12)));
  updateDisplay();
}

/* ──────────────────────────────────────────
   Soporte para teclado físico
────────────────────────────────────────── */
document.addEventListener('keydown', function (e) {
  var k = e.key;

  if (k >= '0' && k <= '9')         { appendNum(k); }
  else if (k === '.')               { appendDot(); }
  else if (k === '+')               { setOp('+'); }
  else if (k === '-')               { setOp('-'); }
  else if (k === '*')               { setOp('*'); }
  else if (k === '/') { e.preventDefault(); setOp('/'); }
  else if (k === 'Enter' || k === '=') { calculate(); }
  else if (k === 'Escape')          { clearAll(); }
  else if (k === 'Backspace') {
    if (state.current.length > 1 && state.current !== 'Error') {
      state.current = state.current.slice(0, -1);
    } else {
      state.current = '0';
    }
    updateDisplay();
  }
});

/* ──────────────────────────────────────────
   Efecto ripple en botones
────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function () {
  var buttons = document.querySelectorAll('button');

  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function (e) {
      var btn  = e.currentTarget;
      var ripple = document.createElement('span');
      ripple.className = 'ripple-el';

      var rect = btn.getBoundingClientRect();
      ripple.style.left = (e.clientX - rect.left - 30) + 'px';
      ripple.style.top  = (e.clientY - rect.top  - 30) + 'px';

      btn.appendChild(ripple);
      setTimeout(function () { ripple.parentNode && ripple.parentNode.removeChild(ripple); }, 500);
    });
  }

  /* Inicializar */
  updateDisplay();
  renderHistory();
});

/* ──────────────────────────────────────────
   Historial — localStorage
────────────────────────────────────────── */

/* Carga el historial desde localStorage */
function loadHistory() {
  var raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

/* Persiste el historial en localStorage */
function saveHistory(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

/* Agrega una nueva entrada al historial */
function addToHistory(expr, result) {
  var list  = loadHistory();
  var entry = {
    expr:   expr,
    result: result,
    time:   new Date().toLocaleString('es-DO', {
      hour:   '2-digit', minute: '2-digit', second: '2-digit',
      day:    '2-digit', month:  '2-digit', year:   'numeric'
    })
  };

  list.unshift(entry);                          /* más reciente arriba */
  if (list.length > 100) { list = list.slice(0, 100); } /* máximo 100 entradas */
  saveHistory(list);
  renderHistory();
}

/* Borra todo el historial */
function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
}

/* Renderiza el historial en el DOM */
function renderHistory() {
  var list      = loadHistory();
  var container = document.getElementById('histList');
  var empty     = document.getElementById('emptyMsg');

  /* Remover ítems previos */
  var items = container.querySelectorAll('.hist-item');
  for (var i = 0; i < items.length; i++) {
    items[i].parentNode.removeChild(items[i]);
  }

  if (list.length === 0) {
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';

  for (var j = 0; j < list.length; j++) {
    (function (entry) {
      var item = document.createElement('div');
      item.className = 'hist-item';
      item.innerHTML =
        '<div class="hist-expr">'   + escHtml(entry.expr)          + ' =</div>' +
        '<div class="hist-result">' + escHtml(String(entry.result)) + '</div>'   +
        '<div class="hist-time">'   + escHtml(entry.time)           + '</div>';

      /* Clic: cargar resultado en pantalla */
      item.addEventListener('click', function () {
        state.current     = String(entry.result);
        state.previous    = '';
        state.operator    = null;
        state.freshResult = true;
        updateDisplay();
      });

      container.appendChild(item);
    }(list[j]));
  }
}

/* Escapa caracteres HTML para evitar XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}