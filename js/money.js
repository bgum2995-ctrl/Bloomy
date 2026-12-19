import { get, set, todayKey } from './storage.js';
import { YEAR } from './plan2027.js';
import { esc, shortDate, uid, MONTHS } from './util.js';

// Все суммы вписываются здесь и хранятся только в этом браузере — в коде их нет.
// saved: 'YYYY-MM' -> { fundId: true } (в старом формате — true за весь месяц)
// freelance: [{ id, date, amount, note, to }] — to: id копилки или 'auto' (по целям фриланса)

const IN_MONTH = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];

const fmt = (n) => Math.round(n || 0).toLocaleString('ru-RU').replace(/,/g, ' ');
const mk = (i) => `${YEAR}-${String(i + 1).padStart(2, '0')}`;
const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
const num = (v) => Math.max(0, Math.round(Number(String(v).replace(/\s/g, '').replace(',', '.')) || 0));
const M = () => get('money');
const save = (patch) => set('money', { ...M(), ...patch });
const KEYS = Array.from({ length: 12 }, (_, i) => mk(i));

const amount = (k, id) => num(M().plan[k]?.[id]);
const isSaved = (k, id) => { const s = M().saved[k]; return s === true || !!s?.[id]; };
const extraTo = (id) => M().freelance.filter((f) => f.to === id).reduce((s, f) => s + f.amount, 0);

// Сколько сейчас в копилке и сколько будет по плану к декабрю.
export function fundState(f) {
  const savedSum = KEYS.filter((k) => isSaved(k, f.id)).reduce((s, k) => s + amount(k, f.id), 0);
  const plannedSum = KEYS.reduce((s, k) => s + amount(k, f.id), 0);
  const extra = extraTo(f.id);
  const have = f.start + savedSum + extra;
  const byDec = f.start + plannedSum + extra;
  return { have, byDec, left: Math.max(0, f.target - have), gap: Math.max(0, f.target - byDec), extra };
}

// Месяц плана: до 2027 года показываем январь.
const curIndex = () => (new Date().getFullYear() < YEAR ? 0 : new Date().getMonth());

const allFunds = () => Object.fromEntries(M().funds.map((f) => [f.id, true]));

function setSaved(k, id, on) {
  const all = { ...M().saved };
  let month = all[k] === true ? allFunds() : { ...all[k] };
  if (id) {
    if (on) month[id] = true; else delete month[id];
  } else {
    month = on ? allFunds() : {};
  }
  if (Object.keys(month).length) all[k] = month; else delete all[k];
  save({ saved: all });
}

// Напоминание: в текущем месяце 2027 есть что отложить.
export function savingDue() {
  const now = new Date();
  if (now.getFullYear() !== YEAR) return null;
  const k = mk(now.getMonth());
  const sum = M().funds.filter((f) => !isSaved(k, f.id)).reduce((s, f) => s + amount(k, f.id), 0);
  return sum ? { month: MONTHS[now.getMonth()], sum } : null;
}

const bar = (have, goal) => `<div class="progress"><span style="width:${pct(have, goal)}%"></span></div>`;

const editList = (key, items, fields, row) => `
  ${items.length ? `<ul class="list plain">${items.map((it) => `
    <li><span>${row(it)}</span><button class="icon-btn" data-del="${key}:${it.id}" aria-label="Удалить">✕</button></li>`).join('')}</ul>` : ''}
  <form class="ob-add money-add" data-list="${key}">
    ${fields.map(([name, ph, isNum]) => `<input name="${name}" placeholder="${ph}" ${isNum ? 'inputmode="numeric"' : 'maxlength="60"'} required autocomplete="off">`).join('')}
    <button class="btn primary" type="submit" aria-label="Добавить">+</button>
  </form>`;

const LISTS = {
  funds: [['name', 'Копилка'], ['start', 'Есть ₸', true], ['target', 'Цель ₸', true]],
  flGoals: [['name', 'На что'], ['sum', 'Сумма, ₸', true]],
  fixed: [['name', 'Расход'], ['sum', 'Сумма, ₸', true]],
  events: [['name', 'Праздник'], ['sum', 'Сумма, ₸', true]]
};

export function renderMoney(root) {
  const money = M();
  const { funds, flGoals, fixed, events, freelance } = money;
  const ci = curIndex();
  const ck = mk(ci);
  const autoSum = freelance.filter((f) => !f.to || f.to === 'auto').reduce((s, f) => s + f.amount, 0);
  const earned = freelance.reduce((s, f) => s + f.amount, 0);
  const fixedSum = fixed.reduce((s, f) => s + f.sum, 0);

  let left = autoSum;
  const fl = flGoals.map((g) => {
    const have = Math.min(g.sum, Math.max(0, left));
    left -= g.sum;
    return { ...g, have };
  });

  const monthRows = funds.filter((f) => amount(ck, f.id));
  const monthTotal = monthRows.reduce((s, f) => s + amount(ck, f.id), 0);
  const monthDone = monthRows.filter((f) => isSaved(ck, f.id)).reduce((s, f) => s + amount(ck, f.id), 0);

  root.innerHTML = `
    <section class="card private">🔒 Суммы хранятся только на этом телефоне. Не забывай делать резервную копию в «Ещё».</section>

    <section class="card">
      <div class="checklist-head"><h2>Закинуть в ${IN_MONTH[ci]}</h2><span class="counter">${fmt(monthDone)} / ${fmt(monthTotal)}</span></div>
      ${monthRows.length ? `
        <ul class="tasks">${monthRows.map((f) => `
          <li><button class="task ${isSaved(ck, f.id) ? 'done' : ''}" data-save="${ck}:${f.id}" aria-pressed="${isSaved(ck, f.id)}">
            <span class="check"></span>
            <span class="task-text"><b>${fmt(amount(ck, f.id))} ₸</b> → ${esc(f.name)}</span>
          </button></li>`).join('')}</ul>
        ${monthDone >= monthTotal ? '<p class="all-done">Всё отложено в этом месяце 🎉</p>' : '<p class="swap-note">Нажми, когда перевела</p>'}`
        : `<p>${funds.length ? 'На этот месяц плана нет — впиши суммы в «План по месяцам».' : 'Сначала добавь копилки в «План по месяцам» → «Настроить копилки».'}</p>`}
      <details class="month"><summary><b>💼 Пришло с фриланса</b></summary>
        <form class="money-add fl-form" data-fl>
          <input name="amount" inputmode="numeric" placeholder="Сумма, ₸" required>
          <input name="note" placeholder="Заказ" maxlength="60">
          <select name="to" aria-label="Куда">
            <option value="auto">На цели фриланса</option>
            ${funds.map((f) => `<option value="${f.id}">В «${esc(f.name)}»</option>`).join('')}
          </select>
          <button class="btn primary" type="submit">Добавить</button>
        </form>
      </details>
    </section>

    ${funds.map((f) => {
      const s = fundState(f);
      return `
        <section class="card fund">
          <div class="checklist-head"><h2>${esc(f.name)}</h2><span class="counter">${pct(s.have, f.target)}%</span></div>
          ${bar(s.have, f.target)}
          <div class="stat-grid">
            <div><b>${fmt(s.have)}</b><small>сейчас</small></div>
            <div><b>${fmt(f.target)}</b><small>цель</small></div>
            <div><b>${fmt(s.left)}</b><small>осталось</small></div>
          </div>
          <p class="small-note">${s.gap ? `По плану к декабрю ${fmt(s.byDec)} — не хватает ${fmt(s.gap)}` : 'План закрывает цель 🎯'}${s.extra ? ` · с фриланса +${fmt(s.extra)}` : ''}</p>
        </section>`;
    }).join('')}

    <section class="card">
      <h2>План по месяцам</h2>
      ${funds.length ? `
        <p>Впиши, сколько и куда откладывать. Галочка — месяц отложен целиком.</p>
        <div class="table-wrap">
          <table class="table money-table">
            <thead><tr><th></th><th>Месяц</th>${funds.map((f) => `<th>${esc(f.name)}</th>`).join('')}</tr></thead>
            <tbody>
              ${MONTHS.map((name, i) => {
                const k = mk(i);
                const any = funds.some((f) => amount(k, f.id));
                const all = any && funds.every((f) => isSaved(k, f.id) || !amount(k, f.id));
                return `
                <tr class="${all ? 'is-saved' : ''} ${i === ci ? 'is-current' : ''}">
                  <td><input type="checkbox" data-month="${k}" ${all ? 'checked' : ''} aria-label="Отложено: ${name}"></td>
                  <td>${name}</td>
                  ${funds.map((f) => `<td><input class="cell ${isSaved(k, f.id) ? 'saved' : ''}" inputmode="numeric" data-cell="${k}:${f.id}" value="${amount(k, f.id) ? fmt(amount(k, f.id)) : ''}" placeholder="—" aria-label="${name}, ${esc(f.name)}"></td>`).join('')}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : '<p>Появится, когда добавишь копилки.</p>'}
      <details class="month" ${funds.length ? '' : 'open'}><summary><b>Настроить копилки</b></summary>
        ${editList('funds', funds, LISTS.funds, (f) => `${esc(f.name)} <small>· было ${fmt(f.start)} → цель ${fmt(f.target)}</small>`)}
      </details>
    </section>

    <section class="card">
      <h2>Фриланс 💼</h2>
      <p>Всего пришло: <b>${fmt(earned)} ₸</b>. Без выбранной копилки деньги идут на цели по порядку.</p>
      ${fl.map((g) => `
        <div class="money-goal">
          <div class="checklist-head"><b>${esc(g.name)}</b><span class="counter">${pct(g.have, g.sum)}%</span></div>
          ${bar(g.have, g.sum)}
          <small>${fmt(g.have)} из ${fmt(g.sum)} ₸</small>
        </div>`).join('')}
      ${freelance.length ? `<ul class="list plain">${[...freelance].reverse().map((f) => {
        const fund = funds.find((x) => x.id === f.to);
        return `<li><span>${shortDate(f.date)} · <b>${fmt(f.amount)} ₸</b>${f.note ? ` · ${esc(f.note)}` : ''} <small>→ ${fund ? esc(fund.name) : 'цели фриланса'}</small></span>
        <button class="icon-btn" data-fl-del="${f.id}" aria-label="Удалить">✕</button></li>`;
      }).join('')}</ul>` : ''}
      <details class="month"><summary><b>Цели фриланса по порядку</b></summary>
        ${editList('flGoals', flGoals, LISTS.flGoals, (g) => `${esc(g.name)} <small>· ${fmt(g.sum)}</small>`)}
      </details>
    </section>

    <section class="card">
      <h2>Зарплата</h2>
      <form class="ob-add" data-salary>
        <input name="salary" inputmode="numeric" placeholder="Зарплата, ₸" value="${money.salary ? fmt(money.salary) : ''}">
        <button class="btn" type="submit">Сохранить</button>
      </form>
      ${editList('fixed', fixed, LISTS.fixed, (f) => `${esc(f.name)} <b>${fmt(f.sum)}</b>`)}
      ${money.salary ? `<p class="small-note">Остаётся после расходов: <b>${fmt(money.salary - fixedSum)} ₸</b>${monthTotal ? ` · по плану отложить ${fmt(monthTotal)}` : ''}</p>` : ''}
    </section>

    <section class="card">
      <h2>Праздники и подарки</h2>
      ${editList('events', events, LISTS.events, (e) => `${esc(e.name)} <b>${fmt(e.sum)}</b>`)}
    </section>`;

  const rerender = () => {
    const open = [...root.querySelectorAll('details')].map((d) => d.open);
    const y = window.scrollY;
    renderMoney(root);
    root.querySelectorAll('details').forEach((d, i) => { d.open = open[i]; });
    window.scrollTo(0, y);
  };

  root.querySelectorAll('[data-save]').forEach((b) => {
    b.onclick = () => {
      const [k, id] = b.dataset.save.split(':');
      setSaved(k, id, !isSaved(k, id));
      rerender();
    };
  });

  root.querySelectorAll('[data-month]').forEach((c) => {
    c.onchange = () => { setSaved(c.dataset.month, null, c.checked); rerender(); };
  });

  root.querySelectorAll('[data-cell]').forEach((inp) => {
    inp.onchange = () => {
      const [k, id] = inp.dataset.cell.split(':');
      save({ plan: { ...M().plan, [k]: { ...M().plan[k], [id]: num(inp.value) } } });
      rerender();
    };
  });

  root.querySelectorAll('[data-list]').forEach((form) => {
    form.onsubmit = (e) => {
      e.preventDefault();
      const key = form.dataset.list;
      const item = { id: uid() };
      LISTS[key].forEach(([name, , isNum]) => { item[name] = isNum ? num(form[name].value) : form[name].value.trim(); });
      if (!item.name) return;
      save({ [key]: [...M()[key], item] });
      rerender();
    };
  });

  root.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = () => {
      const [key, id] = b.dataset.del.split(':');
      if (!confirm('Удалить?')) return;
      save({ [key]: M()[key].filter((x) => x.id !== id) });
      rerender();
    };
  });

  root.querySelector('[data-salary]').onsubmit = (e) => {
    e.preventDefault();
    save({ salary: num(e.target.salary.value) });
    rerender();
  };

  root.querySelector('[data-fl]').onsubmit = (e) => {
    e.preventDefault();
    const sum = num(e.target.amount.value);
    if (!sum) return;
    save({ freelance: [...M().freelance, { id: uid(), date: todayKey(), amount: sum, note: e.target.note.value.trim(), to: e.target.to.value }] });
    rerender();
  };
  root.querySelectorAll('[data-fl-del]').forEach((b) => {
    b.onclick = () => {
      if (!confirm('Удалить запись?')) return;
      save({ freelance: M().freelance.filter((f) => f.id !== b.dataset.flDel) });
      rerender();
    };
  });
}
