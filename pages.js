/* ADeveloper — логика страниц. Страница определяется по <body data-page="...">. */
(function () {
  const { $, $$, esc, money } = U;
  const page = document.body.dataset.page;
  const catLabel = id => (ADEV.categories.find(c => c.id === id) || {}).label || '';
  const qs = new URLSearchParams(location.search);

  /* ---------------- ГЛАВНАЯ ---------------- */
  function home() {
    const g = $('#home-grid'); if (!g) return;
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const dt = $('#shop-date'), sh = $('#shop-ship');
    if (dt) dt.textContent = pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' – Москва';
    if (sh) sh.textContent = 'Бесплатная доставка от ' + money(ADEV.freeShippingFrom);
    let cat = 'all';
    const draw = () => {
      const list = filterByCat(PRODUCTS, cat);
      g.innerHTML = list.length ? list.map(cardHTML).join('') : emptyBlock();
      observeReveal(g);
    };
    $$('#home-cats [data-cat]').forEach(b => b.addEventListener('click', () => {
      cat = b.dataset.cat;
      $$('#home-cats [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b));
      draw();
    }));
    draw();
    document.addEventListener('adev:change', () => { /* сердечки обновляются в ui.js */ });
  }

  function filterByCat(list, cat) {
    if (cat === 'all') return list;
    if (cat === 'popular') return list.filter(p => p.popularity >= 85);
    if (cat === 'new') return list.filter(p => p.tags.includes('new'));
    return list.filter(p => p.cat === cat);
  }
  function emptyBlock(msg) {
    return '<div class="empty"><h3>' + (msg || 'Скоро в продаже') + '</h3><p>В этой категории пока нет товаров — следите за новинками.</p><a class="btn" href="' + ADEV.telegram + '" target="_blank" rel="noopener">Узнать о выходе в Telegram</a></div>';
  }

  /* ---------------- КАТАЛОГ ---------------- */
  function catalog() {
    const grid = $('#grid'); if (!grid) return;
    const st = {
      cat: ADEV.categories.some(c => c.id === qs.get('cat')) ? qs.get('cat') : 'all',
      col: ADEV.collections.some(c => c.id === qs.get('col')) ? qs.get('col') : null,
      sizes: new Set(), min: '', max: '', sort: 'new'
    };
    const sizeAll = ['S', 'M', 'L', 'XL', 'XXL'];

    $('#cats').innerHTML = ADEV.categories.map(c => '<button data-cat="' + c.id + '" aria-pressed="' + (!st.col && c.id === st.cat) + '">' + c.label + '</button>').join('');
    $('#size-chips').innerHTML = sizeAll.map(s => '<button class="chip" data-size="' + s + '" aria-pressed="false">' + s + '</button>').join('');

    const apply = () => {
      let list = st.col ? PRODUCTS.filter(p => p.tags.includes(st.col)) : filterByCat(PRODUCTS, st.cat);
      if (st.sizes.size) list = list.filter(p => [...st.sizes].some(s => p.sizes.includes(s) && (p.stock[s] || 0) > 0));
      const mn = parseInt(st.min, 10), mx = parseInt(st.max, 10);
      if (!isNaN(mn)) list = list.filter(p => p.price >= mn);
      if (!isNaN(mx)) list = list.filter(p => p.price <= mx);
      const sorters = {
        new: (a, b) => b.added.localeCompare(a.added),
        popular: (a, b) => b.popularity - a.popularity,
        asc: (a, b) => a.price - b.price,
        desc: (a, b) => b.price - a.price
      };
      list = [...list].sort(sorters[st.sort]);
      grid.innerHTML = list.length ? list.map(cardHTML).join('') : emptyBlock('Ничего не найдено');
      $('#count').textContent = list.length ? 'Найдено: ' + list.length : '';
      const colTitle = st.col ? ADEV.collections.find(c => c.id === st.col) : null;
      $('#cat-note').textContent = colTitle ? 'Подборка: ' + colTitle.label : '';
      observeReveal(grid);
      $$('#cats [data-cat]').forEach(b => b.setAttribute('aria-pressed', !st.col && b.dataset.cat === st.cat));
      const url = new URL(location.href); url.search = '';
      if (st.col) url.searchParams.set('col', st.col); else if (st.cat !== 'all') url.searchParams.set('cat', st.cat);
      history.replaceState(null, '', url);
    };

    $('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; st.cat = b.dataset.cat; st.col = null; apply(); });
    $('#size-chips').addEventListener('click', e => {
      const b = e.target.closest('[data-size]'); if (!b) return;
      st.sizes.has(b.dataset.size) ? st.sizes.delete(b.dataset.size) : st.sizes.add(b.dataset.size);
      b.setAttribute('aria-pressed', st.sizes.has(b.dataset.size)); apply();
    });
    $('#pmin').addEventListener('input', e => { st.min = e.target.value; apply(); });
    $('#pmax').addEventListener('input', e => { st.max = e.target.value; apply(); });
    $('#sort').addEventListener('change', e => { st.sort = e.target.value; apply(); });
    $('#reset').addEventListener('click', () => {
      st.cat = 'all'; st.col = null; st.sizes.clear(); st.min = st.max = ''; st.sort = 'new';
      $('#pmin').value = $('#pmax').value = ''; $('#sort').value = 'new';
      $$('#size-chips .chip').forEach(c => c.setAttribute('aria-pressed', 'false')); apply();
    });
    apply();
  }

  /* ---------------- ТОВАР ---------------- */
  function product() {
    const root = $('#pdp'); if (!root) return;
    const p = Store.product(qs.get('id'));
    if (!p) { root.innerHTML = '<div class="empty"><h3>Товар не найден</h3><a class="btn" href="catalog.html">В каталог</a></div>'; return; }
    document.title = p.name + ' — ADeveloper';
    const md = $('meta[name="description"]'); if (md) md.content = p.desc;
    const ogt = $('meta[property="og:title"]'); if (ogt) ogt.content = p.name + ' — ADeveloper';

    // структурированные данные для SEO (без выдуманных отзывов)
    const ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc, brand: { '@type': 'Brand', name: 'ADeveloper' },
      offers: { '@type': 'Offer', priceCurrency: 'RUB', price: p.price, availability: 'https://schema.org/InStock' } });
    document.head.appendChild(ld);

    const slides = [
      { key: 'front', label: 'Спереди', src: p.images.front },
      { key: 'back', label: 'Сзади', src: p.images.back }
    ];
    let cur = 0, size = null, mode = 'photo', viewerLoaded = false;

    const stock = s => p.stock[s] || 0;
    root.innerHTML =
      '<div class="gal">' +
      '<div class="gal-tabs" role="tablist"><button role="tab" data-mode="photo" aria-selected="true">Фото</button><button role="tab" data-mode="3d" aria-selected="false">3D-просмотр</button></div>' +
      '<div class="gal-stage" id="stage">' +
      slides.map((s, i) => '<div class="slide' + (s.zoom ? ' zoom' : '') + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><img src="' + s.src + '" alt="' + esc(p.name + ' — ' + s.label) + '"' +
        (s.zoom ? ' style="--ox:' + p.focus.x + '%;--oy:' + (s.oy || p.focus.y) + '%"' : '') + '></div>').join('') +
      '<button class="gal-arrow prev" aria-label="Предыдущее фото"><svg viewBox="0 0 24 24"><polyline points="15 5 8 12 15 19"/></svg></button>' +
      '<button class="gal-arrow next" aria-label="Следующее фото"><svg viewBox="0 0 24 24"><polyline points="9 5 16 12 9 19"/></svg></button>' +
      '<div class="viewer" id="viewer"></div></div>' +
      '<div class="dots" id="dots">' + slides.map((s, i) => '<button data-i="' + i + '" aria-label="' + s.label + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>').join('') + '</div>' +
      '<div class="thumbs" id="thumbs">' + slides.map((s, i) => '<button data-i="' + i + '" aria-label="' + s.label + '"' + (s.zoom ? ' class="zthumb" style="--ox:' + p.focus.x + '%;--oy:' + (s.oy || p.focus.y) + '%"' : '') + (i === 0 ? ' aria-current="true"' : '') + '><img src="' + s.src + '" alt=""></button>').join('') + '</div>' +
      '</div>' +

      '<div class="pdp-info"><div class="crumbs"><a href="catalog.html">Каталог</a> / <a href="catalog.html?cat=' + p.cat + '">' + catLabel(p.cat) + '</a></div>' +
      '<h1 style="margin-top:18px">' + esc(p.name) + '</h1><div class="pdp-price">' + money(p.price) + '</div>' +
      '<div class="pdp-label"><span>Размер</span>' + (p.sizes[0] !== 'ONE SIZE' ? '<button id="guide-open">Таблица размеров</button>' : '') + '</div>' +
      '<div class="sizes" id="sizes">' + p.sizes.map(s => '<button class="size" data-size="' + s + '" aria-pressed="false"' + (stock(s) < 1 ? ' disabled' : '') + '>' + s + '</button>').join('') + '</div>' +
      '<div class="stock" id="stock" aria-live="polite">' + (p.sizes.length === 1 ? '' : 'Выберите размер') + '</div>' +
      '<p class="pdp-desc">' + esc(p.desc) + '</p>' +
      '<div class="buy-row"><button class="btn" id="add">Добавить в корзину</button>' + wishBtn(p) + '</div>' +
      '<div class="acc"><details open><summary>Состав</summary><p>' + esc(p.fabric) + '</p></details><details><summary>Уход</summary><p>' + esc(p.care) + '</p></details>' +
      '<details><summary>Доставка и возврат</summary><p>Способы и сроки доставки — на странице <a href="shipping.html#delivery">«Доставка»</a>. Условия возврата — <a href="shipping.html#returns">«Возврат и обмен»</a>.</p></details></div>' +
      '<p class="pdp-note">Фото — макеты изделий. Цены, остатки, состав и сроки на странице — демо-данные.</p></div>' +

      '<div class="sticky-buy"><button class="btn" id="add2">Купить</button>' + wishBtn(p) + '</div>' +
      '<div class="modal" id="guide" role="dialog" aria-modal="true" aria-label="Таблица размеров"><div class="modal-box"><button class="icon-btn modal-x" data-x aria-label="Закрыть">' + ICON.close + '</button><h3>Таблица размеров</h3>' +
      '<table class="t"><thead><tr>' + ADEV.sizeGuide.head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      ADEV.sizeGuide.rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table><p class="muted" style="margin-top:14px;font-size:12px">' + ADEV.sizeGuide.note + '</p></div></div>';

    function wishBtn(p) { const w = Store.isWish(p.id); return '<button class="wish' + (w ? ' on' : '') + '" data-wish="' + p.id + '" aria-pressed="' + w + '" aria-label="В избранное">' + ICON.heart + '</button>'; }

    const show = i => {
      cur = (i + slides.length) % slides.length;
      $$('#stage .slide').forEach((s, k) => s.classList.toggle('on', k === cur));
      $$('#dots button').forEach((d, k) => d.setAttribute('aria-current', k === cur));
      $$('#thumbs button').forEach((d, k) => d.setAttribute('aria-current', k === cur));
    };
    $('#dots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
    $('#thumbs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
    $('.gal-arrow.prev').addEventListener('click', () => show(cur - 1));
    $('.gal-arrow.next').addEventListener('click', () => show(cur + 1));
    $$('#stage .zoom img').forEach(img => img.addEventListener('click', () => img.classList.toggle('out')));
    // свайп по фото
    let sx = null;
    $('#stage').addEventListener('touchstart', e => { if (mode === 'photo') sx = e.touches[0].clientX; }, { passive: true });
    $('#stage').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });

    // размеры
    const setSize = s => {
      size = s;
      $$('#sizes .size').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === s));
      const n = stock(s), el = $('#stock');
      el.className = 'stock' + (n <= 2 ? ' low' : '');
      el.textContent = n > 5 ? 'В наличии' : 'Осталось: ' + n + ' шт.';
    };
    $('#sizes').addEventListener('click', e => { const b = e.target.closest('.size'); if (b && !b.disabled) setSize(b.dataset.size); });
    if (p.sizes.length === 1 && stock(p.sizes[0]) > 0) setSize(p.sizes[0]);
    if (p.sizes.every(s => stock(s) < 1)) { $('#stock').className = 'stock out'; $('#stock').textContent = 'Нет в наличии'; $('#add').disabled = true; $('#add2').disabled = true; }

    const add = () => {
      if (!size) { const el = $('#stock'); el.className = 'stock out'; el.textContent = 'Выберите размер'; $('#sizes').scrollIntoView({ block: 'center', behavior: U.reduced ? 'auto' : 'smooth' }); return; }
      const r = Store.addToCart(p.id, size);
      toast(r.msg, r.ok ? ['cart.html', 'Корзина'] : null);
    };
    $('#add').addEventListener('click', add); $('#add2').addEventListener('click', add);

    // таблица размеров
    const gm = $('#guide');
    const go = $('#guide-open');
    if (go) go.addEventListener('click', () => gm.classList.add('open'));
    gm.addEventListener('click', e => { if (e.target === gm || e.target.closest('[data-x]')) gm.classList.remove('open'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') gm.classList.remove('open'); });

    // 3D
    $$('.gal-tabs button').forEach(b => b.addEventListener('click', async () => {
      mode = b.dataset.mode;
      $$('.gal-tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
      const photo = mode === 'photo';
      $$('#stage .slide').forEach((s, k) => s.style.visibility = photo ? '' : 'hidden');
      $$('.gal-arrow').forEach(a => a.hidden = !photo);
      $('#viewer').classList.toggle('on', !photo);
      if (!photo && !viewerLoaded) {
        viewerLoaded = true;
        const v = $('#viewer');
        try {
          const m = await import('./viewer.js');
          await m.mountViewer(v, p);
        } catch (err) {
          console.error(err);
          v.insertAdjacentHTML('beforeend', '<p class="viewer-msg">3D-просмотр сейчас недоступен (не загрузилась библиотека Three.js или страница открыта не через веб-сервер). Смотрите фото.</p>');
        }
      }
    }));
  }

  /* ---------------- ИЗБРАННОЕ ---------------- */
  function wishlist() {
    const g = $('#wish-grid'); if (!g) return;
    const draw = () => {
      const list = Store.wish().map(Store.product);
      g.innerHTML = list.length ? list.map(cardHTML).join('') :
        '<div class="empty"><h3>В избранном пока пусто</h3><p>Нажимайте на сердечко у товара, чтобы сохранить его здесь.</p><a class="btn" href="catalog.html">В каталог</a></div>';
      observeReveal(g);
    };
    draw();
    document.addEventListener('adev:change', () => { if ($$('[data-id]', g).length !== Store.wish().length) draw(); });
  }

  /* ---------------- КОРЗИНА ---------------- */
  function cart() {
    const box = $('#cart'); if (!box) return;
    const draw = () => {
      const t = Store.totals(null, null);
      if (!t.items.length) {
        box.innerHTML = '<div class="empty-cart"><h2>Корзина пуста</h2><p>Добавьте в корзину хотя бы один товар.</p><a class="btn" href="catalog.html">Перейти в каталог</a></div>';
        return;
      }
      box.innerHTML = '<div class="cart-layout"><div id="lines">' + t.items.map(i => {
        const p = Store.product(i.id), max = Store.maxQty(i.id, i.size);
        return '<div class="cart-item"><a href="product.html?id=' + p.id + '"><img src="' + p.images.front + '" alt="' + esc(p.name) + '"></a>' +
          '<div><h3>' + esc(p.name) + '</h3><div class="meta">Размер: ' + esc(i.size) + ' · ' + money(p.price) + '</div>' +
          '<div><span class="qty"><button data-dec="' + p.id + '|' + i.size + '" aria-label="Меньше"' + (i.qty <= 1 ? ' disabled' : '') + '>−</button><span aria-live="polite">' + i.qty + '</span><button data-inc="' + p.id + '|' + i.size + '" aria-label="Больше"' + (i.qty >= max ? ' disabled' : '') + '>+</button></span>' +
          '<button class="rm" data-rm="' + p.id + '|' + i.size + '">Удалить</button></div></div>' +
          '<div class="price">' + money(p.price * i.qty) + '</div></div>';
      }).join('') + '</div>' +
        '<aside class="summary"><h2>Ваш заказ</h2><div class="sum-row"><span>Товары (' + Store.count() + ')</span><span>' + money(t.subtotal) + '</span></div>' +
        '<div class="sum-row"><span class="muted">Доставка</span><span class="muted">рассчитывается при оформлении</span></div>' +
        '<div class="sum-row total"><span>Итого</span><span>' + money(t.subtotal) + '</span></div>' +
        '<a class="btn" href="checkout.html">Перейти к оформлению</a><p class="sum-note">Бесплатная доставка от ' + money(ADEV.freeShippingFrom) + ' (демо-условие).</p></aside></div>';
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const row = k => { const [id, size] = b.dataset[k].split('|'); return [id, size, Store.cart().find(i => i.id === id && i.size === size)]; };
      if (b.dataset.inc) { const [id, s, it] = row('inc'); Store.setQty(id, s, it.qty + 1); }
      else if (b.dataset.dec) { const [id, s, it] = row('dec'); Store.setQty(id, s, it.qty - 1); }
      else if (b.dataset.rm) { const [id, s] = row('rm'); Store.remove(id, s); }
      else return;
      draw();
    });
    draw();
  }

  /* ---------------- ЧЕКАУТ ---------------- */
  function checkout() {
    const form = $('#co-form'); if (!form) return;
    let method = null, promoCode = '';
    const ship = ADEV.shipping;

    $('#methods').innerHTML = Object.entries(ship).map(([k, m]) =>
      '<label class="radio"><input type="radio" name="method" value="' + k + '"><span>' + m.label + '</span><b data-ship="' + k + '"></b></label>').join('');

    const renderSummary = () => {
      const t = Store.totals(method, promoCode);
      const empty = !t.items.length;
      $('#co-empty').hidden = !empty;
      $('#co-summary').innerHTML =
        '<h2>Ваш заказ</h2>' +
        (empty ? '<p class="muted">Пока ничего нет.</p>' :
          '<div class="sum-items">' + t.items.map(i => { const p = Store.product(i.id); return '<div class="sum-item"><img src="' + p.images.front + '" alt=""><span>' + esc(p.name) + '<br><span class="muted">Размер ' + esc(i.size) + ' × ' + i.qty + '</span></span><b>' + money(p.price * i.qty) + '</b></div>'; }).join('') + '</div>') +
        '<div class="sum-row"><span>Товары</span><span>' + money(t.subtotal) + '</span></div>' +
        (t.discount ? '<div class="sum-row"><span>Промокод ' + esc(t.promo.code) + '</span><span>−' + money(t.discount) + '</span></div>' : '') +
        '<div class="sum-row"><span>Доставка</span><span>' + (t.shipping === null ? 'выберите способ' : t.shipping === 0 ? 'бесплатно' : money(t.shipping)) + '</span></div>' +
        '<div class="sum-row total"><span>Итого</span><span>' + money(t.total) + '</span></div>';
      Object.keys(ship).forEach(k => { const el = $('[data-ship="' + k + '"]'); if (el) el.textContent = (t.subtotal - t.discount >= ADEV.freeShippingFrom) ? 'бесплатно' : money(ship[k].price); });
    };

    // телефон: маска +7
    const ph = $('#phone');
    ph.addEventListener('input', () => {
      let d = ph.value.replace(/\D/g, '');
      if (d.startsWith('7') || d.startsWith('8')) d = d.slice(1);
      d = d.slice(0, 10);
      let o = '';
      if (d.length) o = '(' + d.slice(0, 3);
      if (d.length >= 3) o += ') ' + d.slice(3, 6);
      if (d.length >= 6) o += '-' + d.slice(6, 8);
      if (d.length >= 8) o += '-' + d.slice(8, 10);
      ph.value = o;
    });

    $('#methods').addEventListener('change', e => {
      method = e.target.value;
      const m = ship[method];
      $('#addr-label').textContent = m.addressLabel;
      $('#fg-postal').hidden = !m.needPostal;
      renderSummary(); clearErr($('#fg-method'));
    });

    $('#promo-apply').addEventListener('click', () => {
      const v = $('#promo').value.trim();
      const msg = $('#promo-msg');
      if (!v) { promoCode = ''; msg.textContent = ''; msg.className = 'promo-msg'; renderSummary(); return; }
      const p = Store.promo(v);
      promoCode = p ? p.code : '';
      msg.textContent = p ? 'Промокод применён: ' + p.label : 'Промокод не найден';
      msg.className = 'promo-msg ' + (p ? 'ok' : 'no');
      renderSummary();
    });

    const setErr = (fg, text) => { fg.classList.add('bad'); const e = $('.err', fg); if (e && text) e.textContent = text; };
    const clearErr = fg => fg && fg.classList.remove('bad');
    $$('.fg .inp, .chk input', form).forEach(el => el.addEventListener('input', () => clearErr(el.closest('.fg, .chk'))));
    $$('.chk input', form).forEach(el => el.addEventListener('change', () => clearErr(el.closest('.chk'))));

    const validate = () => {
      let first = null; const bad = (el, fg, msg) => { setErr(fg, msg); if (!first) first = el; };
      const v = id => $('#' + id).value.trim();
      if (v('name').length < 2) bad($('#name'), $('#fg-name'), 'Введите имя');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad($('#email'), $('#fg-email'), 'Введите корректный email');
      if (ph.value.replace(/\D/g, '').length !== 10) bad(ph, $('#fg-phone'), 'Введите номер полностью: +7 (000) 000-00-00');
      if (!/^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v('tg'))) bad($('#tg'), $('#fg-tg'), 'Укажите Telegram: от 5 символов, латиница, цифры и _');
      if (v('city').length < 2) bad($('#city'), $('#fg-city'), 'Укажите город');
      if (!method) bad($('input[name=method]'), $('#fg-method'), 'Выберите способ доставки');
      if (method && v('address').length < 5) bad($('#address'), $('#fg-address'), 'Укажите адрес или пункт выдачи');
      if (method && ship[method].needPostal && !/^\d{6}$/.test(v('postal'))) bad($('#postal'), $('#fg-postal'), 'Индекс — 6 цифр');
      if (!$('#c-pd').checked) bad($('#c-pd'), $('#fg-pd'));
      if (!$('#c-offer').checked) bad($('#c-offer'), $('#fg-offer'));
      return first;
    };

    form.addEventListener('submit', e => {
      e.preventDefault();
      const banner = $('#banner'); banner.hidden = true;
      if (!Store.cart().length) { banner.textContent = 'Ошибка: добавьте в корзину хотя бы один товар'; banner.hidden = false; banner.scrollIntoView({ block: 'center' }); return; }
      const first = validate();
      if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center', behavior: U.reduced ? 'auto' : 'smooth' }); return; }
      const tg = $('#tg').value.trim();
      const r = Store.submitOrder(
        { name: $('#name').value.trim(), email: $('#email').value.trim(), phone: '+7 ' + ph.value, telegram: tg.startsWith('@') ? tg : '@' + tg },
        { city: $('#city').value.trim(), address: $('#address').value.trim(), postal: $('#postal').value.trim(), comment: $('#comment').value.trim() },
        method, promoCode);
      if (!r.ok) { banner.textContent = 'Ошибка: ' + r.msg; banner.hidden = false; return; }
      location.href = 'confirmation.html';
    });

    document.addEventListener('adev:change', renderSummary);
    renderSummary();
  }

  /* ---------------- ПОДТВЕРЖДЕНИЕ ---------------- */
  function confirmation() {
    const box = $('#done'); if (!box) return;
    const o = Store.lastOrder();
    if (!o) { box.innerHTML = '<div class="empty-cart"><h2>Заказ не найден</h2><p>Похоже, вы открыли страницу напрямую.</p><a class="btn" href="catalog.html">В каталог</a></div>'; return; }
    const d = new Date(o.createdAt).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' });
    box.innerHTML = '<span class="eyebrow">Заказ оформлен</span><h1>Спасибо за заказ</h1><div class="num">№ ' + esc(o.number) + '</div>' +
      '<span class="status">' + esc(o.status) + '</span>' +
      '<div class="warn"><b>Демо-режим.</b> Бэкенд, оплата и доставка не подключены: заказ сохранён только в этом браузере, продавцу ничего не отправлено и деньги не списывались. Чтобы оформить реальный заказ, напишите нам в <a href="' + ADEV.telegram + '" target="_blank" rel="noopener">Telegram</a>.</div>' +
      '<div class="done-grid"><div class="box"><h3>Покупатель</h3><p>' + esc(o.customer.name) + '</p><p>' + esc(o.customer.email) + '</p><p>' + esc(o.customer.phone) + '</p><p>' + esc(o.customer.telegram) + '</p></div>' +
      '<div class="box"><h3>Доставка</h3><p>' + esc(o.delivery.methodLabel) + '</p><p>' + esc(o.delivery.city) + ', ' + esc(o.delivery.address) + '</p>' + (o.delivery.postal ? '<p>Индекс: ' + esc(o.delivery.postal) + '</p>' : '') + (o.delivery.comment ? '<p class="muted">' + esc(o.delivery.comment) + '</p>' : '') + '</div></div>' +
      '<div class="box"><h3>Состав заказа · ' + esc(d) + '</h3><div class="sum-items" style="border:0;padding:0">' +
      o.items.map(i => '<div class="sum-item"><img src="' + i.image + '" alt=""><span>' + esc(i.name) + '<br><span class="muted">Размер ' + esc(i.size) + ' × ' + i.qty + '</span></span><b>' + money(i.price * i.qty) + '</b></div>').join('') + '</div>' +
      '<div class="sum-row"><span>Товары</span><span>' + money(o.totals.subtotal) + '</span></div>' +
      (o.totals.discount ? '<div class="sum-row"><span>Промокод ' + esc(o.totals.promo) + '</span><span>−' + money(o.totals.discount) + '</span></div>' : '') +
      '<div class="sum-row"><span>Доставка</span><span>' + (o.totals.shipping ? money(o.totals.shipping) : 'бесплатно') + '</span></div>' +
      '<div class="sum-row total"><span>Итого</span><span>' + money(o.totals.total) + '</span></div></div>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:30px"><a class="btn" href="catalog.html">Продолжить покупки</a><a class="btn btn-outline" href="' + ADEV.telegram + '" target="_blank" rel="noopener">' + ICON.tg + ' Telegram</a></div>';
  }

  document.addEventListener('adev:ready', () => {
    ({ home, catalog, product, wishlist, cart, checkout, confirmation })[page]?.();
  });
})();
