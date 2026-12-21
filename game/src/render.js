// Canvas renderer v3: painterly generated scenes per mode (gorge cover,
// cockpit, hangar, dusk strip) + painterly hero biplane sprite (one angle,
// chroma-keyed) with living sim overlays: rings, HUD, recorder trace.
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

export function drawBackdrop(ctx, A, camX, t, tint = null) {
  const img = A && A.gorge ? A.gorge : A;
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
    ctx.fillStyle = `rgba(196,116,52,${0.62 - i * 0.05})`;
    ctx.beginPath(); ctx.ellipse(sway, yy, 26 + i * 11, 27, 0.25, 0, 6.29); ctx.fill();
  }
  text(ctx, "DUST DEVIL", 0, -438, 17, "#ffd9a0", "center", 900, "Arial");
  ctx.restore();
}

// Giant event banner from real sim state (gate/drop/storm/rival).
export function drawBanner(ctx, f) {
  if (!f.banner || f.t > f.banner.until) return false;
  ctx.save(); ctx.textAlign = "center";
  ctx.font = "900 64px Arial"; ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(42,16,4,.88)"; ctx.strokeText(f.banner.text, 640, 150);
  const g = ctx.createLinearGradient(0, 112, 0, 182);
  g.addColorStop(0, "#fff3d6"); g.addColorStop(1, "#ffb84d");
  ctx.fillStyle = g; ctx.fillText(f.banner.text, 640, 150);
  ctx.font = "800 22px Arial"; ctx.lineWidth = 7;
  ctx.strokeText(f.banner.sub, 640, 192); ctx.fillStyle = "#aef3e8";
  ctx.fillText(f.banner.sub, 640, 192); ctx.restore();
  return true;
}
// Dust-storm weather: dark veil + driving grit streaks, from sim storm flag.
export function drawStorm(ctx, f, t) {
  if (!f.storm) return;
  ctx.save(); ctx.fillStyle = "rgba(58,32,18,.34)"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,214,160,.55)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149 - t * 900) % (W + 160) + W + 160) % (W + 160) - 80;
    const y = (i * 83 + Math.sin(t * 3 + i) * 22) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 46, y + 13); ctx.stroke();
  }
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
// Painterly hero sprite (generated, chroma-keyed, one angle — not 3D).
// Living overlay: pitch from sim, bob, prop-blur disc + speed streaks.
export function drawHero(ctx, A, x, y, w, pitch, t, throttle = 0.7) {
  const img = A && A.hero;
  if (!img || !img.complete || !img.naturalWidth) { drawBiplane(ctx, x, y, pitch, t, w / 460, throttle); return; }
  const h = w * img.naturalHeight / img.naturalWidth;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 4); ctx.rotate(-pitch * 0.55);
  ctx.shadowColor = "rgba(40,14,2,.45)"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // prop blur at the nose (right side of sprite), speed from throttle
  const nx = w * 0.435, ny = h * 0.02;
  ctx.save(); ctx.translate(nx, ny); ctx.rotate(Math.sin(t * 40) * 0.06);
  ctx.fillStyle = `rgba(50,26,10,${0.10 + throttle * 0.14})`;
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.018, h * 0.34, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,210,.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.018, h * 0.34, 0, 0, 6.29); ctx.stroke(); ctx.restore();
  // speed streaks trailing the tail
  ctx.strokeStyle = "rgba(255,240,205,.55)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const sy = -h * 0.22 + i * h * 0.11, len = w * (0.10 + throttle * 0.16) * (1 - Math.abs(i - 2) * 0.16);
    const off = (t * 620 + i * 97) % (w * 0.3);
    ctx.beginPath(); ctx.moveTo(-w / 2 - off * 0.4, sy); ctx.lineTo(-w / 2 - off * 0.4 - len, sy); ctx.stroke();
  }
  ctx.restore();
}
function sceneBg(ctx, A, key, tint = null) {
  const img = A && A[key];
  if (img && img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, W, H);
  else drawBackdrop(ctx, A, 0, 0);
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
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


// Gorge minimap: winding river, 10 cliff strips, gates/drop/strip of the
// current contract and the plane's live position. Real sim state.
export function drawMinimap(ctx, f, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = "rgba(24,38,30,.92)"; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(242,182,79,.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  // cliff shading bands
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = `rgba(190,110,55,${0.10 + i * 0.03})`;
    ctx.beginPath();
    ctx.moveTo(x, y + h * (0.12 + i * 0.18));
    for (let px = 0; px <= w; px += 24)
      ctx.lineTo(x + px, y + h * (0.12 + i * 0.18) + Math.sin(px * 0.02 + i * 2) * 7);
    ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
  }
  // river: the route the mail flies
  const riverY = (fx) => y + h * 0.52 + Math.sin(fx * 9.4) * h * 0.20 + Math.sin(fx * 23) * h * 0.05;
  ctx.strokeStyle = "#37d6c8"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath();
  for (let px = 0; px <= w - 16; px += 8) {
    const fx = px / (w - 16);
    if (px === 0) ctx.moveTo(x + 8 + px, riverY(fx)); else ctx.lineTo(x + 8 + px, riverY(fx));
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,240,.75)"; ctx.lineWidth = 2; ctx.stroke();
  const mx = (fx) => x + 8 + (w - 16) * Math.max(0, Math.min(1, fx));
  // all 10 cliff strips as named ticks along the gorge
  STRIPS.forEach((st, i) => {
    const fx = i / (STRIPS.length - 1), px = mx(fx), py = riverY(fx) + (i % 2 ? -26 : 26);
    ctx.fillStyle = "#ffd977"; ctx.beginPath(); ctx.arc(px, py, 4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,119,.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, riverY(fx)); ctx.stroke();
  });
  // contract gates / drop / destination strip on the river
  f.world.gates.forEach((g, i) => {
    const fx = g.x / f.world.stripX;
    ctx.strokeStyle = g.hit ? "#2effa8" : AMBER; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(mx(fx), riverY(fx), 9, 0, 6.29); ctx.stroke();
    text(ctx, "G" + (i + 1), mx(fx), riverY(fx) - 20, 11, CREAM, "center", 800, "Arial");
  });
  const dfx = f.world.dropX / f.world.stripX;
  ctx.fillStyle = f.dropped ? "#2effa8" : "#ff6a4d";
  ctx.beginPath(); ctx.arc(mx(dfx), riverY(dfx), 7, 0, 6.29); ctx.fill();
  text(ctx, "DROP", mx(dfx), riverY(dfx) + 22, 11, CREAM, "center", 800, "Arial");
  text(ctx, "STRIP", mx(1) - 26, riverY(1) - 22, 11, CREAM, "right", 800, "Arial");
  // plane, live
  const pfx = f.x / f.world.stripX, px = mx(pfx), py = riverY(pfx);
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#c93a22"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px + 13, py); ctx.lineTo(px - 9, py - 8); ctx.lineTo(px - 4, py); ctx.lineTo(px - 9, py + 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  text(ctx, "GORGE MAP · 10 CLIFF STRIPS", x + 14, y + 18, 13, GOLD, "left", 800, "Arial");
  text(ctx, `${STRIPS[f.world.contract.from].name} → ${STRIPS[f.world.contract.to].name}`,
    x + w - 14, y + h - 15, 12.5, "#ffcf87", "right", 700, "Arial");
  ctx.restore();
}

// Per-surface damage diagram (top view): wing/body/tail health from sim.
export function drawDamage(ctx, surfaces, x, y, w) {
  const col = (v) => v > 82 ? "#7ee08a" : v > 62 ? "#ffc44d" : "#ff6a4d";
  ctx.save(); ctx.translate(x + w / 2, y);
  // wings
  ctx.fillStyle = col(surfaces.wing);
  rr(ctx, -w / 2, -14, w, 30, 14); ctx.fill();
  rr(ctx, -w / 2 + 26, 20, w - 52, 20, 10); ctx.fill();
  // body
  ctx.fillStyle = col(surfaces.body);
  ctx.beginPath(); ctx.ellipse(0, 4, 24, 54, 0, 0, 6.29); ctx.fill();
  // tail
  ctx.fillStyle = col(surfaces.tail);
  rr(ctx, -64, 48, 128, 18, 9); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 56, 13, 20, 0, 0, 6.29); ctx.fill();
  // prop
  ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-52, -50); ctx.lineTo(52, -50); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -50, 8, 0, 6.29); ctx.fill();
  ctx.restore();
  const rows = [["WING", surfaces.wing], ["BODY", surfaces.body], ["TAIL", surfaces.tail]];
  rows.forEach(([label, v], i) => {
    const ry = y + 88 + i * 24;
    text(ctx, label, x, ry, 14, "#ffcf87", "left", 800, "Arial");
    ctx.fillStyle = "rgba(255,243,214,.16)"; rr(ctx, x + 62, ry - 7, w - 128, 13, 6); ctx.fill();
    ctx.fillStyle = col(v); rr(ctx, x + 62, ry - 7, (w - 128) * Math.max(0, Math.min(1, v / 100)), 13, 6); ctx.fill();
    text(ctx, `${Math.round(v)}%`, x + w, ry, 15, CREAM, "right", 800, "Arial");
  });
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
  if (sx(f.rival.x) > -320 && sx(f.rival.x) < W + 320) {
    drawHero(ctx, img, sx(f.rival.x), sy(f.rival.y), 400, 0.04, t + 2, 0.6);
    text(ctx, "RIVAL POST", sx(f.rival.x), sy(f.rival.y) + 122, 17, "#aef3e8", "center", 900, "Arial");
  }
  drawHero(ctx, img, sx(f.x), sy(f.y), 540, f.pitch, t, f.throttle);
  drawStorm(ctx, f, t);
  drawHUD(ctx, f, save);
  drawBanner(ctx, f);
}

export function drawMenu(ctx, A, save, t, staged) {
  drawBackdrop(ctx, A, t * 26, t);
  drawCliffs(ctx, t * 26);
  drawRing(ctx, 1108, 408, 78, false, t, "THERMAL GATE");
  // painterly hero huge in frame, ring ahead, strip below
  drawHero(ctx, A, 545, 308, 900, 0.08, t, 0.85);
  panel(ctx, 32, 26, 500, 158, 0.78);
  text(ctx, "SAFFRON", 56, 66, 56, CREAM);
  text(ctx, "GORGE POST", 56, 120, 56, GOLD);
  text(ctx, "Ride the thermals. Drop the mail.", 56, 160, 18, "#ffcf87", "left", 600);
  panel(ctx, 1002, 26, 246, 158, 0.82);
  text(ctx, "THE POST RUN", 1022, 52, 16, GOLD, "left", 800, "Arial");
  const depth = [
    [`${DEPTH.contracts}`, "contracts"], [`${DEPTH.gates}`, "thermal gates"],
    [`${DEPTH.strips}`, "cliff strips"], [`${DEPTH.refits} · ${DEPTH.feats}`, "refits · feats"],
  ];
  depth.forEach(([n, l], i) => {
    const y = 84 + i * 27;
    text(ctx, n, 1022, y, 20, TEAL, "left", 800, "Arial");
    text(ctx, l, 1104, y, 16, CREAM, "left", 600, "Arial");
  });
  panel(ctx, 32, 552, 1216, 140, 0.88);
  gauge(ctx, 118, 622, 52, "ALTITUDE FT", "1775", 0.55, AMBER);
  gauge(ctx, 248, 622, 52, "SPEED KT", "91", 0.54, TEAL);
  gauge(ctx, 378, 622, 52, "HEADING °", "101", 0.28, "#ff8a5c");
  text(ctx, "HOW TO FLY", 472, 582, 16, GOLD, "left", 800, "Arial");
  ["↑ / ↓ pitch    ← / → throttle    SPACE drop cargo    C cockpit",
   "Mouse steers — hold to climb, release to glide.",
   "Thermals lift you free; fuel is for the impatient."]
    .forEach((l, i) => text(ctx, l, 472, 606 + i * 26, 16.5, CREAM, "left", 600, "Arial"));
  text(ctx, `POST OFFICE · coins ${save.coins} · delivered ${save.delivered}/${DEPTH.contracts} · feats ${save.feats.length}/${DEPTH.feats}`,
    472, 682, 14, "#ffcf87", "left", 700, "Arial");
  text(ctx, "ENTER", 1036, 598, 32, TEAL, "left", 800, "Arial");
  text(ctx, "contracts", 1036, 630, 17, CREAM, "left", 700, "Arial");
  text(ctx, "R  refit hangar", 1036, 664, 19, GOLD, "left", 800, "Arial");
  if (staged) text(ctx, "", 0, 0, 1);
}

export function drawContracts(ctx, A, save, sel, t) {
  sceneBg(ctx, A, "hangar", "rgba(20,10,4,.18)");
  // hangar scene + parked biplane stay visible left; board right, big type
  panel(ctx, 428, 22, 824, 676, 0.93);
  text(ctx, "CONTRACT BOARD", 462, 56, 40, CREAM);
  text(ctx, "14 POST RUNS · 42 GATES · 10 CLIFF STRIPS", 462, 92, 17, TEAL, "left", 800, "Arial");
  text(ctx, "↑↓ choose · ENTER fly", 1218, 56, 16, "#ffcf87", "right", 700, "Arial");
  CONTRACTS.forEach((c, i) => {
    const y = 118 + i * 38;
    if (i === sel) { ctx.fillStyle = "rgba(242,182,79,.26)"; rr(ctx, 452, y - 4, 776, 36, 10); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke(); }
    const done = save.best[c.id];
    text(ctx, `${String(i + 1).padStart(2, "0")}`, 466, y + 14, 19, GOLD, "left", 800, "Arial");
    text(ctx, c.name, 512, y + 14, 22, i === sel ? "#fff" : CREAM);
    const short = (n) => n.replace("Postmaster's Shelf", "Shelf").replace("Saffron Market Roof", "Market Roof").replace("Goat Bell Terrace", "Goat Bell");
    text(ctx, `${short(STRIPS[c.from].name)} → ${short(STRIPS[c.to].name)}`, 862, y + 14, 15, "#ffcf87", "left", 600, "Arial");
    text(ctx, done ? `★ ${done}` : `${c.reward}c`, 1218, y + 14, 17, TEAL, "right", 800, "Arial");
  });
  const c = CONTRACTS[sel];
  panel(ctx, 452, 656 - 44, 776, 72, 0.97);
  text(ctx, c.name.toUpperCase(), 472, 634, 22, GOLD);
  const stats = [[`wind ${c.wind} kt`, "crosswind"], [`devils ${c.devils}`, "dust devils"],
    [`par ${c.par}s`, "par time"], [`${c.reward} coins`, "reward"], [c.cargo, "cargo"]];
  stats.forEach(([v, l], i) => {
    const x = 472 + i * 152;
    text(ctx, v, x, 662, 18, CREAM, "left", 800, "Arial");
    text(ctx, l, x, 682 - 6, 11.5, "#ffcf87", "left", 600, "Arial");
  });
  text(ctx, "REFIT HANGAR", 64, 648, 30, CREAM, "left", 800, "Arial");
  text(ctx, "21 upgrades inside · R", 64, 680, 17, GOLD, "left", 700, "Arial");
}

export function drawRefits(ctx, A, save, sel, t) {
  sceneBg(ctx, A, "hangar", "rgba(20,10,4,.34)");
  panel(ctx, 24, 18, 1232, 74, 0.92);
  text(ctx, "REFIT HANGAR", 48, 48, 38, CREAM);
  text(ctx, "21 refits · 28 feats · 14 contracts · 42 gates · 10 strips", 48, 78, 16, TEAL, "left", 800, "Arial");
  text(ctx, `coins ${save.coins} · hangar ${save.hangarHours || 0}h · arrows + ENTER fit · T repair · ESC`,
    1232, 55, 16, "#ffcf87", "right", 700, "Arial");
  // left: postmaster + mechanic portrait (NPC), damage diagram under it
  panel(ctx, 24, 104, 330, 470, 0.90);
  if (A && A.crew && A.crew.complete && A.crew.naturalWidth) {
    ctx.save(); rr(ctx, 38, 118, 302, 189, 12); ctx.clip();
    ctx.drawImage(A.crew, 38, 118, 302, 189); ctx.restore();
    ctx.strokeStyle = "rgba(242,182,79,.85)"; ctx.lineWidth = 1.6; rr(ctx, 38, 118, 302, 189, 12); ctx.stroke();
  }
  text(ctx, "MARA VANE · POSTMASTER", 38, 326, 15, GOLD, "left", 800, "Arial");
  text(ctx, "TOMAS REY · MECHANIC", 38, 348, 15, TEAL, "left", 800, "Arial");
  text(ctx, "SURFACE DAMAGE — LAST FLIGHT", 38, 370, 13, "#ffcf87", "left", 800, "Arial");
  drawDamage(ctx, save.surfaces || { wing: 100, body: 100, tail: 100 }, 52, 432, 274);
  // right: 21 refit cards, 7 parts x 3 tiers, cost + hangar time + effect
  const parts = [...new Set(REFITS.map((f) => f.part))];
  parts.forEach((part, row) => {
    const y = 104 + row * 68;
    text(ctx, part.toUpperCase(), 372, y + 34, 17, GOLD, "left", 800, "Arial");
    REFITS.filter((f) => f.part === part).forEach((f, colI) => {
      const x = 500 + colI * 252;
      const owned = save.owned.includes(f.id), fitted = save.refits.includes(f.id);
      ctx.fillStyle = fitted ? "rgba(55,214,200,.20)" : f.id === sel ? "rgba(242,182,79,.30)" : "rgba(26,14,6,.88)";
      rr(ctx, x, y, 240, 60, 11); ctx.fill();
      ctx.strokeStyle = f.id === sel ? "#fff3d6" : fitted ? TEAL : "rgba(242,182,79,.55)";
      ctx.lineWidth = f.id === sel ? 3 : 1.6; ctx.stroke();
      text(ctx, `${"●".repeat(f.tier)}${"○".repeat(3 - f.tier)} ${f.name}`, x + 12, y + 19, 18.5, CREAM);
      text(ctx, fitted ? `FITTED · +${Math.round(f.bonus * 100)}% ${f.stat}`
        : owned ? `owned · ENTER fit · +${Math.round(f.bonus * 100)}% ${f.stat}`
        : `${f.cost} coins · ${f.hours}h · +${Math.round(f.bonus * 100)}% ${f.stat}`,
        x + 12, y + 44, 15, fitted ? TEAL : "#ffcf87", "left", 700, "Arial");
    });
  });
  // bottom: feats wall — earned named, locked counted
  panel(ctx, 24, 586, 742, 116, 0.92);
  text(ctx, `FEATS WALL ${save.feats.length}/${FEATS.length}`, 48, 612, 20, GOLD, "left", 800, "Arial");
  const earned = save.feats.length ? save.feats : ["No feats yet — fly a contract."];
  const half = Math.ceil(earned.length / 2);
  text(ctx, "★ " + earned.slice(0, half).join("  ★ "), 48, 640, 15.5, TEAL, "left", 700, "Arial");
  if (earned.length > half) text(ctx, "★ " + earned.slice(half).join("  ★ "), 48, 664, 15.5, TEAL, "left", 700, "Arial");
  const locked = FEATS.filter((f) => !save.feats.includes(f));
  text(ctx, `locked: ${locked.slice(0, 4).join(" · ")}${locked.length > 4 ? ` · +${locked.length - 4} more` : ""}`,
    48, 690, 13.5, "#ffcf87", "left", 600, "Arial");
  // contract board strip: the 14 post runs, best scores, next up
  panel(ctx, 782, 586, 474, 116, 0.94);
  text(ctx, "CONTRACT BOARD · 14 POST RUNS", 806, 612, 19, GOLD, "left", 800, "Arial");
  CONTRACTS.slice(6, 12).forEach((c, i) => {
    const cx = 806 + (i % 2) * 238, cy = 634 + Math.floor(i / 2) * 21;
    text(ctx, `${String(c.id + 1).padStart(2, "0")} ${c.name.replace("Eagle Post Winter Mail", "Eagle Post Mail").replace("Amber Steps Wedding Cake", "Wedding Cake").replace("Last Light Love Letters", "Love Letters")}`,
      cx, cy, 14.5, save.best[c.id] ? TEAL : CREAM, "left", 700, "Arial");
  });
  text(ctx, "ENTER board · 42 gates · 10 strips", 806, 694, 12.5, "#ffcf87", "left", 700, "Arial");
}

export function drawDebrief(ctx, A, f, result, save, t, newFeats) {
  sceneBg(ctx, A, "dusk", "rgba(8,20,44,.10)");
  // hero parked on the lantern strip, scene stays visible around panels
  drawHero(ctx, A, 640, 628, 350, 0.02, t, 0.12);
  const c = f.world.contract;
  // left: flight-recorder trace + giant grade + plane on the strip
  panel(ctx, 30, 30, 520, 512, 0.80);
  text(ctx, "FLIGHT RECORDER", 58, 64, 24, GOLD, "left", 800, "Arial");
  text(ctx, `${c.name} · ${f.t.toFixed(0)}s flown`, 58, 94, 16, "#ffcf87", "left", 600, "Arial");
  // trace graph: altitude (amber) + speed (teal) over time
  const gx = 60, gy = 132, gw = 460, gh = 196;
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
    58, 356, 17, CREAM, "left", 700, "Arial");
  const grade = !f.landed ? "F" : result.total > 1500 ? "S" : result.total > 1150 ? "A"
    : result.total > 850 ? "B" : result.total > 550 ? "C" : "D";
  text(ctx, grade, 150, 452, 138, grade === "F" ? "#ff8a76" : GOLD, "center", 800, "Georgia,serif");
  text(ctx, f.landed ? result.medal : "DOWN", 150, 522, 22, CREAM, "center", 800, "Arial");
  text(ctx, "EAGLE POST · LANTERN STRIP", 390, 478, 16, "#ffcf87", "center", 800, "Arial");
  text(ctx, "mail delivered at last light", 390, 506, 15, CREAM, "center", 600, "Arial");
  // right: score ledger
  panel(ctx, 730, 30, 520, 512, 0.80);
  text(ctx, f.landed ? "DELIVERED!" : "DOWN IN THE GORGE", 990, 84, 42, f.landed ? CREAM : "#ff8a76", "center");
  text(ctx, `${STRIPS[c.from].name} → ${STRIPS[c.to].name} · ${c.cargo}`, 990, 122, 17, "#ffcf87", "center", 600, "Arial");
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
      const y = 168 + i * 44;
      text(ctx, a, 762, y, 20, CREAM); text(ctx, b, 1010, y, 16, "#ffcf87", "center", 600, "Arial");
      text(ctx, `+${v}`, 1218, y, 20, TEAL, "right", 800, "Arial");
    });
    text(ctx, `SCORE ${result.total}`, 990, 492, 42, GOLD, "center", 800, "Arial");
  } else {
    text(ctx, `The mail went ${f.crashWhy === "river" ? "into the river" : f.crashWhy === "dark" ? "into the dark" : f.crashWhy === "overshoot" ? "past the strip" : "down with the hull"}.`,
      990, 220, 20, CREAM, "center", 600, "Arial");
    text(ctx, "Ride a thermal, slow down, flare late.", 990, 290, 20, TEAL, "center", 700, "Arial");
  }
  if (newFeats.length) text(ctx, "★ " + newFeats.join("  ·  ★ "), 290, 566, 17, TEAL, "center", 800, "Arial");
  text(ctx, "ENTER contracts · R refits · ESC menu", 990, 566, 16, "#ffcf87", "center", 700, "Arial");
  text(ctx, `coins ${save.coins} · feats ${save.feats.length}/${FEATS.length}`, 990, 594, 15, CREAM, "center", 600, "Arial");
}

export function drawCockpit(ctx, A, f, save, t) {
  sceneBg(ctx, A, "cockpit");
  const c = f.world.contract;
  // thermal ring ahead through the windshield, grows as it nears
  const gate = f.world.gates.find((g) => !g.hit) || f.world.gates[2];
  const dist = Math.max(60, gate.x - f.x);
  const r = Math.max(46, Math.min(150, 52000 / dist));
  drawRing(ctx, 880, 330, r, gate.hit, t, (f.banner && f.t <= f.banner.until) ? "" : gate.hit ? "GATE ✓" : "THERMAL GATE");
  const rdx = f.rival.x - f.x;
  if (rdx > -700 && rdx < 1100) {
    drawHero(ctx, A, 640 + rdx * 0.42, 250 + (f.y - f.rival.y) * 0.35, 300, 0.03, t + 2, 0.6);
    text(ctx, "RIVAL POST", 640 + rdx * 0.42, 250 + (f.y - f.rival.y) * 0.35 - 92, 16, "#aef3e8", "center", 900, "Arial");
  }
  drawStorm(ctx, f, t);
  if (!drawBanner(ctx, f))
    text(ctx, f.stall ? "⚠ STALL" : "RIDE THE THERMAL", 640, 108, 44, f.stall ? "#ff7a66" : CREAM, "center", 800, "Arial");
  panel(ctx, 18, 14, 640, 58, 0.86);
  text(ctx, `✉ ${c.name}`, 38, 34, 21, CREAM);
  text(ctx, `${STRIPS[c.from].name} → ${c.cargo} → ${STRIPS[c.to].name} · gates ${f.gatesHit}/3`,
    38, 58, 14.5, "#ffcf87", "left", 600, "Arial");
  panel(ctx, 932, 14, 330, 58, 0.86);
  text(ctx, `⏱ ${f.t.toFixed(0)}s / par ${c.par}s`, 952, 34, 19, CREAM, "left", 800, "Arial");
  text(ctx, `wind ${c.wind} kt · devils ${c.devils} · coins ${save.coins}`, 952, 58, 14.5, "#ffcf87", "left", 600, "Arial");
  // lit analog gauges over the painted panel
  panel(ctx, 18, H - 158, 640, 142, 0.90);
  const alt = Math.round(STRIPS[c.from].alt + f.y * 1.6);
  const spd = Math.round(f.vx * 2.1);
  const hdg = Math.round((96 + Math.sin(f.t * 0.2) * 4 + f.pitch * 18 + 360) % 360);
  gauge(ctx, 104, H - 88, 54, "ALTITUDE FT", String(alt), alt / 3200, AMBER);
  gauge(ctx, 238, H - 88, 54, "SPEED KT", String(spd), spd / 170, TEAL);
  gauge(ctx, 372, H - 88, 54, "HEADING °", String(hdg).padStart(3, "0"), hdg / 360, "#ff8a5c");
  const bars = [["FUEL", f.fuel / (100 * f.stats.fuel), "#ffc44d"], ["HULL", Math.max(0, f.hull) / (100 * f.stats.hull), "#7ee08a"], ["THROTTLE", f.throttle, "#ff8a5c"]];
  bars.forEach(([label, frac, col], i) => {
    const y = H - 132 + i * 38;
    text(ctx, label, 462, y, 12, "#ffcf87", "left", 800, "Arial");
    ctx.fillStyle = "rgba(255,243,214,.16)"; rr(ctx, 462, y + 10, 168, 11, 5); ctx.fill();
    ctx.fillStyle = frac < 0.22 ? "#ff5040" : col;
    if (frac > 0.01) { rr(ctx, 462, y + 10, 168 * Math.max(0, Math.min(1, frac)), 11, 5); ctx.fill(); }
  });
  drawMinimap(ctx, f, 800, H - 236, 462, 150);
  text(ctx, "↑↓ pitch · ←→ throttle · SPACE drop · C chase view", 1031, H - 36, 14, "#ffcf87", "center", 700, "Arial");
}
