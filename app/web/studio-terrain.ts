/** Draw a stable landscape of fine contour lines at the screen's native resolution. */
export function terrain(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  function draw(c: CanvasRenderingContext2D) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    c.scale(ratio, ratio);
    let seed = 719;
    function noise() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let i = 0; i < (w * h) / 1450; i++) {
      const x = noise() * w,
        y = noise() * h;
      c.fillStyle = "rgba(158,197,255," + (0.08 + noise() ** 4 * 0.6) + ")";
      c.beginPath();
      c.arc(x, y, noise() * 0.85 + 0.22, 0, Math.PI * 2);
      c.fill();
    }
    const wave = (x: number, d: number, layer: number) => {
      const shift = x + 0.065 * Math.sin(d * 4 + layer * 4);
      const bump = (at: number, spread: number) =>
        Math.exp(-(((shift - at) / spread) ** 2));
      const peaks =
        layer === 0
          ? 0.25 * bump(-0.04, 0.22) + 0.28 * bump(0.99, 0.21)
          : 0.24 * bump(0.055, 0.23) + 0.33 * bump(0.925, 0.19);
      const ridge =
        0.037 * Math.sin(x * 18 - 2 * d + layer * 2) +
        0.018 * Math.sin(x * 31 + 4 * d) +
        0.012 * Math.sin(x * 48 + 3 * d);
      return (
        h *
        (0.815 +
          0.24 * d +
          0.05 * layer +
          0.05 * Math.sin(x * 6 + layer * 2 + d * 4) -
          (peaks + ridge) * (1 - 0.6 * d) +
          0.031 * Math.sin(x * 12 + d * 9 + layer * 2))
      );
    };
    for (let layer = 0; layer < 2; layer++) {
      const steps = Math.ceil(w / 3);
      const rows = layer === 0 ? 58 : 74;
      const stroke = c.createLinearGradient(0, 0, w, 0);
      for (const [x, color] of [
        [0, "#5685ff"],
        [0.13, "#84c0ff"],
        [0.35, "#3575ef"],
        [0.5, "#2a5391"],
        [0.7, "#317ffd"],
        [0.91, "#72baff"],
        [1, "#3472ff"],
      ] as const)
        stroke.addColorStop(x, color);
      for (let j = 0; j < rows; j++) {
        const d = j / rows;
        c.beginPath();
        for (let i = 0; i <= steps; i++) {
          c.lineTo((i / steps) * w, wave(i / steps, d, layer));
        }
        if (!j) {
          c.lineTo(w, h + 5);
          c.lineTo(0, h + 5);
          c.fillStyle = layer ? "#0b1632" : "#0c1934";
          c.globalAlpha = 0.6;
          c.fill();
          c.shadowColor = "#397eff";
          c.shadowBlur = 9;
        }
        c.lineWidth = j ? 0.7 : 1.3;
        c.strokeStyle = stroke;
        c.globalAlpha = (layer ? 0.76 : 0.45) * (1 - d) ** 1.7;
        c.stroke();
        c.shadowBlur = 0;
      }
      c.beginPath();
      for (let i = 0; i <= steps; i += 3) {
        for (let j = 0; j < rows; j++) {
          const d = j / rows,
            x = i / steps + 0.016 * Math.sin(d * 5 + (i / steps) * 14) * d;
          const y = wave(x, d, layer);
          if (j === 0) c.moveTo(x * w, y);
          else c.lineTo(x * w, y);
        }
      }
      c.strokeStyle = "#629eff";
      c.globalAlpha = layer ? 0.13 : 0.08;
      c.lineWidth = 0.55;
      c.stroke();
    }
  }
  draw(ctx);
  let frame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => draw(ctx));
  }).observe(canvas);
}
