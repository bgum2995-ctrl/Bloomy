import { SPHERES, YEAR, monthTasks, someday, sphereById } from './plan2027.js';
import { isDone, toggleGoal, planMonth, monthProgress, monthCount } from './goals.js';
import { getAllDays, todayKey, get, set } from './storage.js';
import { esc, uid, MONTHS } from './util.js';

const goalItem = (t) => `
  <li>
    <button class="task ${isDone(t.id) ? 'done' : ''}" data-goal="${t.id}" aria-pressed="${isDone(t.id)}">
      <span class="check"></span>
      <span class="task-ico">${sphereById(t.sphere)?.icon || '💰'}</span>
      <span class="task-text">${esc(t.text)}${t.badge ? ` <span class="badge-mini" title="Веха года">${t.badge}</span>` : ''}</span>
    </button>
    ${t.note ? `<p class="task-note">${esc(t.note)}</p>` : ''}
    ${t.mine ? `<button class="swap" data-del="${t.id}" aria-label="Удалить задачу" title="Удалить">✕</button>` : ''}
  </li>`;

const addForm = (m) => `
  <form class="add-task" data-add="${m}">
    <input name="text" placeholder="Своя задача" maxlength="80" autocomplete="off" required>
    <select name="sphere" aria-label="Сфера">${SPHERES.map((s) => `<option value="${s.id}">${s.icon}</option>`).join('')}<option value="money">💰</option></select>
    <label class="badge-check" title="Веха года — встанет на полку"><input type="checkbox" name="badge"> 🏆</label>
    <button class="btn primary" type="submit">+</button>
  </form>`;

// Сколько задач сферы выполнено за год.
function sphereProgress(id) {
  let all = 0, done = 0;
  for (let m = 1; m <= 12; m++) {
    monthTasks(m).filter((t) => t.sphere === id).forEach((t) => { all++; if (isDone(t.id)) done++; });
  }
  return { all, done };
}

export function renderGoals(root) {
  const { m: cur } = planMonth();
  const month = todayKey().slice(0, 7);
  const wins = Object.values(getAllDays()).reduce((s, d) => s + (d.wins?.length || 0), 0);
  const extra = {
    art: `Скетчей в этом месяце: ${monthCount('sketch', month)}`,
    lang: `В этом месяце: английский ${monthCount('en', month)} дн., казахский ${monthCount('kz', month)} дн.`,
    care: `Побед в дневнике: ${wins}`,
    health: `В этом месяце: зал ${monthCount('train', month)}, йога/прогулки ${monthCount('yoga', month)}`
  };

  root.innerHTML = `
    <section class="card goals-hero">
      <h2>Цели ${YEAR}</h2>
      <p>Веб-дизайнер: креативы, моушн и озвучка с ИИ, монтаж, презентации, логотипы, обложки и карусели, сайты на Тильде и через Claude.</p>
    </section>

    <section class="spheres">
      ${SPHERES.map((s) => {
        const p = sphereProgress(s.id);
        return `
          <div class="card sphere">
            <div class="checklist-head"><h3>${s.icon} ${s.name}</h3>${p.all ? `<span class="counter">${p.done} / ${p.all}</span>` : ''}</div>
            ${p.all ? `<div class="progress"><span style="width:${Math.round((p.done / p.all) * 100)}%"></span></div>` : ''}
            <p>${s.text}</p>
            ${extra[s.id] ? `<p class="small-note">${extra[s.id]}</p>` : ''}
          </div>`;
      }).join('')}
    </section>

    <section class="card">
      <h2>План по месяцам</h2>
      <p class="small-note">Свои задачи (врачи, анализы, платежи) хранятся только на этом телефоне. 🏆 — сделать вехой для полки.</p>
      ${Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
        const { list, done } = monthProgress(m);
        return `
          <details class="month" ${m === cur ? 'open' : ''}>
            <summary><b>${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)}</b><span class="counter">${done} / ${list.length}</span></summary>
            <ul class="tasks">${list.map(goalItem).join('')}</ul>
            ${addForm(m)}
          </details>`;
      }).join('')}
      <details class="month">
        <summary><b>Без срока</b><span class="counter">${someday().filter((t) => isDone(t.id)).length} / ${someday().length}</span></summary>
        <ul class="tasks">${someday().map(goalItem).join('')}</ul>
        ${addForm(0)}
      </details>
    </section>`;

  const rerender = () => {
    const open = [...root.querySelectorAll('details')].map((d) => d.open);
    const y = window.scrollY;
    renderGoals(root);
    root.querySelectorAll('details').forEach((d, i) => { d.open = open[i]; });
    window.scrollTo(0, y);
  };
  root.querySelectorAll('[data-goal]').forEach((btn) => {
    btn.onclick = () => { toggleGoal(btn.dataset.goal); rerender(); };
  });
  root.querySelectorAll('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      if (!confirm('Удалить задачу?')) return;
      set('myTasks', (get('myTasks') || []).filter((t) => t.id !== btn.dataset.del));
      rerender();
    };
  });
  root.querySelectorAll('[data-add]').forEach((form) => {
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = form.text.value.trim();
      if (!text) return;
      const sphere = form.sphere.value;
      const badge = form.badge.checked ? (sphereById(sphere)?.icon || '🏆') : null;
      set('myTasks', [...(get('myTasks') || []), { id: `my-${uid()}`, m: Number(form.dataset.add), sphere, text, badge }]);
      rerender();
    };
  });
}
