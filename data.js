/* ADeveloper — централизованные данные магазина.
   ВНИМАНИЕ: цены, остатки, состав и сроки доставки ниже — ДЕМО-ЗНАЧЕНИЯ.
   Перед запуском продаж замените их реальными. */

window.ADEV = {
  telegram: 'https://t.me/WiwoDeveloper',
  email: '[EMAIL ПРОДАВЦА]',
  freeShippingFrom: 15000,

  categories: [
    { id: 'all', label: 'Все' },
    { id: 'popular', label: 'Популярное' },
    { id: 'tshirts', label: 'Футболки' },
    { id: 'longsleeves', label: 'Лонгсливы' },
    { id: 'hoodies', label: 'Худи' },
    { id: 'jackets', label: 'Куртки' },
    { id: 'pants', label: 'Штаны' },
    { id: 'accessories', label: 'Аксессуары' },
    { id: 'new', label: 'Новое' }
  ],

  collections: [
    { id: 'new', label: 'New Arrivals', ru: 'Новинки' },
    { id: 'best', label: 'Best Sellers', ru: 'Хиты' },
    { id: 'essential', label: 'Essential Pieces', ru: 'База' },
    { id: 'limited', label: 'Limited Collection', ru: 'Лимит' }
  ],

  // Демо-стоимость доставки. Реальные тарифы появятся после подключения службы доставки.
  shipping: {
    pickup: { label: 'Пункт выдачи', price: 350, needAddress: true, addressLabel: 'Пункт выдачи или адрес' },
    courier: { label: 'Курьером до двери', price: 600, needAddress: true, addressLabel: 'Адрес доставки' },
    post: { label: 'Почта России', price: 450, needAddress: true, needPostal: true, addressLabel: 'Адрес доставки' }
  },

  // Демо-промокоды (проверяются в браузере). На продакшене проверка должна идти на сервере.
  promos: {
    ADEV10: { type: 'percent', value: 10, label: '−10%' }
  },

  sizeGuide: {
    head: ['Размер', 'Рост, см', 'Грудь, см', 'Длина, см'],
    rows: [
      ['S', '155–165', '112', '68'],
      ['M', '165–175', '116', '70'],
      ['L', '175–183', '120', '72'],
      ['XL', '183–190', '124', '74'],
      ['XXL', '190+', '128', '76']
    ],
    note: 'Демо-таблица: замените реальными замерами изделий.'
  }
};

window.PRODUCTS = [
  {
    id: 'face-hoodie',
    name: 'FACE HOODIE',
    cat: 'hoodies',
    price: 7900,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: { S: 4, M: 6, L: 5, XL: 3, XXL: 2 },
    images: { front: 'hoodie-front.png', back: 'hoodie-back.png' },
    focus: { x: 50, y: 34 },
    model: null,
    popularity: 98,
    added: '2026-11-28',
    tags: ['new', 'best', 'essential'],
    desc: 'Объёмное худи свободного кроя с кулиской и карманом-кенгуру. На груди — портрет, на спине — размытый графический принт в технике аналогового сита.',
    fabric: 'Демо: футер 3-нитка с начёсом, 80% хлопок / 20% полиэстер',
    care: 'Стирка при 30°C наизнанку, не отбеливать, не использовать сушильную машину, гладить с изнанки.'
  },
  {
    id: 'face-tee',
    name: 'FACE TEE',
    cat: 'tshirts',
    price: 3900,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: { S: 8, M: 10, L: 9, XL: 5, XXL: 3 },
    images: { front: 'tee-front.png', back: 'tee-back.png' },
    focus: { x: 50, y: 36 },
    model: null,
    popularity: 91,
    added: '2026-11-12',
    tags: ['best', 'essential'],
    desc: 'Футболка оверсайз из плотного хлопка. Фронтальный принт — портрет с эффектом растворения, на спине — крупная графика с техническими пометками.',
    fabric: 'Демо: плотный джерси 240 г/м², 100% хлопок',
    care: 'Стирка при 30°C наизнанку, не отбеливать, сушка в расправленном виде, гладить с изнанки.'
  },
  {
    id: 'face-zip-jacket',
    name: 'FACE ZIP JACKET',
    cat: 'jackets',
    price: 11900,
    sizes: ['S', 'M', 'L', 'XL'],
    stock: { S: 2, M: 3, L: 3, XL: 1 },
    images: { front: 'jacket-front.png', back: 'jacket-back.png' },
    focus: { x: 40, y: 34 },
    model: null,
    popularity: 84,
    added: '2026-12-02',
    tags: ['new', 'limited'],
    desc: 'Лёгкая куртка на молнии с отложным воротником и манжетами на резинке. Принт идёт через центральную молнию, на спине — крупная графика.',
    fabric: 'Демо: плотный хлопок-твил, подкладка — вискоза',
    care: 'Бережная стирка при 30°C или химчистка, не отжимать, не использовать сушильную машину.'
  },
  {
    id: 'adev-cup',
    name: 'ADEV CUP',
    cat: 'accessories',
    price: 1200,
    sizes: ['ONE SIZE'],
    stock: { 'ONE SIZE': 25 },
    images: { front: 'cup-front.png', back: 'cup-back.png' },
    focus: { x: 50, y: 35 },
    model: null,
    popularity: 70,
    added: '2026-12-05',
    tags: ['new', 'limited'],
    desc: 'Стакан с крышкой в фирменной графике ADeveloper. Лимитированная серия.',
    fabric: 'Демо: пищевой пластик с матовым покрытием, объём 350 мл',
    care: 'Мыть вручную тёплой водой, не использовать в посудомоечной машине и микроволновой печи.'
  }
];
