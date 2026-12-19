import { getAllDays, get, todayKey } from './storage.js';
import { monthFlower, flowerSVG, renderFlowerCard } from './flower.js';
import { monthBadges, badgeHTML } from './rewards.js';
import { monthTitle, longDate, esc, MONTHS } from './util.js';
import { milestones } from './plan2027.js';
import { doneDate } from './goals.js';

export function renderShelf(root) {
  const current = todayKey().slice(0, 7);
  const months = [...new Set([...Object.keys(getAllDays()), ...Object.values(get('goals'))].map((k) => k.slice(0, 7)))]
    .filter((m) => m < current)
    .sort()
    .reverse();
  const MILESTONES = milestones();
  const got = MILESTONES.filter((m) => doneDate(m.id)).length;

  root.innerHTML = `
    ${renderFlowerCard()}

    <section class="card">
      <h2>Награды этого месяца</h2>
      <p>Выполни условие до конца месяца — награда встанет на полку вместе с цветком.</p>
      <div class="badges">${monthBadges(current).map((b) => badgeHTML(b, true)).join('')}</div>
    </section>

    <section class="card">
      <div class="checklist-head">
        <h2>Вехи 2027</h2>
        <span class="counter">${got} / ${MILESTONES.length}</span>
      </div>
      <p>Большие шаги года — открываются, когда отмечаешь задачу в плане. Свою задачу можно сделать вехой в «Целях».</p>
      <div class="badges">${MILESTONES.map((m) => {
        const date = doneDate(m.id);
        return `<div class="badge ${date ? 'earned' : ''}"><span class="badge-ico">${m.badge}</span><b>${esc(m.text)}</b><small>${date ? longDate(date) : m.month ? MONTHS[m.month - 1] : 'без срока'}</small></div>`;
      }).join('')}</div>
    </section>

    <section class="card">
      <h2>Полка цветов</h2>
      ${months.length ? `
        <div class="shelf">
          ${months.map((m) => {
            const f = monthFlower(m);
            const earned = monthBadges(m).filter((b) => b.earned);
            return `
              <div class="shelf-item">
                ${flowerSVG(f)}
                <b>${monthTitle(m)}</b>
                <small>${f.stageName}</small>
                <div class="shelf-badges">${earned.map((b) => `<span title="${b.name}">${b.icon}</span>`).join('')}</div>
              </div>`;
          }).join('')}
        </div>` : '<p>Пока пусто. В конце месяца сюда встанет твой первый цветок 🌱</p>'}
    </section>`;
}
