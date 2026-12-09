/* 프로젝트 사례. 구성: 결론 → 전체 맥락 → 핵심 성과(문제·판단·결과) → 사람과 AI의 역할 → 그 밖 → 원문.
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

/* 핵심 성과: 문제 → 판단 → 결과 + 말풍선(시행착오·버린 대안·고려사항) */
const main = (title, conclusion, problem, judge, result, evidence, notes) => `<div class="cmain">
<h4>${title}</h4><p class="concl">${conclusion}</p>
<dl class="pjr"><div><dt>문제</dt><dd>${problem}</dd></div><div><dt>판단</dt><dd>${judge}</dd></div><div><dt>결과</dt><dd>${result}</dd></div></dl>
<div class="mbody"><div class="mev">${evidence}</div><ul class="notes">${notes.map(([k, t]) => `<li><b>${k}</b>${t}</li>`).join('')}</ul></div></div>`;

/* 사람 · AI · 코드 역할 분담 (스윔레인) */
const LANES = ['사람', 'AI', '코드'];
const lanes = steps => sec('사람과 AI의 역할', `<div class="tscroll"><div class="lanes" style="--n:${steps.length}">
${LANES.map((lane, r) => `<b style="grid-row:${r + 1}">${lane}</b>` + steps.map((s, c) => `<span class="${s[0] === r ? 'on l' + r : ''}" style="grid-row:${r + 1};grid-column:${c + 2}">${s[0] === r ? `${s[1]}<small>${s[2] || ''}</small>` : ''}</span>`).join('')).join('')}
</div></div>`);

const rest = rows => sec('그 밖의 작업', table(['항목', '내용'], rows));
const links = list => `<p class="clinks">${list.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</p>`;

const head = (name, meta, conclusion, stats) => `<div class="chead"><h3>${name}</h3><p class="cmeta">${meta}</p><p class="cline">${conclusion}</p></div>
<dl class="cstats">${stats.map(([n, l]) => `<div><dt>${n}</dt><dd>${l}</dd></div>`).join('')}</dl>`;

const mono =
  head('MONO', '2026.11 – 12 · 개인 · 기획·에이전트 설계·구현·대시보드', '패션 MD의 트렌드 조사를 AI 에이전트로 옮겨, 매거진 1회를 5.3분 · $0.338에 만든다',
    [['766건', '하루 평균 자동 수집 · 6개 플랫폼'], ['−76%', '매거진 1회 비용'], ['65.4%', '상품 검색 적중 · 키워드 36.1%']]) +
  context(['MD가 매일 직접 찾고 근거를 정리하는 반복', '총괄 AI + 보조 AI, 판단 전엔 사람 승인', '수집 → 선별 → 조사 → 작성 → 검수', '웹 대시보드 버튼 하나로 실행', '비용·시간을 장부로 보고 단계별 절감']) +
  main('매거진 비용', 'AI가 세던 일을 코드로 옮겨 1회 비용을 76% 줄였다',
    '매거진 1회 $1.41, AI 호출 126회', '세기·모으기는 코드, 반복 조사는 저가 모델, 판단과 글만 고급 모델', '$0.338 · 54회 (11.25 5회 평균 → 11.27–12.02 16회 평균)',
    table(['단계', '바꾼 것', '비용'], [['글감 후보 찾기', '코드가 세고 AI는 고르기만', '$0.687 → $0.069'], ['반복 조사', 'Sol → Luna', '$0.735 → $0.074'], ['지시문', '역할별 파일 14개로 분리', '코드 수정 없이 적용']]),
    [['대안 비교', '정제 221건: Sol 96% · $0.423 / Luna 92% · $0.054'], ['트레이드오프', '정확도 4%p를 내주고 비용 약 1/8인 Luna 채택'], ['버린 대안', 'GPT 이미지 API 장당 $0.184 → 내 PC ComfyUI $0 (70초 → 76초)']]) +
  main('근거 검수와 검색', '지어내는 문제는 원문 대조로, 상품 매칭은 사진 검색으로 풀었다',
    'AI가 숫자·유래를 지어내고 광고가 근거에 섞임', '숫자는 코드가 집계, 문장마다 원문 연결, 다른 AI가 대조', '사진 검색 65.4% (키워드 36.1%)',
    bars('MONO') + shots('two', [['mag_2', '원고와 근거 출처가 붙은 매거진 화면', '문장마다 출처가 붙은 매거진'], ['dash_trace', '실행 1회의 흐름도', '실행 1회 추적: 어느 단계에 돈이 드는지']]),
    [['시행착오', '검수에서 틀리면 전체를 다시 써서 낭비 → 틀린 곳만 1회, 또 틀리면 제외'], ['시행착오', '긴 글 리포트는 안 읽힘 → 사진·관찰·출처를 한 화면에 조립']]) +
  lanes([[2, '6곳 수집·중복 제거', '매일 09:30'], [1, '선별·특징 추출', '내 PC AI · Luna'], [1, '조사·원고', 'Luna · Sol'], [1, '사실 검수', 'Luna'], [0, '상품 승인', '담당자'], [1, '문구·화보', 'Sol · 내 PC AI']]) +
  rest([['기획전 초안', '상품 매칭 → 문구·배너·화보'], ['운영 대시보드', '모든 AI 호출의 비용·시간·상태 기록'], ['수집량', '14일 10,729건 → 신규 4,569 → 통과 3,430']]) +
  links([['체험하기', url('mono')], ['발표 자료', 'assets/presentations/mono/index.html']]);

const kuc =
  head('Kucanto', '2026.10 – 11 · 2인 · 재료 판정 모델·평가 데이터·음성 UX', '내 PC 모델을 먼저 쓰게 바꿔, 정답률은 지키고 유료 AI 호출을 589 → 61회로 줄였다',
    [['−89.6%', '유료 AI 호출'], ['91.2%', '정답률 · 1,459문제'], ['0.3초', '재료 사진 1장 판독']]) +
  context(['댓글 4,049개에서 재료 대체 질문 87개 확정', '사진은 내 PC AI 우선, 진행은 서버 코드', '410문제 시험으로 모델 선정', '체험 링크 공개', '한 번에 하나씩 바꿔 재측정']) +
  main('재료 판정 비용', '로컬 모델이 먼저 보고, 못 찾을 때만 유료 AI가 본다',
    '사진을 매번 외부 API로 보내면 비용이 쌓임', '통과 기준 정답률 90%를 먼저 정하고 속도까지 비교', '호출 589 → 61회, 정답률 91.1 → 91.2%',
    table(['모델 · 410문제', '정답률', '1장', '결정'], [['Gemini 3.1 flash-lite', '96%', '2.0초', '느려서 제외'], ['d3:9b (내 PC)', '93%', '0.8초', '후보'], ['d3:4b (내 PC)', '92%', '0.3초', '1차 판독'], ['gpt-5.4-mini', '90%', '1.5초', '재확인'], ['qwen3.5:4b (내 PC)', '86%', '1.0초', '기준 미달']]) + bars('Kucanto'),
    [['버린 대안', '정답률 1위 모델은 2.0초라 요리 중엔 느림'], ['고려사항', '익힘 판정은 모든 모델이 31문제 중 18~22개만 맞혀 제외'], ['남은 한계', '실제 사용자의 요리 완주는 미확인']]) +
  main('재료 인식 정확도', '틀린 사진을 보고 질문과 사진 크기를 고쳤다',
    '삶아서 모양이 바뀐 당면, 작은 병 라벨을 놓침', '같은 시험을 두고 한 가지씩만 바꿔 측정', '당면 28 → 30장, 라벨 90.7 → 94.3%',
    shots('three', [['kc_dangmyeon_dry', '마른 당면', '마른 당면'], ['kc_dangmyeon_cooked', '삶은 당면', '삶은 당면'], ['kc_soy', '간장 병 라벨', '병 라벨']]),
    [['수정', '질문에 "모양이 변한 것" 추가 · 사진 긴 쪽 640 → 960px'], ['주의', '문제 수가 작고, 같은 시험을 보고 고쳐 실제보다 좋게 나올 수 있음']]) +
  lanes([[0, '댓글 조사·질문 확정'], [0, '통과 기준 설정', '90%'], [1, '재료 판독', 'd3:4b'], [1, '재확인', 'gpt-5.4-mini'], [2, '단계 진행·레시피', '서버']]) +
  rest([['음성 명령', '"헤이 쿠마" 호출 후 15초만 듣기 · 실사용 확인 미완'], ['요리 대화', '지시문 2줄 추가로 15문제 중 14 → 15'], ['화면', '레시피 추천 · 재료 확인 · 조리 안내']]) +
  links([['체험하기', url('kucanto')], ['발표 자료', 'assets/presentations/project-deck.html?project=kucanto']]);

const tini =
  head('티니핑 판별기', '2026.09 · 2인 · 모델 선정·학습·평가·수집 도구·자동 재학습', '닮은 캐릭터 68종을 가리되, 확신이 없으면 단정하지 않는 판별 서비스',
    [['98.8%', '시험 이미지 1,360장'], ['99.84%', '이름을 즉답한 경우'], ['30→0.6초', '학습 사진 1장 수집']]) +
  context(['카페 질문글 877건 중 83%가 이름 질문', '두 판별 방식 + 확신 기준', '수집 도구 · 학습 · 교차 시험', '웹 공개', '매일 새벽 자동 재학습']) +
  main('모델 선정과 답변 규칙', '두 방식의 답이 같고 확신 0.6 이상일 때만 이름을 말한다',
    '닮은 캐릭터를 틀리게 단정', '사진 특징 AI 3종을 5등분 교차 시험, 애매하면 후보 3종', '완성 모델 98.8%, 실제 장난감 800장 94.0%',
    bars('Tiniping Classifier') + shots('five', [['tp_toy0', '원본', '원본 94.0%'], ['tp_toy1', '빛 반사', '빛 반사 92.1%'], ['tp_toy2', '흔들림', '흔들림 85.8%'], ['tp_toy3', '어두움', '어두움 93.0%'], ['tp_toy4', '비스듬히', '비스듬히 94.0%']]),
    [['판단', '1·2위 편차가 겹쳐 그림체 변화에 강한 계열 선택'], ['남은 약점', '흔들린 사진 85.8%']]) +
  main('학습 데이터 검수', 'AI의 확신이 아니라 닮은 정도로 걸러냈다',
    '사람 사진을 AI가 92% 확신으로 캐릭터라 판정', '닮은 정도 0.85 미만은 제외', '캐릭터별 사진 수 격차 3.4 → 1.7배',
    shots('four', [['tp_prince0', '사람 사진', '사람 0.78'], ['tp_prince1', '사람 사진', '사람 0.79'], ['tp_prince2', '사람 사진', '사람 0.78'], ['tp_prince3', '왕자핑', '왕자핑 0.97']]),
    [['시행착오', '확신 점수만 믿으면 오답이 학습 데이터에 섞임']]) +
  lanes([[2, '사진 수집', '수집 도구'], [0, '검수 기준 설정', '0.85'], [1, '특징 추출·판별', 'SigLIP2'], [2, '자동 재학습', '매일 새벽']]) +
  rest([['도감', '찾은 캐릭터 모아 보기'], ['시험 조건', '장난감·흔들림을 따로 시험']]) +
  links([['체험하기', url('tiniping')], ['발표 자료', 'assets/presentations/project-deck.html?project=tiniping']]);

const voc =
  head('사용자 의견 반영', '2026.09 – 12 · 멍물 · 티니핑 · NOLDA', '의견 11건을 분류해 7건을 고치고, 효과를 확인할 지표를 정했다',
    [['70명', '이용자'], ['11건', '정리한 의견 · 멍물'], ['7건', '반영 완료']]) +
  main('길 안내 개선 시험', '키가 안 보여서라는 가설로 표시를 키웠다. 효과는 아직 측정 전이다',
    '바다에서 육지로 가는 법을 모름', '타고 내리는 키가 눈에 안 띈다고 가정', '2026.12.04 반영 · 20명 이상 비교 예정',
    table(['사용자 의견', '해결', '상태'], [['휴대폰에서 상호작용 키가 안 눌림', '터치 버튼', '반영'], ['세로 화면 혼란', '안내 문구 수정', '반영'], ['이동이 느림', '속도 80–160% 설정', '반영'], ['돗자리·폭죽 위치 제한', '서 있는 자리·방향 조준', '반영'], ['유람선 승선 불가', '물에서 승선 가능', '반영'], ['다른 사용자 안 보임', '지도에 위치 점', '반영'], ['소리 안 들림', '환경음 조정', '반영'], ['육지 가는 법 모름', '키 안내 강조', '측정 전'], ['소통 방법 없음', '짧은 감정 표현', '미완'], ['갑작스러운 밤', '노을 구간·예고', '미완'], ['상어가 무서움', '거리 늘리기', '미완']]),
    [['지표', '같은 의견 재발 수 · 방문당 3분 24초(수정 전)']]) +
  links([['멍물 열기', url('meongmul')], ['NOLDA 열기', url('nolda')]]);

const ppt =
  head('AI PPT 제작 강의', '2026.10.08 · POTENUP AI 4기 강사진·수강생', '만든 방법을 규칙 문서로 정리해 다른 사람에게 가르쳤다',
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
