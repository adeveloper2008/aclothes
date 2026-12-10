/* ADeveloper — общий интерфейс: шапка, меню, поиск, футер, карточки, анимации. */
(function () {
  const { $, $$, esc, money, reduced } = U;
  const TG = ADEV.telegram;

  const ICON = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="17" x2="21" y2="17"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  };
  window.ICON = ICON;

  const LOGO = '<a class="logo" href="index.html" aria-label="ADeveloper — на главную">' +
    '<svg class="logo-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><line x1="12" y1="1" x2="12" y2="7"/><line x1="12" y1="17" x2="12" y2="23"/><line x1="1" y1="12" x2="7" y2="12"/><line x1="17" y1="12" x2="23" y2="12"/></svg>' +
    '<span class="logo-word"><b>AD</b>eveloper</span></a>';

  const NAV = [
    ['index.html', 'Главная', 'home'],
    ['catalog.html', 'Каталог', 'catalog'],
    ['wishlist.html', 'Избранное', 'wishlist'],
    ['cart.html', 'Корзина', 'cart'],
    ['contact.html', 'Контакты', 'contact']
  ];

  function buildHeader() {
    const el = $('#app-header'); if (!el) return;
    el.outerHTML =
      '<header class="site-header" id="site-header"><div class="hdr">' + LOGO +
      '<nav class="hdr-actions" aria-label="Действия">' +
      '<button class="icon-btn" data-open-search aria-label="Поиск">' + ICON.search + '</button>' +
      '<a class="icon-btn hide-sm" href="wishlist.html" aria-label="Избранное">' + ICON.heart + '<span class="badge" data-wish-count hidden>0</span></a>' +
      '<a class="icon-btn" href="cart.html" aria-label="Корзина">' + ICON.bag + '<span class="badge" data-cart-count hidden>0</span></a>' +
      '<a class="icon-btn hide-sm" href="' + TG + '" target="_blank" rel="noopener" aria-label="Telegram">' + ICON.tg + '</a>' +
      '<button class="icon-btn" data-open-menu aria-label="Меню" aria-expanded="false">' + ICON.menu + '</button>' +
      '</nav></div></header>' +

      // меню
      '<div class="menu" id="menu" aria-hidden="true"><div class="menu-panel" role="dialog" aria-label="Меню">' +
      '<button class="icon-btn menu-close" data-close-menu aria-label="Закрыть меню">' + ICON.close + '</button>' +
      '<ul class="menu-links">' +
      NAV.map(n => '<li><a href="' + n[0] + '"' + (document.body.dataset.page === n[2] ? ' aria-current="page"' : '') + '>' + n[1] + '</a></li>').join('') +
      '</ul>' +
      '<div class="menu-cats"><span class="eyebrow">Категории</span>' +
      ADEV.categories.filter(c => c.id !== 'all').map(c => '<a href="catalog.html?cat=' + c.id + '">' + c.label + '</a>').join('') + '</div>' +
      '<div class="menu-foot"><a class="icon-btn" href="' + TG + '" target="_blank" rel="noopener" aria-label="Telegram">' + ICON.tg + '</a>' +
      '<a href="offer.html">Оферта</a><a href="privacy.html">Конфиденциальность</a></div>' +
      '</div><div class="menu-dim" data-close-menu></div></div>' +

      // поиск
      '<div class="search" id="search" aria-hidden="true"><div class="search-box" role="dialog" aria-label="Поиск">' +
      '<div class="search-row">' + ICON.search + '<input type="search" id="search-input" placeholder="Поиск по каталогу" autocomplete="off" aria-label="Поиск по каталогу">' +
      '<button class="icon-btn" data-close-search aria-label="Закрыть поиск">' + ICON.close + '</button></div>' +
      '<div class="search-results" id="search-results"></div></div><div class="menu-dim" data-close-search></div></div>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>';
  }

  function buildFooter() {
    const el = $('#app-footer'); if (!el) return;
    el.outerHTML =
      '<footer class="site-footer"><div class="wrap foot-grid">' +
      '<div class="foot-brand">' + LOGO + '<p>Независимый стритвир-лейбл. Чёрное, тихое, с шумом.</p>' +
      '<a class="btn btn-ghost-light" href="' + TG + '" target="_blank" rel="noopener">' + ICON.tg + ' Связаться в Telegram</a></div>' +
      '<div><span class="eyebrow">Магазин</span><a href="catalog.html">Каталог</a><a href="wishlist.html">Избранное</a><a href="cart.html">Корзина</a><a href="contact.html">Контакты</a></div>' +
      '<div><span class="eyebrow">Категории</span>' +
      ADEV.categories.filter(c => ['hoodies', 'tshirts', 'jackets', 'accessories', 'new'].includes(c.id)).map(c => '<a href="catalog.html?cat=' + c.id + '">' + c.label + '</a>').join('') + '</div>' +
      '<div><span class="eyebrow">Информация</span><a href="offer.html">Публичная оферта</a><a href="privacy.html">Политика конфиденциальности</a><a href="shipping.html#delivery">Доставка</a><a href="shipping.html#returns">Возврат и обмен</a></div>' +
      '</div><div class="wrap foot-bottom"><span>© ' + new Date().getFullYear() + ' ADeveloper. Все права защищены.</span>' +
      '<a class="icon-btn" href="' + TG + '" target="_blank" rel="noopener" aria-label="Telegram">' + ICON.tg + '</a></div></footer>';
  }

  /* ---------- карточка товара ---------- */
  function cardHTML(p) {
    const w = Store.isWish(p.id);
    const sold = p.sizes.every(s => (p.stock[s] || 0) < 1);
    return '<article class="card" data-id="' + p.id + '" data-reveal>' +
      '<div class="card-media">' +
      '<a class="card-link" href="product.html?id=' + p.id + '" aria-label="' + esc(p.name) + '">' +
      '<img class="img-front" src="' + p.images.front + '" alt="' + esc(p.name) + ', вид спереди" loading="lazy">' +
      '<img class="img-back" src="' + p.images.back + '" alt="' + esc(p.name) + ', вид сзади" loading="lazy"></a>' +
      '<button class="wish' + (w ? ' on' : '') + '" data-wish="' + p.id + '" aria-pressed="' + w + '" aria-label="' + (w ? 'Убрать из избранного' : 'В избранное') + '">' + ICON.heart + '</button>' +
      '<div class="picker" hidden><span>Размер</span>' +
      p.sizes.map(s => '<button data-pick="' + p.id + '" data-size="' + s + '"' + ((p.stock[s] || 0) < 1 ? ' disabled' : '') + '>' + s + '</button>').join('') + '</div>' +
      '</div>' +
      '<div class="card-body"><a href="product.html?id=' + p.id + '" class="card-name">' + esc(p.name) + '</a>' +
      '<div class="card-price">' + money(p.price) + '</div>' +
      '<div class="card-sizes">' + p.sizes.join(' · ') + '</div>' +
      '<button class="btn btn-block" data-quick="' + p.id + '"' + (sold ? ' disabled' : '') + '>' + (sold ? 'Нет в наличии' : 'В корзину') + '</button></div></article>';
  }
  window.cardHTML = cardHTML;

  /* ---------- уведомление ---------- */
  let toastT;
  function toast(msg, link) {
    const t = $('#toast'); if (!t) return;
    t.innerHTML = esc(msg) + (link ? ' <a href="' + link[0] + '">' + link[1] + '</a>' : '');
    t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
  }
  window.toast = toast;

  /* ---------- счётчики ---------- */
  function counters() {
    const c = Store.count(), w = Store.wish().length;
    $$('[data-cart-count]').forEach(e => { e.textContent = c; e.hidden = !c; });
    $$('[data-wish-count]').forEach(e => { e.textContent = w; e.hidden = !w; });
    $$('[data-wish]').forEach(b => {
      const on = Store.isWish(b.dataset.wish);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? 'Убрать из избранного' : 'В избранное');
    });
  }
  document.addEventListener('adev:change', counters);
  window.addEventListener('storage', counters);

  /* ---------- меню и поиск ---------- */
  let lastFocus;
  function openLayer(id, focusSel) {
    const l = $('#' + id); if (!l) return;
    lastFocus = document.activeElement;
    l.classList.add('open'); l.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('lock');
    const f = focusSel && $(focusSel, l); if (f) setTimeout(() => f.focus(), 50);
  }
  function closeLayers() {
    $$('.menu.open, .search.open').forEach(l => { l.classList.remove('open'); l.setAttribute('aria-hidden', 'true'); });
    document.documentElement.classList.remove('lock');
    $$('[data-open-menu]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function runSearch(q) {
    const box = $('#search-results'); q = q.trim().toLowerCase();
    if (!q) { box.innerHTML = '<p class="muted">Начните вводить название: например, «худи» или «face».</p>'; return; }
    const catLabel = id => (ADEV.categories.find(c => c.id === id) || {}).label || '';
    const res = PRODUCTS.filter(p => (p.name + ' ' + catLabel(p.cat) + ' ' + p.desc).toLowerCase().includes(q));
    box.innerHTML = res.length ? res.map(p =>
      '<a class="s-item" href="product.html?id=' + p.id + '"><img src="' + p.images.front + '" alt=""><span><b>' + esc(p.name) + '</b><small>' + catLabel(p.cat) + '</small></span><em>' + money(p.price) + '</em></a>').join('')
      : '<p class="muted">Ничего не найдено по запросу «' + esc(q) + '».</p>';
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('button, a'); if (!t) { return; }
    if (t.matches('[data-open-menu]')) { openLayer('menu', '.menu-close'); t.setAttribute('aria-expanded', 'true'); }
    else if (t.matches('[data-close-menu], [data-close-search]')) closeLayers();
    else if (t.matches('[data-open-search]')) { openLayer('search', '#search-input'); runSearch($('#search-input').value); }
    else if (t.closest('.menu-links a, .menu-cats a, .s-item')) { document.documentElement.classList.remove('lock'); }
    else if (t.matches('[data-wish]')) {
      const on = Store.toggleWish(t.dataset.wish);
      toast(on ? 'Добавлено в избранное' : 'Убрано из избранного');
    }
    else if (t.matches('[data-quick]')) {
      const p = Store.product(t.dataset.quick);
      const avail = p.sizes.filter(s => (p.stock[s] || 0) > 0);
      if (avail.length === 1) { const r = Store.addToCart(p.id, avail[0]); toast(r.msg, r.ok ? ['cart.html', 'Корзина'] : null); }
      else { const pk = t.closest('.card').querySelector('.picker'); pk.hidden = !pk.hidden; }
    }
    else if (t.matches('[data-pick]')) {
      const r = Store.addToCart(t.dataset.pick, t.dataset.size);
      t.closest('.picker').hidden = true;
      toast(r.msg, r.ok ? ['cart.html', 'Корзина'] : null);
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'search-input') runSearch(e.target.value); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLayers();
    if (e.key === 'Tab') { // простая ловушка фокуса внутри открытого слоя
      const l = $('.menu.open, .search.open'); if (!l) return;
      const f = $$('a[href], button:not([disabled]), input', l).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- анимации ---------- */
  let io;
  function observe(root) {
    const els = $$('[data-reveal]:not(.in)', root || document);
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    io = io || new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e));
  }
  window.observeReveal = observe;

  function parallax() {
    const els = $$('[data-parallax]'); if (!els.length || reduced) return;
    let ticking = false;
    const run = () => {
      const vh = innerHeight;
      els.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const k = parseFloat(el.dataset.parallax) || 0.1;
        el.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * -k).toFixed(1) + 'px');
      });
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  }

  function pageTransitions() {
    document.body.classList.add('page-in');
    addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('page-out'); });
    if (reduced) return;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      e.preventDefault();
      document.body.classList.add('page-out');
      setTimeout(() => { location.href = a.href; }, 220);
    });
  }

  function headerScroll() {
    const h = $('#site-header'); if (!h) return;
    const f = () => h.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', f, { passive: true }); f();
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildHeader(); buildFooter(); counters(); headerScroll(); pageTransitions(); observe(); parallax();
    document.dispatchEvent(new CustomEvent('adev:ready'));
  });
})();
