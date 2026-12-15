"use strict";
/* Double Take — procedural postcard scenes.
   Each scene draws itself twice: once as the original, once as "the copy"
   (right === true), where exactly eight details change. The diff list gives
   the centre + radius of every change so the game can judge clicks and
   draw markers on both panels. Everything is drawn with canvas paths —
   no images, no network, deterministic every load. */

const W = 640, H = 470;

/* ---------- tiny drawing helpers ---------- */
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rect(ctx, x, y, w, h, fill) {
  if (fill) ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width = 3, cap = "round") {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = cap; ctx.stroke();
}
function cloud(ctx, x, y, s, fill) {
  ellipse(ctx, x, y, 42 * s, 17 * s, fill);
  ellipse(ctx, x - 28 * s, y + 5 * s, 28 * s, 13 * s, fill);
  ellipse(ctx, x + 30 * s, y + 5 * s, 30 * s, 14 * s, fill);
  ellipse(ctx, x + 2 * s, y - 12 * s, 27 * s, 16 * s, fill);
}
function bird(ctx, x, y, s, stroke) {
  ctx.beginPath();
  ctx.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  ctx.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  ctx.strokeStyle = stroke; ctx.lineWidth = 2.6 * s; ctx.lineCap = "round"; ctx.stroke();
}
function pine(ctx, x, y, s, dark = "#1e5c46", light = "#2e7d5b") {
  rect(ctx, x - 4 * s, y - 14 * s, 8 * s, 16 * s, "#6b4632");
  poly(ctx, [[x - 30 * s, y - 10 * s], [x + 30 * s, y - 10 * s], [x, y - 58 * s]], dark);
  poly(ctx, [[x - 24 * s, y - 38 * s], [x + 24 * s, y - 38 * s], [x, y - 82 * s]], light);
  poly(ctx, [[x - 16 * s, y - 62 * s], [x + 16 * s, y - 62 * s], [x, y - 100 * s]], dark);
}
/* deterministic scatter so both panels (and every reload) match exactly */
function scatter(seed, n, x0, x1, y0, y1) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let i = 0; i < n; i++) out.push([x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), rnd()]);
  return out;
}
function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function heart(ctx, x, y, s, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + 12 * s);
  ctx.bezierCurveTo(x - 22 * s, y - 4 * s, x - 12 * s, y - 20 * s, x, y - 8 * s);
  ctx.bezierCurveTo(x + 12 * s, y - 20 * s, x + 22 * s, y - 4 * s, x, y + 12 * s);
  ctx.fillStyle = fill; ctx.fill();
}
function lantern(ctx, x, y, s, body, glow = true) {
  if (glow) circle(ctx, x, y, 30 * s, "rgba(255,196,86,.20)");
  ellipse(ctx, x, y, 17 * s, 21 * s, body);
  ctx.beginPath(); ctx.ellipse(x, y, 8 * s, 21 * s, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 1.6; ctx.stroke();
  rect(ctx, x - 8 * s, y - 25 * s, 16 * s, 5 * s, "#8a5a2b");
  rect(ctx, x - 8 * s, y + 20 * s, 16 * s, 5 * s, "#8a5a2b");
  line(ctx, x, y + 25 * s, x, y + 38 * s, "#e8b34b", 2.4);
  circle(ctx, x, y + 41 * s, 3.4 * s, "#e8b34b");
}
function windowPane(ctx, x, y, w, h, lit) {
  rrect(ctx, x, y, w, h, 3, "#4a3527");
  rect(ctx, x + 3, y + 3, w - 6, h - 6, lit ? "#ffd873" : "#33505e");
  line(ctx, x + w / 2, y + 3, x + w / 2, y + h - 3, "#4a3527", 2.4);
  line(ctx, x + 3, y + h / 2, x + w - 3, y + h / 2, "#4a3527", 2.4);
}

/* ================= Scene 1 · Harbor Dawn ================= */
function drawHarbor(ctx, right) {
  rect(ctx, 0, 0, W, H, grad(ctx, 0, 0, 0, 300, [[0, "#8fd0e8"], [0.55, "#cdeef2"], [1, "#ffe9c4"]]));
  /* diff: the sun changes colour */
  circle(ctx, 522, 76, 46, right ? "rgba(255,120,110,.28)" : "rgba(255,196,64,.30)");
  circle(ctx, 522, 76, 31, right ? "#ff7a6b" : "#ffc93c");
  circle(ctx, 522, 76, 31, null);
  /* clouds — diff: one puff is missing from the middle cloud in the copy */
  cloud(ctx, 128, 62, 0.9, "rgba(255,255,255,.92)");
  cloud(ctx, 352, 58, 1.05, "rgba(255,255,255,.95)");
  if (!right) ellipse(ctx, 352, 34, 30, 18, "rgba(255,255,255,.95)");
  cloud(ctx, 452, 128, 0.65, "rgba(255,255,255,.8)");
  /* birds — diff: an extra bird joins the flock in the copy */
  bird(ctx, 196, 108, 1, "#2c4a5a");
  bird(ctx, 238, 88, 0.8, "#2c4a5a");
  bird(ctx, 168, 140, 0.7, "#2c4a5a");
  if (right) bird(ctx, 272, 118, 0.9, "#2c4a5a");
  /* far hills */
  poly(ctx, [[0, 268], [120, 196], [250, 252], [360, 210], [500, 258], [640, 224], [640, 300], [0, 300]], "#7fb69a");
  poly(ctx, [[0, 292], [170, 238], [330, 282], [480, 246], [640, 282], [640, 316], [0, 316]], "#5d9678");
  /* sea */
  rect(ctx, 0, 300, W, 170, grad(ctx, 0, 300, 0, H, [[0, "#3fa7c4"], [1, "#166b8c"]]));
  for (const [x, y, t] of scatter(41, 46, 8, 628, 316, 456)) {
    ctx.beginPath(); ctx.arc(x, y, 7 + t * 8, Math.PI * 1.08, Math.PI * 1.62);
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2.2; ctx.stroke();
  }
  ellipse(ctx, 522, 330, 54, 8, "rgba(255,210,110,.45)");
  ellipse(ctx, 522, 356, 38, 6, "rgba(255,210,110,.35)");

  /* lighthouse on its rock — diff: the lamp glows teal in the copy */
  poly(ctx, [[18, 356], [58, 306], [112, 306], [140, 356], [128, 386], [30, 386]], "#5c6672");
  poly(ctx, [[40, 340], [74, 312], [104, 340], [92, 366], [52, 366]], "#78838f");
  poly(ctx, [[58, 306], [66, 196], [94, 196], [102, 306]], "#f7f3ea");
  poly(ctx, [[62, 262], [98, 262], [100, 288], [60, 288]], "#e4572e");
  poly(ctx, [[64, 220], [96, 220], [97, 242], [63, 242]], "#e4572e");
  rect(ctx, 60, 186, 40, 12, "#33424f");
  rrect(ctx, 66, 158, 28, 30, 4, right ? "#2fd4c4" : "#ffd873");
  poly(ctx, [[60, 160], [100, 160], [80, 138]], "#33424f");
  circle(ctx, 80, 132, 5, "#e4572e");
  windowPane(ctx, 72, 268, 16, 20, true);

  /* shore cottages — diff: one window goes dark in the copy */
  const cottage = (x, y, wall, roof) => {
    rect(ctx, x, y, 74, 54, wall);
    poly(ctx, [[x - 8, y + 2], [x + 82, y + 2], [x + 37, y - 34]], roof);
    rect(ctx, x + 30, y + 24, 16, 30, "#6b4632");
  };
  cottage(500, 262, "#fdf6e3", "#b6502f");
  cottage(572, 276, "#fdeeda", "#8c5a3b");
  windowPane(ctx, 510, 276, 16, 18, !right);
  windowPane(ctx, 548, 276, 16, 18, true);
  windowPane(ctx, 582, 290, 15, 17, true);
  pine(ctx, 492, 330, 0.85);
  pine(ctx, 618, 344, 0.7);

  /* big sailboat — diff: the main sail turns teal in the copy */
  line(ctx, 306, 352, 306, 208, "#5a4030", 5);
  poly(ctx, [[314, 216], [314, 338], [386, 338]], right ? "#177e89" : "#fff6e0");
  poly(ctx, [[298, 232], [298, 338], [240, 338]], "#ffe3ae");
  if (right) { line(ctx, 322, 268, 352, 268, "rgba(255,255,255,.55)", 5); line(ctx, 322, 300, 368, 300, "rgba(255,255,255,.55)", 5); }
  poly(ctx, [[228, 348], [398, 348], [372, 382], [254, 382]], "#a34a2c");
  rect(ctx, 228, 340, 170, 10, "#7c3820");
  circle(ctx, 282, 364, 7, "#ffd873"); circle(ctx, 314, 364, 7, "#ffd873"); circle(ctx, 346, 364, 7, "#ffd873");
  ellipse(ctx, 312, 392, 96, 8, "rgba(255,255,255,.30)");

  /* little fishing boat — diff: its red flag vanishes in the copy */
  line(ctx, 462, 356, 462, 292, "#5a4030", 4);
  if (!right) poly(ctx, [[462, 292], [492, 300], [462, 310]], "#e4572e");
  poly(ctx, [[470, 306], [470, 350], [512, 350]], "#eaf6f8");
  poly(ctx, [[420, 358], [524, 358], [502, 384], [440, 384]], "#2e6f8e");
  rect(ctx, 420, 351, 104, 8, "#1f4f66");
  circle(ctx, 452, 368, 6, "#ffd873"); circle(ctx, 482, 368, 6, "#ffd873");
  ellipse(ctx, 472, 392, 58, 7, "rgba(255,255,255,.28)");

  /* buoy — diff: red becomes green in the copy */
  ellipse(ctx, 168, 424, 30, 7, "rgba(255,255,255,.35)");
  poly(ctx, [[150, 420], [186, 420], [176, 392], [160, 392]], right ? "#1d9e62" : "#e4572e");
  rect(ctx, 156, 402, 24, 8, "#fdf6e3");
  circle(ctx, 168, 386, 7, right ? "#1d9e62" : "#e4572e");
  /* dock + crates */
  rect(ctx, 0, 424, 118, 12, "#8a5a3b");
  for (let i = 0; i < 4; i++) rect(ctx, 10 + i * 30, 436, 9, 26, "#6b4632");
  rrect(ctx, 18, 396, 30, 28, 3, "#c98d54");
  rrect(ctx, 52, 404, 26, 20, 3, "#b57a44");
  line(ctx, 18, 410, 48, 410, "#8a5a3b", 3);
}

/* ================= Scene 2 · Night Market ================= */
function drawMarket(ctx, right) {
  rect(ctx, 0, 0, W, H, grad(ctx, 0, 0, 0, 340, [[0, "#1b2340"], [0.6, "#33355e"], [1, "#5a4470"]]));
  for (const [x, y, t] of scatter(7, 70, 6, 634, 8, 210)) circle(ctx, x, y, 1 + t * 1.6, "rgba(255,255,255,.8)");
  /* diff: full moon becomes a crescent in the copy */
  circle(ctx, 556, 68, 34, "rgba(255,236,170,.18)");
  circle(ctx, 556, 68, 25, "#ffeeb8");
  if (right) circle(ctx, 570, 60, 22, "#232a4a");
  else { circle(ctx, 548, 60, 5, "rgba(210,190,130,.7)"); circle(ctx, 564, 78, 4, "rgba(210,190,130,.7)"); }
  /* rooftops silhouette */
  poly(ctx, [[0, 238], [0, 176], [70, 150], [140, 176], [140, 238]], "#262b4a");
  poly(ctx, [[470, 238], [470, 168], [548, 140], [626, 168], [626, 238]], "#262b4a");
  rect(ctx, 196, 168, 86, 72, "#2c3157"); poly(ctx, [[188, 170], [290, 170], [239, 132]], "#22264a");
  rect(ctx, 348, 178, 78, 62, "#2c3157"); poly(ctx, [[340, 180], [434, 180], [387, 144]], "#22264a");
  for (const [x, y] of [[36, 196], [92, 204], [220, 196], [252, 210], [372, 200], [500, 192], [566, 200]]) windowPane(ctx, x, y, 15, 17, true);
  /* street */
  rect(ctx, 0, 380, W, 90, grad(ctx, 0, 380, 0, H, [[0, "#4a3a55"], [1, "#332840"]]));
  for (const [x, y, t] of scatter(19, 30, 10, 630, 396, 458)) ellipse(ctx, x, y, 14 + t * 16, 4, "rgba(255,214,150,.10)");

  /* string lights — diff: one bulb changes colour in the copy */
  const swag = (x0, x1, y, sag, seed) => {
    ctx.beginPath(); ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y);
    ctx.strokeStyle = "rgba(10,10,20,.65)"; ctx.lineWidth = 2.4; ctx.stroke();
    const cols = ["#ffd166", "#ff8fa3", "#7ee0d2", "#ffb26b"];
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
      let c = cols[(i + seed) % 4];
      if (right && seed === 1 && i === 4) c = "#b388ff";
      circle(ctx, bx, by + 8, 9, "rgba(255,210,120,.20)");
      circle(ctx, bx, by + 8, 4.6, c);
    }
  };
  swag(6, 214, 96, 26, 0);
  swag(214, 428, 84, 30, 1);
  swag(428, 636, 96, 26, 2);

  /* hanging lanterns — diff: the big red one turns purple in the copy */
  line(ctx, 118, 96, 118, 122, "rgba(10,10,20,.7)", 2.4);
  lantern(ctx, 118, 148, 1.25, right ? "#9b5de5" : "#e4572e");
  line(ctx, 330, 88, 330, 108, "rgba(10,10,20,.7)", 2.4);
  lantern(ctx, 330, 130, 0.95, "#f2b134");
  line(ctx, 470, 104, 470, 126, "rgba(10,10,20,.7)", 2.4);
  lantern(ctx, 470, 150, 1.05, "#ef476f");

  /* left stall — diff: awning stripes change colour in the copy */
  const stall = (x, stripeA, stripeB) => {
    rect(ctx, x, 300, 176, 92, "#6b4632");
    rect(ctx, x + 8, 312, 160, 44, "#3d2c3f");
    for (let i = 0; i < 6; i++) poly(ctx, [[x - 8 + i * 32, 300], [x + 24 + i * 32, 300], [x + 16 + i * 32, 262], [x + i * 32, 262]], i % 2 ? stripeB : stripeA);
    rect(ctx, x - 8, 256, 192, 9, "#4a3527");
    line(ctx, x + 6, 300, x + 6, 392, "#4a3527", 6);
    line(ctx, x + 170, 300, x + 170, 392, "#4a3527", 6);
  };
  stall(56, right ? "#f4842c" : "#177e89", "#fdf6e3");
  /* fruit crates — diff: oranges become green apples in the copy */
  const crate = (x, y, fruit) => {
    rrect(ctx, x, y, 62, 30, 3, "#a8743f");
    for (let i = 0; i < 5; i++) circle(ctx, x + 10 + i * 12, y + 2, 8, fruit);
    for (let i = 0; i < 4; i++) circle(ctx, x + 16 + i * 12, y - 8, 8, fruit);
  };
  crate(72, 362, right ? "#7ac74f" : "#f4842c");
  crate(146, 362, "#e4572e");
  lantern(ctx, 96, 330, 0.55, "#ffd166", false);
  lantern(ctx, 196, 330, 0.55, "#ff8fa3", false);

  /* centre sign — diff: the star becomes a heart in the copy */
  line(ctx, 320, 168, 320, 392, "#4a3527", 7);
  rrect(ctx, 272, 196, 96, 62, 10, "#fdf6e3");
  rrect(ctx, 272, 196, 96, 62, 10, null);
  ctx.strokeStyle = "#b6502f"; ctx.lineWidth = 4; ctx.stroke();
  if (right) heart(ctx, 320, 230, 1.15, "#ef476f"); else star(ctx, 320, 227, 21, "#f2b134");
  circle(ctx, 320, 186, 7, "#ffd166");

  /* right stall + parasol — diff: parasol turns blue in the copy */
  stall(408, "#b6502f", "#fdf6e3");
  line(ctx, 528, 300, 528, 206, "#4a3527", 5);
  poly(ctx, [[448, 214], [608, 214], [528, 158]], right ? "#3a86ff" : "#f2b134");
  for (let i = 0; i < 5; i++) line(ctx, 528, 162, 462 + i * 33, 212, "rgba(0,0,0,.16)", 3);
  crate(428, 362, "#9b5de5");
  crate(502, 362, "#ffd166");
  lantern(ctx, 452, 330, 0.55, "#7ee0d2", false);
  lantern(ctx, 552, 330, 0.55, "#ffd166", false);

  /* cat on a barrel — diff: the cat is gone in the copy */
  rrect(ctx, 262, 392, 52, 52, 8, "#8a5a3b");
  line(ctx, 262, 408, 314, 408, "#6b4632", 4); line(ctx, 262, 428, 314, 428, "#6b4632", 4);
  if (!right) {
    ellipse(ctx, 288, 378, 20, 15, "#2b2b3a");
    circle(ctx, 304, 364, 12, "#2b2b3a");
    poly(ctx, [[295, 356], [298, 344], [304, 354]], "#2b2b3a");
    poly(ctx, [[306, 353], [312, 343], [315, 355]], "#2b2b3a");
    circle(ctx, 300, 363, 2.2, "#ffd166"); circle(ctx, 309, 363, 2.2, "#ffd166");
    ctx.beginPath(); ctx.arc(266, 376, 14, Math.PI * 0.4, Math.PI * 1.25);
    ctx.strokeStyle = "#2b2b3a"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.stroke();
  }
  /* bunting + ground lanterns */
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 72;
    poly(ctx, [[x, 238], [x + 30, 238], [x + 15, 262]], ["#ef476f", "#ffd166", "#7ee0d2"][i % 3]);
  }
  lantern(ctx, 36, 428, 0.7, "#ef476f");
  lantern(ctx, 606, 428, 0.7, "#f2b134");
}

/* ================= Scene 3 · Alpine Village ================= */
function drawAlpine(ctx, right) {
  rect(ctx, 0, 0, W, H, grad(ctx, 0, 0, 0, 320, [[0, "#a8d8f0"], [0.7, "#dff2f7"], [1, "#fdf6e3"]]));
  circle(ctx, 84, 70, 40, "rgba(255,214,110,.30)");
  circle(ctx, 84, 70, 26, "#ffd166");
  cloud(ctx, 250, 60, 0.85, "rgba(255,255,255,.95)");
  cloud(ctx, 500, 48, 0.7, "rgba(255,255,255,.9)");
  /* peaks — diff: the summit flag vanishes in the copy */
  poly(ctx, [[-20, 300], [150, 92], [320, 300]], "#8fb8cc");
  poly(ctx, [[150, 92], [196, 148], [172, 160], [150, 140], [128, 160], [104, 148]], "#ffffff");
  if (!right) { line(ctx, 150, 92, 150, 62, "#4a3527", 3.4); poly(ctx, [[150, 62], [178, 69], [150, 78]], "#e4572e"); }
  poly(ctx, [[250, 300], [430, 118], [610, 300]], "#7aa8c0");
  poly(ctx, [[430, 118], [472, 166], [448, 178], [430, 158], [410, 178], [388, 166]], "#ffffff");
  poly(ctx, [[470, 300], [590, 176], [680, 300]], "#8fb8cc");
  poly(ctx, [[590, 176], [620, 212], [602, 220], [590, 206], [576, 220], [560, 212]], "#ffffff");
  /* snowy ground */
  poly(ctx, [[0, 316], [180, 292], [400, 306], [640, 290], [640, 470], [0, 470]], "#f4f9fb");
  for (const [x, y, t] of scatter(31, 26, 12, 628, 330, 452)) ellipse(ctx, x, y, 18 + t * 26, 5, "rgba(168,216,240,.35)");
  pine(ctx, 52, 356, 1.15); pine(ctx, 104, 378, 0.9); pine(ctx, 596, 366, 1.05); pine(ctx, 452, 344, 0.8);

  /* main cabin — diff: the roof changes colour in the copy */
  rect(ctx, 238, 262, 170, 104, "#a9744f");
  for (let i = 0; i < 5; i++) line(ctx, 238, 282 + i * 20, 408, 282 + i * 20, "rgba(90,60,35,.45)", 3);
  poly(ctx, [[218, 268], [428, 268], [323, 196]], right ? "#3a6ea5" : "#b6502f");
  poly(ctx, [[218, 268], [428, 268], [408, 250], [238, 250]], "rgba(255,255,255,.85)");
  /* chimney — diff: one smoke puff fewer in the copy */
  rect(ctx, 372, 196, 26, 44, "#8a8f98");
  rect(ctx, 368, 190, 34, 10, "#6e747e");
  circle(ctx, 386, 176, 11, "rgba(255,255,255,.9)");
  circle(ctx, 398, 154, 15, "rgba(255,255,255,.8)");
  if (!right) circle(ctx, 414, 128, 19, "rgba(255,255,255,.65)");
  rect(ctx, 306, 306, 36, 60, "#5a4030");
  circle(ctx, 334, 338, 3.4, "#ffd166");
  /* diff: the round window becomes square in the copy */
  if (right) windowPane(ctx, 256, 292, 30, 30, true);
  else { circle(ctx, 271, 307, 17, "#4a3527"); circle(ctx, 271, 307, 13.5, "#ffd873"); line(ctx, 271, 294, 271, 320, "#4a3527", 2.6); line(ctx, 258, 307, 284, 307, "#4a3527", 2.6); }
  windowPane(ctx, 362, 292, 30, 30, true);
  /* wood pile + lantern by the door */
  for (let i = 0; i < 4; i++) { circle(ctx, 246 + i * 15, 378, 8, "#c98d54"); circle(ctx, 246 + i * 15, 378, 4, "#a8743f"); }
  lantern(ctx, 356, 322, 0.6, "#ffd166");

  /* small cabin */
  rect(ctx, 470, 300, 104, 70, "#b98a5e");
  poly(ctx, [[458, 304], [586, 304], [522, 254]], "#7c4a2d");
  poly(ctx, [[458, 304], [586, 304], [570, 290], [474, 290]], "rgba(255,255,255,.85)");
  windowPane(ctx, 492, 320, 24, 24, true);
  rect(ctx, 532, 322, 24, 48, "#5a4030");

  /* decorated pine — diff: the gold star on top is missing in the copy */
  pine(ctx, 168, 404, 1.5, "#175c3f", "#237a52");
  for (const [x, y, c] of [[150, 330, "#ef476f"], [186, 344, "#ffd166"], [160, 364, "#7ee0d2"], [182, 382, "#ef476f"], [146, 388, "#ffd166"]]) circle(ctx, x, y, 5.5, c);
  if (!right) star(ctx, 168, 250, 15, "#f2b134");

  /* snowman — diff: the scarf changes colour in the copy */
  ellipse(ctx, 96, 442, 34, 8, "rgba(168,216,240,.5)");
  circle(ctx, 96, 420, 26, "#ffffff"); circle(ctx, 96, 380, 19, "#ffffff"); circle(ctx, 96, 350, 14, "#ffffff");
  ctx.strokeStyle = "#cfe6ef"; ctx.lineWidth = 2;
  for (const [y, r] of [[420, 26], [380, 19], [350, 14]]) { ctx.beginPath(); ctx.arc(96, y, r, 0, Math.PI * 2); ctx.stroke(); }
  circle(ctx, 91, 347, 2.2, "#2b2b3a"); circle(ctx, 101, 347, 2.2, "#2b2b3a");
  poly(ctx, [[96, 351], [114, 355], [96, 358]], "#f4842c");
  rect(ctx, 82, 362, 28, 9, right ? "#1d9e62" : "#e4572e");
  rect(ctx, 100, 368, 9, 22, right ? "#1d9e62" : "#e4572e");
  circle(ctx, 96, 378, 2.6, "#2b2b3a"); circle(ctx, 96, 390, 2.6, "#2b2b3a");
  line(ctx, 80, 378, 52, 362, "#6b4632", 4); line(ctx, 112, 378, 140, 360, "#6b4632", 4);

  /* fence — diff: one post is missing in the copy */
  for (let i = 0; i < 6; i++) {
    if (right && i === 3) continue;
    const x = 428 + i * 36;
    rrect(ctx, x, 404, 10, 40, 4, "#8a5a3b");
    circle(ctx, x + 5, 402, 7, "#ffffff");
  }
  line(ctx, 424, 418, 612, 418, "#a8743f", 6);
  line(ctx, 424, 434, 612, 434, "#a8743f", 6);

  /* sled — diff: it changes colour in the copy */
  const sled = right ? "#9b5de5" : "#f4842c";
  rrect(ctx, 262, 422, 84, 12, 6, sled);
  for (let i = 0; i < 4; i++) rect(ctx, 272 + i * 20, 404, 8, 20, sled);
  rrect(ctx, 262, 398, 84, 9, 4, sled);
  ctx.beginPath(); ctx.moveTo(252, 448); ctx.lineTo(356, 448); ctx.quadraticCurveTo(372, 448, 370, 432);
  ctx.strokeStyle = "#6e747e"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.stroke();
  line(ctx, 278, 434, 278, 446, "#6e747e", 5); line(ctx, 332, 434, 332, 446, "#6e747e", 5);
  /* footprints */
  for (let i = 0; i < 5; i++) ellipse(ctx, 150 + i * 26, 442 - (i % 2) * 8, 7, 4, "rgba(150,195,220,.65)", 0.4);
}

window.SCENES = [
  {
    name: "Harbor Dawn",
    draw: drawHarbor,
    diffs: [
      { x: 522, y: 76, r: 40, label: "the sun changed colour" },
      { x: 352, y: 44, r: 38, label: "a cloud puff went missing" },
      { x: 272, y: 118, r: 30, label: "an extra bird joined the flock" },
      { x: 80, y: 172, r: 34, label: "the lighthouse lamp glows teal" },
      { x: 350, y: 278, r: 52, label: "the big sail turned teal" },
      { x: 478, y: 300, r: 32, label: "the little boat lost its flag" },
      { x: 518, y: 285, r: 28, label: "a cottage window went dark" },
      { x: 168, y: 404, r: 34, label: "the buoy turned green" },
    ],
  },
  {
    name: "Night Market",
    draw: drawMarket,
    diffs: [
      { x: 556, y: 68, r: 38, label: "the full moon became a crescent" },
      { x: 321, y: 122, r: 34, label: "a string-light bulb changed colour" },
      { x: 118, y: 148, r: 42, label: "the big lantern turned purple" },
      { x: 144, y: 282, r: 56, label: "the left awning changed stripes" },
      { x: 320, y: 227, r: 40, label: "the sign's star became a heart" },
      { x: 528, y: 190, r: 58, label: "the parasol turned blue" },
      { x: 102, y: 356, r: 42, label: "the oranges became green apples" },
      { x: 290, y: 372, r: 42, label: "the cat slipped away" },
    ],
  },
  {
    name: "Alpine Village",
    draw: drawAlpine,
    diffs: [
      { x: 160, y: 70, r: 34, label: "the summit flag vanished" },
      { x: 410, y: 140, r: 40, label: "a smoke puff went missing" },
      { x: 323, y: 232, r: 62, label: "the cabin roof changed colour" },
      { x: 168, y: 250, r: 34, label: "the tree lost its gold star" },
      { x: 271, y: 307, r: 32, label: "the round window turned square" },
      { x: 96, y: 366, r: 36, label: "the snowman's scarf changed colour" },
      { x: 304, y: 416, r: 52, label: "the sled changed colour" },
      { x: 541, y: 420, r: 36, label: "a fence post went missing" },
    ],
  },
];
