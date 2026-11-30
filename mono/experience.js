const feature = document.querySelector("#feature");
const finding = document.querySelector("#finding");
const descriptions = {
  quilt: "패딩의 가로 박음선이 만드는 간격과 부피를 비교한 항목입니다.",
  lapel: "코트 여밈 주변에서 넓게 펼쳐지는 깃의 형태를 비교한 항목입니다.",
  rib: "아우터 소매나 밑단을 조여 실루엣을 잡아 주는 마감을 비교한 항목입니다."
};
function showFinding() {
  finding.textContent = descriptions[feature.value];
}
feature.addEventListener("change", showFinding);
showFinding();