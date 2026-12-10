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

// поле «высоты» из альфа-канала: 0 на краю силуэта, плавно растёт внутрь
function heightField(img, W = 160) {
  const H = Math.round(W * img.height / img.width);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  let a = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] > 128 ? 1 : 0;
  const blur = (src, r) => {
    const t = new Float32Array(W * H), o = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = xx + k; if (q >= 0 && q < W) { s += src[y * W + q]; n++; } } t[y * W + xx] = s / n; }
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = y + k; if (q >= 0 && q < H) { s += t[q * W + xx]; n++; } } o[y * W + xx] = s / n; }
    return o;
  };
  let f = blur(blur(blur(a, 6), 6), 6);
  for (let i = 0; i < f.length; i++) { const v = Math.max(0, (f[i] - 0.5) * 2) * a[i]; f[i] = Math.pow(Math.min(1, v * 1.6), 0.6); }
  return { f, W, H };
}

function panel(img, height, depth, flip) {
  const aspect = img.width / img.height;
  const w = height * aspect;
  const { f, W, H } = heightField(img);
  const g = new THREE.PlaneGeometry(w, height, W - 1, H - 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, f[i] * depth);
  g.computeVertexNormals();
  const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.92, metalness: 0, side: THREE.FrontSide });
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
    const front = panel(fi, Hh, depth, false);
    const backP = panel(bi, Hh, depth, true);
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
