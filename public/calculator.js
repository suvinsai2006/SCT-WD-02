'use strict';

const mainLine = document.getElementById('main-line');
const exprLine = document.getElementById('expr-line');
const histList = document.getElementById('history-list');
const emptyHist = document.getElementById('empty-hist');
const memBadge = document.getElementById('mem-badge');
const histCount = document.getElementById('history-count');
const clearHistBtn = document.getElementById('clear-hist-btn');

const state = {
  current: '0',
  prev: null,
  operator: null,
  freshResult: false,
  memory: null,
  history: [],
  MAX_DIGITS: 12,
  MAX_HISTORY: 30
};

const OP_SYM = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷'
};

function formatResult(numStr) {
  const n = parseFloat(numStr);

  if (!isFinite(n) || isNaN(n)) {
    return null;
  }

  return parseFloat(n.toPrecision(12)).toString();
}

function updateDisplay(value, isError = false) {
  mainLine.textContent = value;
  mainLine.className = 'main-line';

  if (isError) {
    mainLine.classList.add('error');
    return;
  }

  const len = value.replace('-', '').length;

  if (len > 12) {
    mainLine.classList.add('xsmall');
  } else if (len > 8) {
    mainLine.classList.add('small');
  }
}

function updateExprLine(text) {
  exprLine.textContent = text || '\u00A0';
}

function refreshDisplay() {
  updateDisplay(state.current);

  if (state.operator && state.prev !== null) {
    updateExprLine(
      `${state.prev} ${OP_SYM[state.operator]}`
    );
  } else {
    updateExprLine('');
  }
}

function inputDigit(digit) {
  if (state.freshResult) {
    state.current = digit === '.' ? '0.' : digit;
    state.freshResult = false;

    updateDisplay(state.current);
    return;
  }

  if (digit === '.' && state.current.includes('.')) {
    return;
  }

  if (state.current === '0' && digit !== '.') {
    state.current = digit;
  } else {
    const digitCount =
      state.current.replace(/[-.]/g, '').length;

    if (digitCount >= state.MAX_DIGITS) {
      return;
    }

    state.current += digit;
  }

  updateDisplay(state.current);
}

function inputOperator(op) {
  if (
    state.operator !== null &&
    !state.freshResult
  ) {
    const result = evaluate();

    if (result === null) {
      return;
    }

    state.current = result;
  }

  state.prev = state.current;
  state.operator = op;
  state.freshResult = true;

  updateExprLine(
    `${state.prev} ${OP_SYM[op]}`
  );

  highlightOperator(op);
}

function evaluate() {
  if (
    state.operator === null ||
    state.prev === null
  ) {
    return state.current;
  }

  const a = parseFloat(state.prev);
  const b = parseFloat(state.current);

  let result;

  switch (state.operator) {
    case '+':
      result = a + b;
      break;

    case '-':
      result = a - b;
      break;

    case '*':
      result = a * b;
      break;

    case '/':
      if (b === 0) {
        updateDisplay(
          "Can't divide by zero",
          true
        );

        updateExprLine(
          `${state.prev} ÷ ${state.current} =`
        );

        state.current = '0';
        state.prev = null;
        state.operator = null;
        state.freshResult = true;

        clearActiveOp();

        return null;
      }

      result = a / b;
      break;

    default:
      return state.current;
  }

  const formatted = formatResult(
    result.toString()
  );

  if (formatted === null) {
    updateDisplay('Error', true);
    return null;
  }

  return formatted;
}

function pressEquals() {
  if (
    state.operator === null ||
    state.prev === null
  ) {
    return;
  }

  const exprText =
    `${state.prev} ` +
    `${OP_SYM[state.operator]} ` +
    `${state.current}`;

  const result = evaluate();

  if (result === null) {
    return;
  }

  updateExprLine(`${exprText} =`);
  updateDisplay(result);

  pushHistory(exprText, result);

  state.current = result;
  state.prev = null;
  state.operator = null;
  state.freshResult = true;

  clearActiveOp();
}

function pressSign() {
  if (state.current === '0') {
    return;
  }

  if (state.current.startsWith('-')) {
    state.current =
      state.current.slice(1);
  } else {
    state.current =
      '-' + state.current;
  }

  updateDisplay(state.current);
}

function pressPct() {
  const n = parseFloat(state.current);

  if (isNaN(n)) {
    return;
  }

  const formatted = formatResult(
    String(n / 100)
  );

  if (formatted) {
    state.current = formatted;
    updateDisplay(state.current);
  }
}

function pressBackspace() {
  if (state.freshResult) {
    pressClear();
    return;
  }

  if (
    state.current.length <= 1 ||
    state.current === '-0'
  ) {
    state.current = '0';
  } else {
    state.current =
      state.current.slice(0, -1);

    if (state.current === '-') {
      state.current = '0';
    }
  }

  updateDisplay(state.current);
}

function pressClear() {
  state.current = '0';
  state.prev = null;
  state.operator = null;
  state.freshResult = false;

  updateDisplay('0');
  updateExprLine('');

  clearActiveOp();
}
function memClear() {
  state.memory = null;
  memBadge.style.display = 'none';
}

function memRecall() {
  if (state.memory === null) return;

  state.current = state.memory.toString();

  // Prevent appending to recalled value
  state.freshResult = true;

  updateDisplay(state.current);
}

function memStore() {
  const n = parseFloat(state.current);

  if (!isNaN(n)) {
    state.memory = n;
    memBadge.style.display = '';
  }
}

function memAdd() {
  const n = parseFloat(state.current);

  if (isNaN(n)) return;

  state.memory = (state.memory || 0) + n;
  memBadge.style.display = '';
}

function memSubtract() {
  const n = parseFloat(state.current);

  if (isNaN(n)) return;

  state.memory = (state.memory || 0) - n;
  memBadge.style.display = '';
}

function pushHistory(expr, result) {
  state.history.unshift({ expr, result });

  if (state.history.length > state.MAX_HISTORY) {
    state.history.pop();
  }

  renderHistory();
}

function renderHistory() {
  histList.innerHTML = '';
  histList.appendChild(emptyHist);

  if (state.history.length === 0) {
    emptyHist.style.display = '';
    histCount.textContent = '';
    return;
  }

  emptyHist.style.display = 'none';

  histCount.textContent =
    `${state.history.length} ${
      state.history.length === 1
        ? 'entry'
        : 'entries'
    }`;

  state.history.forEach(item => {
    const el = document.createElement('div');

    el.className = 'history-item';

    el.innerHTML = `
      <div class="hi-expr">${item.expr}</div>
      <div class="hi-val">= ${item.result}</div>
    `;

    el.addEventListener('click', () => {
      state.current = item.result;
      state.freshResult = true;

      updateDisplay(state.current);
    });

    histList.appendChild(el);
  });
}

function clearHistory() {
  state.history = [];
  renderHistory();
}

function highlightOperator(op) {
  document
    .querySelectorAll('.key.op')
    .forEach(btn => {
      btn.classList.toggle(
        'active-op',
        btn.dataset.val === op
      );
    });
}

function clearActiveOp() {
  document
    .querySelectorAll('.key.op')
    .forEach(btn => {
      btn.classList.remove('active-op');
    });
}

function flashKey(btn) {
  btn.classList.remove('pressed');

  void btn.offsetWidth;

  btn.classList.add('pressed');

  btn.addEventListener(
    'animationend',
    () => btn.classList.remove('pressed'),
    { once: true }
  );
}

document
  .getElementById('keypad')
  .addEventListener('click', e => {
    const btn = e.target.closest('.key');

    if (!btn) return;

    flashKey(btn);

    const action = btn.dataset.action;
    const val = btn.dataset.val;

    switch (action) {
      case 'num':
        inputDigit(val);
        break;

      case 'dot':
        inputDigit('.');
        break;

      case 'op':
        inputOperator(val);
        break;

      case 'equals':
        pressEquals();
        break;

      case 'clear':
        pressClear();
        break;

      case 'sign':
        pressSign();
        break;

      case 'pct':
        pressPct();
        break;
    }
  });

document
  .querySelector('.mem-bar')
  .addEventListener('click', e => {
    const btn = e.target.closest('.mem-key');

    if (!btn) return;

    switch (btn.dataset.action) {
      case 'mc':
        memClear();
        break;

      case 'mr':
        memRecall();
        break;

      case 'ms':
        memStore();
        break;

      case 'mpl':
        memAdd();
        break;

      case 'mmi':
        memSubtract();
        break;
    }
  });

clearHistBtn.addEventListener(
  'click',
  clearHistory
);

document.addEventListener(
  'keydown',
  e => {
    if (
      e.target.matches(
        'input, textarea, [contenteditable="true"]'
      )
    ) {
      return;
    }

    let handled = true;

    if (e.key >= '0' && e.key <= '9') {
      inputDigit(e.key);
    }
    else if (e.key === '.') {
      inputDigit('.');
    }
    else if (e.key === '+') {
      inputOperator('+');
    }
    else if (e.key === '-') {
      inputOperator('-');
    }
    else if (e.key === '*') {
      inputOperator('*');
    }
    else if (e.key === '/') {
      e.preventDefault();
      inputOperator('/');
    }
    else if (
      e.key === 'Enter' ||
      e.key === '='
    ) {
      pressEquals();
    }
    else if (e.key === 'Backspace') {
      pressBackspace();
    }
    else if (e.key === 'Escape') {
      pressClear();
    }
    else if (e.key === '%') {
      pressPct();
    }
    else {
      handled = false;
    }

    if (handled) {
      const keyMap = {
        '0': '[data-val="0"]',
        '1': '[data-val="1"]',
        '2': '[data-val="2"]',
        '3': '[data-val="3"]',
        '4': '[data-val="4"]',
        '5': '[data-val="5"]',
        '6': '[data-val="6"]',
        '7': '[data-val="7"]',
        '8': '[data-val="8"]',
        '9': '[data-val="9"]',
        '.': '[data-action="dot"]',
        '+': '[data-val="+"]',
        '-': '[data-val="-"]',
        '*': '[data-val="*"]',
        '/': '[data-val="/"]',
        'Enter': '[data-action="equals"]',
        '=': '[data-action="equals"]',
        'Escape': '[data-action="clear"]',
        '%': '[data-action="pct"]'
      };

      const sel = keyMap[e.key];

      if (sel) {
        const btn = document.querySelector(
          `#keypad .key${sel}`
        );

        if (btn) {
          flashKey(btn);
        }
      }
    }
  }
);

const THEMES = [
  'purple',
  'teal',
  'coral',
  'dark'
];

document
  .querySelectorAll('.theme-btn')
  .forEach(btn => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;

      THEMES.forEach(t => {
        document.body.classList.remove(
          `theme-${t}`
        );
      });

      if (theme !== 'purple') {
        document.body.classList.add(
          `theme-${theme}`
        );
      }

      document
        .querySelectorAll('.theme-btn')
        .forEach(b => {
          b.classList.remove('active');
        });

      btn.classList.add('active');

      try {
        localStorage.setItem(
          'calc_theme',
          theme
        );
      } catch (_) {}
    });
  });

try {
  const saved =
    localStorage.getItem('calc_theme');

  if (
    saved &&
    THEMES.includes(saved)
  ) {
    const btn = document.querySelector(
      `.theme-btn[data-theme="${saved}"]`
    );

    if (btn) {
      btn.click();
    }
  }
} catch (_) {}

memBadge.style.display = 'none';

refreshDisplay();
renderHistory();