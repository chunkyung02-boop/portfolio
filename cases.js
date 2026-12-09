/* 프로젝트 사례. 구성: 문제→해결→결과 흐름 → 전체 맥락 → 핵심 성과 → 사람·AI 역할 → 기타 → 원문. 문구는 명사형.
   숫자는 프로젝트 평가 기록·AI 활용 포트폴리오에 있는 것만 씁니다. 비교 막대는 content.js 의 evals. */
(function () {
const D = window.PORTFOLIO;
const url = id => D.projects.find(p => p.id === id).link.url;
const img = (n, alt, cap) => `<figure><img src="assets/case/${n}.jpg" alt="${alt}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
const shots = (cls, list) => `<div class="cshots ${cls}">${list.map(a => img(...a)).join('')}</div>`;
const table = (head, rows) => `<div class="tscroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const sec = (title, body) => `<div class="csec"><h4>${title}</h4>${body}</div>`;

/* 전체 맥락: 기획 → 설계 → 구현 → 배포 → 개선 */
const context = list => sec('전체 맥락', `<ol class="stages">${['기획', '설계', '구현', '배포', '개선'].map((s, i) => `<li><b>${s}</b><span>${list[i]}</span></li>`).join('')}</ol>`);

/* 비교 막대 (예전 Evaluation 섹션) */
const bars = (name) => {
  const e = D.evals.find(x => x.title === name);
  return `<figure class="evbox"><figcaption><b>${e.task}</b> · ${e.cond}</figcaption>
<ul>${e.rows.map(([n, v, t], k) => `<li${k === e.pick ? ' class="pick"' : ''}><span>${n}</span><i style="--w:${(v / e.max * 100).toFixed(1)}%"></i><b>${t}</b></li>`).join('')}</ul>
<p><b>${e.big}</b> ${e.label}</p><p class="limit">한계 · ${e.limit}</p></figure>`;
};

/* 문제 → 해결 → 결과 (아이콘) */
const ICONS = [
  ['문제', '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>'],
  ['해결', '<path d="M14.6 6.2a4.2 4.2 0 0 0-5.3 5.3L4 16.8 7.2 20l5.3-5.3a4.2 4.2 0 0 0 5.3-5.3l-2.7 2.7-3-.2-.2-3z"/>'],
  ['결과', '<path d="M4 17l5.5-5.5 3.5 3L20 7M14.5 7H20v5.5"/>']
];
const flow = steps => `<ol class="flow">${steps.map((t, i) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[i][1]}</svg><span>${ICONS[i][0]}</span><b>${t}</b></li>`).join('')}</ol>`;

/* 핵심 성과: 흐름 + 근거 + 말풍선(시행착오·버린 대안·고려사항) */
const main = (title, flows, evidence, notes) => `<div class="cmain">
<h4>${title}</h4>${flows.map(flow).join('')}
<div class="mbody"><div class="mev">${evidence}</div><ul class="notes">${notes.map(([k, t]) => `<li><b>${k}</b>${t}</li>`).join('')}</ul></div></div>`;

/* 사람 · AI · 코드 역할 분담 (스윔레인) */
const LANES = ['사람', 'AI', '코드'];
const lanes = steps => sec('사람 · AI 역할', `<div class="tscroll"><div class="lanes" style="--n:${steps.length}">
${LANES.map((lane, r) => `<b style="grid-row:${r + 1}">${lane}</b>` + steps.map((s, c) => `<span class="${s[0] === r ? 'on l' + r : ''}" style="grid-row:${r + 1};grid-column:${c + 2}">${s[0] === r ? `${s[1]}<small>${s[2] || ''}</small>` : ''}</span>`).join('')).join('')}
</div></div>`);

const rest = rows => sec('기타 작업', table(['항목', '내용'], rows));
const links = list => `<p class="clinks">${list.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</p>`;

const head = (name, meta, summary, stats) => `<div class="chead"><h3>${name}</h3><p class="cmeta">${meta}</p>${flow(summary)}</div>
<dl class="cstats">${stats.map(([n, l]) => `<div><dt>${n}</dt><dd>${l}</dd></div>`).join('')}</dl>`;

const mono =
  head('MONO', '2026.11 – 12 · 개인 · 기획·에이전트 설계·구현·대시보드', ['MD의 반복 트렌드 조사', 'AI 에이전트 자동화', '매거진 1회 5.3분 · $0.338'],
    [['766건', '하루 평균 자동 수집 · 6개 플랫폼'], ['−76%', '매거진 1회 비용'], ['65.4%', '상품 검색 적중 · 키워드 36.1%']]) +
  context(['MD 반복 업무', '총괄·보조 AI + 사람 승인', '수집 → 선별 → 조사 → 작성 → 검수', '대시보드 버튼 실행', '비용·시간 장부 기반 절감']) +
  main('매거진 비용 절감', [['1회 $1.41 · AI 126회 호출', '집계는 코드 · 조사는 저가 모델', '$0.338 · 54회 (−76%)']],
    table(['단계', '바꾼 것', '비용'], [['글감 후보 찾기', '코드 집계 · AI 선택', '$0.687 → $0.069'], ['반복 조사', 'Sol → Luna', '$0.735 → $0.074'], ['지시문', '역할별 파일 14개로 분리', '무수정 적용']]),
    [['대안 비교', '정제 221건: Sol 96% · $0.423 / Luna 92% · $0.054'], ['트레이드오프', '정확도 −4%p · 비용 1/8 → Luna'], ['버린 대안', 'GPT 이미지 API 장당 $0.184 → 내 PC ComfyUI $0 (70초 → 76초)']]) +
  main('근거 검수 · 상품 검색', [['지어낸 숫자·유래', '원문 대조', '문장별 출처 연결'], ['키워드 검색 한계', '사진 검색', '적중 36.1 → 65.4%']],
    bars('MONO') + shots('two', [['mag_2', '원고와 근거 출처가 붙은 매거진 화면', '문장별 출처 매거진'], ['dash_trace', '실행 1회의 흐름도', '실행 추적 · 단계별 비용']]),
    [['시행착오', '전체 재작성 → 오류 부분만 1회 수정'], ['시행착오', '긴 글 리포트 → 사진·관찰·출처 한 화면']]) +
  lanes([[2, '6곳 수집·중복 제거', '매일 09:30'], [1, '선별·특징 추출', '내 PC AI · Luna'], [1, '조사·원고', 'Luna · Sol'], [1, '사실 검수', 'Luna'], [0, '상품 승인', '담당자'], [1, '문구·화보', 'Sol · 내 PC AI']]) +
  rest([['기획전 초안', '상품 매칭 → 문구·배너·화보'], ['운영 대시보드', '모든 AI 호출의 비용·시간·상태 기록'], ['수집량', '14일 10,729건 → 신규 4,569 → 통과 3,430']]) +
  links([['체험하기', url('mono')], ['발표 자료', 'assets/presentations/mono/index.html']]);

const kuc =
  head('Kucanto', '2026.10 – 11 · 2인 · 재료 판정 모델·평가 데이터·음성 UX', ['유료 AI 호출 비용', '내 PC 모델 우선', '589 → 61회 · 정답률 유지'],
    [['−89.6%', '유료 AI 호출'], ['91.2%', '정답률 · 1,459문제'], ['0.3초', '재료 사진 1장 판독']]) +
  context(['댓글 4,049개 → 대체 재료 질문 87개', '사진은 내 PC AI · 진행은 서버', '410문제 시험 · 모델 선정', '체험 링크 공개', '변수 하나씩 재측정']) +
  main('재료 판정 비용 절감', [['매 사진 외부 API 전송', '로컬 우선 · 실패 시 유료 AI', '589 → 61회 · 91.1 → 91.2%']],
    table(['모델 · 410문제', '정답률', '1장', '결정'], [['Gemini 3.1 flash-lite', '96%', '2.0초', '속도 탈락'], ['d3:9b (내 PC)', '93%', '0.8초', '후보'], ['d3:4b (내 PC)', '92%', '0.3초', '1차 판독'], ['gpt-5.4-mini', '90%', '1.5초', '재확인'], ['qwen3.5:4b (내 PC)', '86%', '1.0초', '기준 미달']]) + bars('Kucanto'),
    [['버린 대안', '정답률 1위 모델 · 2.0초 지연'], ['고려사항', '익힘 판정 제외 · 31문제 중 18~22개'], ['남은 한계', '실사용 요리 완주 미확인']]) +
  main('재료 인식 개선', [['삶은 당면 · 작은 라벨 누락', '질문 · 사진 크기 수정', '당면 28 → 30장 · 라벨 90.7 → 94.3%']],
    shots('three', [['kc_dangmyeon_dry', '마른 당면', '마른 당면'], ['kc_dangmyeon_cooked', '삶은 당면', '삶은 당면'], ['kc_soy', '간장 병 라벨', '병 라벨']]),
    [['수정', '"모양이 변한 것" 추가 · 640 → 960px'], ['한계', '소규모 문제 · 동일 시험 재측정']]) +
  lanes([[0, '댓글 조사·질문 확정'], [0, '통과 기준 설정', '90%'], [1, '재료 판독', 'd3:4b'], [1, '재확인', 'gpt-5.4-mini'], [2, '단계 진행·레시피', '서버']]) +
  rest([['음성 명령', '"헤이 쿠마" 후 15초 청취 · 실사용 미확인'], ['요리 대화', '지시문 2줄 · 15문제 중 14 → 15'], ['화면', '레시피 추천 · 재료 확인 · 조리 안내']]) +
  links([['체험하기', url('kucanto')], ['발표 자료', 'assets/presentations/project-deck.html?project=kucanto']]);

const tini =
  head('티니핑 판별기', '2026.09 · 2인 · 모델 선정·학습·평가·수집 도구·자동 재학습', ['닮은 캐릭터 68종 오답', '확신 부족 시 후보 3종', '시험 정확도 98.8%'],
    [['98.8%', '시험 이미지 1,360장'], ['99.84%', '이름을 즉답한 경우'], ['30→0.6초', '학습 사진 1장 수집']]) +
  context(['질문글 877건 중 83% 이름 문의', '두 판별 방식 + 확신 기준', '수집 도구 · 학습 · 교차 시험', '웹 공개', '새벽 자동 재학습']) +
  main('모델 선정 · 답변 규칙', [['닮은 캐릭터 단정 오답', '3종 교차 시험 · 일치 + 확신 0.6', '98.8% · 장난감 800장 94.0%']],
    bars('Tiniping Classifier') + shots('five', [['tp_toy0', '원본', '원본 94.0%'], ['tp_toy1', '빛 반사', '빛 반사 92.1%'], ['tp_toy2', '흔들림', '흔들림 85.8%'], ['tp_toy3', '어두움', '어두움 93.0%'], ['tp_toy4', '비스듬히', '비스듬히 94.0%']]),
    [['판단', '1·2위 편차 중복 → 그림체 변화에 강한 계열'], ['남은 약점', '흔들린 사진 85.8%']]) +
  main('학습 데이터 검수', [['사람 사진 · 92% 확신 오판', '유사도 0.85 미만 제외', '캐릭터별 격차 3.4 → 1.7배']],
    shots('four', [['tp_prince0', '사람 사진', '사람 0.78'], ['tp_prince1', '사람 사진', '사람 0.79'], ['tp_prince2', '사람 사진', '사람 0.78'], ['tp_prince3', '왕자핑', '왕자핑 0.97']]),
    [['시행착오', '확신 점수 단독 → 오답 혼입']]) +
  lanes([[2, '사진 수집', '수집 도구'], [0, '검수 기준 설정', '0.85'], [1, '특징 추출·판별', 'SigLIP2'], [2, '자동 재학습', '매일 새벽']]) +
  rest([['도감', '발견 캐릭터 모음'], ['시험 조건', '장난감·흔들림 별도 시험']]) +
  links([['체험하기', url('tiniping')], ['발표 자료', 'assets/presentations/project-deck.html?project=tiniping']]);

const voc =
  head('사용자 의견 반영', '2026.09 – 12 · 멍물 · 티니핑 · NOLDA', ['사용자 의견 11건', '분류 → 수정', '7건 반영 · 확인 지표 설정'],
    [['70명', '이용자'], ['11건', '정리한 의견 · 멍물'], ['7건', '반영 완료']]) +
  main('길 안내 개선 시험', [['바다 → 육지 이동법 혼란', '승하선 키 표시 확대', '효과 측정 전 · 20명 이상 비교 예정']],
    table(['사용자 의견', '해결', '상태'], [['휴대폰에서 상호작용 키가 안 눌림', '터치 버튼', '반영'], ['세로 화면 혼란', '안내 문구 수정', '반영'], ['이동이 느림', '속도 80–160% 설정', '반영'], ['돗자리·폭죽 위치 제한', '서 있는 자리·방향 조준', '반영'], ['유람선 승선 불가', '물에서 승선 가능', '반영'], ['다른 사용자 안 보임', '지도에 위치 점', '반영'], ['소리 안 들림', '환경음 조정', '반영'], ['육지 가는 법 모름', '키 안내 강조', '측정 전'], ['소통 방법 없음', '짧은 감정 표현', '미완'], ['갑작스러운 밤', '노을 구간·예고', '미완'], ['상어가 무서움', '거리 늘리기', '미완']]),
    [['지표', '동일 의견 재발 수 · 방문당 3분 24초(수정 전)']]) +
  links([['멍물 열기', url('meongmul')], ['NOLDA 열기', url('nolda')]]);

const ppt =
  head('AI PPT 제작 강의', '2026.10.08 · POTENUP AI 4기 강사진·수강생', ['PPT 제작 3~4일', '규칙 문서화 · 강의', '제작 2일'],
    [['1시간', '강의'], ['34장', '강의 자료'], ['3~4→2일', '발표 PPT 제작 기간']]) +
  sec('강의 내용', shots('three', [['ppt_read', '가독성 장', '가독성 · 1초에 핵심'], ['ppt_design', '디자인 장', '디자인 · 규칙 문서로 통일'], ['ppt_fast', '효율 장', '효율 · 3장 먼저 확인']]));

const tabs = [['mono', 'MONO', '트렌드 에이전트', mono], ['kucanto', 'Kucanto', '음성 요리 코치', kuc], ['tiniping', '티니핑', '이미지 판별', tini], ['voc', '사용자 의견', '개선 기록', voc], ['ppt', 'PPT 강의', '설명력', ppt]];

window.CASES = `<section class="cases" id="case"><div class="wrap"><h2>Case Study</h2><div class="clayout">
<div class="cpanels">${tabs.map(([id, , , body], i) => `<article class="case" id="case-${id}" role="tabpanel" aria-labelledby="tab-${id}"${i ? ' hidden' : ''}>${body}</article>`).join('')}</div>
<nav class="crail" role="tablist" aria-label="프로젝트 선택" aria-orientation="vertical">${tabs.map(([id, name, kind], i) => `<button type="button" role="tab" id="tab-${id}" data-id="${id}" data-analytics-click="case:${id}" aria-controls="case-${id}" aria-selected="${!i}"><b>${name}</b><span>${kind}</span></button>`).join('')}</nav>
</div></div></section>`;

/* 선택한 프로젝트 하나만 보여 준다 */
window.initCases = () => {
  const root = document.getElementById('case');
  if (!root) return;
  const buttons = [...root.querySelectorAll('[role="tab"]')];
  const show = (id, scroll) => {
    if (!buttons.some(b => b.dataset.id === id)) return;
    buttons.forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-selected', String(on)); document.getElementById('case-' + b.dataset.id).hidden = !on; });
    if (scroll) {
      const top = root.querySelector('.clayout').getBoundingClientRect().top + scrollY - 104;
      if (scrollY > top || scroll === 'always') window.scrollTo({ top, behavior: 'auto' });
    }
  };
  buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.id, true)));
  const fromHash = () => { if (location.hash.startsWith('#case-')) show(location.hash.slice(6), 'always'); };
  addEventListener('hashchange', fromHash);
  fromHash();
};
})();
