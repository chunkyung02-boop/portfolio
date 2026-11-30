// 수집 관리: 기존 데이터 수집 화면(수집 현황·파일 탐색기·수집 조건)을 그대로 품고, 하위 메뉴로 화면을 고른다
(() => {
 const { el, sideItem, go } = MONO;
 const SUBS = [['status', '수집 현황'], ['files', '파일 탐색기'], ['settings', '수집 조건']];

 MONO.register('collect', {
  label: '데이터 수집', icon: 'collect', flush: true,
  async render(box, ctx) {
   const sub = SUBS.some(([id]) => id === ctx.sub) ? ctx.sub : 'status';
   const header = el('header', 'collect-head');
   const title = el('div', 'head'); title.append(el('h1', '', '데이터 수집'));
   const tabs = el('nav', 'collect-tabs'); tabs.setAttribute('aria-label', '데이터 수집 화면');
   SUBS.forEach(([id, label]) => {
    const button = el('button', 'btn', label);
    button.dataset.collectTab = id;
    button.setAttribute('aria-current', String(sub === id));
    button.onclick = () => go('collect', id);
    tabs.append(button);
   });
   header.append(title, tabs);
   const frame = el('iframe', 'frame'); frame.id = 'collect-frame'; frame.title = '데이터 수집'; frame.src = 'collect/index.html?embed=1#' + sub;
   box.append(header, frame);
  },
  // 같은 메뉴 안에서는 프레임을 다시 만들지 않고 화면만 바꿔 깜빡임을 없앤다
  async update(ctx) {
   const frame = document.getElementById('collect-frame');
   const sub = SUBS.some(([id]) => id === ctx.sub) ? ctx.sub : 'status';
   if (frame) frame.contentWindow.location.hash = sub;
   document.querySelectorAll('[data-collect-tab]').forEach(button => {
    button.setAttribute('aria-current', String(button.dataset.collectTab === sub));
   });
  },
 });
})();
