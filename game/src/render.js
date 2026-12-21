// Canvas renderer: painterly gorge backdrop + layered procedural cliffs,
// a big glossy cream-and-red biplane, thermal rings and an analog HUD.
import { CONTRACTS, STRIPS, REFITS, FEATS, DEPTH } from "./data.js";

export const W = 1280, H = 720;
const INK = "#2a1608", GOLD = "#f2b64f", CREAM = "#fff3d6", TEAL = "#37d6c8", AMBER = "#ffb84d";

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, a = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(26,14,6,${a})`; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(242,182,79,.85)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,243,214,.18)"; rr(ctx, x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size, color = CREAM, align = "left", weight = 700, font = "Georgia,serif") {
  ctx.save(); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(s, x, y); ctx.restore();
}

export function drawBackdrop(ctx, img, camX, t, tint = null) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#f7c873"); g.addColorStop(0.55, "#f2a65e"); g.addColorStop(1, "#b5522e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (img && img.complete && img.naturalWidth) {
    const off = -((camX * 0.045) % W);
    ctx.drawImage(img, off, 0, W, H);
    ctx.drawImage(img, off + W, 0, W, H);
  }
  // sun glow + drifting dust motes
  const sun = ctx.createRadialGradient(1020, 130, 10, 1020, 130, 340);
  sun.addColorStop(0, "rgba(255,240,190,.75)"); sun.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = "rgba(255,236,190,.8)";
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173 + t * (14 + i % 5 * 6)) % (W + 40)) - 20;
    const y = 60 + ((i * 97) % 520) + Math.sin(t * 0.8 + i) * 9;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 6.29); ctx.fill();
  }
  ctx.restore();
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
}

// Foreground cliff strata scrolling faster than the backdrop.
export function drawCliffs(ctx, camX) {
  for (const side of [1]) {
    ctx.save();
    const base = side ? H : 0, dir = side ? -1 : 1;
    for (let layer = 0; layer < 4; layer++) {
      const depth = 8 + layer * 13;
      const cols = ["#8a3b1e", "#a34a24", "#c25e2c", "#dd7f3a"];
      ctx.fillStyle = cols[layer];
      ctx.beginPath(); ctx.moveTo(0, base);
      for (let x = 0; x <= W; x += 32) {
        const wx = x + camX * (0.32 + layer * 0.1);
        const n = Math.sin(wx * 0.004 + layer * 2.1 + side * 5) * 22
          + Math.sin(wx * 0.013 + layer) * 10;
        ctx.lineTo(x, base + dir * (depth + n));
      }
      ctx.lineTo(W, base); ctx.closePath(); ctx.fill();
      // strata lines
      ctx.strokeStyle = "rgba(60,24,8,.35)"; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }
  // teal river ribbon along the floor
  ctx.save();
  const rg = ctx.createLinearGradient(0, H - 86, 0, H);
  rg.addColorStop(0, "rgba(55,214,200,.0)"); rg.addColorStop(0.5, "rgba(38,190,196,.55)");
  rg.addColorStop(1, "rgba(18,110,140,.85)");
  ctx.fillStyle = rg; ctx.fillRect(0, H - 92, W, 92);
  ctx.strokeStyle = "rgba(255,255,230,.75)"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 211 - camX * 0.9) % (W + 120) + W + 120) % (W + 120) - 60;
    const y = H - 26 - (i % 5) * 13;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }
  ctx.restore();
}

function drawRing(ctx, x, y, r, hit, t, label) {
  ctx.save(); ctx.translate(x, y);
  const pulse = 1 + Math.sin(t * 3) * 0.03; ctx.scale(pulse, pulse);
  ctx.lineWidth = 13;
  ctx.strokeStyle = hit ? "rgba(80,255,190,.95)" : "rgba(255,184,77,.96)";
  ctx.shadowColor = hit ? "#2effa8" : "#ff9a2e"; ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,250,230,.95)";
  ctx.beginPath(); ctx.arc(0, 0, r - 9, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = t * 0.9 + i * Math.PI / 4;
    ctx.fillStyle = hit ? "#baffd9" : "#ffe9b0";
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, 6.29); ctx.fill();
  }
  ctx.save(); ctx.font = "800 17px Arial"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(60,26,4,.85)"; ctx.strokeText(label, 0, -r - 20); ctx.fillStyle = hit ? "#baffd9" : "#ffe9b0"; ctx.fillText(label, 0, -r - 20); ctx.restore();
  ctx.restore();
}

function drawThermal(ctx, x, t, lift) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const yy = H - 90 - ((t * 90 + i * 118) % 520);
    const xx = x + Math.sin(t * 2 + i * 1.7) * 26;
    ctx.strokeStyle = `rgba(140,255,235,${0.13 + lift * 0.04})`; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xx - 22, yy + 26); ctx.quadraticCurveTo(xx, yy, xx + 22, yy - 26); ctx.stroke();
  }
  ctx.restore();
}

function drawDevil(ctx, x, t, phase) {
  ctx.save(); ctx.translate(x, H - 96);
  for (let i = 0; i < 9; i++) {
    const yy = -i * 44, sway = Math.sin(t * 5 + phase + i * 0.8) * (8 + i * 5);
    ctx.fillStyle = `rgba(214,150,90,${0.34 - i * 0.028})`;
    ctx.beginPath(); ctx.ellipse(sway, yy, 20 + i * 9, 24, 0.25, 0, 6.29); ctx.fill();
  }
  text(ctx, "DUST DEVIL", 0, -430, 14, "#ffd9a0", "center", 800, "Arial");
  ctx.restore();
}

function drawVillage(ctx, x, t, dropped, score) {
  ctx.save(); ctx.translate(x, H - 96);
  // target rings on the terrace
  for (const [r, c] of [[92, "#e8452c"], [62, CREAM], [34, "#e8452c"]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 6, r, r * 0.26, 0, 0, 6.29); ctx.fill();
  }
  // houses with lit windows
  const houses = [[-150, 54, 62], [-96, 40, 48], [104, 46, 56], [158, 62, 70], [58, 34, 42]];
  for (const [hx, hw, hh] of houses) {
    ctx.fillStyle = "#7a3c1e"; ctx.fillRect(hx, -hh, hw, hh);
    ctx.fillStyle = "#a83c22";
    ctx.beginPath(); ctx.moveTo(hx - 6, -hh); ctx.lineTo(hx + hw / 2, -hh - 24); ctx.lineTo(hx + hw + 6, -hh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd977";
    for (let wy = -hh + 12; wy < -8; wy += 17)
      for (let wx = hx + 9; wx < hx + hw - 8; wx += 17) ctx.fillRect(wx, wy, 8, 10);
  }
  // beacon + label
  ctx.strokeStyle = "rgba(255,217,119,.8)"; ctx.lineWidth = 3;
  ctx.setLineDash([8, 10]); ctx.lineDashOffset = -t * 40;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -330); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.font = "800 18px Arial"; ctx.textAlign = "center"; ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(60,26,4,.88)"; const dl = dropped ? `DROP ${score}` : "DROP ZONE — SPACE";
  ctx.strokeText(dl, 0, -356); ctx.fillStyle = "#ffe9b0"; ctx.fillText(dl, 0, -356); ctx.restore();
  ctx.restore();
}

function drawStrip(ctx, x, name) {
  ctx.save(); ctx.translate(x, H - 96);
  ctx.fillStyle = "#5c3a20"; ctx.beginPath();
  ctx.moveTo(-330, 26); ctx.lineTo(240, 26); ctx.lineTo(310, 96); ctx.lineTo(-390, 96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3d2c1c"; ctx.fillRect(-330, -8, 570, 34);
  ctx.fillStyle = CREAM;
  for (let i = 0; i < 9; i++) ctx.fillRect(-306 + i * 64, 6, 36, 6);
  for (const lx of [-330, 240]) {
    ctx.fillStyle = "#ffd977"; ctx.shadowColor = "#ffb84d"; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(lx, -16, 8, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
  }
  // windsock
  ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(196, -8); ctx.lineTo(196, -74); ctx.stroke();
  ctx.fillStyle = "#e8452c"; ctx.beginPath();
  ctx.moveTo(196, -74); ctx.lineTo(248, -64); ctx.lineTo(196, -54); ctx.closePath(); ctx.fill();
  text(ctx, name.toUpperCase(), -45, -52, 19, "#ffe9b0", "center", 800, "Arial");
  ctx.restore();
}

// The hero: big glossy cream/red biplane, warm rim light, spinning prop.
export function drawBiplane(ctx, x, y, pitch, t, scale = 1, throttle = 0.7) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-pitch * 0.85); ctx.scale(scale, scale);
  // soft shadow blob handled by caller; prop blur disc
  ctx.save(); ctx.translate(118, 2);
  ctx.fillStyle = "rgba(40,20,8,.30)"; ctx.beginPath(); ctx.ellipse(0, 0, 13, 74, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,210,.55)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 74, 0, 0, 6.29); ctx.stroke();
  ctx.restore();
  // lower wing (behind fuselage)
  wing(ctx, -6, 34, 196, 26, "#b5341f", "#e8573a");
  // tail
  ctx.fillStyle = "#c93a22";
  ctx.beginPath(); ctx.moveTo(-96, -4); ctx.quadraticCurveTo(-138, -52, -128, -6);
  ctx.quadraticCurveTo(-124, 22, -92, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CREAM; ctx.beginPath();
  ctx.moveTo(-122, -34); ctx.quadraticCurveTo(-104, -18, -100, 2); ctx.lineTo(-118, 0);
  ctx.quadraticCurveTo(-124, -18, -122, -34); ctx.fill();
  wing(ctx, -104, 20, 86, 16, "#b5341f", "#e8573a");
  // fuselage with glossy gradient
  const fg = ctx.createLinearGradient(0, -34, 0, 40);
  fg.addColorStop(0, "#fff6dc"); fg.addColorStop(0.45, "#f3d9a4"); fg.addColorStop(1, "#c98d4e");
  ctx.fillStyle = fg; ctx.beginPath();
  ctx.moveTo(-104, 8); ctx.quadraticCurveTo(-60, -26, 18, -28);
  ctx.quadraticCurveTo(92, -28, 116, -6); ctx.quadraticCurveTo(122, 12, 96, 24);
  ctx.quadraticCurveTo(30, 40, -52, 32); ctx.quadraticCurveTo(-98, 26, -104, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,40,10,.55)"; ctx.lineWidth = 2; ctx.stroke();
  // red cheatline + mail roundel
  ctx.fillStyle = "#c93a22"; ctx.beginPath();
  ctx.moveTo(-100, 12); ctx.quadraticCurveTo(10, 2, 108, 8); ctx.lineTo(104, 20);
  ctx.quadraticCurveTo(0, 16, -96, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(-38, -2, 17, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#c93a22"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "✉", -38, 0, 19, "#c93a22", "center", 800, "Arial");
  // engine cowling + exhaust
  const cg = ctx.createLinearGradient(70, -30, 120, 30);
  cg.addColorStop(0, "#e8573a"); cg.addColorStop(1, "#8f2413");
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(96, -2, 27, 29, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffd977"; ctx.beginPath(); ctx.arc(112, -2, 7, 0, 6.29); ctx.fill();
  // cockpit + pilot with scarf
  ctx.fillStyle = "#4a2a14"; ctx.beginPath(); ctx.ellipse(8, -27, 30, 13, -0.08, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f0b98a"; ctx.beginPath(); ctx.arc(14, -40, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#6b3a1a"; ctx.beginPath(); ctx.arc(12, -46, 13, Math.PI, 6.29); ctx.fill();
  ctx.fillRect(0, -48, 27, 7);
  ctx.strokeStyle = "#37d6c8"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(4, -34);
  ctx.quadraticCurveTo(-26, -30 + Math.sin(t * 9) * 5, -52, -22 + Math.sin(t * 9 + 1) * 8); ctx.stroke();
  // upper wing + struts
  ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 5;
  for (const sx of [-34, 34]) {
    ctx.beginPath(); ctx.moveTo(sx, 26); ctx.lineTo(sx + 8, -58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 44, 26); ctx.lineTo(sx + 20, -58); ctx.stroke();
  }
  wing(ctx, 4, -66, 232, 30, "#c93a22", "#f06a44");
  // landing gear
  ctx.strokeStyle = "#5c3a20"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(38, 30); ctx.lineTo(52, 62); ctx.moveTo(74, 28); ctx.lineTo(52, 62); ctx.stroke();
  ctx.fillStyle = "#2a1a0c"; ctx.beginPath(); ctx.arc(52, 68, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#d9c9a8"; ctx.beginPath(); ctx.arc(52, 68, 7, 0, 6.29); ctx.fill();
  // mail sack under belly
  ctx.fillStyle = "#a87b42"; ctx.beginPath(); ctx.ellipse(-6, 44, 24, 15, 0.1, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#6b4a22"; ctx.lineWidth = 2; ctx.stroke();
  // warm rim light along the top
  ctx.strokeStyle = "rgba(255,214,140,.9)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-96, 2); ctx.quadraticCurveTo(-40, -27, 60, -27); ctx.stroke();
  ctx.restore();
}
function wing(ctx, cx, cy, w, h, dark, light) {
  const g = ctx.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
  g.addColorStop(0, light); g.addColorStop(0.5, dark); g.addColorStop(1, "#7e2010");
  ctx.fillStyle = g; rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = "rgba(70,20,5,.6)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "rgba(255,235,200,.35)"; ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const x = cx - w / 2 + (w / 9) * i;
    ctx.beginPath(); ctx.moveTo(x, cy - h / 2 + 3); ctx.lineTo(x, cy + h / 2 - 3); ctx.stroke();
  }
  ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.ellipse(cx - w / 2 + 26, cy, 20, h * 0.34, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + w / 2 - 26, cy, 20, h * 0.34, 0, 0, 6.29); ctx.fill();
}

function gauge(ctx, x, y, r, label, value, frac, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "#1c1006"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? CREAM : "rgba(255,243,214,.5)"; ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
    ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.shadowColor = color; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13)); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.29); ctx.fill();
  text(ctx, label, 0, r * 0.52, 11, "#ffcf87", "center", 800, "Arial");
  ctx.save(); ctx.fillStyle = "rgba(28,16,6,.82)"; rr(ctx, -24, -r * 0.62, 48, 22, 6); ctx.fill(); ctx.restore();
  text(ctx, value, 0, -r * 0.42, 17, CREAM, "center", 800, "Arial");
  ctx.restore();
}

export function drawHUD(ctx, f, save) {
  const c = f.world.contract;
  // top mission strip
  panel(ctx, 18, 14, 700, 58);
  text(ctx, `✉ ${c.name}`, 38, 34, 21, CREAM);
  text(ctx, `${STRIPS[c.from].name} → drop ${c.cargo} → ${STRIPS[c.to].name}   ·   gates ${f.gatesHit}/3   ·   ${f.dropped ? "cargo delivered " + f.dropScore : "cargo aboard"}`,
    38, 58, 14.5, "#ffcf87", "left", 600, "Arial");
  panel(ctx, 932, 14, 330, 58);
  text(ctx, `⏱ ${f.t.toFixed(0)}s / par ${c.par}s`, 952, 34, 19, CREAM, "left", 800, "Arial");
  text(ctx, `wind ${c.wind} kt · devils ${c.devils} · coins ${save.coins}`, 952, 58, 14.5, "#ffcf87", "left", 600, "Arial");
  // bottom instrument panel: altitude, speed, heading + bars
  panel(ctx, 18, H - 148, 760, 132);
  const alt = Math.round(STRIPS[c.from].alt + f.y * 1.6);
  const spd = Math.round(f.vx * 2.1);
  const hdg = Math.round((96 + Math.sin(f.t * 0.2) * 4 + f.pitch * 18 + 360) % 360);
  gauge(ctx, 104, H - 82, 54, "ALTITUDE FT", String(alt), alt / 3200, AMBER);
  gauge(ctx, 238, H - 82, 54, "SPEED KT", String(spd), spd / 170, TEAL);
  gauge(ctx, 372, H - 82, 54, "HEADING °", String(hdg).padStart(3, "0"), hdg / 360, "#ff8a5c");
  // artificial horizon
  ctx.save(); ctx.translate(500, H - 82);
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, 6.29); ctx.clip();
  ctx.rotate(-f.pitch * 0.8);
  ctx.fillStyle = "#3d7ea6"; ctx.fillRect(-60, -60, 120, 60);
  ctx.fillStyle = "#8a4a24"; ctx.fillRect(-60, 0, 120, 60);
  ctx.fillStyle = CREAM; ctx.fillRect(-60, -1.5, 120, 3);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(500, H - 82, 50, 0, 6.29); ctx.stroke();
  text(ctx, "ATTITUDE", 500, H - 42, 11, "#ffcf87", "center", 800, "Arial");
  // fuel / hull / throttle bars
  const bars = [["FUEL", f.fuel / (100 * f.stats.fuel), "#ffc44d"], ["HULL", Math.max(0, f.hull) / (100 * f.stats.hull), "#7ee08a"], ["THROTTLE", f.throttle, "#ff8a5c"]];
  bars.forEach(([label, frac, col], i) => {
    const y = H - 122 + i * 36;
    text(ctx, label, 578, y, 12, "#ffcf87", "left", 800, "Arial");
    ctx.fillStyle = "rgba(255,243,214,.16)"; rr(ctx, 578, y + 9, 176, 11, 5); ctx.fill();
    ctx.fillStyle = frac < 0.22 ? "#ff5040" : col;
    if (frac > 0.01) { rr(ctx, 578, y + 9, 176 * Math.max(0, Math.min(1, frac)), 11, 5); ctx.fill(); }
  });
  // progress ribbon with gate/drop/strip markers
  panel(ctx, 800, H - 148, 462, 132);
  text(ctx, "GORGE ROUTE", 826, H - 124, 13, "#ffcf87", "left", 800, "Arial");
  const rx = 836, rw = 392, ry = H - 88;
  ctx.strokeStyle = "rgba(255,243,214,.4)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
  const mark = (fx, col, label, dy = 24) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(rx + rw * fx, ry, 8, 0, 6.29); ctx.fill();
    text(ctx, label, rx + rw * fx, ry + dy, 11, CREAM, "center", 700, "Arial");
  };
  f.world.gates.forEach((g, i) => mark(g.x / f.world.stripX, g.hit ? "#2effa8" : AMBER, "G" + (i + 1), i === 2 ? -24 : 24));
  mark(f.world.dropX / f.world.stripX, f.dropped ? "#2effa8" : "#ff6a4d", "DROP", 24);
  mark(1, CREAM, "STRIP", 24);
  const px = rx + rw * Math.min(1, f.x / f.world.stripX);
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(px + 11, ry - 16); ctx.lineTo(px - 8, ry - 24); ctx.lineTo(px - 4, ry - 12); ctx.closePath(); ctx.fill();
  text(ctx, f.stall ? "⚠ STALL — nose down, add throttle" : "↑↓ pitch · ←→ throttle · SPACE drop · mouse steers",
    1031, H - 34, 14, f.stall ? "#ff7a66" : "#ffcf87", "center", 700, "Arial");
}

export function drawFlight(ctx, img, f, save, t) {
  const camX = Math.max(0, f.x - 380);
  drawBackdrop(ctx, img, camX, t);
  const sx = (wx) => wx - camX;
  const sy = (wy) => H - 120 - wy * 0.62;
  for (const th of f.world.thermals) if (sx(th.x) > -160 && sx(th.x) < W + 160) drawThermal(ctx, sx(th.x), t, th.lift);
  drawCliffs(ctx, camX);
  f.world.gates.forEach((g, i) => {
    if (sx(g.x) > -180 && sx(g.x) < W + 180)
      drawRing(ctx, sx(g.x), sy(g.y), 94, g.hit, t, g.hit ? "GATE ✓" : `THERMAL GATE ${i + 1}`);
  });
  for (const d of f.world.devils) {
    const dx = sx(d.x + Math.sin(f.t * 0.5 + d.phase) * d.sway);
    if (dx > -160 && dx < W + 160) drawDevil(ctx, dx, t, d.phase);
  }
  if (sx(f.world.dropX) > -320 && sx(f.world.dropX) < W + 320)
    drawVillage(ctx, sx(f.world.dropX), t, f.dropped, f.dropScore);
  if (sx(f.world.stripX) > -520 && sx(f.world.stripX) < W + 520)
    drawStrip(ctx, sx(f.world.stripX), STRIPS[f.world.contract.to].name);
  if (f.cargo) {
    ctx.save(); ctx.translate(sx(f.cargo.x), sy(f.cargo.y));
    ctx.fillStyle = "#a87b42"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -16, 20, Math.PI, 6.29); ctx.stroke();
    ctx.restore();
  }
  // plane shadow on the gorge floor
  ctx.save(); ctx.fillStyle = "rgba(30,12,4,.35)";
  ctx.beginPath(); ctx.ellipse(sx(f.x), H - 78, 86, 13, 0, 0, 6.29); ctx.fill(); ctx.restore();
  drawBiplane(ctx, sx(f.x), sy(f.y), f.pitch, t, 1.42, f.throttle);
  drawHUD(ctx, f, save);
}

export function drawMenu(ctx, img, save, t, staged) {
  drawBackdrop(ctx, img, t * 26, t);
  drawCliffs(ctx, t * 26);
  // ring + village ahead, hero biplane large in frame (brief: aircraft in
  // frame, instruments lit, target ring ahead, HUD alt/speed/heading)
  drawRing(ctx, 1006, 344, 92, false, t, "THERMAL GATE");
  drawBiplane(ctx, 600, 372 + Math.sin(t * 1.4) * 9, 0.1, t, 1.95, 0.8);
  // title block top-left, clear of the hero wing
  panel(ctx, 36, 30, 560, 168, 0.8);
  text(ctx, "SAFFRON", 62, 72, 54, CREAM);
  text(ctx, "GORGE POST", 62, 124, 54, GOLD);
  text(ctx, "Ride the thermals. Drop the mail. Kiss the cliff strip.", 62, 168, 17, "#ffcf87", "left", 600);
  // depth as a working list, right side
  panel(ctx, 956, 30, 288, 150, 0.82);
  text(ctx, "THE POST RUN", 978, 56, 16, GOLD, "left", 800, "Arial");
  const depth = [
    [`${DEPTH.contracts}`, "contracts"], [`${DEPTH.gates}`, "thermal gates"],
    [`${DEPTH.strips}`, "cliff strips"], [`${DEPTH.refits} · ${DEPTH.feats}`, "refits · feats"],
  ];
  depth.forEach(([n, l], i) => {
    const y = 88 + i * 26;
    text(ctx, n, 978, y, 19, TEAL, "left", 800, "Arial");
    text(ctx, l, 1062, y, 16, CREAM, "left", 600, "Arial");
  });
  // lit instrument strip along the bottom (alt / speed / heading + bars)
  panel(ctx, 36, 548, 1208, 142, 0.88);
  gauge(ctx, 122, 618, 52, "ALTITUDE FT", "1775", 0.55, AMBER);
  gauge(ctx, 252, 618, 52, "SPEED KT", "91", 0.54, TEAL);
  gauge(ctx, 382, 618, 52, "HEADING °", "101", 0.28, "#ff8a5c");
  text(ctx, "HOW TO FLY", 478, 580, 16, GOLD, "left", 800, "Arial");
  const lines = [
    "↑ / ↓ pitch    ← / → throttle    SPACE drop cargo",
    "Mouse steers — hold to climb, release to glide.",
    "Thermals lift you free; fuel is for the impatient.",
  ];
  lines.forEach((l, i) => text(ctx, l, 478, 604 + i * 26, 16.5, CREAM, "left", 600, "Arial"));
  text(ctx, `POST OFFICE · coins ${save.coins} · delivered ${save.delivered}/${DEPTH.contracts} · feats ${save.feats.length}/${DEPTH.feats}`,
    478, 680, 14, "#ffcf87", "left", 700, "Arial");
  text(ctx, "ENTER", 1010, 596, 30, TEAL, "left", 800, "Arial");
  text(ctx, "contracts", 1010, 628, 17, CREAM, "left", 700, "Arial");
  text(ctx, "R  refit hangar", 1010, 662, 19, GOLD, "left", 800, "Arial");
  if (staged) text(ctx, "", 0, 0, 1);
}

export function drawContracts(ctx, img, save, sel, t) {
  drawBackdrop(ctx, img, 400, t, "rgba(46,20,66,.38)"); drawCliffs(ctx, 400);
  panel(ctx, 30, 24, 1220, 672, 0.92);
  text(ctx, "CONTRACT BOARD", 58, 58, 38, CREAM);
  text(ctx, "14 POST RUNS · 42 THERMAL GATES · 10 CLIFF STRIPS", 58, 94, 17, TEAL, "left", 800, "Arial");
  text(ctx, "↑↓ choose · ENTER fly · R refits · ESC back", 1222, 58, 16, "#ffcf87", "right", 700, "Arial");
  CONTRACTS.forEach((c, i) => {
    const col = i < 7 ? 0 : 1, row = i % 7;
    const x = 58 + col * 606, y = 122 + row * 66;
    if (i === sel) { ctx.fillStyle = "rgba(242,182,79,.24)"; rr(ctx, x - 12, y - 6, 586, 60, 12); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke(); }
    const done = save.best[c.id];
    text(ctx, `${String(i + 1).padStart(2, "0")}`, x, y + 16, 20, GOLD, "left", 800, "Arial");
    text(ctx, c.name, x + 44, y + 16, 21, i === sel ? "#fff" : CREAM);
    text(ctx, `${STRIPS[c.from].name} → ${STRIPS[c.to].name} · ${c.cargo}`,
      x + 44, y + 42, 15, "#ffcf87", "left", 600, "Arial");
    text(ctx, done ? `★ ${done}` : `${c.reward}c`, x + 562, y + 16, 17, TEAL, "right", 800, "Arial");
  });
  // selected contract detail band: the working numbers, big
  const c = CONTRACTS[sel];
  panel(ctx, 46, 592, 1188, 88, 0.95);
  text(ctx, c.name.toUpperCase(), 70, 620, 24, GOLD);
  const stats = [
    [`${STRIPS[c.from].name} → ${STRIPS[c.to].name}`, "route"],
    [`wind ${c.wind} kt`, "crosswind"], [`devils ${c.devils}`, "dust devils"],
    [`par ${c.par}s`, "par time"], [`${c.reward} coins`, "reward"],
  ];
  text(ctx, stats[0][0], 70, 652, 17, CREAM, "left", 700, "Arial");
  stats.slice(1).forEach(([v, l], i) => {
    const x = 560 + i * 172;
    text(ctx, v, x, 646, 20, CREAM, "left", 800, "Arial");
    text(ctx, l, x, 670, 12, "#ffcf87", "left", 600, "Arial");
  });
}

export function drawRefits(ctx, img, save, sel, t) {
  drawBackdrop(ctx, img, 900, t); drawCliffs(ctx, 900);
  panel(ctx, 36, 28, 1208, 664, 0.92);
  text(ctx, `REFIT HANGAR — 21 UPGRADES · coins ${save.coins}`, 64, 62, 29, CREAM);
  text(ctx, "arrows choose · ENTER buy/fit · ESC back", 1216, 62, 16, "#ffcf87", "right", 700, "Arial");
  REFITS.forEach((f, i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const x = 64 + col * 400, y = 112 + row * 78;
    if (i === sel) { ctx.fillStyle = "rgba(242,182,79,.22)"; rr(ctx, x - 10, y - 8, 380, 68, 12); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); }
    const owned = save.owned.includes(f.id), fitted = save.refits.includes(f.id);
    text(ctx, `${f.part} ${"●".repeat(f.tier)}${"○".repeat(3 - f.tier)}`, x, y + 10, 13, GOLD, "left", 800, "Arial");
    text(ctx, f.name, x, y + 32, 17.5, CREAM);
    text(ctx, fitted ? "FITTED" : owned ? "owned — ENTER to fit" : `${f.cost} coins · +${Math.round(f.bonus * 100)}% ${f.stat}`,
      x, y + 54, 13.5, fitted ? TEAL : "#ffcf87", "left", 700, "Arial");
  });
}

export function drawDebrief(ctx, img, f, result, save, t, newFeats) {
  drawBackdrop(ctx, img, f.x * 0.4, t, "rgba(8,42,52,.42)"); drawCliffs(ctx, f.x * 0.4);
  const c = f.world.contract;
  // left: flight-recorder trace + giant grade + plane on the strip
  panel(ctx, 36, 36, 560, 648, 0.92);
  text(ctx, "FLIGHT RECORDER", 64, 70, 24, GOLD, "left", 800, "Arial");
  text(ctx, `${c.name} · ${f.t.toFixed(0)}s flown`, 64, 100, 16, "#ffcf87", "left", 600, "Arial");
  // trace graph: altitude (amber) + speed (teal) over time
  const gx = 72, gy = 140, gw = 488, gh = 210;
  ctx.fillStyle = "rgba(10,6,2,.75)"; rr(ctx, gx, gy, gw, gh, 10); ctx.fill();
  ctx.strokeStyle = "rgba(242,182,79,.5)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = "rgba(255,243,214,.16)";
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * i / 4); ctx.lineTo(gx + gw, gy + gh * i / 4); ctx.stroke(); }
  const trace = (f.trace && f.trace.length > 1) ? f.trace : [[0, 240, 34], [Math.max(1, f.t), f.y, f.vx]];
  const tMax = Math.max(1, trace[trace.length - 1][0]);
  const line = (idx, max, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.beginPath();
    trace.forEach(([tt, yy, vv], i) => {
      const v = idx === 1 ? yy : vv;
      const px = gx + 12 + (gw - 24) * tt / tMax;
      const py = gy + gh - 14 - (gh - 28) * Math.min(1, Math.max(0, v / max));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  };
  line(1, 780, AMBER); line(2, 78, TEAL);
  text(ctx, "— altitude", gx + 16, gy + 24, 15, AMBER, "left", 800, "Arial");
  text(ctx, "— speed", gx + 140, gy + 24, 15, TEAL, "left", 800, "Arial");
  text(ctx, `gates ${f.gatesHit}/3 · drop ${f.dropScore}/100 · thermal ${f.thermalTime.toFixed(0)}s`,
    64, 382, 17, CREAM, "left", 700, "Arial");
  const grade = !f.landed ? "F" : result.total > 1500 ? "S" : result.total > 1150 ? "A"
    : result.total > 850 ? "B" : result.total > 550 ? "C" : "D";
  text(ctx, grade, 150, 492, 150, grade === "F" ? "#ff8a76" : GOLD, "center", 800, "Georgia,serif");
  text(ctx, f.landed ? result.medal : "DOWN", 150, 586, 22, CREAM, "center", 800, "Arial");
  drawStrip(ctx, 360, "");
  drawBiplane(ctx, 392, 548, 0.02, t, 0.88, 0.25);
  // right: score ledger
  panel(ctx, 628, 36, 616, 648, 0.92);
  text(ctx, f.landed ? "DELIVERED!" : "DOWN IN THE GORGE", 936, 88, 44, f.landed ? CREAM : "#ff8a76", "center");
  text(ctx, `${STRIPS[c.from].name} → ${STRIPS[c.to].name} · ${c.cargo}`, 936, 128, 17, "#ffcf87", "center", 600, "Arial");
  if (f.landed) {
    const rows = [
      ["Thermal gates", `${f.gatesHit}/3`, result.parts.gates],
      ["Cargo drop", `${f.dropScore}/100`, result.parts.drop],
      ["Time bonus", `${f.t.toFixed(0)}s / par ${c.par}s`, result.parts.time],
      ["Fuel saved", `${Math.round(f.fuel)}%`, result.parts.fuel],
      ["Hull intact", `${Math.round(Math.max(0, f.hull))}%`, result.parts.hull],
      ["Thermal riding", `${f.thermalTime.toFixed(0)}s`, result.parts.thermal],
      ["Contract reward", c.cargo, c.reward],
    ];
    rows.forEach(([a, b, v], i) => {
      const y = 182 + i * 46;
      text(ctx, a, 676, y, 20, CREAM); text(ctx, b, 950, y, 17, "#ffcf87", "center", 600, "Arial");
      text(ctx, `+${v}`, 1196, y, 20, TEAL, "right", 800, "Arial");
    });
    text(ctx, `SCORE ${result.total}`, 936, 540, 42, GOLD, "center", 800, "Arial");
  } else {
    text(ctx, `The mail went ${f.crashWhy === "river" ? "into the river" : f.crashWhy === "dark" ? "into the dark" : f.crashWhy === "overshoot" ? "past the strip" : "down with the hull"}.`,
      936, 220, 20, CREAM, "center", 600, "Arial");
    text(ctx, "Ride a thermal, slow down, flare late.", 936, 290, 20, TEAL, "center", 700, "Arial");
  }
  if (newFeats.length) text(ctx, "★ " + newFeats.join("  ·  ★ "), 936, 592, 17, TEAL, "center", 800, "Arial");
  text(ctx, "ENTER contracts · R refits · ESC menu", 936, 626, 17, "#ffcf87", "center", 700, "Arial");
  text(ctx, `coins ${save.coins} · feats ${save.feats.length}/${FEATS.length}`, 936, 654, 15, CREAM, "center", 600, "Arial");
}
