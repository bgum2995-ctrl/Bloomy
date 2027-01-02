import { SPHERES, monthTasks, someday } from './plan2027.js';
import { isDone, toggleGoal, planMonth, monthCount } from './goals.js';
import { get, todayKey } from './storage.js';
import { fundState } from './money.js';
import { listPics, savePic, deletePic } from './db.js';
import { esc, MONTHS } from './util.js';

// Карта желаний: плитка на каждую сферу. Свои картинки хранятся только в IndexedDB этого телефона.

const TILES = [
  ...SPHERES,
  { id: 'money', icon: '💰', name: 'Деньги', text: 'Копилки и накопления на год.' }
];

// Широкая плитка, чтобы 11 штук ровно легли в сетку 3 × 4.
const WIDE = ['health'];

const BG = {
  health: ['#fde4ec', '#f4a6bd'], care: ['#fff0f6', '#f7b6d2'], art: ['#fff4d6', '#ffc49b'],
  print: ['#e4f1fb', '#9cc9ee'], figma: ['#efe8fa', '#c9b6e8'], work: ['#e3f3e7', '#a8d5b4'],
  lang: ['#e4f1fb', '#c9b6e8'], drive: ['#e3f3e7', '#9cc9ee'], blog: ['#fff0f6', '#ffc49b'], fun: ['#ffeadb', '#f4a6bd'], money: ['#fff4d6', '#a8d5b4']
};

// Картинки держим в памяти как object URL, чтобы экран рисовался сразу.
const urls = {};
let loaded = null;
function loadPics() {
  if (!loaded) {
    loaded = listPics().then((list) => {
      (list || []).forEach((p) => { urls[p.id] = URL.createObjectURL(p.blob); });
    }).catch(() => {});
  }
  return loaded;
}

function allTasks(id) {
  const list = [];
  for (let m = 1; m <= 12; m++) monthTasks(m).filter((t) => t.sphere === id).forEach((t) => list.push({ ...t, m }));
  someday().filter((t) => t.sphere === id).forEach((t) => list.push({ ...t, m: 13 }));
  return list;
}

function progress(id) {
  if (id === 'money') {
    const funds = get('money').funds;
    if (!funds.length) return { pct: 0, label: 'добавь копилки' };
    const s = funds.map((f) => fundState(f));
    const have = s.reduce((a, x) => a + x.have, 0);
    const target = funds.reduce((a, f) => a + f.target, 0);
    const pct = target ? Math.min(100, Math.round((have / target) * 100)) : 0;
    return { pct, label: `${pct}%` };
  }
  const list = allTasks(id);
  const done = list.filter((t) => isDone(t.id)).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  return { pct, label: list.length ? `${done} / ${list.length}` : '' };
}

const tileStyle = (id) => {
  const [a, b] = BG[id] || BG.health;
  return urls[id] ? `background-image:url(${urls[id]})` : `background:linear-gradient(150deg, ${a}, ${b})`;
};

export function renderBoard() {
  return `
    <section class="board" aria-label="Карта желаний">
      <h2 class="board-title">Карта желаний 2027 ✨</h2>
      <div class="board-grid">
        ${TILES.map((t) => {
          const p = progress(t.id);
          return `
            <button class="wish ${WIDE.includes(t.id) ? 'wide' : ''} ${urls[t.id] ? 'has-pic' : ''}" data-wish="${t.id}" style="${tileStyle(t.id)}">
              ${urls[t.id] ? '' : `<span class="wish-ico">${t.icon}</span>`}
              <span class="wish-name">${esc(t.name)}</span>
              <span class="wish-bar"><span style="width:${p.pct}%"></span></span>
            </button>`;
        }).join('')}
      </div>
    </section>`;
}

// Уменьшаем фото до 800 px, чтобы не забивать память телефона.
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Не удалось сжать'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => reject(new Error('Не удалось открыть картинку'));
    img.src = URL.createObjectURL(file);
  });
}

function stats(id) {
  const month = todayKey().slice(0, 7);
  if (id === 'art') return `Скетчей в этом месяце: ${monthCount('sketch', month)}`;
  if (id === 'lang') return `В этом месяце: английский ${monthCount('en', month)} дн., казахский ${monthCount('kz', month)} дн.`;
  if (id === 'health') return `В этом месяце: зал ${monthCount('train', month)}, йога/прогулки ${monthCount('yoga', month)}`;
  if (id === 'work') return `Ролики выложены в этом месяце: ${monthCount('reel', month)}`;
  if (id === 'blog') return `Постов в личном блоге в этом месяце: ${monthCount('blog', month)}`;
  return '';
}

function openWish(id, onChange) {
  const t = TILES.find((x) => x.id === id);
  const modal = document.createElement('div');
  modal.className = 'modal';
  const close = () => { modal.remove(); onChange(); };

  const draw = () => {
    const p = progress(id);
    const cur = planMonth().m;
    let body = '';
    if (id === 'money') {
      const funds = get('money').funds;
      body = funds.length ? funds.map((f) => {
        const s = fundState(f);
        const pct = f.target ? Math.min(100, Math.round((s.have / f.target) * 100)) : 0;
        return `<div class="money-goal"><div class="checklist-head"><b>${esc(f.name)}</b><span class="counter">${pct}%</span></div>
          <div class="progress"><span style="width:${pct}%"></span></div><small>осталось ${s.left.toLocaleString('ru-RU')} ₸</small></div>`;
      }).join('') : '<p>Копилок пока нет.</p>';
      body += '<div class="row"><a class="btn" href="#money">Открыть «Деньги» →</a></div>';
    } else {
      const list = allTasks(id);
      const left = list.filter((t) => !isDone(t.id)).sort((a, b) => (a.m < cur) - (b.m < cur) || a.m - b.m);
      const done = list.filter((t) => isDone(t.id));
      body = `
        ${stats(id) ? `<p class="small-note">${stats(id)}</p>` : ''}
        <h3 class="wish-sub">Осталось сделать${left.length ? ` · ${left.length}` : ''}</h3>
        ${left.length ? `<ul class="tasks">${left.slice(0, 10).map((x) => `
          <li><button class="task" data-g="${x.id}"><span class="check"></span>
            <span class="task-text">${esc(x.text)}<small class="wish-month">${x.m === 13 ? 'без срока' : MONTHS[x.m - 1]}</small></span></button></li>`).join('')}</ul>
          ${left.length > 10 ? `<p class="small-note">и ещё ${left.length - 10} — в «Целях»</p>` : ''}`
          : '<p class="all-done">Всё сделано 🎉</p>'}
        ${done.length ? `<details class="month"><summary><b>Уже сделано · ${done.length}</b></summary><ul class="tasks">${done.map((x) => `
          <li><button class="task done" data-g="${x.id}"><span class="check"></span><span class="task-text">${esc(x.text)}</span></button></li>`).join('')}</ul></details>` : ''}`;
    }

    modal.innerHTML = `
      <div class="modal-box wish-box" role="dialog" aria-modal="true" aria-label="${esc(t.name)}">
        <button class="icon-btn wish-close" aria-label="Закрыть">✕</button>
        <div class="wish-hero" style="${tileStyle(id)}">${urls[id] ? '' : `<span class="wish-ico">${t.icon}</span>`}</div>
        <div class="row wish-pic-btns">
          <label class="btn">${urls[id] ? 'Сменить картинку' : 'Добавить картинку'}<input type="file" accept="image/*" hidden></label>
          ${urls[id] ? '<button class="btn" data-act="rm">Убрать</button>' : ''}
        </div>
        <h2>${t.icon} ${esc(t.name)}</h2>
        <p>${esc(t.text)}</p>
        <div class="checklist-head"><b>Прогресс года</b><span class="counter">${p.label}</span></div>
        <div class="progress"><span style="width:${p.pct}%"></span></div>
        <div class="wish-body">${body}</div>
      </div>`;

    modal.querySelector('.wish-close').onclick = close;
    modal.querySelector('a[href="#money"]')?.addEventListener('click', () => modal.remove());
    modal.querySelectorAll('[data-g]').forEach((b) => {
      b.onclick = () => {
        const open = modal.querySelector('details')?.open;
        toggleGoal(b.dataset.g);
        draw();
        if (open) modal.querySelector('details').open = true;
      };
    });
    modal.querySelector('input[type="file"]').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const blob = await shrink(file);
        await savePic({ id, blob });
        if (urls[id]) URL.revokeObjectURL(urls[id]);
        urls[id] = URL.createObjectURL(blob);
        draw();
      } catch (err) {
        alert(err.message);
      }
    };
    modal.querySelector('[data-act="rm"]')?.addEventListener('click', async () => {
      await deletePic(id);
      URL.revokeObjectURL(urls[id]);
      delete urls[id];
      draw();
    });
  };

  modal.onclick = (e) => { if (e.target === modal) close(); };
  draw();
  document.body.append(modal);
}

export function bindBoard(root, rerender) {
  root.querySelectorAll('[data-wish]').forEach((b) => {
    b.onclick = () => openWish(b.dataset.wish, rerender);
  });
  // Первая загрузка картинок — перерисовать, когда они готовы.
  if (!loaded) loadPics().then(() => { if (Object.keys(urls).length && root.querySelector('.board')) rerender(); });
}
