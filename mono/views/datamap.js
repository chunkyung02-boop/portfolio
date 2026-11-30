// 개발자 · 데이터: 수집한 자료가 어느 파일에서 어느 DB 테이블로 갔고, 한 줄이 어떻게 생겼는지
(() => {
 const { el, api, n } = MONO;
 const stamp = v => v ? v.slice(5, 16).replace('T', ' ') : '-';
 function state(t) {
  if (t.error) return ['bad', '조회 실패'];
  if (t.sync_error) return ['bad', '저장 실패'];
  return ['ok', '자동 저장'];
 }
 function table(headers, rows) {
  const t = el('table', 'cm-table'), head = el('tr');
  headers.forEach(h => head.append(el('th', '', h)));
  const th = el('thead'); th.append(head);
  const body = el('tbody'); rows.forEach(r => body.append(r));
  t.append(th, body);
  const scroll = el('div', 'cm-scroll'); scroll.append(t); return scroll;
 }

 MONO.register('datamap', {
  label: '데이터', railLabel: '개발자 · 데이터', icon: 'rawdata', bottom: true,
  async render(box) {
   const root = el('div', 'dv'); box.replaceChildren(root);
   let data;
   try { data = await api('/api/dev/storage'); } catch (error) { root.append(el('p', 'rp-error', error.message)); return; }
   const path = el('ol', 'dv-path');
   for (const [title, text] of [['수집', '수집 도구가 사이트에서 가져와요'], ['이 PC 파일', '데이터/플랫폼, 데이터/기록 폴더'], ['DB (Supabase)', '아래 테이블과 파일 저장소'], ['에이전트', '정제·특징 추출·매거진이 읽어요']]) {
    const li = el('li'); li.append(el('b', '', title), el('small', '', text)); path.append(li);
   }
   root.append(path);
   const failed = data.tables.filter(t => t.sync_error || t.error);
   if (failed.length) { const p = el('p', 'dv-error', failed.map(t => t.table).join(', ') + ' 저장·조회에 문제가 있어요. '); const a = el('a', '', '원인 보기'); a.href = '#/errors'; p.append(a); root.append(p); }
   const sample = el('section', 'dv-sample'); sample.setAttribute('aria-live', 'polite');
   const buttons = [];
   async function show(t, button) {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    sample.replaceChildren(el('h2', 'cm-h', t.table + ' · 가장 최근 1줄'), MONO.skeleton(6));
    try {
     const got = await api('/api/dev/storage?table=' + t.table);
     if (button.getAttribute('aria-pressed') !== 'true') return;
     const rows = got.columns.map(c => { const tr = el('tr'); tr.append(el('td', '', c.name), el('td', '', c.type), el('td', 'wrap dv-value', c.value === null || c.value === '' ? '(비어 있음)' : String(c.value))); return tr; });
     sample.lastChild.replaceWith(rows.length ? table(['칸 이름', '형식', '실제 값'], rows) : el('p', 'dv-note', '저장된 줄이 없어요.'));
     sample.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) { sample.lastChild.textContent = error.message; }
   }
   const rows = data.tables.map(t => {
    const tr = el('tr'), first = el('td');
    const b = el('button', 'dv-table', t.table); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.onclick = () => show(t, b); buttons.push(b); first.append(b);
    const [kind, label] = state(t), mark = el('td'), s = el('span', 'ax-status ax-' + kind); s.append(el('i'), label); mark.append(s);
    tr.append(first, el('td', '', t.title), el('td', 'num', t.rows === null ? '-' : n(t.rows)), el('td', '', stamp(t.updated)), mark, el('td', '', t.writer), el('td', 'wrap', t.file));
    return tr;
   });
   root.append(el('h2', 'cm-h', '저장 위치'), el('p', 'dv-note', '테이블 이름을 누르면 실제 한 줄이 아래에 보여요. 건수와 갱신 시각은 ' + stamp(data.checked) + '에 DB에서 읽었어요. 갱신 시각은 새 자료나 바뀐 자료가 들어간 때예요.'),
    table(['DB 테이블', '담는 것', '줄 수', 'DB 마지막 갱신', '상태', '넣는 쪽', '이 PC의 원본'], rows), sample);
   const more = el('p', 'dv-note', '사진별 특징값과 원본 파일은 '); const a = el('a', '', '특징값 원본'); a.href = '#/rawdata'; more.append(a, '에서 볼 수 있어요.'); root.append(more);
  },
 });
})();
