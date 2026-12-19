import { get, set, todayKey } from './storage.js';
import { YEAR } from './plan2027.js';
import { esc, shortDate, uid, MONTHS } from './util.js';

// Все суммы вписываются здесь и хранятся только в этом браузере — в коде их нет.

const fmt = (n) => Math.round(n || 0).toLocaleString('ru-RU').replace(/,/g, ' ');
const mk = (i) => `${YEAR}-${String(i + 1).padStart(2, '0')}`;
const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
const num = (v) => Math.max(0, Math.round(Number(String(v).replace(/\s/g, '').replace(',', '.')) || 0));
const M = () => get('money');
const save = (patch) => set('money', { ...M(), ...patch });

const planned = (fundId, onlySaved) => {
  const { plan, saved } = M();
  return Array.from({ length: 12 }, (_, i) => mk(i))
    .filter((k) => !onlySaved || saved[k])
    .reduce((s, k) => s + num(plan[k]?.[fundId]), 0);
};

const monthSum = (k) => Object.values(M().plan[k] || {}).reduce((s, v) => s + num(v), 0);

// Напоминание: в текущем месяце 2027 есть план, но ещё не отложено.
export function savingDue() {
  const now = new Date();
  if (now.getFullYear() !== YEAR) return null;
  const k = mk(now.getMonth());
  const sum = monthSum(k);
  return sum && !M().saved[k] ? { month: MONTHS[now.getMonth()], sum } : null;
}

const bar = (label, have, goal, note = '') => `
  <div class="money-goal">
    <div class="checklist-head"><b>${label}</b><span class="counter">${pct(have, goal)}%</span></div>
    <div class="progress"><span style="width:${pct(have, goal)}%"></span></div>
    <small>${fmt(have)} из ${fmt(goal)} ₸${note ? ` · ${note}` : ''}</small>
  </div>`;

// Список с удалением и формой добавления. fields: [[name, placeholder, isNumber]]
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
  const { funds, flGoals, fixed, events, freelance, saved, plan } = money;
  const earned = freelance.reduce((s, f) => s + f.amount, 0);
  const fixedSum = fixed.reduce((s, f) => s + f.sum, 0);

  let left = earned;
  const fl = flGoals.map((g) => {
    const have = Math.min(g.sum, Math.max(0, left));
    left -= g.sum;
    return { ...g, have };
  });

  root.innerHTML = `
    <section class="card private">🔒 Суммы хранятся только на этом телефоне. Не забывай делать резервную копию в «Ещё».</section>

    <section class="card">
      <h2>Накопления ${YEAR}</h2>
      ${funds.map((f) => {
        const byDec = f.start + planned(f.id);
        const gap = f.target - byDec;
        return bar(esc(f.name), f.start + planned(f.id, true), f.target,
          gap > 0 ? `по плану к декабрю ${fmt(byDec)}, не хватает ${fmt(gap)}` : 'план закрывает цель');
      }).join('') || '<p>Добавь копилки: название, сколько уже есть и цель.</p>'}
      <details class="month"><summary><b>Настроить копилки</b></summary>
        ${editList('funds', funds, LISTS.funds, (f) => `${esc(f.name)} <small>· есть ${fmt(f.start)} → цель ${fmt(f.target)}</small>`)}
      </details>
    </section>

    ${funds.length ? `
    <section class="card">
      <h2>Отложить по месяцам</h2>
      <p>Впиши план на каждый месяц и отметь, когда отложено.</p>
      <div class="table-wrap">
        <table class="table money-table">
          <thead><tr><th></th><th>Месяц</th>${funds.map((f) => `<th>${esc(f.name)}</th>`).join('')}</tr></thead>
          <tbody>
            ${MONTHS.map((name, i) => `
              <tr class="${saved[mk(i)] ? 'is-saved' : ''}">
                <td><input type="checkbox" data-month="${mk(i)}" ${saved[mk(i)] ? 'checked' : ''} aria-label="Отложено: ${name}"></td>
                <td>${name}</td>
                ${funds.map((f) => `<td><input class="cell" inputmode="numeric" data-cell="${mk(i)}:${f.id}" value="${plan[mk(i)]?.[f.id] ? fmt(plan[mk(i)][f.id]) : ''}" placeholder="—" aria-label="${name}, ${esc(f.name)}"></td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>` : ''}

    <section class="card">
      <h2>Фриланс 💼</h2>
      <p>Доход идёт на цели по порядку. Всего: <b>${fmt(earned)} ₸</b></p>
      ${fl.map((g) => bar(esc(g.name), g.have, g.sum)).join('')}
      <form class="ob-add money-add" data-fl>
        <input name="amount" inputmode="numeric" placeholder="Доход, ₸" required>
        <input name="note" placeholder="Заказ" maxlength="60">
        <button class="btn primary" type="submit" aria-label="Добавить">+</button>
      </form>
      ${freelance.length ? `<ul class="list plain">${[...freelance].reverse().map((f) => `
        <li><span>${shortDate(f.date)} · <b>${fmt(f.amount)} ₸</b>${f.note ? ` · ${esc(f.note)}` : ''}</span>
        <button class="icon-btn" data-fl-del="${f.id}" aria-label="Удалить">✕</button></li>`).join('')}</ul>` : ''}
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
      ${money.salary ? `<p class="small-note">Остаётся после расходов: <b>${fmt(money.salary - fixedSum)} ₸</b></p>` : ''}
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

  root.querySelectorAll('[data-month]').forEach((c) => {
    c.onchange = () => {
      const s = { ...M().saved };
      if (c.checked) s[c.dataset.month] = true; else delete s[c.dataset.month];
      save({ saved: s });
      rerender();
    };
  });

  root.querySelectorAll('[data-cell]').forEach((inp) => {
    inp.onchange = () => {
      const [k, id] = inp.dataset.cell.split(':');
      const p = { ...M().plan, [k]: { ...M().plan[k], [id]: num(inp.value) } };
      save({ plan: p });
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
    const amount = num(e.target.amount.value);
    if (!amount) return;
    save({ freelance: [...M().freelance, { id: uid(), date: todayKey(), amount, note: e.target.note.value.trim() }] });
    rerender();
  };
  root.querySelectorAll('[data-fl-del]').forEach((b) => {
    b.onclick = () => {
      save({ freelance: M().freelance.filter((f) => f.id !== b.dataset.flDel) });
      rerender();
    };
  });
}
