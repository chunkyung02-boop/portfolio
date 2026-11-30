// 리퀴드 글래스 변위 지도: 레일 크기에 맞춰 가장자리만 안쪽으로 휘는 지도를 그려 SVG 필터에 넣는다
// 빨강 = 가로로 밀 양, 초록 = 세로로 밀 양, 128 = 그대로. 가운데는 맑고 가장자리(bezel)만 굴절된다
(() => {
 const BEZEL = 18;

 function buildMap(w, h, radius) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < h; y++) {
   for (let x = 0; x < w; x++) {
    // 둥근(또는 거의 각진) 사각형까지의 거리와 바깥 방향: 모서리가 각져도 네 변 모두에서 굴절된다
    const px = x + .5 - w / 2, py = y + .5 - h / 2;
    const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    let nx, ny, edge;
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l * Math.sign(px); ny = qy / l * Math.sign(py); edge = r - l; }
    else if (qx > qy) { nx = Math.sign(px); ny = 0; edge = -qx; }
    else { nx = 0; ny = Math.sign(py); edge = -qy; }
    let dx = 0, dy = 0;
    if (edge < BEZEL) {
     const t = 1 - Math.max(edge, 0) / BEZEL;
     const strength = t * t * (3 - 2 * t);  // 안쪽에서 부드럽게 시작해 가장자리에서 가장 크게 휜다
     dx = -nx * strength; dy = -ny * strength;
    }
    const i = (y * w + x) * 4;
    image.data[i] = 128 + dx * 127;
    image.data[i + 1] = 128 + dy * 127;
    image.data[i + 2] = 128;
    image.data[i + 3] = 255;
   }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
 }

 // 유리 필터 한 벌(변위 지도 + 색 번짐)을 요소마다 따로 만든다. 레일과 상단 탭 막대가 크기가 달라서
 const keys = {};
 function ensureFilter(id) {
  let filter = document.getElementById(id);
  if (filter) return filter;
  const base = document.getElementById('mono-glass');
  filter = base.cloneNode(true); filter.id = id;
  filter.querySelector('feImage').id = id + '-map';
  base.parentNode.append(filter);
  return filter;
 }
 function glass(el, id) {
  if (!el) return;
  const filter = ensureFilter(id);
  const map = filter.querySelector('feImage');
  const box = el.getBoundingClientRect();
  const w = Math.round(box.width), h = Math.round(box.height);
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16;
  const key = `${w}x${h}x${radius}`;
  if (!w || !h || keys[id] === key) return;
  keys[id] = key;
  for (const node of [filter, map]) { node.setAttribute('width', w); node.setAttribute('height', h); }
  map.setAttribute('href', buildMap(w, h, radius));
 }
 function update() {
  glass(document.querySelector('.rail'), 'mono-glass');
  glass(document.querySelector('.topbar'), 'mono-glass-top');
 }

 // 레일 뒤만 비치게: 왼쪽 여백 전체를 흰 면으로 덮고 레일 모양만 구멍을 뚫는다
 function updateCover() {
  const rail = document.querySelector('.rail');
  const main = document.getElementById('main');
  if (!rail || !main) return;
  let cover = document.getElementById('glass-cover');
  if (!cover) { cover = document.createElement('div'); cover.id = 'glass-cover'; cover.setAttribute('aria-hidden', 'true'); document.body.append(cover); }
  const r = rail.getBoundingClientRect();
  const left = main.getBoundingClientRect().left + parseFloat(getComputedStyle(main).paddingLeft);
  const h = innerHeight;
  const rr = Math.min(parseFloat(getComputedStyle(rail).borderTopLeftRadius) || 20, r.width / 2);
  const x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
  const hole = `M${x0 + rr} ${y0} H${x1 - rr} A${rr} ${rr} 0 0 1 ${x1} ${y0 + rr} V${y1 - rr} A${rr} ${rr} 0 0 1 ${x1 - rr} ${y1} H${x0 + rr} A${rr} ${rr} 0 0 1 ${x0} ${y1 - rr} V${y0 + rr} A${rr} ${rr} 0 0 1 ${x0 + rr} ${y0} Z`;
  cover.style.width = left + 'px';
  const prism = document.getElementById('glass-prism');
  if (prism) { prism.style.left = x0 + 'px'; prism.style.top = y0 + 'px'; prism.style.width = r.width + 'px'; prism.style.height = r.height + 'px'; prism.style.bottom = 'auto'; prism.style.borderRadius = rr + 'px'; prism.style.clipPath = 'inset(0 round ' + rr + 'px)'; }
  cover.style.clipPath = `path(evenodd, 'M0 0 H${left} V${h} H0 Z ${hole}')`;
 }

 let timer = 0;
 addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { update(); updateCover(); }, 120); });
 const start = () => {
  // 레일 뒤에 항상 깔아 두는 프리즘 빛: 본문에 사진이 없어도 유리 굴절이 보이게 한다
  if (!document.getElementById('glass-prism')) { const p = document.createElement('div'); p.id = 'glass-prism'; p.setAttribute('aria-hidden', 'true'); document.body.append(p); }
  update(); updateCover();
  // 화면을 바꿀 때마다 상단 탭 막대가 새로 만들어지므로 크기를 다시 잰다
  const main = document.getElementById('main');
  if (main) new MutationObserver(() => requestAnimationFrame(() => { update(); updateCover(); })).observe(main, { childList: true });
 };
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
 else start();
})();
