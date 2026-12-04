/* 웹 포트폴리오 v3 내용 파일 — 이 파일만 고치면 화면에 반영됩니다.
   - 프로젝트는 간단 설명 + 배포 링크 + 홍보 영상만 보여 줍니다. 자세한 과정은 PDF에서.
   - 링크는 배포 보관함에 있는 주소 중 고른 것만 넣습니다. 없으면 status 로 상태만 표시합니다.
   - color: 프로젝트마다의 고유 색 (선택된 줄의 제목, 영상 진행 줄, 링크 버튼) */
window.PORTFOLIO = {
  name: "Kyungmin Jeon",
  nameKo: "전경민",
  role: "AI Engineer · Product Engineer",
  heroLines: ["Kyungmin", "Jeon"],
  intro: "AI 모델을 검증하고, 서비스로 완성합니다. 사용자가 막히는 순간을 찾아 모델을 비교해 고르고, 직접 써 보며 고칩니다.",
  deckUrl: "portfolio.pdf",
  resumeUrl: "resume.pdf",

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
      short: "매일의 패션 트렌드를 매거진으로 정리하는 AI MD",
      detail: "SNS와 무신사 스냅의 착장 사진을 모아 자주 보이는 특징과 관심의 변화를 조사하고, 근거를 담은 트렌드 매거진으로 정리합니다. 개인 프로젝트.",
      why: "트렌드 조사와 상품 기획이 따로 흩어져, 모은 자료가 기획으로 이어지지 않는 문제를 풀고 싶었습니다.",
      video: "assets/video/mono.mp4", shift: 0.03, fill: "#fff", image: "assets/video/mono-poster.jpg",
      link: { label: "MONO 체험하기", url: "https://chunkyung02-boop.github.io/portfolio/mono/" } },
    { id: "kucanto", title: "Kucanto", color: "#FF6A2B",
      short: "재료 확인부터 조리까지, 말로 안내하는 AI 요리 코치",
      detail: "음성과 카메라로 재료를 확인하고 조리 단계를 말로 안내합니다. 확신이 낮으면 다시 비추게 합니다. 2인 팀에서 재료 판정과 모델 비교를 맡았습니다.",
      why: "요리 영상 16편의 댓글 4,049건을 살펴보니 대체 재료를 묻는 질문이 87건 있었습니다. 영상을 멈추지 않고 답을 듣게 하려 했습니다.",
      video: "assets/video/kucanto.mp4", shift: 0.14, image: "assets/video/kucanto-poster.jpg",
      link: { label: "Kucanto 체험하기", url: "https://kucanto.tail773639.ts.net/" } },
    { id: "tiniping", title: "Tiniping Classifier", color: "#F2559B",
      short: "사진 한 장으로 티니핑 이름을 찾아 주는 판별 서비스",
      detail: "사진 한 장으로 68종 가운데 이름을 찾습니다. 두 모델이 함께 확신할 때만 바로 답하고, 아니면 후보 3개를 보여 줍니다. 2인 팀에서 모델 학습과 평가를 주도했습니다.",
      why: "“이 캐릭터 이름이 뭐예요?”라는 질문이 실제로 많았습니다. 닮은 캐릭터가 많아 사진만으로 찾기 어려운 점에서 시작했습니다.",
      video: "assets/video/tiniping-v2.mp4", shift: 0.09, dark: [[11, 14]], image: "assets/video/tiniping-poster.jpg",
      link: { label: "티니핑 체험하기", url: "https://huggingface.co/spaces/Kyungmin-Jeon/tiniping-classifier" } },
    { id: "nolda", title: "NOLDA", color: "#14A06F",
      short: "취향을 읽어 마포구 여가 코스를 짜 주는 웹앱",
      detail: "사진과 유튜브 기록으로 취향을 읽고, 고른 시간에 맞는 마포구 여가 코스를 만듭니다. 3인 팀에서 기획과 UI/UX를 맡았습니다.",
      why: "청년 여가 소비 데이터 분석에서 출발했습니다. 조건을 매번 고르는 번거로움을 취향 분석으로 줄이려 했습니다.",
      video: "assets/video/nolda.mp4", shift: 0.14, image: "assets/video/nolda-poster.jpg",
      link: { label: "서비스 열기", url: "https://nolda-space.vercel.app" } },
    { id: "meongmul", title: "멍물", color: "#2A9FB8",
      short: "파도 소리를 들으며 잠깐 쉬어 가는 3D 바다 쉼터",
      detail: "브라우저에서 바로 들어가는 3D 해변입니다. 파도 소리를 들으며 걷고, 다른 방문자와 같은 바다에서 쉬어 갑니다.",
      why: "도심 밖으로 잠깐 나가는 기분을, 설치 없이 브라우저에서 바로 느낄 수 있게 하려 했습니다.",
      video: "assets/video/meongmul-wide3.mp4", poster: "assets/video/meongmul-wide3-poster.jpg", wide: true, image: "assets/video/meongmul-poster.jpg",
      link: { label: "서비스 열기", url: "https://teum-beach.pages.dev" } },
    { id: "design-editor", title: "Design Editor", color: "#63564B",
      short: "AI로 만든 문서를 직접 다듬는 디자인 편집기",
      detail: "PDF·HTML·PPTX·마크다운을 불러와 텍스트와 이미지를 캔버스에서 편집합니다. 개인 프로젝트.",
      why: "AI가 만든 결과물의 글자나 배치를 조금 바꾸려 해도 프롬프트를 다시 써야 하는 번거로움에서 시작했습니다.",
      image: "assets/work/editor.webp", fill: "#fff", status: "공개 웹 체험판", link: { label: "디자인 에디터 열기", url: "https://chunkyung02-boop.github.io/portfolio/design-editor/" } }
  ],

  /* 모델 검증 기록: 숫자는 portfolio.pdf와 각 프로젝트 평가 기록에 있는 것만 씁니다.
     - rows: 비교 대상 [이름, 값, 표시 글자] / pick: 고른 줄 번호(0부터) / max: 막대 끝 값 */
  evals: [
    { title: "MONO", color: "#7B4DFF", task: "상품 검색 방식 비교",
      cond: "스타일 질문 28개 · 상위 10개 중 딱 맞는 상품 비율", max: 100, pick: 3,
      rows: [["키워드 (기준선)", 36.1, "36.1%"], ["FashionCLIP 글", 49.6, "49.6%"], ["SigLIP 사진", 63.2, "63.2%"], ["FashionCLIP 사진", 65.4, "65.4%"]],
      big: "65.4%", label: "고른 방식. 키워드 검색은 36.1%",
      limit: "사진 두 모델의 차이는 우연과 구분되지 않음. 1회 실행, 정답은 AI 판정(사람 확인 140건과 일치 55.7%)." },
    { title: "Kucanto", color: "#FF6A2B", task: "재료 판정에서 API를 부르는 횟수",
      cond: "시험지 3종 1,459문제", max: 589, pick: 1,
      rows: [["이전 설정", 589, "589회"], ["로컬 우선", 61, "61회"]],
      big: "91.2%", label: "정답률 유지 (이전 설정 91.1%)",
      limit: "익힘 판정은 모든 모델이 31문제 중 18~22개만 맞혀 제외. 실제 사용자의 완주는 미확인." },
    { title: "Tiniping Classifier", color: "#F2559B", task: "분류 모델 후보 비교",
      cond: "애니메이션 장면 5-Fold 교차검증 · ±는 편차", max: 100, pick: 0,
      rows: [["SigLIP2", 98.7, "98.7 ±2.7"], ["ConvNeXt V2", 96.7, "96.7 ±3.7"], ["DINOv2-L", 94.0, "94.0 ±2.5"]],
      big: "98.8%", label: "완성 모델, 68종 시험 1,360장. 실제 장난감 사진은 94.0%",
      limit: "1·2위는 편차 범위가 겹쳐 그림체 변화에 강한 계열을 선택. 흔들린 사진은 85.8%로 가장 약함." }
  ],

  about: {
    statement: "모델은 엔지니어의 기준으로 숫자로 검증하고, 사용자의 막힘은 기획자의 눈으로 봅니다.",
    points: [
      { term: "Design Perspective", desc: "CG 합성 2년. 한 프레임 안에서 빛, 색, 경계가 어긋난 곳을 찾아 맞췄습니다. Rookie Awards 2026 Visual Effects 부문 Rank A." },
      { term: "How I Build", desc: "모델을 같은 시험지로 비교해 고르고, 실사용 테스트로 확인합니다. 화면과 발표 자료는 AI와 함께 만듭니다." },
      { term: "Where I’m Headed", desc: "고객이 고르는 순간을 돕는 AI 경험을 설계하려 합니다." }
    ]
  },
  career: [
    { period: "2026 –", title: "POTENUP AI 4기", desc: "AI 에이전트 트랙. Kucanto · 티니핑 판별기 · NOLDA · MONO." },
    { period: "2024 – 2026", title: "CG 합성", desc: "한 장면의 빛과 경계를 끝까지 맞추는 작업 2년." },
    { period: "2024", title: "패션 브랜드 인턴", desc: "브랜드 현장에서 고객을 직접 만났습니다." },
    { period: "2024", title: "광고 영업 · 마케팅 인턴", desc: "영업 · 마케팅 현장에서 고객을 만났습니다." },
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
    { group: "개발", items: ["Python", "PyTorch", "FastAPI", "React"] },
    { group: "디자인", items: ["Figma", "HTML/CSS", "발표 디자인", "CG 합성"] }
  ],

  /* 간단 소개 + 사진 */
  profile: {
    photo: "assets/badge-photo.jpg",   // 사원증 사진
    line: "막히는 순간을 찾고, 모델을 비교해 고른 뒤, 서비스로 만들어 실사용으로 검증합니다.",
    paras: [
      "매장 · 광고 영업 · 브랜드 현장에서 고객을 직접 만났고, CG 합성 2년 동안 한 장면의 빛과 경계를 맞췄습니다.",
      "이미지 소스를 구하려 생성형 AI를 처음 써 보며 재미를 느꼈고, 파이썬 기반 모델은 설치조차 못 했던 경험 끝에 AI를 제대로 배우기로 했습니다."
    ]
  },

  contact: {
    message: "AI 모델을 서비스로 만들고, 실사용으로 검증하는 자리를 찾고 있습니다.",
    email: "chunkyung02@gmail.com",
    github: "https://github.com/chunkyung02-boop",
    finale: ["Designed with a trained eye.", "Built end to end with AI."]
  }
};
