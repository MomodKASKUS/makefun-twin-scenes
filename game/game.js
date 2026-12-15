"use strict";
/* Double Take — game logic.
   Two canvases show the same postcard; the right one hides eight changes.
   Click either side (or drive the reticle with the keyboard) to claim a
   difference. Found differences get a ring + tick on BOTH panels, misses
   flash a red cross, hints pulse around one unfound change. */

const $ = (id) => document.getElementById(id);
const panels = [
  { canvas: $("left"), box: $("boxLeft"), right: false },
  { canvas: $("right"), box: $("boxRight"), right: true },
];
for (const p of panels) p.ctx = p.canvas.getContext("2d");

const state = {
  scene: 0,
  found: new Set(),
  score: 0,
  misses: 0,
  hints: 3,
  seconds: 0,
  playing: false,
  finishedScenes: new Set(),
  reticle: { panel: 0, x: 320, y: 235, visible: false },
  flashes: [],      // {panel,x,y,until,kind}
  hintUntil: 0,
  hintIndex: -1,
  shotMode: false,
};

const scene = () => window.SCENES[state.scene];
const remaining = () => scene().diffs.length - state.found.size;

function fmtTime(s) {
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function setMessage(text, kind = "") {
  const el = $("message");
  el.textContent = text;
  el.className = "message" + (kind ? " " + kind : "");
}

function syncHud() {
  $("remaining").textContent = remaining();
  $("found").textContent = state.found.size + " / " + scene().diffs.length;
  $("time").textContent = fmtTime(state.seconds);
  $("score").textContent = state.score;
  $("misses").textContent = state.misses;
  $("hintsLeft").textContent = "(" + state.hints + ")";
  $("hintBtn").disabled = state.hints <= 0 || remaining() === 0;
  $("nameLeft").textContent = scene().name;
  $("nameRight").textContent = scene().name;
  const dots = $("dots");
  dots.innerHTML = "";
  scene().diffs.forEach((_, i) => {
    const d = document.createElement("i");
    if (state.found.has(i)) d.className = "on";
    dots.appendChild(d);
  });
  document.querySelectorAll(".scene-btn").forEach((b, i) => {
    b.classList.toggle("is-on", i === state.scene);
    b.textContent = (i + 1) + " · " + window.SCENES[i].name + (state.finishedScenes.has(i) ? " ✓" : "");
  });
}

/* ---------- drawing ---------- */
function drawMarker(ctx, d, t) {
  const pulse = 1 + Math.sin(t / 280) * 0.05;
  ctx.beginPath();
  ctx.arc(d.x, d.y, d.r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "#1d9e62"; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath();
  ctx.arc(d.x, d.y, d.r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.8; ctx.stroke();
  const bx = d.x + d.r * 0.72, by = d.y - d.r * 0.72;
  ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#1d9e62"; ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5.5);
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
}

function drawPanel(p, t) {
  const { ctx } = p;
  ctx.clearRect(0, 0, 640, 470);
  scene().draw(ctx, p.right);
  for (const i of state.found) drawMarker(ctx, scene().diffs[i], t);
  /* hint pulse on both panels */
  if (state.hintIndex >= 0 && t < state.hintUntil && !state.found.has(state.hintIndex)) {
    const d = scene().diffs[state.hintIndex];
    const grow = ((t / 450) % 1) * 26;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + grow, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(242,177,52," + (0.95 - grow / 30) + ")";
    ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.strokeStyle = "#f2b134"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.stroke(); ctx.setLineDash([]);
  }
  /* miss / hit flashes, only on the panel that was clicked */
  for (const f of state.flashes) {
    if (f.panel !== panels.indexOf(p) || t > f.until) continue;
    const a = Math.max(0, (f.until - t) / 650);
    if (f.kind === "miss") {
      ctx.strokeStyle = "rgba(228,60,40," + a + ")"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(f.x - 14, f.y - 14); ctx.lineTo(f.x + 14, f.y + 14);
      ctx.moveTo(f.x + 14, f.y - 14); ctx.lineTo(f.x - 14, f.y + 14);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1 - a) * 26, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(29,158,98," + a + ")"; ctx.lineWidth = 5; ctx.stroke();
    }
  }
  /* keyboard reticle */
  const r = state.reticle;
  if (r.visible && panels[r.panel] === p) {
    ctx.strokeStyle = "#1d2433"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, r.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#f2b134"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(r.x, r.y, 24, 0, Math.PI * 2); ctx.stroke();
    for (const [dx, dy] of [[0, -34], [0, 34], [-34, 0], [34, 0]]) {
      ctx.beginPath();
      ctx.moveTo(r.x + dx * 0.72, r.y + dy * 0.72);
      ctx.lineTo(r.x + dx, r.y + dy);
      ctx.strokeStyle = "#1d2433"; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(r.x, r.y, 3, 0, Math.PI * 2); ctx.fillStyle = "#e4572e"; ctx.fill();
  }
}

function frame(t) {
  for (const p of panels) drawPanel(p, t);
  state.flashes = state.flashes.filter((f) => t < f.until + 60);
  requestAnimationFrame(frame);
}

/* ---------- play ---------- */
function guess(panelIndex, x, y) {
  if (!state.playing || remaining() === 0) return;
  const diffs = scene().diffs;
  let best = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r + 14 && dist < bestDist) { best = i; bestDist = dist; }
  });
  const now = performance.now();
  if (best >= 0 && !state.found.has(best)) {
    state.found.add(best);
    state.score += 100;
    if (state.hintIndex === best) state.hintIndex = -1;
    state.flashes.push({ panel: panelIndex, x, y, until: now + 650, kind: "hit" });
    if (remaining() === 0) return finishScene();
    setMessage("Found it — " + diffs[best].label + ". " + remaining() + " to go.", "good");
  } else if (best >= 0) {
    setMessage("Already circled that one — " + remaining() + " still hiding.");
  } else {
    state.misses += 1;
    state.score = Math.max(0, state.score - 25);
    state.flashes.push({ panel: panelIndex, x, y, until: now + 650, kind: "miss" });
    const box = panels[panelIndex].box;
    box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    setMessage("Nope, that bit is identical. −25 points.", "bad");
  }
  syncHud();
}

function finishScene() {
  state.playing = false;
  state.finishedScenes.add(state.scene);
  const bonus = Math.max(0, 300 - state.seconds * 2);
  state.score += bonus;
  const allDone = state.finishedScenes.size === window.SCENES.length;
  $("cardKicker").textContent = allDone ? "All three postcards" : "Scene complete";
  $("cardTitle").textContent = allDone ? "Grand champion of noticing!" : "Sharp eyes!";
  $("cardBody").textContent =
    scene().name + " solved in " + fmtTime(state.seconds) + " with " + state.misses +
    (state.misses === 1 ? " miss" : " misses") + ". Time bonus +" + bonus +
    ". Total score " + state.score + ".";
  $("cardNextBtn").textContent = allDone ? "Start again from Harbor Dawn" : "Next scene →";
  $("overlay").hidden = false;
  setMessage("All eight found in " + scene().name + "!", "good");
  syncHud();
}

function startScene(index, keepScore = true) {
  state.scene = (index + window.SCENES.length) % window.SCENES.length;
  state.found = new Set();
  state.misses = 0;
  state.hints = 3;
  state.seconds = 0;
  state.playing = true;
  state.hintIndex = -1;
  state.flashes = [];
  if (!keepScore) { state.score = 0; state.finishedScenes = new Set(); }
  $("overlay").hidden = true;
  setMessage(scene().name + ": eight changes hide in the copy. Click either postcard to claim one.");
  syncHud();
}

function useHint() {
  if (!state.playing || state.hints <= 0 || remaining() === 0) return;
  const open = scene().diffs.map((_, i) => i).filter((i) => !state.found.has(i));
  state.hintIndex = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 2600;
  state.hints -= 1;
  state.score = Math.max(0, state.score - 40);
  setMessage("Hint: look inside the golden ring. −40 points.");
  syncHud();
}

/* ---------- input ---------- */
panels.forEach((p, panelIndex) => {
  p.canvas.addEventListener("pointerdown", (ev) => {
    const rect = p.canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (640 / rect.width);
    const y = (ev.clientY - rect.top) * (470 / rect.height);
    state.reticle = { panel: panelIndex, x, y, visible: false };
    guess(panelIndex, x, y);
  });
  p.canvas.addEventListener("focus", () => {
    state.reticle.panel = panelIndex;
    state.reticle.visible = true;
  });
});

document.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  const r = state.reticle;
  const step = ev.shiftKey ? 42 : 16;
  let handled = true;
  if (key === "arrowleft" || key === "a") r.x -= step;
  else if (key === "arrowright" || key === "d") r.x += step;
  else if (key === "arrowup" || key === "w") r.y -= step;
  else if (key === "arrowdown" || key === "s") r.y += step;
  else if (key === "tab") {
    r.panel = 1 - r.panel;
    panels[r.panel].canvas.focus({ preventScroll: true });
  } else if (key === "enter" || key === " ") {
    if (document.activeElement && document.activeElement.tagName === "BUTTON") handled = false;
    else guess(r.panel, r.x, r.y);
  } else if (key === "h") useHint();
  else if (key === "r") startScene(state.scene);
  else if (key === "n") startScene(state.scene + 1);
  else if (["1", "2", "3"].includes(key)) startScene(Number(key) - 1);
  else handled = false;
  if (handled) {
    ev.preventDefault();
    r.x = Math.max(8, Math.min(632, r.x));
    r.y = Math.max(8, Math.min(462, r.y));
    if (key.startsWith("arrow") || "wasd".includes(key)) r.visible = true;
  }
});

document.querySelectorAll(".scene-btn").forEach((b) => {
  b.addEventListener("click", () => startScene(Number(b.dataset.scene)));
});
$("hintBtn").addEventListener("click", useHint);
$("resetBtn").addEventListener("click", () => startScene(state.scene));
$("nextBtn").addEventListener("click", () => startScene(state.scene + 1));
$("againBtn").addEventListener("click", () => startScene(state.scene));
$("cardNextBtn").addEventListener("click", () => {
  if (state.finishedScenes.size === window.SCENES.length) startScene(0, false);
  else startScene(state.scene + 1);
});

setInterval(() => {
  if (state.playing && !state.shotMode) { state.seconds += 1; $("time").textContent = fmtTime(state.seconds); }
}, 1000);

/* ---------- screenshot states (?shot=…) ----------
   Deterministic poses for the entry screenshots: real gameplay states with
   some differences already circled and the rest still hiding. */
function applyShot(name) {
  state.shotMode = true;
  const poses = {
    play:   { scene: 0, found: [0, 3, 4], score: 300, misses: 1, seconds: 47, hints: 3 },
    market: { scene: 1, found: [0, 2, 4, 6], score: 735, misses: 2, seconds: 83, hints: 2, hint: 7 },
    alpine: { scene: 2, found: [2, 5], score: 1150, misses: 1, seconds: 39, hints: 3, hint: 3 },
    win:    { scene: 0, found: [0, 1, 2, 3, 4, 5, 6, 7], score: 964, misses: 2, seconds: 118, hints: 2 },
  };
  const pose = poses[name] || poses.play;
  startScene(pose.scene);
  state.found = new Set(pose.found);
  state.score = pose.score;
  state.misses = pose.misses;
  state.seconds = pose.seconds;
  state.hints = pose.hints;
  if (pose.hint !== undefined) {
    state.hintIndex = pose.hint;
    state.hintUntil = performance.now() + 60000;
  }
  if (name === "win") {
    state.playing = false;
    state.finishedScenes.add(0);
    $("cardKicker").textContent = "Scene complete";
    $("cardTitle").textContent = "Sharp eyes!";
    $("cardBody").textContent = "Harbor Dawn solved in 1:58 with 2 misses. Time bonus +64. Total score 964.";
    $("overlay").hidden = false;
    setMessage("All eight found in Harbor Dawn!", "good");
  } else {
    const left = remaining();
    setMessage("Found " + state.found.size + " of 8 in " + scene().name + " — " + left + " still hiding in the copy.", "good");
  }
  syncHud();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyShot(shot); else startScene(0);
requestAnimationFrame(frame);
