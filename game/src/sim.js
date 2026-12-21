// Pure deterministic flight sim for Saffron Gorge Post.
// No DOM, no Math.random, no Date: same seed + same inputs = same flight.
// The bot probe imports this file in Node and flies every contract.
import { CONTRACTS, STRIPS, REFITS } from "./data.js";

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function makeWorld(contractId, seed = 7) {
  const c = CONTRACTS[contractId];
  const r = rng(seed * 1000 + contractId * 77 + 13);
  const gates = [];
  for (let i = 0; i < c.gates; i++) {
    gates.push({
      x: c.length * (0.22 + 0.24 * i) + (r() - 0.5) * 260,
      y: 300 + r() * 260, r: 92, hit: false,
      thermal: 2.6 + r() * 1.8,
    });
  }
  const devils = [];
  for (let i = 0; i < c.devils; i++) {
    devils.push({ x: c.length * (0.3 + 0.55 * r()), phase: r() * 6.28, sway: 120 + r() * 160 });
  }
  const thermals = gates.map((g) => ({ x: g.x, w: 150, lift: g.thermal }));
  return {
    contract: c, gates, devils, thermals,
    dropX: c.length * 0.72, stripX: c.length,
    fromAlt: STRIPS[c.from].alt, toAlt: STRIPS[c.to].alt,
  };
}

export function newFlight(contractId, refitIds = [], seed = 7) {
  const world = makeWorld(contractId, seed);
  const stats = { power: 1, climb: 1, lift: 1, fuel: 1, hull: 1, drop: 1, sight: 1 };
  for (const id of refitIds) { const f = REFITS[id]; if (f) stats[f.stat] += f.bonus; }
  return {
    world, stats, t: 0, x: 0, y: 240, vx: 34, vy: 0, pitch: 0,
    throttle: 0.72, fuel: 100 * stats.fuel, hull: 100 * stats.hull,
    gatesHit: 0, dropped: false, dropScore: 0, cargo: null,
    landed: false, crashed: false, done: false, stall: false,
    surfaces: { wing: 100, body: 100, tail: 100 },
    thermalTime: 0, glideTime: 0, events: [], trace: [], traceT: 0,
    // Rival mail plane (NPC): flies the same gorge slower; catch/pass her.
    rival: { x: 900, y: 430, passed: false },
    banner: null, storm: false,
  };
}

// input: {pitch:-1..1, throttle:-1..1, drop:bool}
export function step(f, input, dt) {
  if (f.done) return f;
  const c = f.world.contract;
  f.t += dt;
  f.throttle = clamp(f.throttle + (input.throttle || 0) * dt * 0.7, 0, 1);
  f.pitch = clamp(f.pitch + (input.pitch || 0) * dt * 1.6, -0.55, 0.55);
  if (!input.pitch) f.pitch *= Math.pow(0.35, dt);

  const thrust = f.throttle * 46 * f.stats.power;
  const drag = 0.011 * f.vx * Math.abs(f.vx) * 0.06 + 2.2;
  f.vx += (thrust * Math.cos(f.pitch) - drag - Math.sin(f.pitch) * 14) * dt;
  f.vx = clamp(f.vx, 12, 78);
  f.stall = f.vx < 21;
  let lift = (f.vx - 24) * 0.16 * f.stats.lift + Math.sin(f.pitch) * f.vx * 0.62 * f.stats.climb;
  // Thermal columns under each gate: ride them or burn fuel.
  let inThermal = 0;
  for (const th of f.world.thermals) {
    const d = Math.abs(f.x - th.x);
    if (d < th.w) inThermal = Math.max(inThermal, th.lift * (1 - d / th.w));
  }
  if (inThermal > 0.4) { f.thermalTime += dt; lift += inThermal * 3.4; }
  if (f.throttle < 0.12 && !f.landed) f.glideTime += dt;
  f.vy += (lift - 6.4 - (f.stall ? 7 : 0) - f.vy * 0.55) * dt * 2.2;
  f.vy = clamp(f.vy, -26, 24);

  // Crosswind + dust devils push the plane around.
  const wind = Math.sin(f.t * 0.35 + f.x * 0.0006) * c.wind * 0.35;
  f.vy += wind * dt;
  for (const d of f.world.devils) {
    const dx = f.x - (d.x + Math.sin(f.t * 0.5 + d.phase) * d.sway);
    if (Math.abs(dx) < 70 && f.y < 520) {
      f.vy += Math.sin(f.t * 7 + d.phase) * 16 * dt;
      f.hull -= 2.4 * dt;
      f.surfaces.wing = Math.max(0, f.surfaces.wing - 3.1 * dt);
      f.surfaces.tail = Math.max(0, f.surfaces.tail - 2.2 * dt);
      f.surfaces.body = Math.max(0, f.surfaces.body - 1.1 * dt);
      if (!f.events.includes("dust")) {
        f.events.push("dust");
        f.banner = { text: "DUST DEVIL STORM!", sub: "wing and tail taking damage — climb out", until: f.t + 3 };
      }
    }
  }

  // Rival post plane cruises ahead; storm state near a dust devil.
  f.rival.x += 132 * dt;
  f.rival.y = 430 + Math.sin(f.t * 0.7) * 46;
  if (!f.rival.passed && f.x > f.rival.x) {
    f.rival.passed = true; f.events.push("rival-pass");
    f.banner = { text: "RIVAL POST PASSED!", sub: "Mara's cousin owes you a coffee", until: f.t + 3 };
  }
  f.storm = f.world.devils.some((d) =>
    Math.abs(f.x - (d.x + Math.sin(f.t * 0.5 + d.phase) * d.sway)) < 850);
  f.x += f.vx * dt * 3.1;
  f.y += f.vy * dt * 3.1;
  f.traceT += dt;
  if (f.traceT >= 0.5) { f.traceT = 0; f.trace.push([f.t, f.y, f.vx]); }
  f.fuel = Math.max(0, f.fuel - dt * (0.32 + f.throttle * 0.85) / f.stats.fuel);
  if (f.fuel <= 0) f.throttle = 0;

  for (const g of f.world.gates) {
    if (!g.hit && Math.abs(f.x - g.x) < 26 && Math.abs(f.y - g.y) < g.r) {
      g.hit = true; f.gatesHit++; f.events.push("gate");
      f.banner = { text: `GATE ${f.gatesHit} CLEAN!`, sub: "thermal lift banked", until: f.t + 2.4 };
    }
  }
  if (input.drop && !f.dropped && !f.cargo) {
    f.cargo = { x: f.x, y: f.y, vx: f.vx * 3.1, vy: f.vy };
    f.events.push("drop-launch");
    f.banner = { text: "CARGO AWAY!", sub: c.cargo + " under parachute — village below", until: f.t + 3 };
  }
  if (f.cargo) {
    f.cargo.vy -= 22 * dt; f.cargo.vx *= Math.pow(0.55, dt);
    f.cargo.x += f.cargo.vx * dt; f.cargo.y += f.cargo.vy * dt * 3.1;
    if (f.cargo.y <= 26) {
      const err = Math.abs(f.cargo.x - f.world.dropX) / f.stats.drop;
      f.dropScore = Math.max(0, Math.round(100 - err * 0.55));
      f.dropped = true; f.cargo = null; f.events.push("drop");
    }
  }
  // Gorge floor / ceiling.
  if (f.y < 30) {
    if (f.x > f.world.stripX - 420 && f.vx < 44 && f.vy > -9) land(f);
    else crash(f, "river");
  }
  if (f.y > 780) f.y = 780;
  if (f.x >= f.world.stripX) {
    if (f.y < 190 && f.vx < 52 && f.vy > -12) land(f);
    else if (f.x > f.world.stripX + 900) crash(f, "overshoot");
  }
  if (f.hull <= 0) crash(f, "hull");
  if (f.t > c.par * 2.4) crash(f, "dark");
  return f;
}

function land(f) {
  f.landed = true; f.done = true; f.y = Math.max(f.y, 34);
  f.events.push("landed");
}
function crash(f, why) {
  if (f.done) return;
  f.crashed = true; f.done = true; f.crashWhy = why; f.events.push("crash:" + why);
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

export function score(f) {
  const c = f.world.contract;
  if (!f.landed) return { total: 0, medal: "—", parts: {} };
  const parts = {
    gates: f.gatesHit * 120,
    drop: f.dropScore * 3,
    time: Math.max(0, Math.round((c.par - f.t) * 4)),
    fuel: Math.round(f.fuel * 2),
    hull: Math.round(Math.max(0, f.hull)),
    thermal: Math.round(f.thermalTime * 6),
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0) + c.reward;
  const medal = total > 1150 ? "GOLD" : total > 850 ? "SILVER" : total > 550 ? "BRONZE" : "POSTED";
  return { total, medal, parts };
}

// Autopilot used by the probe (and the in-game "postmaster's hand" demo):
// aim at the next gate, drop over the village, flare onto the strip.
export function autopilot(f) {
  const w = f.world;
  let targetY = 380, targetX = w.stripX;
  const next = w.gates.find((g) => !g.hit && g.x > f.x - 60);
  if (next) { targetY = next.y; targetX = next.x; }
  else if (!f.dropped) { targetY = 330; targetX = w.dropX; }
  else { targetY = 90; }
  const dy = targetY - f.y;
  const pitch = clamp(dy * 0.012 - f.vy * 0.05, -1, 1);
  const wantSpeed = f.x > w.stripX - 900 && f.dropped ? 30 : 46;
  const throttle = clamp((wantSpeed - f.vx) * 0.08, -1, 1);
  const dropLead = f.vx * 3.1 * Math.sqrt(Math.max(1, (f.y - 26) / 34)) * 0.52;
  const drop = !f.dropped && !f.cargo && f.x + dropLead >= w.dropX && f.x < w.dropX;
  return { pitch, throttle, drop };
}

export function flyBot(contractId, refitIds = [], seed = 7) {
  const f = newFlight(contractId, refitIds, seed);
  const dt = 1 / 60;
  let steps = 0;
  while (!f.done && steps < 60 * 600) { step(f, autopilot(f), dt); steps++; }
  return { flight: f, steps, score: score(f) };
}
