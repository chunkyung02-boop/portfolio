/* 웹 포트폴리오 v3 내용 파일 — 이 파일만 고치면 화면에 반영됩니다.
   - 프로젝트는 간단 설명 + 배포 링크 + 홍보 영상만 보여 줍니다. 자세한 과정은 PDF에서.
   - 링크는 배포 보관함에 있는 주소 중 고른 것만 넣습니다. 없으면 status 로 상태만 표시합니다.
   - color: 프로젝트마다의 고유 색 (선택된 줄의 제목, 영상 진행 줄, 링크 버튼) */
window.PORTFOLIO = {
  name: "Kyungmin Jeon",
  nameKo: "전경민",
  role: "AI-Native Product Engineer",
  heroLines: ["Kyungmin", "Jeon"],
  intro: "문제 발견 → AI 에이전트 해결 → 비주얼 완성",
  /* 첫 화면 증거 숫자 (근거: AI활용_포트폴리오 PDF) */
  proof: [["766건", "하루 자동 수집 · MONO"], ["−76%", "매거진 1회 비용 · MONO"], ["70명", "공개 서비스 이용자"], ["98.8%", "68종 판별 정확도"]],
  resumeUrl: "#resume",   /* 사원증을 누르면 아래 이력 구간으로 이동 (PDF 링크는 쓰지 않음) */

  /* 첫 화면 리본 카드: 프로젝트 영상에서 뽑은 최신 화면 (프로젝트 대표 화면 5장 뒤에 이어 붙음) */
  gallery: [
    "assets/ribbon/mono-3.2.jpg", "assets/ribbon/kucanto-9.jpg", "assets/ribbon/tiniping-4.jpg", "assets/ribbon/nolda-3.5.jpg",
    "assets/ribbon/meongmul-9.jpg", "assets/ribbon/mono-7.5.jpg", "assets/ribbon/kucanto-2.5.jpg", "assets/ribbon/tiniping-13.jpg",
    "assets/ribbon/nolda-8.5.jpg", "assets/ribbon/mono-10.8.jpg", "assets/ribbon/kucanto-17.jpg", "assets/ribbon/meongmul-1.5.jpg"
  ],

  /* 프로젝트: 소개 + 문제 정의 + 배포 링크 + 홍보 영상. 자세한 과정은 PDF에서
     - detail: 소개 / why: 문제 정의 (두세 줄을 넘기지 않기)
     - dark: 영상이 어두운 구간 [[시작초, 끝초]] (그동안 영상 위 아이콘이 흰색)
     - fill: 영상 왼쪽 빈 곳을 한 가지 색으로 채울 때만
     - shift: 영상을 오른쪽 끝에서 안쪽으로 당기는 정도 (영상 폭 대비)
     - wide: 가로로 넓게 녹화한 영상이면 true (칸을 꽉 채움) / poster: 영상 첫 화면이 image와 다를 때만
     - video: 반복 재생할 홍보 영상 / image: 영상 첫 화면(리본 카드에도 쓰임)
     - link 가 없으면 status 로 상태만 표시 */
  projects: [
    { id: "mono", title: "MONO", color: "#7B4DFF",
      short: "트렌드 수집부터 매거진·기획전 초안까지, AI 에이전트 자동화",
      detail: "6개 플랫폼 일 766건 수집 → 에이전트 조사·작성·검수 → 웹 매거진. 1회 $0.338 · 5.3분. 개인",
      why: "MD의 매일 반복: SNS·쇼핑몰 탐색, 근거 확인, 기획전 준비",
      video: "assets/video/mono.mp4", shift: 0.03, fill: "#fff", image: "assets/video/mono-poster.jpg",
      link: { label: "MONO 체험하기", url: "https://chunkyung02-boop.github.io/portfolio/mono/" } },
    { id: "kucanto", title: "Kucanto", color: "#FF6A2B",
      short: "재료 확인부터 조리까지, 말로 안내하는 AI 요리 코치",
      detail: "음성·카메라 재료 확인 → 말로 조리 안내. 2인 · 재료 판정·모델 비교 담당",
      why: "요리 영상 16편 댓글 4,049건 중 대체 재료 질문 87건",
      video: "assets/video/kucanto.mp4", shift: 0.14, image: "assets/video/kucanto-poster.jpg",
      link: { label: "Kucanto 체험하기", url: "https://kucanto.tail773639.ts.net/about?utm_source=portfolio&utm_medium=referral&utm_campaign=kucanto_first_cook&utm_content=project_link" } },
    { id: "tiniping", title: "Tiniping Classifier", color: "#F2559B",
      short: "사진 한 장으로 티니핑 이름을 찾아 주는 판별 서비스",
      detail: "사진 1장 → 68종 판별. 확신 부족 시 후보 3개. 2인 · 모델 학습·평가 주도",
      why: "잦은 이름 문의 · 닮은 캐릭터 다수",
      video: "assets/video/tiniping-v2.mp4", shift: 0.09, dark: [[11, 14]], image: "assets/video/tiniping-poster.jpg",
      link: { label: "티니핑 체험하기", url: "https://kucanto.tail773639.ts.net:8443/about?utm_source=portfolio&utm_medium=referral&utm_campaign=tiniping_beta&utm_content=project_link" } },
    { id: "nolda", title: "NOLDA", color: "#14A06F",
      short: "취향을 읽어 마포구 여가 코스를 짜 주는 웹앱",
      detail: "사진·유튜브 취향 분석 → 시간 맞춤 마포구 코스. 3인 · 기획·UI/UX 담당",
      why: "청년 여가 소비 분석 · 매번 조건 고르는 번거로움",
      video: "assets/video/nolda.mp4", shift: 0.14, image: "assets/video/nolda-poster.jpg",
      link: { label: "서비스 열기", url: "https://nolda-space.vercel.app" } },
    { id: "meongmul", title: "멍물", color: "#2A9FB8",
      short: "파도 소리를 들으며 잠깐 쉬어 가는 3D 바다 쉼터",
      detail: "설치 없는 3D 해변 · 파도 소리 · 방문자 동시 접속",
      why: "도심 속 짧은 휴식 수요",
      video: "assets/video/meongmul-wide3.mp4", poster: "assets/video/meongmul-wide3-poster.jpg", wide: true, image: "assets/video/meongmul-poster.jpg",
      link: { label: "서비스 열기", url: "https://teum-beach.pages.dev" } },
    { id: "design-editor", title: "Design Editor", color: "#63564B",
      short: "AI로 만든 문서를 직접 다듬는 디자인 편집기",
      detail: "PDF·HTML·PPTX·마크다운 → 캔버스 직접 편집. 개인",
      why: "작은 수정에도 프롬프트 재작성",
      image: "assets/work/editor.webp", fill: "#fff", status: "공개 웹 체험판", link: { label: "디자인 에디터 열기", url: "https://chunkyung02-boop.github.io/portfolio/design-editor/" } }
  ],

  /* 모델 검증 기록: 숫자는 portfolio.pdf와 각 프로젝트 평가 기록에 있는 것만 씁니다.
     - rows: 비교 대상 [이름, 값, 표시 글자] / pick: 고른 줄 번호(0부터) / max: 막대 끝 값 */
  evals: [
    { title: "MONO", color: "#7B4DFF", task: "상품 검색 방식 비교",
      cond: "스타일 질문 28개 · 상위 10개 중 딱 맞는 상품 비율", max: 100, pick: 3,
      rows: [["키워드 (기준선)", 36.1, "36.1%"], ["FashionCLIP 글", 49.6, "49.6%"], ["SigLIP 사진", 63.2, "63.2%"], ["FashionCLIP 사진", 65.4, "65.4%"]],
      big: "65.4%", label: "채택 방식 · 키워드 36.1%",
      limit: "사진 두 모델 유의차 없음 · 1회 실행 · AI 채점(사람 140건 일치 55.7%)" },
    { title: "Kucanto", color: "#FF6A2B", task: "재료 판정 API 호출 수",
      cond: "시험지 3종 1,459문제", max: 589, pick: 1,
      rows: [["이전 설정", 589, "589회"], ["로컬 우선", 61, "61회"]],
      big: "91.2%", label: "정답률 유지 · 이전 91.1%",
      limit: "익힘 판정 제외 · 실사용 완주 미확인" },
    { title: "Tiniping Classifier", color: "#F2559B", task: "분류 모델 후보 비교",
      cond: "애니메이션 장면 5-Fold 교차검증 · ±는 편차", max: 100, pick: 0,
      rows: [["SigLIP2", 98.7, "98.7 ±2.7"], ["ConvNeXt V2", 96.7, "96.7 ±3.7"], ["DINOv2-L", 94.0, "94.0 ±2.5"]],
      big: "98.8%", label: "68종 1,360장 · 장난감 94.0%",
      limit: "1·2위 편차 중복 · 흔들림 85.8% 최저" }
  ],

  about: {
    statement: "직접 제작 · 한 장 설명",
    points: [
      { term: "설명력 · AI PPT", desc: "한 장에 핵심 하나 · POTENUP AI 4기 PPT 강의(2026.10) · 제작 3~4일 → 2일" },
      { term: "빠른 트렌드 접목", desc: "해외 인스타 트렌드 · 국내 스레드 AI 도구 → MONO 수집·ComfyUI 화보" },
      { term: "디자인 감각", desc: "CG 합성 2년 · 빛·색·경계 감각 · Rookie Awards 2026 VFX Rank A" }
    ]
  },
  career: [
    { period: "2026 –", title: "POTENUP AI 4기", desc: "AI 에이전트 트랙. Kucanto · 티니핑 판별기 · NOLDA · MONO." },
    { period: "2024 – 2026", title: "CG 합성", desc: "한 장면의 빛과 경계를 끝까지 맞추는 작업 2년." },
    { period: "2024", title: "패션 브랜드 인턴", desc: "브랜드 현장에서 고객을 직접 만났습니다." },
    { period: "2024", title: "광고 영업 · 마케팅 인턴", desc: "영업 · 마케팅 현장에서 고객을 만났습니다." },
    { period: "2022 – 2024", title: "군 복무", desc: "" },
    { period: "2021 – 2022", title: "패션 브랜드 매장 관리", desc: "고객이 어디서 망설이는지 가장 가까이에서 봤습니다." }
  ],
  education: [
    { period: "학력", title: "학점은행제 경영학 학사", desc: "졸업" }
  ],
  /* 수료 · 수상: 증서 사진 + 확인 주소 */
  certificates: [
    { title: "Hugging Face Agents Course", desc: "2026.11 · Certificate of Excellence",
      image: "assets/cert/hf-agents.jpg", url: "assets/cert/hf-agents.jpg" },
    { title: "AI Fluency: Framework and foundations", desc: "2026.11 · Claude Academy 수료",
      image: "assets/cert/claude-fluency.jpg", url: "https://academy.claude.com/verify/80ab8555f143889a9ef3e8610e2499a0" },
    { title: "Rookie Awards Rank A", desc: "2026 · Visual Effects 부문",
      image: "assets/cert/rookie.jpg", url: "https://www.therookies.co/entries/48224" }
  ],
  skills: [
    { group: "AI", items: ["Claude Code", "프롬프트 설계", "평가 기준 설계", "RAG"] },
    { group: "개발 · 기획", items: ["Python", "PyTorch", "FastAPI", "React", "문제 정의", "사용자 의견 분석", "PoC 설계"] },
    { group: "디자인", items: ["Figma", "HTML/CSS", "발표 디자인", "CG 합성"] }
  ],

  /* 간단 소개 + 사진 */
  profile: {
    photo: "assets/badge-photo.jpg",   // 사원증 사진
    line: "문제 발견 → 모델 비교 → 서비스 검증",
    paras: [
      "매장·광고 영업·브랜드 현장 고객 응대 · CG 합성 2년",
      "생성형 AI 첫 경험 → 모델 설치 실패 → AI 본격 학습"
    ]
  },

  contact: {
    message: "AI 네이티브 프로덕트 엔지니어 구직 중",
    email: "chunkyung02@gmail.com",
    github: "https://github.com/chunkyung02-boop",
    finale: ["Designed with a trained eye.", "Built end to end with AI."]
  }
};
