
const balance = document.getElementById('balance');
const moneyPlus = document.getElementById('money-plus');
const moneyMinus = document.getElementById('money-minus');
const list = document.getElementById('list');
const form = document.getElementById('form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const category = document.getElementById('category');
const monthFilter = document.getElementById('monthFilter');

const categoryTotalsEl = document.getElementById('categoryTotals');
const ctx = document.getElementById('expenseChart');
const trendCtx = document.getElementById('trendChart');

const summaryTitle = document.getElementById('summaryTitle');
const summaryIncome = document.getElementById('summaryIncome');
const summaryExpense = document.getElementById('summaryExpense');
const summaryNet = document.getElementById('summaryNet');

const goalInput = document.getElementById('goalInput');
const progressBar = document.getElementById('progressBar');
const goalStatus = document.getElementById('goalStatus');

const themeToggle = document.getElementById('themeToggle');

let transactions = [];
let expenseChart;
let trendChart;

function getFilteredTransactions() {
  if (monthFilter.value === 'all') return transactions;
  return transactions.filter(t => t.date.startsWith(monthFilter.value));
}

function renderTransactions() {
  list.innerHTML = '';
  getFilteredTransactions().forEach(t => {
    const sign = t.amount < 0 ? '-' : '+';
    const li = document.createElement('li');

    li.innerHTML = `
      <div class="txn-left">
        <strong>${t.text}</strong>
        <small>(${t.category})</small>
      </div>
      <div class="txn-right">
        <span>${sign}₹${Math.abs(t.amount)}</span>
        <button onclick="editTransaction(${t.id})">✏️</button>
        <button onclick="removeTransaction(${t.id})">❌</button>
      </div>
    `;

    list.appendChild(li);
  });
}

function updateValues() {
  const amounts = getFilteredTransactions().map(t => t.amount);
  const total = amounts.reduce((a, b) => a + b, 0);
  const income = amounts.filter(a => a > 0).reduce((a, b) => a + b, 0);
  const expense = amounts.filter(a => a < 0).reduce((a, b) => a + b, 0);

  balance.textContent = `₹${total}`;
  moneyPlus.textContent = `₹${income}`;
  moneyMinus.textContent = `₹${Math.abs(expense)}`;
}

function updateCategoryTotals() {
  const totals = {};

  getFilteredTransactions()
    .filter(t => t.amount < 0)
    .forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + Math.abs(t.amount);
    });

  categoryTotalsEl.innerHTML = '';

  if (!Object.keys(totals).length) {
    categoryTotalsEl.innerHTML = '<li>No expenses yet</li>';
    return;
  }

  for (let cat in totals) {
    const li = document.createElement('li');
    li.innerHTML = `<span>${cat}</span><strong>₹${totals[cat]}</strong>`;
    categoryTotalsEl.appendChild(li);
  }
}

function updateChart() {
  const data = {};

  getFilteredTransactions()
    .filter(t => t.amount < 0)
    .forEach(t => {
      data[t.category] = (data[t.category] || 0) + Math.abs(t.amount);
    });

  if (expenseChart) expenseChart.destroy();
  if (!Object.keys(data).length) return;

  expenseChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: Object.keys(data),
      datasets: [{ data: Object.values(data) }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

function updateTrendChart() {
  const map = {};

  transactions.forEach(t => {
    const m = t.date.slice(0, 7);
    if (!map[m]) map[m] = { income: 0, expense: 0 };
    t.amount > 0 ? map[m].income += t.amount : map[m].expense += Math.abs(t.amount);
  });

  if (trendChart) trendChart.destroy();

  const months = Object.keys(map).sort();
  if (!months.length) return;

  trendChart = new Chart(trendCtx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        { label: 'Income', data: months.map(m => map[m].income), borderColor: '#22c55e', tension: 0.3 },
        { label: 'Expense', data: months.map(m => map[m].expense), borderColor: '#ef4444', tension: 0.3 }
      ]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

function populateMonthFilter() {
  const current = monthFilter.value;
  const months = [...new Set(transactions.map(t => t.date.slice(0, 7)))].sort().reverse();

  monthFilter.innerHTML = '<option value="all">All Months</option>';
  months.forEach(m => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = m;
    monthFilter.appendChild(o);
  });

  monthFilter.value = months.includes(current) ? current : 'all';
}


function updateMonthSummary() {
  const data = getFilteredTransactions();
  const income = data.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expense = data.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  summaryIncome.textContent = `₹${income}`;
  summaryExpense.textContent = `₹${expense}`;
  summaryNet.textContent = `₹${income - expense}`;
  summaryTitle.textContent = monthFilter.value === 'all'
    ? 'Summary (All Months)'
    : `Summary (${monthFilter.value})`;
}

function updateSavingsGoal() {
  const goal = Number(goalInput.value);
  if (!goal) return;

  const data = getFilteredTransactions();
  const income = data.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expense = data.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const savings = income - expense;

  const percent = Math.min((savings / goal) * 100, 100);
  progressBar.style.width = `${percent}%`;
  goalStatus.textContent = savings >= goal
    ? `🎉 Goal achieved! Saved ₹${savings}`
    : `₹${goal - savings} more to reach your goal`;

  localStorage.setItem('savingsGoal', goal);
}

function addTransaction(e) {
  e.preventDefault();
  if (!text.value || !amount.value || !category.value) return alert('Fill all fields');

  transactions.push({
    id: Date.now(),
    text: text.value,
    amount: +amount.value,
    category: category.value,
    date: new Date().toISOString().slice(0, 10)
  });

  text.value = amount.value = category.value = '';
  monthFilter.value = 'all';
  updateAll();
}

function removeTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  updateAll();
}

function editTransaction(id) {
  const t = transactions.find(x => x.id === id);
  if (!t) return;

  const txt = prompt('Edit description', t.text);
  const amt = prompt('Edit amount', t.amount);
  const cat = prompt('Edit category', t.category);

  if (txt && !isNaN(amt) && cat) {
    t.text = txt;
    t.amount = Number(amt);
    t.category = cat;
    updateAll();
  }
}

function updateAll() {
  populateMonthFilter();
  renderTransactions();
  updateValues();
  updateCategoryTotals();
  updateChart();
  updateTrendChart();
  updateMonthSummary();
  updateSavingsGoal();
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  themeToggle.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
  localStorage.setItem('theme', theme);
}

function init() {
  const stored = JSON.parse(localStorage.getItem('transactions'));
  if (stored) {
    transactions = stored.map(t => ({
      ...t,
      date: t.date || new Date().toISOString().slice(0, 10)
    }));
  }

  const savedGoal = localStorage.getItem('savingsGoal');
  if (savedGoal) goalInput.value = savedGoal;

  const theme = localStorage.getItem('theme') || 'light';
  applyTheme(theme);

  updateAll();
}

form.addEventListener('submit', addTransaction);
monthFilter.addEventListener('change', updateAll);
goalInput.addEventListener('input', updateSavingsGoal);
themeToggle.addEventListener('click', () =>
  applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark')
);

init();
