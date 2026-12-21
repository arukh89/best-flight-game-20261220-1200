// Saffron Gorge Post — game shell: screens, input, save, feats, audio synth.
import { CONTRACTS, REFITS, FEATS } from "./data.js";
import { newFlight, step, score, autopilot } from "./sim.js";
import { W, H, drawMenu, drawContracts, drawRefits, drawFlight, drawDebrief, drawCockpit } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const img = {};
for (const k of ["gorge", "hero", "cockpit", "hangar", "dusk", "crew"]) {
  img[k] = new Image();
  img[k].src = "assets/" + k + (k === "hero" ? ".png" : ".jpg");
}
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const save = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem("saffron-gorge-post") || "null");
    if (s && s.coins !== undefined) return s;
  } catch (e) { /* fresh save below */ }
  return { coins: 120, owned: [], refits: [], feats: [], best: {}, delivered: 0, hangarHours: 0, surfaces: { wing: 100, body: 100, tail: 100 } };
}
function persist() { try { localStorage.setItem("saffron-gorge-post", JSON.stringify(save)); } catch (e) {} }

let screen = "menu", sel = 0, refitSel = 0, flight = null, result = null, newFeats = [], cockpitView = false;
const keys = {};
let mouseDown = false, mouseY = H / 2, t = 0, last = performance.now();

// --- tiny synth: engine hum, gate chime, drop whistle, landing thump ---
let audio = null, engine = null;
function ensureAudio() {
  if (audio || shot) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    engine = audio.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 62;
    const g = audio.createGain(); g.gain.value = 0.0;
    const f = audio.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
    engine.connect(f); f.connect(g); g.connect(audio.destination); engine.start();
    engine._gain = g;
  } catch (e) { audio = null; }
}
function blip(freq, dur = 0.18, type = "sine", vol = 0.12) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}

function startFlight(id) {
  flight = newFlight(id, save.refits, 7);
  result = null; newFeats = []; screen = "fly"; ensureAudio();
}
function awardFeat(name) {
  if (FEATS.includes(name) && !save.feats.includes(name)) { save.feats.push(name); newFeats.push(name); }
}
function finishFlight() {
  result = score(flight);
  const f = flight, c = f.world.contract;
  if (f.landed) {
    save.coins += c.reward + Math.round(result.total / 25);
    if (!save.best[c.id] || result.total > save.best[c.id]) save.best[c.id] = result.total;
    save.delivered = Object.keys(save.best).length;
    awardFeat("First Delivery");
    if (f.gatesHit === 3) awardFeat("Three Gates Clean");
    if (f.thermalTime > 6) awardFeat("Thermal Surfer");
    if (f.fuel > 62) awardFeat("Fuel Miser");
    if (f.events.includes("dust")) awardFeat("Dust Dancer");
    if (f.dropScore >= 88) awardFeat("Bullseye Drop");
    if (f.glideTime > 8) awardFeat("No Throttle Glide");
    if (f.hull > 92) awardFeat("Hull Intact");
    if (f.t < c.par) awardFeat("Par Time Beaten");
    if (c.to === 7) awardFeat("Eagle Post Arrival");
    if (c.id === 13) awardFeat("Whole Gorge");
    if (save.delivered >= 5) awardFeat("Five Contracts Done");
    if (save.delivered >= 10) awardFeat("Ten Contracts Done");
    blip(660, 0.3); setTimeout(() => blip(880, 0.4), 140);
  } else blip(140, 0.5, "triangle", 0.16);
  if (save.owned.length >= 7) awardFeat("Refit Collector");
  save.surfaces = { ...f.surfaces }; persist(); screen = "debrief";
}

function input() {
  let pitch = 0, throttle = 0;
  if (keys.ArrowUp || keys.KeyW) pitch += 1;
  if (keys.ArrowDown || keys.KeyS) pitch -= 1;
  if (keys.ArrowRight || keys.KeyD) throttle += 1;
  if (keys.ArrowLeft || keys.KeyA) throttle -= 1;
  if (mouseDown && screen === "fly") pitch += mouseY < H / 2 ? 0.85 : -0.85;
  return { pitch, throttle, drop: !!keys.Space };
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  if (screen === "fly" && flight) {
    const before = flight.events.length;
    step(flight, input(), dt);
    for (const e of flight.events.slice(before)) {
      if (e === "gate") blip(990, 0.22);
      if (e === "drop-launch") blip(520, 0.3, "sine", 0.08);
      if (e === "drop") blip(740, 0.25);
    }
    if (engine) {
      engine.frequency.value = 52 + flight.throttle * 58 + flight.vx * 0.22;
      engine._gain.gain.value = 0.028 + flight.throttle * 0.03;
    }
    if (flight.done) finishFlight();
  } else if (engine) engine._gain.gain.value = 0.0;

  if (screen === "menu") drawMenu(ctx, img, save, t, false);
  else if (screen === "contracts") drawContracts(ctx, img, save, sel, t);
  else if (screen === "refits") drawRefits(ctx, img, save, refitSel, t);
  else if (screen === "fly" && flight) (cockpitView ? drawCockpit : drawFlight)(ctx, img, flight, save, t);
  else if (screen === "debrief" && flight) drawDebrief(ctx, img, flight, result, save, t, newFeats);
  requestAnimationFrame(frame);
}

addEventListener("keydown", (e) => {
  keys[e.code] = true; ensureAudio();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (screen === "menu") {
    if (e.code === "Enter") screen = "contracts";
    if (e.code === "KeyR") screen = "refits";
  } else if (screen === "contracts") {
    if (e.code === "ArrowDown") sel = (sel + 1) % CONTRACTS.length;
    if (e.code === "ArrowUp") sel = (sel + CONTRACTS.length - 1) % CONTRACTS.length;
    if (e.code === "ArrowRight") sel = (sel + 7) % CONTRACTS.length;
    if (e.code === "ArrowLeft") sel = (sel + CONTRACTS.length - 7) % CONTRACTS.length;
    if (e.code === "Enter") startFlight(sel);
    if (e.code === "KeyR") screen = "refits";
    if (e.code === "Escape") screen = "menu";
  } else if (screen === "refits") {
    if (e.code === "ArrowDown") refitSel = (refitSel + 1) % REFITS.length;
    if (e.code === "ArrowUp") refitSel = (refitSel + REFITS.length - 1) % REFITS.length;
    if (e.code === "ArrowRight") refitSel = (refitSel + 7) % REFITS.length;
    if (e.code === "ArrowLeft") refitSel = (refitSel + REFITS.length - 7) % REFITS.length;
    if (e.code === "Enter") buyRefit(refitSel);
    if (e.code === "KeyT") repairSurfaces();
    if (e.code === "Escape") screen = "menu";
  } else if (screen === "debrief") {
    if (e.code === "Enter") screen = "contracts";
    if (e.code === "KeyR") screen = "refits";
    if (e.code === "Escape") screen = "menu";
  } else if (screen === "fly" && e.code === "Escape") screen = "menu";
  else if (screen === "fly" && e.code === "KeyC") cockpitView = !cockpitView;
});
addEventListener("keyup", (e) => { keys[e.code] = false; });
canvas.addEventListener("mousedown", (e) => { mouseDown = true; mouseY = e.offsetY; ensureAudio(); click(e); });
addEventListener("mouseup", () => { mouseDown = false; });
canvas.addEventListener("mousemove", (e) => { mouseY = e.offsetY; });

function click(e) {
  const x = e.offsetX * (W / canvas.clientWidth), y = e.offsetY * (H / canvas.clientHeight);
  if (screen === "menu") {
    if (x > 724 && y > 496) screen = x < 980 ? "contracts" : "refits";
    else if (y > 496) screen = "contracts";
  } else if (screen === "contracts") {
    const col = x > 660 ? 1 : 0, row = Math.floor((y - 96) / 80);
    if (row >= 0 && row < 7) { sel = col * 7 + row; startFlight(sel); }
  } else if (screen === "refits") {
    const col = Math.min(2, Math.floor((x - 54) / 400)), row = Math.floor((y - 104) / 78);
    if (row >= 0 && row < 7) { refitSel = col * 7 + row; buyRefit(refitSel); }
  } else if (screen === "debrief") screen = "contracts";
}
function buyRefit(id) {
  const f = REFITS[id];
  if (!save.owned.includes(id)) {
    if (save.coins < f.cost) { blip(180, 0.2, "square", 0.07); return; }
    save.coins -= f.cost; save.owned.push(id); save.hangarHours = (save.hangarHours || 0) + f.hours;
  }
  // one fitted per part: replace the same part's previous tier
  save.refits = save.refits.filter((r) => REFITS[r].part !== f.part);
  save.refits.push(id); persist(); blip(880, 0.2);
}

function repairSurfaces() {
  const s = save.surfaces || { wing: 100, body: 100, tail: 100 };
  const dmg = (100 - s.wing) + (100 - s.body) + (100 - s.tail);
  const cost = Math.ceil(dmg * 0.6);
  if (dmg < 1 || save.coins < cost) { blip(180, 0.2, "square", 0.07); return; }
  save.coins -= cost; save.hangarHours = (save.hangarHours || 0) + Math.ceil(dmg / 12);
  save.surfaces = { wing: 100, body: 100, tail: 100 }; persist(); blip(880, 0.25);
}

// Staged screenshot states: real sim flown by the autopilot to a moment.
function stage(name) {
  save.coins = 486; save.delivered = 8; save.feats = FEATS.slice(0, 9);
  save.owned = [0, 3, 6, 9, 12, 15, 18]; save.refits = [2, 5, 8, 11];
  save.hangarHours = 37; save.surfaces = { wing: 86, body: 94, tail: 78 };
  save.best = { 0: 1385, 1: 1571, 2: 1461, 3: 1584, 4: 1623, 5: 1722, 7: 1892, 9: 1732 };
  if (name === "menu") { screen = "menu"; t = 3.2; }
  else if (name === "contracts") { screen = "contracts"; sel = 7; t = 2.0; }
  else if (name === "refits") { screen = "refits"; refitSel = 8; t = 2.0; }
  else if (name === "fly" || name === "drop" || name === "debrief" || name === "cockpit" || name === "chase") {
    flight = newFlight(7, save.refits, 7);
    const stopX = name === "fly" ? flight.world.gates[0].x - 520
      : name === "drop" ? flight.world.dropX - 640 : Infinity;
    let guard = 0;
    if (name === "chase") {
      // chase action moment: gate-2 banner, rival ahead, dust devils + storm in frame
      while (!flight.done && flight.t < 26.4 && guard++ < 60 * 300)
        step(flight, autopilot(flight), 1 / 60);
    } else if (name === "cockpit") {
      // stage the action moment: cargo just away, devil storm, rival near
      while (!flight.done && !flight.events.includes("drop-launch") && guard++ < 60 * 300)
        step(flight, autopilot(flight), 1 / 60);
      for (let i = 0; i < 24 && !flight.done; i++) step(flight, autopilot(flight), 1 / 60);
    } else
      while (!flight.done && flight.x < stopX && guard++ < 60 * 300) step(flight, autopilot(flight), 1 / 60);
    t = flight.t;
    if (name === "debrief") { result = score(flight); newFeats = ["Eagle Post Arrival", "Thermal Surfer"]; screen = "debrief"; }
    else { screen = "fly"; cockpitView = name === "cockpit"; }
  }
  const draw = () => {
    if (screen === "menu") drawMenu(ctx, img, save, t, true);
    else if (screen === "contracts") drawContracts(ctx, img, save, sel, t);
    else if (screen === "refits") drawRefits(ctx, img, save, refitSel, t);
    else if (screen === "debrief") drawDebrief(ctx, img, flight, result, save, t, newFeats);
    else (cockpitView ? drawCockpit : drawFlight)(ctx, img, flight, save, t);
  };
  const pending = Object.values(img).filter((i) => !(i.complete && i.naturalWidth));
  if (!pending.length) draw();
  else { let n = pending.length; pending.forEach((i) => { i.onload = i.onerror = () => { if (--n === 0) draw(); }; }); }
  window.__SGP = { screen, flight, save, ready: true };
}
if (shot) stage(shot);
else { window.__SGP = { get screen() { return screen; }, get flight() { return flight; }, save, startFlight }; requestAnimationFrame(frame); }
