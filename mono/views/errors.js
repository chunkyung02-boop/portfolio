// 개발자 · 오류: 어디서, 왜, 무엇을 하면 되는지. 원문은 접어 둔다
(() => {
 const { el, api } = MONO;
 const stamp = v => v ? v.slice(5, 16).replace('T', ' ') : '';

 function entry(item, open) {
  const row = el('article', 'dv-err' + (item.solved ? ' dv-solved' : ''));
  const where = el('header');
  where.append(el('b', '', item.task + ' › ' + item.stage), el('time', '', stamp(item.at) + (item.count > 1 ? ' · ' + item.count + '번 반복' : '')));
  const why = el('dl');
  why.append(el('dt', '', '왜'), el('dd', '', item.why), el('dt', '', '할 일'), el('dd', '', item.solved ? '그 뒤 같은 단계가 성공했어요. 지금은 할 일이 없어요.' : item.action));
  const raw = el('details'); raw.dataset.key = item.key + item.at; raw.open = open.has(raw.dataset.key);
  raw.append(el('summary', '', '오류 원문'), el('pre', '', item.raw));
  if (item.href) { const a = el('a', '', '이 실행의 흐름 보기'); a.href = item.href; raw.append(a); }
  row.append(where, why, raw);
  return row;
 }

 MONO.register('errors', {
  label: '오류', railLabel: '개발자 · 오류', icon: 'errors', bottom: true,
  async render(box) {
   const root = el('div', 'dv'); box.replaceChildren(root);
   let signature = '';
   function draw(data) {
    const open = new Set([...root.querySelectorAll('details[open]')].map(d => d.dataset.key));
    root.replaceChildren();
    const now = data.items.filter(i => !i.solved), done = data.items.filter(i => i.solved);
    root.append(el('h2', 'cm-h', '확인이 필요한 오류 ' + now.length + '건'),
     el('p', 'dv-note', '최근 ' + data.days + '일 기록 · 같은 곳의 같은 원인은 한 줄로 묶었어요. 원인 설명은 오류 문구를 규칙으로 분류한 것이에요.'));
    if (!now.length) root.append(el('p', 'rp-empty', '해결되지 않은 오류가 없어요.'));
    now.forEach(i => root.append(entry(i, open)));
    if (done.length) {
     const more = el('details', 'cm-more'); more.dataset.key = 'done'; more.open = open.has('done');
     more.append(el('summary', '', '이후 성공해 넘어간 오류 ' + done.length + '건'));
     done.forEach(i => more.append(entry(i, open))); root.append(more);
    }
   }
   async function refresh(first) {
    if (!first && (!root.isConnected || MONO.parse().section !== 'errors')) return;
    if (first || !document.hidden) {
     try {
      const data = await api('/api/dev/errors'), next = JSON.stringify(data.items);
      if (next !== signature) { signature = next; draw(data); }
     } catch (error) { if (first) root.append(el('p', 'rp-error', error.message)); }
    }
    setTimeout(() => refresh(false), 15000);
   }
   await refresh(true);
  },
 });
})();
