import { renderToday } from './today.js';
import { renderGoals } from './goalsview.js';
import { renderMoney } from './money.js';
import { renderShelf } from './shelf.js';
import { renderMore } from './more.js';
import { renderRest } from './rest.js';
import { renderMeasure } from './measure.js';
import { renderHealth } from './health.js';
import { getReminders } from './reminders.js';
import { maybeShowMonthSummary } from './rewards.js';

const view = document.getElementById('view');

// tab — какая вкладка подсвечивается для страницы из раздела «Ещё»
const routes = {
  today: [renderToday, 'today'],
  goals: [renderGoals, 'goals'],
  money: [renderMoney, 'money'],
  shelf: [renderShelf, 'shelf'],
  more: [renderMore, 'more'],
  rest: [renderRest, 'more'],
  measure: [renderMeasure, 'more'],
  health: [renderHealth, 'more']
};

function navigate() {
  const route = location.hash.slice(1);
  const name = routes[route] ? route : 'today';
  const [render, tab] = routes[name];
  render(view);
  window.scrollTo(0, 0);
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.route === tab));
  const dots = new Set(getReminders().map((r) => routes[r.route]?.[1]));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('has-dot', t.dataset.route !== 'today' && dots.has(t.dataset.route)));
}

document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => { location.hash = t.dataset.route; };
});

function setDate() {
  document.getElementById('today-label').textContent = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

// Если приложение оставили открытым через полночь — обновляем экран при возвращении.
let shownDay = new Date().toDateString();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || shownDay === new Date().toDateString()) return;
  shownDay = new Date().toDateString();
  setDate();
  navigate();
  maybeShowMonthSummary();
});

window.addEventListener('hashchange', navigate);
setDate();
navigate();
maybeShowMonthSummary();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
