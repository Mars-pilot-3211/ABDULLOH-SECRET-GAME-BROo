import {
  HALF_CITY,
  CITY_SIZE,
  ROAD_CENTERS,
  ROAD_WIDTH,
  GARAGE_POS
} from './constants.js';

export class Minimap {
  constructor(canvas, fullMapCanvas = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fullMapCanvas = fullMapCanvas;
    this.fullCtx = fullMapCanvas ? fullMapCanvas.getContext('2d') : null;
  }

  drawMap(ctx, w, h, centerX, centerZ, scale, circular, data) {
    const {
      playerPos, playerYaw, trafficCars, policeCars,
      mission, city, wantedLevel, ownedHouses, opponents
    } = data;

    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    if (circular) {
      ctx.beginPath();
      ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
      ctx.clip();
    }

    ctx.fillStyle = '#0b1224';
    ctx.fillRect(0, 0, w, h);

    const toMapX = (wx) => cx + (wx - centerX) * scale;
    const toMapY = (wz) => cy + (wz - centerZ) * scale;

    // Parks
    ctx.fillStyle = '#1f5e35';
    for (const p of city.parkBounds) {
      ctx.fillRect(toMapX(p.minX), toMapY(p.minZ), (p.maxX - p.minX) * scale, (p.maxZ - p.minZ) * scale);
    }

    // Roads
    ctx.fillStyle = '#334155';
    const rw = ROAD_WIDTH * scale;
    for (const rc of ROAD_CENTERS) {
      ctx.fillRect(toMapX(-HALF_CITY), toMapY(rc) - rw / 2, CITY_SIZE * scale, rw);
      ctx.fillRect(toMapX(rc) - rw / 2, toMapY(-HALF_CITY), rw, CITY_SIZE * scale);
    }

    const drawBadge = (wx, wy, color, letter, size = 12) => {
      const x = toMapX(wx);
      const y = toMapY(wy);
      ctx.fillStyle = color;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.max(8, size - 3)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, x, y + 0.5);
    };

    // Cash pickups (green dots)
    ctx.fillStyle = '#22c55e';
    for (const c of city.cashPickups) {
      if (!c.active) continue;
      ctx.beginPath();
      ctx.arc(toMapX(c.x), toMapY(c.z), circular ? 2.4 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Secret spots (purple diamonds)
    ctx.fillStyle = '#a855f7';
    for (const s of city.secretPoints) {
      const sx = toMapX(s.x);
      const sy = toMapY(s.z);
      ctx.beginPath();
      ctx.arc(sx, sy, circular ? 2.8 : 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Houses
    for (const h of city.housePoints) {
      const owned = ownedHouses?.has(h.id);
      drawBadge(h.x, h.z, owned ? '#22c55e' : '#f97316', 'H', circular ? 11 : 16);
    }

    // Shops
    for (const s of city.shopPoints) {
      drawBadge(s.x, s.z, '#ec4899', 'S', circular ? 11 : 16);
    }

    // Garage
    drawBadge(GARAGE_POS.x, GARAGE_POS.z, '#06b6d4', 'G', circular ? 12 : 18);

    // AI traffic
    ctx.fillStyle = '#94a3b8';
    for (const ai of trafficCars) {
      ctx.beginPath();
      ctx.arc(toMapX(ai.vehicle.position.x), toMapY(ai.vehicle.position.z), circular ? 2.0 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Race opponents
    if (opponents) {
      ctx.fillStyle = '#fb923c';
      for (const o of opponents) {
        ctx.beginPath();
        ctx.arc(toMapX(o.vehicle.position.x), toMapY(o.vehicle.position.z), circular ? 3.5 : 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Police
    const flashRed = Math.floor(performance.now() / 160) % 2 === 0;
    for (const p of policeCars) {
      ctx.fillStyle = wantedLevel > 0 ? (flashRed ? '#ef4444' : '#3b82f6') : '#60a5fa';
      ctx.beginPath();
      ctx.arc(toMapX(p.vehicle.position.x), toMapY(p.vehicle.position.z), wantedLevel > 0 ? (circular ? 3.8 : 6.2) : (circular ? 2.6 : 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Mission beacon
    if (mission) {
      let mx = toMapX(mission.x);
      let my = toMapY(mission.z);
      if (circular) {
        const dx = mx - cx;
        const dy = my - cy;
        const dist = Math.hypot(dx, dy);
        const maxR = cx - 10;
        if (dist > maxR) {
          mx = cx + (dx / dist) * maxR;
          my = cy + (dy / dist) * maxR;
        }
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(mx, my, circular ? 5.2 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Player arrow
    const px = toMapX(playerPos.x);
    const py = toMapY(playerPos.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    const s = circular ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7 * s);
    ctx.lineTo(5 * s, 6 * s);
    ctx.lineTo(0, 3 * s);
    ctx.lineTo(-5 * s, 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    if (circular) {
      ctx.beginPath();
      ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
      ctx.strokeStyle = wantedLevel > 0
        ? (flashRed ? 'rgba(239,68,68,0.9)' : 'rgba(59,130,246,0.9)')
        : 'rgba(56,189,248,0.65)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', cx, 12);
    }
  }

  render(playerPos, playerYaw, trafficCars, policeCars, mission, city, wantedLevel, ownedHouses, opponents) {
    this.drawMap(
      this.ctx,
      this.canvas.width,
      this.canvas.height,
      playerPos.x,
      playerPos.z,
      0.72,
      true,
      { playerPos, playerYaw, trafficCars, policeCars, mission, city, wantedLevel, ownedHouses, opponents }
    );
  }

  renderFullMap(playerPos, playerYaw, trafficCars, policeCars, mission, city, wantedLevel, ownedHouses, opponents) {
    if (!this.fullCtx || !this.fullMapCanvas) return;
    const scale = (Math.min(this.fullMapCanvas.width, this.fullMapCanvas.height) - 40) / CITY_SIZE;
    this.drawMap(
      this.fullCtx,
      this.fullMapCanvas.width,
      this.fullMapCanvas.height,
      0,
      0,
      scale,
      false,
      { playerPos, playerYaw, trafficCars, policeCars, mission, city, wantedLevel, ownedHouses, opponents }
    );
  }
}
