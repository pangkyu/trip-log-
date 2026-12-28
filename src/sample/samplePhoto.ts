/** 첫 화면의 예시 그림(노을 지는 다리). 프로토타입과 같은 그림을 캔버스로 그린다. */
const WIDTH = 1200;
const HEIGHT = 1500;

export function samplePhoto(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = WIDTH;
  c.height = HEIGHT;
  const x = c.getContext("2d");
  if (!x) return c;
  const grad = (y0: number, y1: number, a: string, b: string) => {
    const q = x.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    return q;
  };
  x.fillStyle = grad(0, 850, "#4b7fc4", "#ffc9a3");
  x.fillRect(0, 0, 1200, 850);
  x.fillStyle = "#fff1d6";
  x.beginPath();
  x.arc(820, 600, 74, 0, 7);
  x.fill();
  const hill = (y: number, h: number, f: string, k: number) => {
    x.fillStyle = f;
    x.beginPath();
    x.moveTo(0, 870);
    for (let i = 0; i <= 1200; i += 10)
      x.lineTo(i, y - h * (Math.sin(i / k) + 0.5 * Math.sin((i / k) * 2.3 + 1)));
    x.lineTo(1200, 870);
    x.fill();
  };
  hill(690, 70, "#a48fb4", 210);
  hill(760, 55, "#6f6d9c", 150);
  hill(825, 30, "#41507f", 95);
  x.fillStyle = grad(850, 1500, "#e9b3a0", "#24497f");
  x.fillRect(0, 850, 1200, 650);
  x.fillStyle = "#fff1d6";
  for (let i = 0; i < 26; i++) {
    const w = (26 - i) * 2 + 30 + ((i * 37) % 50);
    x.globalAlpha = 0.55 - i * 0.018;
    x.fillRect(820 - w / 2 + (((i * 53) % 30) - 15), 870 + i * 17, w, 6);
  }
  x.globalAlpha = 1;
  x.fillStyle = "#2b3a63";
  x.fillRect(0, 800, 1200, 16);
  for (let i = 60; i < 1200; i += 180) x.fillRect(i, 810, 20, 75);
  x.strokeStyle = "#2b3a63";
  x.lineWidth = 6;
  for (let i = 70; i < 1100; i += 360) {
    x.beginPath();
    x.moveTo(i, 800);
    x.quadraticCurveTo(i + 180, 640, i + 360, 800);
    x.stroke();
  }
  x.fillStyle = "#16294c";
  x.beginPath();
  x.moveTo(0, 1500);
  x.lineTo(0, 1290);
  x.quadraticCurveTo(500, 1330, 1200, 1450);
  x.lineTo(1200, 1500);
  x.fill();
  return c;
}
