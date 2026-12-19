import { getDay, updateDay } from './storage.js';
import { measureDue } from './measure.js';
import { doctorsDue } from './health.js';
import { savingDue } from './money.js';
import { esc } from './util.js';

// Веб-приложение не может само прислать уведомление, поэтому напоминания
// показываются при открытии. Скрытое напоминание не возвращается до завтра.
export function getReminders() {
  const list = [];
  const isEvening = new Date().getHours() >= 20;

  if (measureDue()) {
    list.push({
      id: 'measure', icon: '📏', route: 'measure',
      text: isEvening ? 'Вечер — хорошее время записать замеры за эту неделю' : 'На этой неделе замеров ещё нет'
    });
  }
  doctorsDue().forEach((d) => list.push({
    id: `doc-${d.id}`, icon: '🩺', route: 'health',
    text: d.left < 0 ? `Пора к врачу: ${esc(d.name)}` : d.left === 0 ? `Сегодня пора: ${esc(d.name)}` : `Скоро пора: ${esc(d.name)} — через ${d.left} дн.`
  }));
  const sv = savingDue();
  if (sv) list.push({ id: 'saving', icon: '💰', route: 'money', text: `Отложить за ${sv.month}: ${sv.sum.toLocaleString('ru-RU')} ₸` });

  const hidden = getDay().hidden || [];
  return list.filter((r) => !hidden.includes(r.id));
}

export function renderReminders() {
  const list = getReminders();
  if (!list.length) return '';
  return `
    <section class="reminders">
      ${list.map((r) => `
        <div class="reminder">
          <a href="#${r.route}"><span>${r.icon}</span>${r.text}</a>
          <button class="icon-btn" data-hide="${r.id}" aria-label="Скрыть до завтра">✕</button>
        </div>`).join('')}
    </section>`;
}

export function bindReminders(root, rerender) {
  root.querySelectorAll('[data-hide]').forEach((b) => {
    b.onclick = () => {
      updateDay({ hidden: [...(getDay().hidden || []), b.dataset.hide] });
      rerender();
    };
  });
}
