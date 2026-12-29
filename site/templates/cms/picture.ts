/** 내려받은 프로젝트에 이미지 파일이 없어도 보이도록 예제 안내도를 직접 그립니다. 실제 앱에서는 올린 이미지의 주소를 씁니다. */
export function drawFloorPlan() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 960, height: 480 });
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.fillStyle = "#f4f6f8";
  context.fillRect(0, 0, 960, 480);
  context.strokeStyle = "#4b5563";
  context.lineWidth = 6;
  context.strokeRect(120, 80, 640, 300);
  context.fillStyle = "#d1d5db";
  context.fillRect(340, 150, 180, 110);
  context.fillStyle = "#b91c1c";
  context.fillRect(380, 368, 100, 24);
  context.fillStyle = "#1d4ed8";
  context.fillRect(748, 180, 24, 100);
  context.font = "600 26px sans-serif";
  context.textAlign = "center";
  context.fillStyle = "#1f2937";
  context.fillText("승강기", 430, 214);
  context.fillText("정문 · 공사 중", 430, 432);
  context.fillText("동쪽", 860, 222);
  context.fillText("출입구", 860, 256);
  return canvas.toDataURL("image/png");
}
