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
  best = +localStorage.dashBest || 0;
} catch {}
function finish(mode) {
  state = mode;
  guard = 0.65;
  best = Math.max(best, score);
  try {
    localStorage.dashBest = best;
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
function kid(x, y, i, t) {
  at(x, y + Math.sin(t * 2 + i) * 2, 1, (i - 1) * 0.09);
  let skin = ["#ffba80", "#ae6040", "#ffcb98"][i],
    hair = ["#803924", "#382036", "#ce6022"][i];
  box(-36, 18, 72, 52, 25, ["#19b3ba", "#ff6572", sun][i], 3);
  if (i == 1) for (let d of [-1, 1]) oval(d * 31, -21, 17, 18, hair, 3);
  oval(0, -5, 39, 37, hair, 3);
  for (let d of [-1, 1]) oval(d * 34, 4, 8, 9, skin, 2);
  oval(0, 3, 34, 31, skin, 2.6);
  for (let j = -1; j <= 1; j++) oval(19 * j, -22 - j * 3, 16, 12, hair);
  if (i == 0) {
    box(-35, -37, 65, 19, 10, "#ff544f", 2);
    box(-12, -26, 60, 9, 5, "#ff7960", 2);
  }
  for (let d of [-1, 1]) {
    oval(d * 14, 2, 3.6, 5, ink);
    oval(d * 14 + 1, 0, 1.3, 1.3, white);
    oval(d * 22, 10, 6, 3, "#f4777288");
  }
  let bite = Math.max(0, Math.sin(t * 3 + i * 2));
  oval(0, 14, 7, 3 + 4 * bite, ink);
  oval(0, 15, 4, 2, "#ff8383");
  choc(17 - 10 * bite, 35 - bite * 14, 0.74, -0.32);
  oval(24 - 10 * bite, 41 - bite * 14, 9, 8, skin, 2);
  end();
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
  for (let i = 0; i < 3; i++) kid(100 + 140 * i, 195, i, t);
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
      104,
      26,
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
    at(240, 88, 1, -0.045);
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
    label(title ? "Save the picnic!" : score + " points", 240, 458, 37);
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
