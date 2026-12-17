// Unknown Pleasures — ondinhas de ruído (value noise 1D + oitavas)
//
// Antes cada ponto da linha criava uma tabela de 256 números aleatórios
// (550 pontos x 7 linhas x 50 fps = ~200 mil tabelas por segundo). Além de
// travar a aba, o desenho virava estática porque o valor do ruído não variava
// com x. Agora existe UMA tabela, o ruído é contínuo em x (interpolação
// smoothstep + oitavas) e a animação roda em requestAnimationFrame.

(() => {
  const canvas = document.querySelector("canvas");
  if (!canvas) return;

  const W = 550;
  const H = 300;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  // ------------------------------------------------------------- ruído 1D
  const SIZE = 256;
  const MASK = SIZE - 1;
  const table = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) table[i] = Math.random() * 2 - 1;

  const smooth = (t) => t * t * (3 - 2 * t);

  function noise(x) {
    const xi = Math.floor(x);
    const t = smooth(x - xi);
    const a = table[xi & MASK];
    const b = table[(xi + 1) & MASK];
    return a + (b - a) * t;
  }

  const OCTAVES = [
    [0.045, 1.0],
    [0.11, 0.5],
    [0.24, 0.22],
    [0.5, 0.1],
  ];

  function fbm(x) {
    let v = 0;
    let amp = 0;
    for (let i = 0; i < OCTAVES.length; i++) {
      const f = OCTAVES[i][0];
      const a = OCTAVES[i][1];
      v += noise(x * f) * a;
      amp += a;
    }
    return v / amp;
  }

  // ------------------------------------------------------------- desenho
  const LINES = 7;
  const TOP = 30; // y da primeira linha
  const GAP = 30; // distância entre linhas
  const SCALE = 0.55; // "pixels de x" por amostra de ruído
  const AMP_MID = 30; // amplitude no miolo (onde a capa explode)
  const AMP_EDGE = 3; // amplitude nas pontas

  function amplitudeAt(x) {
    const inner = x > W / 5 && x < (W / 5) * 4;
    return inner ? AMP_MID : AMP_EDGE;
  }

  function draw(phase) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();

    for (let i = 0; i < LINES; i++) {
      const y = TOP + i * GAP;
      for (let x = 0; x <= W; x++) {
        // cada linha com um deslocamento próprio pra não ficar tudo igual
        const v = fbm(x * SCALE + phase + i * 37.13);
        const py = y + v * amplitudeAt(x);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
    }
    ctx.stroke();
  }

  // ------------------------------------------------------------- animação
  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    draw(0);
    return;
  }

  const SPEED = 0.012; // amostras de ruído por ms (~0.7/s)
  let start = null;

  function frame(now) {
    if (start === null) start = now;
    draw((now - start) * SPEED);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
