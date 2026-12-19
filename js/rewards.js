import { getAllDays, get, set, todayKey } from './storage.js';
import { monthFlower, flowerSVG } from './flower.js';
import { monthTitle, addDays } from './util.js';
import { monthTasks } from './plan2027.js';
import { monthCount } from './goals.js';

// Награды месяца считаются из сохранённых дней и отметок плана.
export function monthStats(month) {
  const days = getAllDays();
  const keys = Object.keys(days).filter((k) => k.startsWith(month));
  const goals = get('goals');
  const [y, m] = month.split('-').map(Number);
  const tasks = y === 2027 ? monthTasks(m) : [];
  return {
    flower: monthFlower(month),
    sketch: monthCount('sketch', month),
    en: monthCount('en', month),
    kz: monthCount('kz', month),
    train: monthCount('train', month) + monthCount('yoga', month),
    planDone: tasks.length && tasks.every((t) => goals[t.id]) ? 1 : 0,
    restCount: keys.reduce((s, k) => s + (days[k].rest || 0), 0),
    wins: keys.reduce((s, k) => s + (days[k].wins?.length || 0), 0),
    measured: get('measurements').some((x) => x.date.startsWith(month)),
    hasData: keys.length > 0 || Object.values(goals).some((d) => d.startsWith(month))
  };
}

export const BADGES = [
  { id: 'bloom', icon: '🌸', name: 'Цветок расцвёл', goal: 'Вырастить цветок до цветения', need: 4, value: (s) => s.flower.stage },
  { id: 'sketch', icon: '🎨', name: 'Рисую', goal: '20 скетчей за месяц', need: 20, value: (s) => s.sketch },
  { id: 'en', icon: '🇬🇧', name: 'English', goal: '20 дней английского', need: 20, value: (s) => s.en },
  { id: 'kz', icon: '🇰🇿', name: 'Қазақша', goal: '20 дней казахского', need: 20, value: (s) => s.kz },
  { id: 'train', icon: '💪', name: 'Сильная', goal: '12 тренировок за месяц (зал, йога, прогулки)', need: 12, value: (s) => s.train },
  { id: 'plan', icon: '✅', name: 'План месяца', goal: 'Все задачи месяца выполнены', need: 1, value: (s) => s.planDone },
  { id: 'wins', icon: '✨', name: 'Мои победы', goal: '10 записей в дневнике побед', need: 10, value: (s) => s.wins },
  { id: 'rest', icon: '🧘‍♀️', name: 'Умею отдыхать', goal: '10 пауз отдыха', need: 10, value: (s) => s.restCount },
  { id: 'measure', icon: '📏', name: 'Замеры сделаны', goal: 'Записать замеры за месяц', need: 1, value: (s) => (s.measured ? 1 : 0) }
];

export function monthBadges(month) {
  const s = monthStats(month);
  return BADGES.map((b) => {
    const v = Math.min(b.need, b.value(s));
    return { ...b, progress: v, earned: v >= b.need };
  });
}

export const badgeHTML = (b, showProgress) => `
  <div class="badge ${b.earned ? 'earned' : ''}" title="${b.goal}">
    <span class="badge-ico">${b.icon}</span>
    <b>${b.name}</b>
    <small>${showProgress && !b.earned ? `${b.progress} / ${b.need}` : b.earned ? 'получено' : b.goal}</small>
  </div>`;

// При первом открытии в новом месяце — показываем итоги прошлого.
export function maybeShowMonthSummary() {
  const prev = addDays(todayKey().slice(0, 7) + '-01', -1).slice(0, 7);
  const seen = get('seenRewards');
  if (seen.includes(prev)) return;
  const stats = monthStats(prev);
  set('seenRewards', [...seen, prev]);
  if (!stats.hasData) return;
  const earned = monthBadges(prev).filter((b) => b.earned);

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" aria-label="Итоги месяца">
      <h2>Итоги: ${monthTitle(prev)}</h2>
      <div class="modal-flower">${flowerSVG(stats.flower)}</div>
      <p>Твой цветок «${stats.flower.stageName}» встал на полку 🪴</p>
      ${earned.length
        ? `<p><b>Награды месяца:</b></p><div class="badges">${earned.map((b) => badgeHTML(b)).join('')}</div>`
        : '<p>В этом месяце наград нет — но цветок всё равно твой. Новый месяц, новый росток 🌱</p>'}
      <button class="btn primary wide">Ура!</button>
    </div>`;
  document.body.append(modal);
  modal.querySelector('button').onclick = () => modal.remove();
}
