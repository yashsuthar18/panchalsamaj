// ---------- Mobile menu ----------
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
const setMenu = open => {
  if (!header || !toggle) return;
  header.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
};
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => { if (!event.target.closest('.site-header')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
});
window.matchMedia('(min-width: 1201px)').addEventListener('change', () => setMenu(false));

// ---------- Hero slider (auto-plays, pauses on hover/focus, supports swipe) ----------
const hero = document.querySelector('.hero');
if (hero) {
  const slides = [...hero.querySelectorAll('.hero-slide')];
  const dots = [...hero.querySelectorAll('[data-slide-to]')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer;

  const show = index => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
      slide.querySelectorAll('a, button').forEach(el => { el.tabIndex = i === current ? 0 : -1; });
    });
    dots.forEach((dot, i) => dot.toggleAttribute('aria-current', i === current));
    dots[current]?.setAttribute('aria-current', 'true');
  };
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (!reduceMotion && slides.length > 1) timer = setInterval(() => show(current + 1), 6000); };

  hero.querySelector('[data-slide="prev"]')?.addEventListener('click', () => { show(current - 1); start(); });
  hero.querySelector('[data-slide="next"]')?.addEventListener('click', () => { show(current + 1); start(); });
  dots.forEach(dot => dot.addEventListener('click', () => { show(Number(dot.dataset.slideTo)); start(); }));
  hero.addEventListener('mouseenter', stop);
  hero.addEventListener('mouseleave', start);
  hero.addEventListener('focusin', stop);
  hero.addEventListener('focusout', start);

  let touchX = null, touchY = null;
  hero.addEventListener('touchstart', event => { touchX = event.touches[0].clientX; touchY = event.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', event => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    const dy = event.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { show(current + (dx < 0 ? 1 : -1)); start(); }
  }, { passive: true });

  show(0);
  start();
}

// ---------- Dialog (info messages and photo viewer) ----------
const dialog = document.querySelector('#info-dialog');
const dialogContent = dialog?.querySelector('.dialog-content');
const openDialog = (...children) => {
  if (!dialog || !dialogContent) return;
  dialogContent.replaceChildren(...children);
  dialog.showModal();
};
const element = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };

document.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => {
  setMenu(false);
  openDialog(element('h2', button.dataset.info), element('p', button.dataset.description));
}));
document.querySelectorAll('.gallery-item').forEach(item => item.addEventListener('click', () => {
  const image = document.createElement('img');
  image.src = item.dataset.image;
  image.alt = item.dataset.caption;
  openDialog(image, element('p', item.dataset.caption));
}));
dialog?.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

// ---------- Filters and search (gallery, matrimonial) ----------
document.querySelectorAll('[data-filter-group]').forEach(group => {
  const items = [...group.querySelectorAll('[data-item]')];
  const buttons = [...group.querySelectorAll('[data-filter]')];
  const search = group.querySelector('[data-search]');
  const select = group.querySelector('[data-select]');
  const empty = group.querySelector('[data-empty]');
  let category = 'all';

  const apply = () => {
    const query = (search?.value || '').trim().toLowerCase();
    const place = select?.value || '';
    let visible = 0;
    items.forEach(item => {
      const matchesCategory = category === 'all' || item.dataset.category === category;
      const matchesPlace = !place || item.dataset.category === place;
      const matchesQuery = !query || item.textContent.toLowerCase().includes(query);
      const show = matchesCategory && matchesPlace && matchesQuery;
      item.hidden = !show;
      if (show) visible++;
    });
    if (empty) empty.hidden = visible > 0;
  };

  buttons.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    buttons.forEach(b => { const active = b === button; b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
    apply();
  }));
  search?.addEventListener('input', apply);
  select?.addEventListener('change', apply);
});

// ---------- Enquiry forms: send without leaving the page ----------
document.querySelectorAll('[data-enquiry-form]').forEach(form => {
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(form)) });
      const result = await response.json();
      if (result.ok) form.reset();
      status.textContent = result.message;
    } catch {
      status.textContent = 'Your message was not sent. Please check your internet connection and try again.';
    } finally {
      submit.disabled = false;
    }
  });
  form.addEventListener('reset', () => { status.textContent = ''; });
});

// ---------- Family directory: filter villages on a side page ----------
// Village dropdown: open the chosen village straight away.
document.querySelectorAll('[data-auto-submit]').forEach(select => {
  select.addEventListener('change', () => { if (select.value) select.form.submit(); });
  select.form.querySelector('button')?.setAttribute('hidden', '');
});
// Highlighted member from search: scroll into view.
document.querySelector('.is-highlight')?.scrollIntoView({ block: 'center' });

// ---------- Floating "back to top" button ----------
const toTop = document.querySelector('[data-back-to-top]');
if (toTop) {
  const updateTop = () => { toTop.hidden = window.scrollY < 500; };
  window.addEventListener('scroll', updateTop, { passive: true });
  updateTop();
  toTop.addEventListener('click', () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });
}

// ---------- Directory tables: the whole row is clickable ----------
document.querySelectorAll('tr[data-href]').forEach(row => row.addEventListener('click', event => {
  if (event.target.closest('a, button') || window.getSelection()?.toString()) return;
  window.location.href = row.dataset.href;
}));
