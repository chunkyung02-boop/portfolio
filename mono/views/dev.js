// 개발자 메뉴는 공통 탐색 막대와 선택한 화면을 표시한다.
(() => {
 const { el } = MONO;
 const sections = [['trace', '실행 추적'], ['datamap', '데이터'], ['costs', '비용'], ['errors', '오류'], ['rawdata', '특징값 원본'], ['prompts', '프롬프트']];
 const extra = ['rawdata', 'prompts'];  // 자주 보지 않는 보조 화면

 MONO.register('dev', {
  label: '개발자', hidden: true, owns: sections.map(([id]) => id),
  async render(box, ctx) {
   const page = el('div', 'dev');
   const nav = el('nav', 'dev-nav');
   nav.setAttribute('aria-label', '개발자 메뉴');
   for (const [id, label] of sections) {
    const item = el('a', 'dev-chip' + (extra.includes(id) ? ' dev-extra' : ''), label);
    item.href = '#/' + id;
    if (id === ctx.section) item.setAttribute('aria-current', 'page');
    nav.append(item);
   }
   const panel = el('section', 'dev-sec in');
   const heading = el('h1', 'dev-title', MONO.views[ctx.section].label);
   heading.id = 'dev-heading';
   panel.setAttribute('aria-labelledby', heading.id);
   const body = el('div', 'dev-body');
   panel.append(heading, body);
   page.append(nav, panel);
   box.replaceChildren(page);
   await MONO.views[ctx.section].render(body, ctx);
  },
 });
})();
