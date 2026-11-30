(() => {
 const {el, api, go} = MONO;
 MONO.register('home', {
  label: '홈', icon: 'home',
  async render(box) {
   const head = el('div', 'head');
   const title = el('div');
   title.append(el('h1', '', 'MONO 대시보드'), el('p', '', '공개 자료로 트렌드 매거진을 탐색할 수 있습니다.'));
   head.append(title);
   box.append(head);
   const issues = await Promise.all(['magazine-fw-2026.json', 'magazine.json'].map(path => api(path)));
   const shelf = el('section');
   shelf.append(el('h2', '', '트렌드 매거진'));
   issues.forEach((issue, index) => {
    const button = el('button', 'report-row');
    button.type = 'button';
    button.onclick = () => go('magazine', '', {edition: index ? 'sample' : 'season'});
    button.append(el('strong', '', issue.title), el('span', 'report-terms', issue.keywords.join(' · ')),
     el('span', 'report-date', issue.period));
    shelf.append(button);
   });
   box.append(shelf);
  },
 });
})();
