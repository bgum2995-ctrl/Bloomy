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
// Проценты по депозиту: interest [{ id, date, fund, amount }]
const interestOf = (id) => (M().interest || []).filter((x) => x.fund === id);

// Пересчёт плана: когда копилке хватает (проценты, фриланс), её оставшиеся взносы
// уменьшаются, а освободившиеся деньги того же месяца идут в другие копилки по порядку.
// Сохранённый план не меняется — считаем «фактический» план на лету.
// Отмеченные («отложено») месяцы — это факт, их суммы не трогаем.
function effPlan() {
  const { funds } = M();
  const base = (f) => f.start + extraTo(f.id) + interestOf(f.id).reduce((s, x) => s + x.amount, 0);
  const need = {};
  funds.forEach((f) => {
    const saved = KEYS.filter((k) => isSaved(k, f.id)).reduce((s, k) => s + amount(k, f.id), 0);
    need[f.id] = Math.max(0, f.target - base(f) - saved);
  });
  const plan = {};
  const free = {};
  KEYS.forEach((k) => {
    plan[k] = {};
    let pool = 0;
    // сначала каждая копилка берёт свой взнос, но не больше, чем ей осталось
    funds.forEach((f) => {
      if (isSaved(k, f.id)) { plan[k][f.id] = amount(k, f.id); return; }
      const want = amount(k, f.id);
      const take = Math.min(want, need[f.id]);
      plan[k][f.id] = take;
      need[f.id] -= take;
      pool += want - take;
    });
    // остаток месяца — в копилки, которым ещё не хватает, по порядку списка
    funds.forEach((f) => {
      if (!pool || isSaved(k, f.id) || !need[f.id]) return;
      const add = Math.min(pool, need[f.id]);
      plan[k][f.id] += add;
      need[f.id] -= add;
      pool -= add;
    });
    if (pool) free[k] = pool;
  });
  return { plan, free, base };
}

// Сколько сейчас в копилке и сколько будет по плану к декабрю.
export function fundState(f, ep = effPlan()) {
  const savedSum = KEYS.filter((k) => isSaved(k, f.id)).reduce((s, k) => s + amount(k, f.id), 0);
  const plannedSum = KEYS.reduce((s, k) => s + (ep.plan[k][f.id] || 0), 0);
  const extra = extraTo(f.id);
  const interest = interestOf(f.id).reduce((s, x) => s + x.amount, 0);
  const have = f.start + savedSum + extra + interest;
  const byDec = f.start + plannedSum + extra + interest;
  // месяц, когда копилка закроется по плану
  let run = f.start + extra + interest;
  let closeMonth = run >= f.target ? -1 : null;
  KEYS.forEach((k, i) => { run += ep.plan[k][f.id] || 0; if (closeMonth === null && run >= f.target) closeMonth = i; });
  return { have, byDec, left: Math.max(0, f.target - have), gap: Math.max(0, f.target - byDec), extra, interest, closeMonth };
}

// Месяц плана: до 2027 года показываем январь.
const curIndex = () => (new Date().getFullYear() < YEAR ? 0 : new Date().getMonth());

const allFunds = () => Object.fromEntries(M().funds.map((f) => [f.id, true]));

function setSaved(k, id, on) {
  if (on) {
    // фиксируем пересчитанную сумму как факт
    const ep = effPlan().plan[k];
    const ids = id ? [id] : M().funds.map((f) => f.id);
    const row = { ...M().plan[k] };
    ids.forEach((x) => { row[x] = ep[x] || 0; });
    save({ plan: { ...M().plan, [k]: row } });
  }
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
  const ep = effPlan().plan[k];
  const sum = M().funds.filter((f) => !isSaved(k, f.id)).reduce((s, f) => s + (ep[f.id] || 0), 0);
  return sum ? { month: MONTHS[now.getMonth()], sum } : null;
}

const bar = (have, goal) => `<div class="progress"><span style="width:${pct(have, goal)}%"></span></div>`;

const editList = (key, items, fields, row) => `
  ${items.length ? `<ul class="list plain">${items.map((it, i) => `
    <li><span>${key === 'funds' ? `${i + 1}. ` : ''}${row(it)}</span><span class="li-actions">
      ${key === 'funds' && i ? `<button class="icon-btn" data-up="${it.id}" aria-label="Выше в очереди" title="Выше в очереди">↑</button>` : ''}
      <button class="icon-btn" data-del="${key}:${it.id}" aria-label="Удалить">✕</button></span></li>`).join('')}</ul>` : ''}
  <form class="ob-add money-add" data-list="${key}">
    ${fields.map(([name, ph, isNum]) => `<input name="${name}" placeholder="${ph}" ${isNum ? 'inputmode="numeric"' : 'maxlength="60"'} required autocomplete="off">`).join('')}
    <button class="btn primary" type="submit" aria-label="Добавить">+</button>
  </form>`;

const LISTS = {
  funds: [['name', 'Копилка'], ['start', 'Есть ₸', true], ['target', 'Цель ₸', true]],
  flGoals: [['name', 'На что'], ['sum', 'Сумма, ₸', true]],
  fixed: [['name', 'Расход'], ['sum', 'Сумма, ₸', true]]
};

export function renderMoney(root) {
  const money = M();
  const { funds, flGoals, freelance } = money;
  const ci = curIndex();
  const ck = mk(ci);
  const autoSum = freelance.filter((f) => !f.to || f.to === 'auto').reduce((s, f) => s + f.amount, 0);
  const earned = freelance.reduce((s, f) => s + f.amount, 0);

  // Прямые платежи на цель фриланса + остальное по порядку.
  let left = autoSum;
  const fl = flGoals.map((g) => {
    const direct = freelance.filter((f) => f.to === `goal:${g.id}`).reduce((s, f) => s + f.amount, 0);
    const need = Math.max(0, g.sum - direct);
    const fromAuto = Math.min(need, Math.max(0, left));
    left -= fromAuto;
    return { ...g, have: Math.min(g.sum, direct + fromAuto) };
  });
  const options = `
    <optgroup label="Копилки">${funds.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</optgroup>
    ${flGoals.length ? `<optgroup label="Покупки">${flGoals.map((g) => `<option value="goal:${g.id}">${esc(g.name)}</option>`).join('')}</optgroup>` : ''}
    <option value="auto">По порядку целей фриланса</option>`;
  const whereTo = (to) => {
    if (to?.startsWith('goal:')) return flGoals.find((g) => `goal:${g.id}` === to)?.name || 'покупка';
    return funds.find((x) => x.id === to)?.name || 'по порядку';
  };

  const ep = effPlan();
  const eff = (k, id) => ep.plan[k][id] || 0;
  const monthRows = funds.filter((f) => eff(ck, f.id));
  const monthTotal = monthRows.reduce((s, f) => s + eff(ck, f.id), 0);
  const monthDone = monthRows.filter((f) => isSaved(ck, f.id)).reduce((s, f) => s + eff(ck, f.id), 0);

  root.innerHTML = `
    <section class="card private">🔒 Суммы хранятся только на этом телефоне. Не забывай делать резервную копию в «Ещё».</section>

    <section class="card">
      <div class="checklist-head"><h2>Закинуть в ${IN_MONTH[ci]}</h2><span class="counter">${fmt(monthDone)} / ${fmt(monthTotal)}</span></div>
      ${monthRows.length ? `
        <ul class="tasks">${monthRows.map((f) => `
          <li><button class="task ${isSaved(ck, f.id) ? 'done' : ''}" data-save="${ck}:${f.id}" aria-pressed="${isSaved(ck, f.id)}">
            <span class="check"></span>
            <span class="task-text"><b>${fmt(eff(ck, f.id))} ₸</b> → ${esc(f.name)}${eff(ck, f.id) !== amount(ck, f.id) ? ` <small class="recalc">пересчитано, было ${fmt(amount(ck, f.id))}</small>` : ''}</span>
          </button></li>`).join('')}</ul>
        ${ep.free[ck] ? `<p class="small-note">Свободно в этом месяце: <b>${fmt(ep.free[ck])} ₸</b> — всем копилкам уже хватает, можно добавить новую цель.</p>` : ''}
        ${monthDone >= monthTotal ? '<p class="all-done">Всё отложено в этом месяце 🎉</p>' : '<p class="swap-note">Нажми, когда перевела</p>'}`
        : `<p>${funds.length ? 'На этот месяц плана нет — впиши суммы в «План по месяцам».' : 'Сначала добавь копилки в «План по месяцам» → «Настроить копилки».'}</p>`}
    </section>

    ${funds.map((f) => {
      const s = fundState(f, ep);
      return `
        <section class="card fund">
          <div class="checklist-head"><h2>${esc(f.name)}</h2><span class="counter">${pct(s.have, f.target)}%</span></div>
          ${bar(s.have, f.target)}
          <div class="stat-grid">
            <div><b>${fmt(s.have)}</b><small>сейчас</small></div>
            <div><b>${fmt(f.target)}</b><small>цель</small></div>
            <div><b>${fmt(s.left)}</b><small>осталось</small></div>
          </div>
          <p class="small-note">${s.gap ? `По плану к декабрю ${fmt(s.byDec)} — не хватает ${fmt(s.gap)}` : `Закроется в ${s.closeMonth === -1 ? 'уже сейчас' : IN_MONTH[s.closeMonth]} 🎯`}${s.extra ? ` · с фриланса +${fmt(s.extra)}` : ''}${s.interest ? ` · проценты +${fmt(s.interest)}` : ''}</p>
          <details class="month" data-k="int-${f.id}"><summary><b>% Проценты капнули</b></summary>
            <form class="ob-add money-add" data-int="${f.id}">
              <input name="amount" inputmode="numeric" placeholder="Сумма, ₸" required>
              <button class="btn primary" type="submit" aria-label="Добавить">+</button>
            </form>
            ${interestOf(f.id).length ? `<ul class="list plain">${[...interestOf(f.id)].reverse().map((x) => `
              <li><span>${shortDate(x.date)} · <b>+${fmt(x.amount)} ₸</b></span><button class="icon-btn" data-int-del="${x.id}" aria-label="Удалить">✕</button></li>`).join('')}</ul>` : ''}
          </details>
        </section>`;
    }).join('')}

    <section class="card">
      <h2>План по месяцам</h2>
      ${funds.length ? `
        <p>Впиши, сколько и куда откладывать. Галочка — месяц отложен целиком.</p>
        <p class="small-note">Когда капают проценты или приходит фриланс, план пересчитывается сам: копилка закрывается раньше, а лишнее уходит в следующую по списку (→ новая сумма).</p>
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
                  ${funds.map((f) => `<td><input class="cell ${isSaved(k, f.id) ? 'saved' : ''}" inputmode="numeric" data-cell="${k}:${f.id}" value="${amount(k, f.id) ? fmt(amount(k, f.id)) : ''}" placeholder="—" aria-label="${name}, ${esc(f.name)}">${!isSaved(k, f.id) && eff(k, f.id) !== amount(k, f.id) ? `<small class="recalc">→ ${fmt(eff(k, f.id))}</small>` : ''}</td>`).join('')}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : '<p>Появится, когда добавишь копилки.</p>'}
      <details class="month" data-k="funds" ${funds.length ? '' : 'open'}><summary><b>Настроить копилки</b></summary>
        <p class="small-note">Порядок — это очередь: лишние деньги сначала идут в копилку выше. ↑ — поднять.</p>
        ${editList('funds', funds, LISTS.funds, (f) => `${esc(f.name)} <small>· было ${fmt(f.start)} → цель ${fmt(f.target)}</small>`)}
      </details>
    </section>

    <section class="card">
      <h2>Фриланс 💼</h2>
      <p>Всего пришло: <b>${fmt(earned)} ₸</b></p>
      <form class="money-add fl-form" data-fl>
        <input name="amount" inputmode="numeric" placeholder="Сумма, ₸" required>
        <input name="note" placeholder="Заказ" maxlength="60">
        <label class="fl-to">Куда кладу
          <select name="to">${options}</select>
        </label>
        <button class="btn primary" type="submit">Добавить</button>
      </form>
      ${fl.map((g) => `
        <div class="money-goal">
          <div class="checklist-head"><b>${esc(g.name)}</b><span class="counter">${pct(g.have, g.sum)}%</span></div>
          ${bar(g.have, g.sum)}
          <small>${fmt(g.have)} из ${fmt(g.sum)} ₸</small>
        </div>`).join('')}
      ${freelance.length ? `<ul class="list plain">${[...freelance].reverse().map((f) => {
        return `<li><span>${shortDate(f.date)} · <b>${fmt(f.amount)} ₸</b>${f.note ? ` · ${esc(f.note)}` : ''} <small>→ ${esc(whereTo(f.to))}</small></span>
        <button class="icon-btn" data-fl-del="${f.id}" aria-label="Удалить">✕</button></li>`;
      }).join('')}</ul>` : ''}
      <details class="month" data-k="fl"><summary><b>Покупки с фриланса (по порядку)</b></summary>
        ${editList('flGoals', flGoals, LISTS.flGoals, (g) => `${esc(g.name)} <small>· ${fmt(g.sum)}</small>`)}
      </details>
    </section>`;

  const rerender = () => {
    const open = new Set([...root.querySelectorAll('details[open]')].map((d) => d.dataset.k));
    const y = window.scrollY;
    renderMoney(root);
    root.querySelectorAll('details[data-k]').forEach((d) => { if (open.has(d.dataset.k)) d.open = true; });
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

  root.querySelectorAll('[data-up]').forEach((b) => {
    b.onclick = () => {
      const list = [...M().funds];
      const i = list.findIndex((f) => f.id === b.dataset.up);
      if (i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
      save({ funds: list });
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

  root.querySelectorAll('[data-int]').forEach((form) => {
    form.onsubmit = (e) => {
      e.preventDefault();
      const sum = num(form.amount.value);
      if (!sum) return;
      save({ interest: [...(M().interest || []), { id: uid(), date: todayKey(), fund: form.dataset.int, amount: sum }] });
      rerender();
    };
  });
  root.querySelectorAll('[data-int-del]').forEach((b) => {
    b.onclick = () => {
      if (!confirm('Удалить запись?')) return;
      save({ interest: (M().interest || []).filter((x) => x.id !== b.dataset.intDel) });
      rerender();
    };
  });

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
