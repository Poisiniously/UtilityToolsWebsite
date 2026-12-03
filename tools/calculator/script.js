import { $ } from '../../src/shared/js/dom.js';

const display = $('#display');
const preview = $('#preview');
const historyLog = $('#historyLog');
const buttonsGrid = $('#buttonsGrid');
const clearHistoryBtn = $('#clearHistoryBtn');

let currentInput = '0';
let isResultDisplayed = false;

function formatExpression(expr) {
  return expr
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/-/g, ' − ');
}

function updateDisplay() {
  display.textContent = formatExpression(currentInput);
}

function appendNumber(num) {
  if (currentInput === 'Error' || (currentInput === '0' && num !== '.') || isResultDisplayed) {
    currentInput = num === '.' ? '0.' : num;
    isResultDisplayed = false;
  } else {
    const activeSegment = currentInput.split(/[+\-*/]/).pop();
    if (num === '.' && activeSegment.includes('.')) return;
    currentInput += num;
  }
  updateDisplay();
}

function appendOperator(op) {
  if (currentInput === 'Error') {
    currentInput = '0';
  }
  if (isResultDisplayed) {
    isResultDisplayed = false;
  }

  const lastChar = currentInput.slice(-1);
  if (['+', '-', '*', '/'].includes(lastChar)) {
    currentInput = currentInput.slice(0, -1) + op;
  } else {
    currentInput += op;
  }
  updateDisplay();
}

function backspace() {
  if (currentInput === 'Error' || isResultDisplayed) {
    clearDisplay();
    return;
  }
  currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : '0';
  updateDisplay();
}

function clearDisplay() {
  currentInput = '0';
  isResultDisplayed = false;
  preview.textContent = '';
  updateDisplay();
}

// Evaluate arithmetic without executing dynamically generated JavaScript.
function evaluateExpression(expression) {
  const tokens = expression.match(/\d+(?:\.\d*)?|\.\d+|[()+\-*/]/g) || [];
  if (tokens.join('') !== expression.replace(/\s+/g, '') || tokens.length === 0) {
    throw new Error('Invalid expression');
  }

  let index = 0;

  function parsePrimary() {
    const token = tokens[index++];
    if (token === '+') return parsePrimary();
    if (token === '-') return -parsePrimary();
    if (token === '(') {
      const value = parseExpression();
      if (tokens[index++] !== ')') throw new Error('Missing closing parenthesis');
      return value;
    }
    if (token === undefined || !/^\d+(?:\.\d*)?$|^\.\d+$/.test(token)) {
      throw new Error('Expected a number');
    }
    return Number(token);
  }

  function parseTerm() {
    let value = parsePrimary();
    while (tokens[index] === '*' || tokens[index] === '/') {
      const operator = tokens[index++];
      const right = parsePrimary();
      if (operator === '/' && right === 0) throw new Error('Division by zero');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  function parseExpression() {
    let value = parseTerm();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  const result = parseExpression();
  if (index !== tokens.length || !Number.isFinite(result)) {
    throw new Error('Invalid result');
  }
  return result;
}

function addHistoryItem(expr, res) {
  const item = document.createElement('div');
  item.className = 'history-item';

  const expression = document.createElement('div');
  expression.className = 'history-expr';
  expression.textContent = expr;

  const result = document.createElement('div');
  result.className = 'history-res';
  result.textContent = String(res);

  item.append(expression, result);
  item.addEventListener('click', () => {
    currentInput = String(res);
    isResultDisplayed = true;
    updateDisplay();
  });

  historyLog.insertBefore(item, historyLog.firstChild);
}

function calculate() {
  try {
    const rawExpression = currentInput;
    let result = evaluateExpression(rawExpression);
    if (!Number.isInteger(result)) {
      result = Number(result.toFixed(8));
    }

    const formattedExpr = formatExpression(rawExpression);
    addHistoryItem(formattedExpr, result);
    preview.textContent = `${formattedExpr} =`;
    currentInput = result.toString();
    isResultDisplayed = true;
  } catch {
    currentInput = 'Error';
    isResultDisplayed = true;
  }
  updateDisplay();
}

buttonsGrid.addEventListener('click', (event) => {
  const btn = event.target.closest('button');
  if (!btn) return;

  if (btn.dataset.number !== undefined) {
    appendNumber(btn.dataset.number);
  } else if (btn.dataset.operator !== undefined) {
    appendOperator(btn.dataset.operator);
  } else if (btn.dataset.action === 'clear') {
    clearDisplay();
  } else if (btn.dataset.action === 'calculate') {
    calculate();
  }
});

clearHistoryBtn.addEventListener('click', () => {
  historyLog.innerHTML = '';
});

window.addEventListener('keydown', (event) => {
  if (/^[0-9.]$/.test(event.key)) {
    appendNumber(event.key);
  } else if (['+', '-', '*', '/'].includes(event.key)) {
    appendOperator(event.key);
  } else if (event.key === 'Enter' || event.key === '=') {
    event.preventDefault();
    calculate();
  } else if (event.key === 'Backspace') {
    backspace();
  } else if (event.key === 'Escape' || event.key.toLowerCase() === 'c') {
    clearDisplay();
  }
});
