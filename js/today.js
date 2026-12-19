import { getDay, updateDay } from './storage.js';
import { renderFlowerCard } from './flower.js';
import { renderBoard, bindBoard } from './board.js';
import { renderReminders, bindReminders } from './reminders.js';
import { HABITS, WEEKLY, sphereById } from './plan2027.js';
import { isDone, toggleGoal, planMonth, monthProgress, weekCount } from './goals.js';
import { esc, MONTHS } from './util.js';

const taskBtn = (id, icon, text, done, attr = 'data-habit', note = '') => `
  <li>
    <button class="task ${done ? 'done' : ''}" ${attr}="${id}" aria-pressed="${done}">
      <span class="check"></span>
      <span class="task-ico">${icon}</span>
      <span class="task-text">${text}</span>
    </button>
    ${note ? `<p class="task-note">${esc(note)}</p>` : ''}
  </li>`;

export function renderToday(root) {
  const now = new Date();
  const day = getDay();
  const done = new Set(day.done);
  const habits = HABITS.filter((h) => !h.skip?.(now));
  const count = habits.filter((h) => done.has(h.id)).length;
  const { m, early } = planMonth(now);
  const { list, done: monthDone } = monthProgress(m);
  const monthName = MONTHS[m - 1];

  root.innerHTML = `
    ${renderBoard()}
    ${renderReminders()}
    ${renderFlowerCard()}

    <section class="card checklist">
      <div class="checklist-head">
        <h2>Каждый день</h2>
        <span class="counter">${count} / ${habits.length}</span>
      </div>
      <div class="progress"><span style="width:${Math.round((count / habits.length) * 100)}%"></span></div>
      <ul class="tasks">
        ${habits.map((h) => taskBtn(h.id, h.icon, h.text(now), done.has(h.id))).join('')}
      </ul>
      ${now.getDay() === 0 ? '<p class="swap-note">Воскресенье — отдых от рисования 🌿</p>' : ''}
      ${count === habits.length ? '<p class="all-done">Всё на сегодня сделано — цветок счастлив 🌸</p>' : ''}
    </section>

    <section class="card">
      <h2>Эта неделя</h2>
      <ul class="tasks">
        ${WEEKLY.map((w) => {
          const n = weekCount(w.id);
          return taskBtn(w.id, w.icon, `${w.text} <b class="week-n">${n} / ${w.need}</b>${done.has(w.id) ? ' · сегодня ✓' : ''}`, n >= w.need);
        }).join('')}
      </ul>
      <p class="swap-note">Нажми, чтобы отметить сегодня; ещё раз — снять отметку</p>
    </section>

    <section class="card">
      <h2>Победа дня ✨</h2>
      <p>Дневник побед: что сегодня получилось, даже маленькое.</p>
      ${day.wins.length ? `<ul class="list wins">${day.wins.map((w, i) => `
        <li><span>${esc(w)}</span><button class="icon-btn" data-win-del="${i}" aria-label="Удалить">✕</button></li>`).join('')}</ul>` : ''}
      <form class="ob-add" data-win>
        <input name="win" placeholder="Например: отправила кейс" maxlength="140" autocomplete="off">
        <button class="btn primary" type="submit">+</button>
      </form>
    </section>

    <section class="card checklist">
      <div class="checklist-head">
        <h2>${early ? `Скоро: ${monthName} ${2027}` : `Задачи: ${monthName}`}</h2>
        <span class="counter">${monthDone} / ${list.length}</span>
      </div>
      ${early ? '<p>Можно начинать заранее — отметки сохранятся.</p>' : ''}
      <div class="progress"><span style="width:${Math.round((monthDone / list.length) * 100)}%"></span></div>
      <ul class="tasks">
        ${list.map((t) => taskBtn(t.id, sphereById(t.sphere)?.icon || '💰', esc(t.text), isDone(t.id), 'data-goal', t.note)).join('')}
      </ul>
      <div class="row"><a class="btn" href="#goals">Весь план года →</a></div>
    </section>
  `;

  const rerender = () => renderToday(root);
  bindReminders(root, rerender);
  bindBoard(root, rerender);

  root.querySelectorAll('[data-habit]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.habit;
      const cur = new Set(getDay().done);
      if (cur.has(id)) cur.delete(id); else cur.add(id);
      updateDay({ done: [...cur] });
      rerender();
    };
  });

  root.querySelectorAll('[data-goal]').forEach((btn) => {
    btn.onclick = () => { toggleGoal(btn.dataset.goal); rerender(); };
  });

  root.querySelector('[data-win]').onsubmit = (e) => {
    e.preventDefault();
    const text = e.target.win.value.trim();
    if (!text) return;
    updateDay({ wins: [...getDay().wins, text] });
    rerender();
  };
  root.querySelectorAll('[data-win-del]').forEach((b) => {
    b.onclick = () => {
      const wins = [...getDay().wins];
      wins.splice(Number(b.dataset.winDel), 1);
      updateDay({ wins });
      rerender();
    };
  });
}
