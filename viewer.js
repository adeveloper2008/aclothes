/* ADeveloper — интерактивный 3D-просмотр (Three.js).
   1) Если у товара указан product.model (путь к .glb/.gltf) — загружается настоящая модель.
   2) Иначе строится объёмное превью из фото макета: силуэт «надувается», спереди и сзади
      накладываются соответствующие изображения. Это НЕ скан и не точная модель изделия —
      пользователю об этом прямо сообщается. Для реальной 3D-модели положите GLB в models/.
   Работает только через веб-сервер (ES-модули и canvas не работают с file://). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// <<shape
/* Строит «подушку» из силуэта: высота плавно растёт от контура внутрь.
   Вершины на самом контуре лежат строго в плоскости z=0, а в сетку берутся только
   квадраты целиком внутри силуэта. Поэтому передняя и задняя части сходятся по общему
   контуру без щели (раньше между ними было видно просвет — «белая линия»). */
function buildShape(alpha, W, H, depth) {
  const N = W * H, INF = 1e9, dist = new Float32Array(N);
  for (let i = 0; i < N; i++) dist[i] = alpha[i] ? INF : 0;
  const D = 1.414;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let d = dist[i];
    if (x > 0) d = Math.min(d, dist[i - 1] + 1);
    if (y > 0) { d = Math.min(d, dist[i - W] + 1);
      if (x > 0) d = Math.min(d, dist[i - W - 1] + D);
      if (x < W - 1) d = Math.min(d, dist[i - W + 1] + D); }
    dist[i] = d;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x; let d = dist[i];
    if (x < W - 1) d = Math.min(d, dist[i + 1] + 1);
    if (y < H - 1) { d = Math.min(d, dist[i + W] + 1);
      if (x < W - 1) d = Math.min(d, dist[i + W + 1] + D);
      if (x > 0) d = Math.min(d, dist[i + W - 1] + D); }
    dist[i] = d;
  }
  const R = W * 0.075;
  let z = new Float32Array(N);
  for (let i = 0; i < N; i++) { const t = Math.min(1, Math.max(0, (dist[i] - 1) / R)); z[i] = t * (2 - t); }
  const blur = src => { // лёгкое сглаживание, чтобы не было ступенек
    const o = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; s += src[yy * W + xx]; n++; }
      o[y * W + x] = s / n;
    }
    return o;
  };
  z = blur(blur(z));
  for (let i = 0; i < N; i++) z[i] = z[i] * Math.min(1, Math.max(0, (dist[i] - 1.5) * 2)) * depth; // контур — строго 0
  const idx = [];
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a0 = y * W + x, b0 = a0 + 1, c0 = a0 + W, d0 = c0 + 1;
    if (dist[a0] >= 1 && dist[b0] >= 1 && dist[c0] >= 1 && dist[d0] >= 1) idx.push(a0, c0, b0, b0, c0, d0);
  }
  return { z, dist, idx };
}
// shape>>

// альфа-маска изображения в общей сетке (изображение по центру кадра шириной Wd)
function sampleAlpha(img, wk, Wd, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d');
  cx.drawImage(img, (Wd - wk) / Wd * W / 2, 0, wk / Wd * W, H);
  const px = cx.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) a[i] = px[i * 4 + 3] > 128 ? 1 : 0;
  return a;
}

function panel(img, wk, Wd, height, W, H, shape, flip) {
  const { z, idx } = shape;
  const pos = new Float32Array(W * H * 3), uv = new Float32Array(W * H * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, X = (x / (W - 1) - 0.5) * Wd;
    pos[i * 3] = X; pos[i * 3 + 1] = (0.5 - y / (H - 1)) * height; pos[i * 3 + 2] = z[i];
    uv[i * 2] = Math.min(1, Math.max(0, X / wk + 0.5)); uv[i * 2 + 1] = 1 - y / (H - 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.2, roughness: 0.92, metalness: 0, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(g, m);
  if (flip) mesh.rotation.y = Math.PI;
  return mesh;
}

export async function mountViewer(el, product) {
  const stage = el;
  const canvasWrap = document.createElement('div'); canvasWrap.style.cssText = 'position:absolute;inset:0';
  stage.appendChild(canvasWrap);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasWrap.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D-просмотр: перетащите, чтобы вращать, колесо или щипок — масштаб');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const back = new THREE.DirectionalLight(0xffffff, 1.2); back.position.set(-3, 3, -5); scene.add(back);

  const group = new THREE.Group(); scene.add(group);
  let honest = '';

  if (product.model) {
    const gltf = await new GLTFLoader().loadAsync(product.model);
    const obj = gltf.scene;
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    obj.position.sub(ctr); group.add(obj);
    group.scale.setScalar(3.2 / Math.max(size.x, size.y, size.z));
    honest = 'Загружена 3D-модель из файла GLB.';
  } else {
    const [fi, bi] = await Promise.all([loadImg(product.images.front), loadImg(product.images.back)]);
    const Hh = 3.2, depth = product.cat === 'accessories' ? 0.55 : 0.42;
    // общая маска (пересечение силуэтов): у передней и задней части один и тот же контур,
    // поэтому между ними нет щели
    const wF = Hh * fi.width / fi.height, wB = Hh * bi.width / bi.height, Wd = Math.max(wF, wB);
    const W = 200, H = Math.round(W * Hh / Wd);
    const aF = sampleAlpha(fi, wF, Wd, W, H), aB = sampleAlpha(bi, wB, Wd, W, H);
    const both = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) both[i] = aF[i] & aB[i];
    const shape = buildShape(both, W, H, depth);
    const front = panel(fi, wF, Wd, Hh, W, H, shape, false);
    const backP = panel(bi, wB, Wd, Hh, W, H, shape, true);
    group.add(front, backP);
    honest = 'Предпросмотр: объём построен из фото макета (не 3D-скан). Для точной модели нужен файл GLB.';
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.minDistance = 2.6; controls.maxDistance = 9;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = !reduced; controls.autoRotateSpeed = 1.2;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const bar = document.createElement('div'); bar.className = 'viewer-bar';
  bar.innerHTML = '<button data-v="front">Спереди</button><button data-v="back">Сзади</button><button data-v="zoom">Приблизить</button><button data-v="reset">Сброс</button>';
  stage.appendChild(bar);
  const note = document.createElement('p'); note.className = 'viewer-note'; note.textContent = honest + ' Вращайте перетаскиванием, масштаб — колесом или щипком.';
  (stage.closest('.gal') || stage.parentElement).appendChild(note);

  const goto = (az, dist) => {
    const t0 = performance.now(), a0 = controls.getAzimuthalAngle(), d0 = camera.position.length();
    let da = az - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    controls.autoRotate = false;
    const step = now => {
      const k = Math.min(1, (now - t0) / (reduced ? 1 : 550)), e = 1 - Math.pow(1 - k, 3);
      const a = a0 + da * e, d = d0 + (dist - d0) * e;
      camera.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); controls.update();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    ({ front: () => goto(0, 6.2), back: () => goto(Math.PI, 6.2), zoom: () => goto(controls.getAzimuthalAngle(), 3.2), reset: () => { goto(0, 6.2); } })[b.dataset.v]();
  });

  const resize = () => {
    const w = stage.clientWidth || 600, h = stage.clientHeight || 600;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage); resize();

  let running = true;
  const loop = () => { if (!running) return; controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); };
  loop();
  // не тратим ресурсы, когда вкладка скрыта или просмотрщик закрыт
  document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden && stage.classList.contains('on'); if (running && !was) loop(); });
  new MutationObserver(() => { const on = stage.classList.contains('on'); if (on && !running) { running = true; loop(); } else if (!on) running = false; }).observe(stage, { attributes: true, attributeFilter: ['class'] });
}
