const cv = document.querySelector("canvas"),
  ctx = cv.getContext("2d"),
  GW = 480,
  GH = 720;
let S,
  X,
  Y,
  W,
  H,
  muted = false;
function resize() {
  W = innerWidth;
  H = innerHeight;
  S = Math.min(W / GW, H / GH);
  X = (W - S * GW) / 2;
  Y = (H - S * GH) / 2;
  let d = Math.min(devicePixelRatio, 2);
  cv.width = W * d;
  cv.height = H * d;
  cv.style.width = W + "px";
  cv.style.height = H + "px";
  ctx.setTransform(S * d, 0, 0, S * d, X * d, Y * d);
}
addEventListener("resize", resize);
resize();
const BL = { x: 18, y: 235, w: GW - 36, h: GH - 275 },
  BIN = { x: GW - 86, y: GH - 100, w: 58, h: 78 };
const rnd = (a, b) => a + Math.random() * (b - a),
  TAU = Math.PI * 2;
let AC = null;
function snd(f0, f1, d, t, v) {
  if (!AC || muted) return;
  try {
    const o = AC.createOscillator(),
      g = AC.createGain(),
      n = AC.currentTime;
    o.connect(g);
    g.connect(AC.destination);
    o.type = t || "square";
    o.frequency.setValueAtTime(f0, n);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), n + d);
    g.gain.setValueAtTime((v || 0.14) * 0.44, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + d);
    o.start(n);
    o.stop(n + d);
  } catch (e) {}
}
let state = "title",
  score = 0,
  best = 0,
  lives = 5,
  combo = 0,
  comboT = 0,
  tm = 0,
  spawnT = 1,
  flash = 0,
  shake = 0,
  guard = 0,
  last = 0;
let ants = [],
  chocs = [],
  parts = [],
  texts = [];
function newChoc(x, y) {
  chocs.push({
    x: x ?? rnd(BL.x + 34, BL.x + BL.w - 34),
    y: y ?? rnd(BL.y + 46, BL.y + BL.h - 135),
    rot: rnd(-0.4, 0.4),
  });
}
function spawnAnt() {
  const e = Math.floor(rnd(0, 4));
  let x, y;
  if (e == 0) {
    x = BL.x + 3;
    y = rnd(BL.y, BL.y + BL.h);
  } else if (e == 1) {
    x = BL.x + BL.w - 3;
    y = rnd(BL.y, BL.y + BL.h);
  } else {
    x = rnd(BL.x, BL.x + BL.w);
    y = e == 2 ? BL.y - 10 : BL.y + BL.h + 10;
  }
  ants.push({
    x,
    y,
    st: "seek",
    gold: Math.random() < 0.08,
    dir: 0,
    carry: null,
    t: rnd(0, 9),
    sp: rnd(0.85, 1.2),
  });
}
function puff(x, y, c, n) {
  for (let i = 0; i < (n || 9); i++)
    parts.push({
      x,
      y,
      vx: rnd(-80, 80),
      vy: rnd(-120, 30),
      l: rnd(0.3, 0.8),
      c: c || "#5b3a1e",
      r: rnd(1.5, 3.5),
    });
}
function txt(x, y, s, c) {
  texts.push({ x, y, s, c: c || "#fff", l: 1 });
}
function move(e, tx, ty, sp, dt) {
  const dx = tx - e.x,
    dy = ty - e.y,
    d = Math.hypot(dx, dy) || 1;
  e.dir = Math.atan2(dy, dx);
  e.x += (dx / d) * sp * dt;
  e.y += (dy / d) * sp * dt;
  return d;
}
function panic(a) {
  a.st = "panic";
  a.exitx = a.x < GW / 2 ? -40 : GW + 40;
  a.exity = a.y < GH / 2 ? -40 : GH + 40;
  if (a.carry) {
    newChoc(
      Math.max(BL.x + 20, Math.min(BL.x + BL.w - 20, a.x + rnd(-14, 14))),
      Math.max(BL.y + 30, Math.min(BL.y + BL.h - 135, a.y + rnd(-10, 14))),
    );
    a.carry = null;
  }
}
function start() {
  state = "play";
  score = 0;
  lives = 5;
  combo = 0;
  tm = 0;
  flash = shake = comboT = 0;
  spawnT = 0.4;
  ants = [];
  chocs = [];
  parts = [];
  texts = [];
  for (let i = 0; i < 5; i++) newChoc(84 + 78 * i, 300 + 65 * (i % 2));
  snd(300, 700, 0.25, "triangle", 0.2);
  snd(500, 1000, 0.4, "triangle", 0.1);
}
function upd(dt) {
  tm += dt;
  const diff = Math.min(tm / 60, 1);
  comboT -= dt;
  if (comboT <= 0) combo = 0;
  flash = Math.max(0, flash - dt * 2);
  shake = Math.max(0, shake - dt * 3);
  spawnT -= dt;
  if (spawnT <= 0 && ants.length < 10) {
    spawnAnt();
    spawnT = rnd(1.35, 2.25) - diff * 0.95;
  }
  const sp = 55 + diff * 55;
  for (const a of ants) {
    a.t += dt;
    if (a.st == "seek") {
      let b = null,
        bd = 1e9;
      for (const c of chocs) {
        const d = Math.hypot(c.x - a.x, c.y - a.y);
        if (d < bd) {
          bd = d;
          b = c;
        }
      }
      if (b) {
        if (move(a, b.x, b.y, sp * a.sp * (a.gold ? 1.5 : 1), dt) < 9) {
          a.carry = b;
          chocs.splice(chocs.indexOf(b), 1);
          a.st = "run";
          snd(880, 440, 0.12, "square", 0.1);
        }
      }
    } else if (a.st == "run") {
      if (
        move(
          a,
          BIN.x + BIN.w / 2,
          BIN.y + 8,
          sp * 1.15 * a.sp * (a.gold ? 1.5 : 1),
          dt,
        ) < 10
      ) {
        lives--;
        combo = 0;
        flash = 0.6;
        shake = 1;
        puff(BIN.x + BIN.w / 2, BIN.y, "#9a9a9a", 14);
        txt(BIN.x + BIN.w / 2 - 20, BIN.y - 16, "CHOCO LOST!", "#ff5a5a");
        snd(180, 50, 0.5, "sawtooth", 0.22);
        a.dead = 1;
        if (lives <= 0) {
          finish("over");
          snd(400, 60, 0.9, "sawtooth", 0.25);
          break;
        } else newChoc();
      }
    } else {
      move(a, a.exitx, a.exity, 180, dt);
      if (a.x < -30 || a.x > GW + 30 || a.y < -30 || a.y > GH + 30) a.dead = 1;
    }
  }
  ants = ants.filter((a) => !a.dead);
  for (const p of parts) {
    p.l -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
  parts = parts.filter((p) => p.l > 0);
  for (const t of texts) {
    t.l -= dt;
    t.y -= 32 * dt;
  }
  texts = texts.filter((t) => t.l > 0);
}
function tap(x, y) {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {}
  }
  if (AC && AC.state == "suspended") AC.resume();
  if (x > 413 && y < 70) {
    muted = !muted;
    snd(500, 800, 0.1);
    return;
  }
  if (state == "play" && x < 68 && y < 70) {
    state = "pause";
    return;
  }
  if (state != "play") {
    if (guard > 0 || x < 110 || x > 370 || y < 544 || y > 633) return;
    if (state == "pause") state = "play";
    else start();
    return;
  }
  let hi = -1,
    hd = 39;
  ants.forEach((a, i) => {
    const d = Math.hypot(a.x - x, a.y - y);
    if (a.st != "panic" && d < hd) {
      hd = d;
      hi = i;
    }
  });
  if (hi >= 0) {
    const a = ants[hi];
    if (a.st == "run") {
      panic(a);
      combo++;
      comboT = 2.2;
      const pts = (a.gold ? 40 : 10) + combo * 2;
      score += pts;
      txt(
        a.x - 16,
        a.y - 20,
        "+" + pts + (combo > 1 ? " x" + combo : ""),
        a.gold ? "#ffd94a" : "#fff",
      );
      puff(a.x, a.y, "#5b3a1e", 7);
      snd(
        a.gold ? 900 : 600 + Math.min(combo, 8) * 50,
        1500,
        0.15,
        "triangle",
        0.17,
      );
    } else {
      panic(a);
      combo = 0;
      comboT = 0;
      score += 2;
      txt(a.x - 8, a.y - 18, "+2", "#ddd");
      puff(a.x, a.y, "#c9b28a", 4);
      snd(300, 150, 0.1, "square", 0.1);
    }
  } else {
    puff(x, y, "#ffffff", 4);
    snd(220, 140, 0.06, "sine", 0.05);
  }
}
try {
  best = +localStorage.dashFamilyBest || 0;
} catch {}
function finish(mode) {
  state = mode;
  guard = 0.65;
  best = Math.max(best, score);
  try {
    localStorage.dashFamilyBest = best;
  } catch {}
}
cv.onpointerdown = (e) => tap((e.clientX - X) / S, (e.clientY - Y) / S);
onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code == "Space") state == "play" ? tap(40, 40) : tap(240, 580);
  if (e.code == "KeyM") tap(440, 40);
};
document.onvisibilitychange = () => {
  if (document.hidden && state == "play") state = "pause";
};
const g = ctx,
  ink = "#432335",
  cream = "#fff7dc",
  white = "#fff",
  sun = "#ffcd39";
function paint(c, w = 0, b = ink) {
  g.fillStyle = c;
  g.fill();
  if (w) {
    g.strokeStyle = b;
    g.lineWidth = w;
    g.stroke();
  }
}
function box(x, y, w, h, r, c, l, b) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  paint(c, l, b);
}
function oval(x, y, w, h, c, l, b) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, TAU);
  paint(c, l, b);
}
function line(c, w, ...p) {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function at(x, y, s = 1, r = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
}
function end() {
  g.restore();
}
function label(str, x, y, size, c = ink, w = 0, b = ink, font = "Pop") {
  g.textAlign = "center";
  g.font = size + "px " + font;
  if (w) {
    g.strokeStyle = b;
    g.lineWidth = w;
    g.strokeText(str, x, y);
  }
  g.fillStyle = c;
  g.fillText(str, x, y);
}
function choc(x, y, s = 1, r = 0, gold = false) {
  at(x, y, s, r);
  box(-20, -13, 40, 29, 4, gold ? "#e68d28" : "#663032", 2.5);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 0; j++) {
      let a = i * 12 - 5,
        b = j * 12 + 1;
      box(a, b, 10, 10, 1.6, gold ? sun : "#ae5840");
      line(
        gold ? cream : "#f09964",
        1.6,
        a + 1.4,
        b + 6,
        a + 1.4,
        b + 1.5,
        a + 8,
        b + 1.5,
      );
    }
  end();
}
function ant(x, y, s, t, carry, gold = false, left = false) {
  at(x, y, s);
  if (left) g.scale(-1, 1);
  let c = gold ? "#f3a523" : "#514063",
    h = gold ? sun : "#816394",
    k = Math.sin(t * 16);
  oval(0, 18, 25, 4, "#632a3530");
  for (let i = -1; i <= 1; i++)
    line(ink, 3, i * 8, 5, i * 11, 12, i * 12 + 5 * k * (i || -1), 17);
  oval(-14, 1, 11, 10, c, 2.5);
  oval(-17, -3, 5, 2, h);
  oval(-1, 3, 7, 7, c, 2);
  at(10, k);
  for (let i of [-1, 1]) {
    line(ink, 2, i * 5, -11, i * 10, -21);
    oval(i * 10, -21, 2.6, 2.6, ink);
  }
  oval(1, -3, 14, 13, c, 2.5);
  oval(-5, -11, 4, 1.6, h);
  for (let i of [-1, 1]) {
    oval(4 + i * 5, -5, 4, 5, white);
    oval(5 + i * 5, -4, 2.4, 3, ink);
    oval(6 + i * 5, -5, 0.8, 0.8, white);
  }
  line(cream, 1.6, 1, 2, 4, 4, 7, 2);
  oval(-6, 1, 2.5, 1.4, "#fa8c95");
  end();
  if (carry) {
    line(ink, 3, -5, 2, -18, -17);
    choc(-13, -25 + k, 0.88, -0.22);
    oval(-17, -15, 3, 3, c, 1.3);
  }
  end();
}
const family = [
  {
    name: "Didus",
    skin: "#e4a279",
    hair: "#ece4d8",
    shirt: "#de354d",
    eyes: "#417aaa",
  },
  {
    name: "Babusya",
    skin: "#f5ba99",
    hair: "#f7dfa5",
    shirt: "#171925",
    eyes: "#58869a",
  },
  {
    name: "Santi",
    skin: "#db9166",
    hair: "#211925",
    shirt: "#242338",
    eyes: "#603524",
  },
  {
    name: "Max",
    skin: "#ffcd9f",
    hair: "#744128",
    shirt: "#1263d4",
    eyes: "#647e80",
  },
  {
    name: "Mom",
    skin: "#ffc5a2",
    hair: "#754331",
    shirt: "#231f30",
    eyes: "#398f99",
  },
  {
    name: "Dad",
    skin: "#f1b089",
    hair: "#48302b",
    shirt: "#777450",
    eyes: "#457e97",
  },
];
function shape(path, color, width = 0) {
  const p = new Path2D(path);
  g.fillStyle = color;
  g.fill(p);
  if (width) {
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.stroke(p);
  }
}
function drawnPortrait({ skin, hair, shirt, name, eyes }, bite) {
  const long = name === "Mom" || name === "Santi",
    babusya = name === "Babusya",
    child = name === "Max",
    senior = name === "Didus",
    dad = name === "Dad";
  if (long)
    shape(
      "M-40 46 Q-38 26 -36 -13 C-34 -62 34 -62 36 -14 Q37 22 43 45Z",
      hair,
      3,
    );
  if (babusya)
    shape(
      "M-27 27 Q-44 25 -38 0 C-39 -60 36 -62 38 -4 Q46 28 24 26Z",
      hair,
      2.5,
    );
  box(-37, 12, 74, 48, 19, shirt, 3);
  if (babusya || senior || name === "Mom") {
    for (let d of [-1, 1]) oval(35 * d, 34, 6, 14, skin, 2);
    oval(0, 19, 20, 15, skin);
    if (babusya)
      for (const d of [-1, 1]) line("#ef4054", 3, d * 27, 20, d * 30, 34);
    if (senior) {
      line(ink, 1.8, -15, 22, 0, 34, 15, 22);
      line(ink, 2, 0, 34, 0, 41);
      line(ink, 2, -3, 36, 3, 36);
      box(22, 28, 9, 10, 2, white);
      line("#cf2440", 2, 26, 28, 26, 38);
      line("#cf2440", 2, 22, 32, 31, 32);
    }
  } else if (child) {
    box(-23, 19, 46, 34, 6, "#342438");
    shape("M-16 25 L0 30 16 25 0 43Z", "#fa373d");
    shape("M3 26 L-9 35 -1 35 -4 41 9 31 2 31Z", white);
  } else if (!dad) label("93", 0, 34, 14, white);
  else oval(0, 18, 16, 9, skin, 2);
  at(0, -9, child ? 1.03 : 1);
  if (senior) g.scale(0.9, 1.04);
  for (let d of [-1, 1]) {
    oval(d * 30, 2, 6, 9, skin, 2);
    oval(d * 31, 3, 2, 4, "#b4484055");
  }
  if (dad) box(-30, -32, 60, 62, 22, skin, 2.7);
  else oval(0, -1, child ? 33 : 30, child ? 31 : 32, skin, 2.6);
  if (long) {
    shape(
      name === "Santi"
        ? "M-34 20 Q-44 -38 -16 -39 C6 -54 43 -35 33 21 Q28 -13 -12 -27 Q-29 -17 -34 20Z"
        : "M-33 16 Q-44 -42 -7 -41 Q40 -49 33 18 Q30 -20 -6 -29 Q-28 -22 -33 16Z",
      hair,
      2,
    );
    shape(
      "M-9 -33 Q12 -46 27 -17 Q11 -32 -9 -33",
      name === "Mom" ? "#bb7851" : "#574152",
    );
  } else if (babusya) {
    shape(
      "M-32 19 Q-42 -11 -31 -26 Q-23 -43 -9 -39 C9 -52 44 -33 32 17 Q27 -3 19 -15 L20 -9 Q10 -13 3 -24 L6 -13 Q-5 -18 -10 -27 Q-12 -14 -22 -10 L-19 -19 Q-29 -10 -32 19Z",
      hair,
      2,
    );
    shape("M-9 -34 Q8 -45 24 -22 Q6 -35 -9 -34", "#fff6d3");
  } else if (senior) {
    shape(
      "M-30 -6 Q-37 -31 -13 -35 L-17 -39 L-5 -36 L1 -42 L4 -37 Q34 -36 30 -6 Q26 -28 0 -28 Q-25 -29 -30 -6Z",
      hair,
      2,
    );
    line("#bd7754", 1.3, -12, -19, 0, -20, 12, -19);
    line("#bd7754", 1.2, -8, -15, 8, -15);
  } else {
    shape(
      child
        ? "M-32 -4 Q-42 -34 -14 -37 L-20 -42 Q-8 -43 1 -39 Q37 -44 32 -4 L21 -19 L19 -13 L6 -23 L8 -14 Q-2 -15 -9 -24 L-8 -17 L-21 -22Z"
        : "M-30 -6 L-31 -27 L-24 -36 L-20 -34 L-16 -40 L-12 -36 L-5 -42 L-2 -37 L8 -41 L11 -37 L19 -40 L18 -36 Q36 -34 30 -6 L23 -23 Q0 -29 -22 -23Z",
      hair,
      2,
    );
    shape("M-24 -26 Q-17 -36 0 -34 L-7 -30 L-5 -33Z", "#ffffff44");
  }
  for (let d of [-1, 1]) {
    at(d * 12, 0);
    g.scale(d, 1);
    line(senior || babusya ? "#946b57" : hair, child ? 2 : 3, -6, -10, 2, -12, 7, -10);
    oval(0, 0, child ? 8 : 7, child ? 9 : 6.8, white, 1.4);
    oval(-0.6, 0, child ? 6 : 5, child ? 7.6 : 6, eyes);
    oval(-0.6, 0, child ? 4 : 3.4, child ? 6 : 4.7, ink);
    oval(-2, -2.7, 1.8, 1.8, white);
    if (long || babusya) line(ink, 2, 5, -4, 9, -6);
    oval(7, 10, 6, 3, "#ef554961");
    end();
  }
  line("#b660486e", 1.8, -1, 5, -2, 8, 1, 8);
  const smile = babusya ? 13 : long ? 11 : 8;
  at(0, 15);
  g.scale(smile / 10, 0.72 + bite * 0.85);
  shape("M-10 -2 Q0 1 10 -2 C7 10 -7 10 -10 -2Z", ink, 1.5);
  shape("M-7 -1 Q0 1 7 -1 Q6 4 -6 3Z", white);
  oval(0, 5, 3.7, 1.4, "#fc827e");
  end();
  end();
}
function shareChocolate(person, i, x, y, scale, t) {
  const phase = (t * 0.32 + i * 0.39) % 1;
  const bite = Math.sin(Math.PI * phase) ** 6;
  const chew = Math.sin(phase * TAU * 5) * bite;
  const side = i > 2 ? -1 : 1;
  at(
    x,
    y + Math.sin(t * 2 + i) * 1.5 + chew,
    scale,
    (i - 2) * -0.035 + side * bite * 0.06,
  );
  drawnPortrait(person, bite);
  at(0, 6);
  g.scale(side, 1);
  const handX = 21 - bite * 16,
    handY = 13 - bite * 10;
  choc(handX, handY, 0.58, -0.48 + bite * 0.28);
  oval(handX + 6, handY + 6, 8, 7, person.skin, 2);
  line("#99443488", 1.2, handX + 4, handY + 5, handX + 6, handY + 4);
  if (phase > 0.5 && phase < 0.74) {
    const u = (phase - 0.5) / 0.24;
    for (let j = 0; j < 4; j++) {
      const dx = (j % 2 ? 1 : -1) * (10 + (20 + j * 4) * u);
      oval(
        dx,
        35 * u * u - (18 + j * 5) * u,
        3 * (1 - u),
        3 * (1 - u),
        j < 2 ? cream : "#7f3529",
      );
    }
  }
  end();
  end();
}
function picnic(t) {
  const center = (family.length - 1) / 2;
  const spacing = Math.min(114, (GW + (2 * X) / S) / family.length);
  const scale = spacing / 96;
  for (const i of [0, 5, 1, 4, 2, 3]) {
    const person = family[i];
    const isMax = person.name === "Max";
    const x = GW / 2 + spacing * (i - center);
    const size = Math.min(1.09, scale * (isMax ? 1.09 : 1));
    const y = 230 - size * 51 + Math.abs(i - center) * 2;
    // Crop the shoulders to the picnic table's top edge.
    g.save();
    g.beginPath();
    g.rect(x - spacing, 0, spacing * 2, 231);
    g.clip();
    shareChocolate(person, i, x, y, size, t);
    end();
    const w = person.name === "Babusya" ? 78 : isMax ? 74 : 68;
    box(x - w / 2, 216, w, 26, 13, ink);
    box(x - w / 2, 214, w, 25, 13, isMax ? sun : cream, 2.5);
    label(person.name, x, 233, person.name === "Babusya" ? 17 : 19);
  }
}
function flower(x, y, s) {
  at(x, y, s);
  for (let i = 0; i < 6; i++) {
    g.rotate(TAU / 6);
    oval(0, 6, 3.6, 5, "#ffffff", 0.7, "#ffb534");
  }
  oval(0, 0, 4, 4, "#ffaa1d");
  end();
}
function world(t) {
  let L = -X / S,
    R = 480 - L,
    T = -Y / S,
    B = 720 - T;
  let sky = g.createLinearGradient(0, T, 0, 260);
  sky.addColorStop(0, "#53caff");
  sky.addColorStop(1, "#fffbce");
  box(L, T, R - L, B - T, 0, sky);
  for (let i = Math.floor(L / 290); i < R / 290; i++) {
    at(i * 290 + 72 + Math.sin(t * 0.25) * 10, 110 + 45 * Math.sin(i * 7), 1);
    box(-80, 0, 160, 25, 14, "#fffef0");
    oval(-28, 0, 27, 23, "#fffef0");
    oval(10, -4, 34, 34, "#fffef0");
    end();
  }
  for (let x = L; x < R + 300; x += 280) oval(x, 310, 220, 125, "#79c979");
  box(L, 252, R - L, B - 252, 0, "#a5d94f");
  for (let d of [-1, 1]) {
    at(240 + d * 330, 222);
    box(-18, -100, 36, 140, 14, "#9a5a36");
    oval(0, -117, 80, 100, "#388d55");
    oval(0, -145, 78, 83, "#60bc4c");
    oval(-18, -172, 48, 44, "#88d950");
    end();
  }
  for (let i = Math.floor(L / 46); i < R / 46 + 2; i++)
    oval(i * 46, 248, 37, 34 + 12 * Math.sin(i * 3), "#65b543");
  for (let i = 0; i < ((R - L) * (B - 265)) / 3700; i++) {
    let x = L + ((i * 0.618034) % 1) * (R - L),
      y = 272 + ((i * 0.14159) % 1) * (B - 272);
    if (i % 6 == 0) flower(x, y, 0.6 + (i % 5) * 0.14);
    else line("#80bf41", 3, x - 5, y - 4, x, y, x + 4, y - 6);
  }
  box(16, 239, 448, 450, 22, "#51772c65");
  box(15, 230, 450, 450, 21, cream, 4, "#aa4742");
  g.save();
  g.clip();
  g.fillStyle = "#ff595352";
  for (let i = 0; i < 10; i++) {
    g.fillRect(15 + i * 48, 230, 24, 450);
    g.fillRect(15, 230 + i * 48, 450, 24);
  }
  g.setLineDash([5, 6]);
  box(23, 238, 434, 434, 15, "#fff4d620", 2, "#cf5252");
  end();
  picnic(t);
}
function bin() {
  at(423, 623);
  oval(0, 45, 34, 7, "#44233645");
  box(-26, 0, 52, 43, 8, "#38858b", 3);
  for (let i = -1; i <= 1; i++) box(i * 13 - 3, 6, 6, 30, 3, "#62baba");
  at(-27, -7, 1, -0.45);
  box(18, -10, 15, 12, 5, "#67ced2", 3);
  box(-3, -4, 62, 9, 4, "#4ea6ab", 3);
  end();
  oval(0, 0, 31, 9, "#283449", 4, "#71cdc5");
  label("BIN", 0, 30, 20, white, 4);
  end();
}
function draw(t) {
  g.lineJoin = g.lineCap = "round";
  world(t);
  if (state == "play") {
    box(71, 12, 338, 54, 27, cream, 3);
    label("SCORE", 117, 33, 14);
    label(score, 117, 56, 25);
    label(Math.ceil(60 - tm) + "s", 210, 49, 29, tm > 49 ? "#de3948" : ink);
    for (let i = 0; i < 5; i++) {
      g.globalAlpha = i < lives ? 1 : 0.18;
      choc(270 + 27 * i, 38, 0.59, -0.2);
    }
    g.globalAlpha = 1;
    label(
      combo > 1 ? "Combo ×" + combo : tm < 6 ? "Tap the ants!" : "",
      240,
      93,
      22,
      cream,
      5,
    );
    bin();
    for (let c of chocs) {
      oval(c.x, c.y + 13, 21, 5, "#68273645");
      choc(c.x, c.y + Math.sin(t * 3 + c.x) * 2, 1, c.rot);
    }
    for (let a of ants) {
      g.globalAlpha = a.st == "panic" ? 0.35 : 1;
      ant(a.x, a.y, 1, a.t, a.carry, a.gold, Math.cos(a.dir) < 0);
    }
    g.globalAlpha = 1;
    for (let p of parts) oval(p.x, p.y, p.r, p.r, p.c);
    for (let v of texts)
      label(v.s, Math.min(396, Math.max(48, v.x)), v.y, 23, v.c, 5);
    if (flash > 0)
      box(0, 0, 480, 720, 0, "rgba(255,60,60," + flash * 0.36 + ")");
    oval(37, 39, 23, 23, cream, 3);
    for (let i of [29, 40]) box(i, 29, 6, 20, 2, ink);
  } else {
    let title = state == "title",
      pause = state == "pause",
      won = state == "won";
    at(240, 57, X / S > 15 ? 0.69 : 0.77, -0.045);
    if (title) {
      label("CHOCOLATE", 0, 0, 66, ink, 14);
      label("CHOCOLATE", 0, -5, 66, cream, 10);
      label("DASH!", 0, 60, 80, ink, 14);
      label("DASH!", 0, 54, 80, sun, 10);
    } else
      label(
        pause ? "PAUSED" : won ? "YOU WIN!" : "ANTS WIN!",
        0,
        33,
        67,
        sun,
        11,
      );
    end();
    box(48, 266, 384, 359, 29, "#78323565");
    box(48, 259, 384, 359, 29, cream, 4);
    ant(240, 374 + 2 * Math.sin(t * 3), 2.25, t, true);
    for (let d of [-1, 1]) {
      flower(240 + 108 * d, 346 + 8 * d, 1.3);
      flower(240 + 132 * d, 375 - 8 * d, 0.7);
    }
    label(title ? "Family Picnic 2!" : score + " points", 240, 458, 37);
    label(
      title ? "Tap ants before they reach the bin." : "Best score  •  " + best,
      240,
      490,
      18,
      ink,
      0,
      ink,
      "Body",
    );
    label(
      title
        ? "Save at least one piece for 60s!"
        : pause
          ? "Keep the chocolate safe!"
          : won
            ? "You saved the picnic!"
            : "Five treats reached the bin.",
      240,
      517,
      18,
      ink,
      0,
      ink,
      "Body",
    );
    box(111, 553, 258, 78, 38, ink, 3);
    box(111, 546, 258, 76, 38, "#ff9e23", 3);
    box(115, 549, 250, 64, 34, sun);
    line("#fff295", 4, 148, 555, 325, 555);
    label(title ? "PLAY" : pause ? "RESUME" : "PLAY AGAIN", 240, 597, 37);
    label("A GAME BY MAX", 240, 663, 20, cream, 5);
  }
  oval(443, 39, 23, 23, cream, 3);
  line(ink, 7, 433, 39, 440, 39);
  line(ink, 3, 434, 39, 442, 30, 442, 48, 434, 39);
  if (muted) {
    line(ink, 3, 447, 35, 455, 43);
    line(ink, 3, 447, 43, 455, 35);
  } else
    for (let d of [0, 5])
      line(ink, 2.5, 447 + d, 35 - d * 0.6, 449 + d, 39, 447 + d, 43 + d * 0.6);
}
function loop(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  guard = Math.max(0, guard - dt);
  if (state == "play") {
    upd(dt);
    if (tm >= 60 && lives > 0) finish("won");
  }
  draw(now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
