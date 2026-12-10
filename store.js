/* ADeveloper — состояние магазина: корзина, избранное, заказы, расчёт сумм.
   Сейчас всё хранится в localStorage. Отправка заказа вынесена в Store.submitOrder():
   чтобы подключить бэкенд, достаточно заменить её тело на fetch('/api/orders', ...). */
(function () {
  const U = {
    money: n => new Intl.NumberFormat('ru-RU').format(Math.round(n)).replace(/ /g, ' ') + ' ₽',
    esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    reduced: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  };

  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const emit = () => document.dispatchEvent(new CustomEvent('adev:change'));

  const byId = id => window.PRODUCTS.find(p => p.id === id);

  const Store = {
    product: byId,

    cart() {
      // отбрасываем позиции товаров, которых уже нет в каталоге
      return read('adev_cart', []).filter(i => byId(i.id));
    },
    count() { return this.cart().reduce((s, i) => s + i.qty, 0); },
    maxQty(id, size) { const p = byId(id); return p ? (p.stock[size] ?? 0) : 0; },
    addToCart(id, size, qty = 1) {
      const p = byId(id); if (!p) return { ok: false, msg: 'Товар не найден' };
      if (!size || !p.sizes.includes(size)) return { ok: false, msg: 'Выберите размер' };
      const max = this.maxQty(id, size);
      if (max < 1) return { ok: false, msg: 'Нет в наличии' };
      const cart = this.cart();
      const row = cart.find(i => i.id === id && i.size === size);
      if (row) {
        if (row.qty + qty > max) { row.qty = max; write('adev_cart', cart); emit(); return { ok: true, msg: 'Добавлено максимум из доступного' }; }
        row.qty += qty;
      } else cart.push({ id, size, qty: Math.min(qty, max) });
      write('adev_cart', cart); emit();
      return { ok: true, msg: 'Добавлено в корзину' };
    },
    setQty(id, size, qty) {
      let cart = this.cart();
      const max = this.maxQty(id, size);
      cart = cart.map(i => (i.id === id && i.size === size) ? { ...i, qty: Math.max(1, Math.min(qty, max)) } : i);
      write('adev_cart', cart); emit();
    },
    remove(id, size) {
      write('adev_cart', this.cart().filter(i => !(i.id === id && i.size === size))); emit();
    },
    clear() { write('adev_cart', []); emit(); },

    wish() { return read('adev_wish', []).filter(byId); },
    isWish(id) { return this.wish().includes(id); },
    toggleWish(id) {
      let w = this.wish();
      const on = !w.includes(id);
      w = on ? [...w, id] : w.filter(x => x !== id);
      write('adev_wish', w); emit();
      return on;
    },

    promo(code) {
      const c = String(code || '').trim().toUpperCase();
      return window.ADEV.promos[c] ? { code: c, ...window.ADEV.promos[c] } : null;
    },
    totals(method, promoCode) {
      const items = this.cart();
      const subtotal = items.reduce((s, i) => s + byId(i.id).price * i.qty, 0);
      const promo = this.promo(promoCode);
      const discount = promo && promo.type === 'percent' ? Math.round(subtotal * promo.value / 100) : 0;
      const after = subtotal - discount;
      const m = window.ADEV.shipping[method];
      let shipping = null; // null — способ доставки ещё не выбран
      if (m) shipping = (after >= window.ADEV.freeShippingFrom || after === 0) ? 0 : m.price;
      return { items, subtotal, discount, promo, shipping, total: after + (shipping || 0) };
    },

    orders() { return read('adev_orders', []); },
    lastOrder() {
      const id = read('adev_last_order', null);
      return this.orders().find(o => o.number === id) || null;
    },

    /* Сейчас: сохраняет заказ ТОЛЬКО в этом браузере. Ничего никуда не отправляется.
       Для продакшена: заменить тело на запрос к серверу (создание заказа, проверка цен
       и остатков на сервере, платёж, уведомления). */
    submitOrder(customer, delivery, method, promoCode) {
      const t = this.totals(method, promoCode);
      if (!t.items.length) return { ok: false, msg: 'Корзина пуста. Добавьте в корзину хотя бы один товар' };
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      const number = 'AD-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const order = {
        number, createdAt: d.toISOString(), status: 'Демо-заказ (сохранён только в вашем браузере)',
        customer, delivery: { ...delivery, method, methodLabel: window.ADEV.shipping[method].label },
        items: t.items.map(i => { const p = byId(i.id); return { id: i.id, name: p.name, size: i.size, qty: i.qty, price: p.price, image: p.images.front }; }),
        totals: { subtotal: t.subtotal, discount: t.discount, promo: t.promo ? t.promo.code : null, shipping: t.shipping, total: t.total }
      };
      write('adev_orders', [order, ...this.orders()]);
      write('adev_last_order', number);
      this.clear();
      return { ok: true, order };
    }
  };

  window.U = U;
  window.Store = Store;
})();
