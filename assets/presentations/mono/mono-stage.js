/* Layout-only enhancement. Source copy, order, evidence and numbers stay in HTML. */
(()=>{
 const frames=[...document.querySelectorAll('.frame')];
 const frame=n=>frames.find(f=>Number(f.dataset.origin)===n);
 const el=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n};
 const layout=(n,name)=>frame(n).dataset.layout=name;
 const pair=(values,labels,captions=[])=>{
  const p=el('div','comparison-strip');
  p.append(el('div','endpoint old',`<h3>${labels[0]}</h3><div class="value">${values[0]}</div><div class="comparison-caption">${captions[0]||''}</div>`),el('div','between','→'),el('div','endpoint',`<h3>${labels[1]}</h3><div class="value">${values[1]}</div><div class="comparison-caption">${captions[1]||''}</div>`));return p;
 };
 function pairChart(column){
  const bars=column.querySelector('.vbars'),labels=column.querySelector('.vlabels');
  if(!bars||!labels)return;
  const vs=[...bars.children].map(x=>x.querySelector('b').innerHTML),ls=[...labels.children];
  const names=ls.map(x=>{const c=x.cloneNode(true);c.querySelector('span')?.remove();return c.innerHTML});
  const caps=ls.map(x=>x.querySelector('span')?.innerHTML||'');
  const p=pair([vs[0],vs.at(-1)],[names[0],names.at(-1)],[caps[0],caps.at(-1)]);
  bars.replaceWith(p);labels.remove();
  if(vs.length===3)p.after(el('div','comparison-middle',`<span>${names[1]} · ${caps[1]}</span><b>${vs[1]}</b>`));
 }
 layout(1,'cover');
 const cover=frame(1),c=[...cover.children];
 ['cover-photo','cover-top','cover-title','cover-subtitle','cover-tagline','cover-meta'].forEach((name,i)=>c[i].classList.add(name));
 cover.append(el('img','cover-character'));cover.lastChild.src='assets/mono_char.png';cover.lastChild.alt='MONO 캐릭터';
 layout(2,'contents');const mascot=el('img','contents-character');mascot.src='assets/mono_char.png';mascot.alt='MONO 캐릭터';frame(2).append(mascot);
 layout(3,'service');
 const service=frame(3).querySelector('.body>.row'),figs=[...service.querySelectorAll('figure')];
 service.className='service-stage';service.removeAttribute('style');service.replaceChildren(...figs);
 figs.forEach((f,i)=>{f.removeAttribute('style');f.className=i===1?'service-main stage-image':'service-side stage-image'});
 layout(9,'architecture-original');
 layout(14,'run-expanded');
 layout(15,'gallery');layout(16,'results');layout(17,'dashboard-tour');
 layout(19,'model-cost');
 const mc=frame(19).querySelector('.body'),mcCols=[...mc.querySelector('.cols').children];
 const cost=mcCols[2],costV=[...cost.querySelectorAll('.vbars b')].map(x=>x.innerHTML);
 const feat=el('div','cost-feature');feat.append(el('h3','',cost.querySelector('h3').innerHTML),pair([costV[1],costV[0]],['Sol','Luna']));
 const detail=el('div','cost-detail');detail.append(el('div','cost-line header','<span>비교 항목</span><b>Luna</b><b>Sol</b>'));
 for(const i of [0,1,3]){const col=mcCols[i],v=[...col.querySelectorAll('.vbars b')];detail.append(el('div','cost-line',`<span>${col.querySelector('h3').innerHTML}</span><b>${v[0].innerHTML}</b><b>${v[1].innerHTML}</b>`))}
 mc.replaceChildren(feat,detail);
 mc.append(el('div','model-decision','<div><h3>선택 · Luna</h3><p>반복 정제의 비용을 우선한 선택<br>정확도와 속도는 Sol이 높거나 빠른 항목이 있음</p></div><div><h3>평가 범위</h3><p>221건 · 상품 제목에서 뽑은 임시 정답<br>사람이 사진을 보고 평가한 정확도는 아님</p></div>'));
 layout(20,'selection');[...frame(20).querySelector('.cols').children].forEach(pairChart);
 layout(21,'search');const search=frame(21).querySelector('.body'),bars=search.querySelector('.bars'),rows=[...bars.children];
 const searchPair=pair([rows[0].lastElementChild.innerHTML,rows[2].lastElementChild.innerHTML],[rows[0].firstElementChild.innerHTML,rows[2].firstElementChild.innerHTML]);
 bars.replaceWith(searchPair);searchPair.after(el('div','search-middle',`${rows[1].firstElementChild.innerHTML}<b>${rows[1].lastElementChild.innerHTML}</b>`));
 layout(22,'generation');const gen=frame(22).querySelector('.body>div');gen.classList.add('photo-depth');[...gen.children].forEach(x=>x.classList.add('stage-image'));
 layout(23,'banner');const banner=frame(23).querySelector('.body'),oldGrid=banner.children[0],bf=[...oldGrid.children];
 const bs=el('div','banner-stage');bs.append(bf[0],el('div','arrow','→'),bf[2]);bf[0].classList.add('stage-image');bf[2].classList.add('stage-image');
 const middle=bf[1];middle.className='banner-middle';
 const process=el('div','banner-process');
 const svg=banner.querySelector('svg'),mainLabels=[...svg.querySelectorAll('g:nth-of-type(2) text')],subLabels=[...svg.querySelectorAll('g:nth-of-type(3) text')];
 mainLabels.forEach((n,i)=>process.append(el('div','',`<b>${n.textContent}</b><br>${subLabels[i]?.textContent||''}`)));
 banner.replaceChildren(bs,middle,process);
 layout(24,'features');[...frame(24).querySelector('.cols').children].forEach(pairChart);
 // Different attributes/denominators are comparisons, not a before/after claim.
 frame(24).querySelectorAll('.between').forEach(n=>n.textContent='↔');
 layout(33,'closing');frame(33).querySelector('div[style*="right:0"]').classList.add('closing-photo');
 // Materials are visual motifs, not claims about model performance or garment composition.
 frames.forEach((f,i)=>{
  f.dataset.slide=i+1;
  const origin=Number(f.dataset.origin)-1;
  const material=origin<8?'drape':origin<14?'denim':origin<23?'leather':origin<29?'knit':'drape';f.dataset.material=material;
  f.prepend(el('div','material-backdrop'));
  f.querySelector('.material-backdrop').setAttribute('aria-hidden','true');
  [...f.querySelectorAll('.body>table tr,.body>.cols>div,.arch-column,.cost-line,.banner-process>div')].forEach((n,j)=>{n.classList.add('reveal');n.style.setProperty('--delay',`${.18+Math.min(j,7)*.09}s`)});
  [...f.querySelectorAll('.bar i,.vbars i')].forEach((n,j)=>n.style.setProperty('--delay',`${.35+j*.08}s`));
 });
 // Hook once the original deck controller has initialized.
 addEventListener('DOMContentLoaded',()=>{
  const originalRows=[...document.querySelectorAll('#gantt>div')];
  const chart=document.querySelector('#gantt');
  const compact=originalRows.filter((_,i)=>i%4===0).map((row,i)=>{
   const label=row;
   const bar=originalRows[i*4+2];
   const value=originalRows[i*4+3];
   if(!label||!bar||!value)return null;
   const start=(parseFloat(bar.style.left)-390)/1260*100,width=parseFloat(bar.style.width)/1260*100;
   return el('div','gantt-row',`<span>${label.textContent}</span><div class="gantt-track"><i style="left:${start}%;width:${width}%"></i></div><b>${value.textContent}</b>`);
  }).filter(Boolean);
  if(compact.length===7)chart.replaceChildren(...compact);
  document.querySelectorAll('.value').forEach(n=>{const s=el('span','',n.innerHTML);n.replaceChildren(s)});
  const button=el('button','','모션 정지 · M');button.id='motion-control';button.type='button';button.title='M: 모션 켜기/끄기 · R: 현재 장면 다시 보기';document.body.append(button);
  const toggle=()=>{const paused=document.documentElement.classList.toggle('motion-off');button.textContent=paused?'모션 재생 · M':'모션 정지 · M';button.setAttribute('aria-pressed',String(paused))};
  button.addEventListener('click',e=>{e.stopPropagation();toggle()});
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m')toggle();if(e.key.toLowerCase()==='r'){const s=document.querySelector('.slide.on');s.classList.remove('on');void s.offsetWidth;s.classList.add('on')}});
  document.querySelectorAll('#toc>div').forEach((n,i)=>{n.classList.add('reveal');n.style.setProperty('--delay',`${.2+i*.075}s`)});
  document.fonts.ready.then(()=>document.querySelectorAll('.body svg').forEach(svg=>{
   const w=svg.viewBox.baseVal.width;if(!w)return;
   svg.querySelectorAll('text').forEach(t=>{const b=t.getBBox();if(b.x+b.width>w-8)t.setAttribute('x',String(parseFloat(t.getAttribute('x')||'0')-(b.x+b.width-w+8)));if(b.x<0)t.setAttribute('x',String(parseFloat(t.getAttribute('x')||'0')-b.x))});
  }));
  let pending=false;addEventListener('pointermove',e=>{if(pending||document.documentElement.classList.contains('motion-off'))return;pending=true;requestAnimationFrame(()=>{document.documentElement.style.setProperty('--mx',(e.clientX/innerWidth-.5).toFixed(2));document.documentElement.style.setProperty('--my',(e.clientY/innerHeight-.5).toFixed(2));pending=false})});
 });
})();

document.querySelectorAll('.data-flow span').forEach((n,i)=>n.style.setProperty('--step',i));

document.querySelectorAll('.body svg path[marker-end]').forEach(path=>{
 const pulse=path.cloneNode(false);
 pulse.removeAttribute('id');
 pulse.removeAttribute('marker-end');
 pulse.classList.add('flow-pulse');
 path.after(pulse);
});
