import {
  HALF_CITY,
  CITY_SIZE,
  ROAD_CENTERS,
  ROAD_WIDTH,
  GARAGE_POS
} from './constants.js';

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(playerPos, playerYaw, trafficCars, policeCars, mission, city, wantedLevel) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.72; // pixels per world unit

    ctx.clearRect(0, 0, w, h);

    // Circular clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.clip();

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const toMapX = (wx) => cx + (wx - playerPos.x) * scale;
    const toMapY = (wz) => cy + (wz - playerPos.z) * scale;

    // Parks
    ctx.fillStyle = '#1f5e35';
    for (const p of city.parkBounds) {
      const x1 = toMapX(p.minX);
      const y1 = toMapY(p.minZ);
      ctx.fillRect(x1, y1, (p.maxX - p.minX) * scale, (p.maxZ - p.minZ) * scale);
    }

    // Roads
    ctx.fillStyle = '#334155';
    const rw = ROAD_WIDTH * scale;
    for (const rc of ROAD_CENTERS) {
      // Horizontal
      ctx.fillRect(toMapX(-HALF_CITY), toMapY(rc) - rw / 2, CITY_SIZE * scale, rw);
      // Vertical
      ctx.fillRect(toMapX(rc) - rw / 2, toMapY(-HALF_CITY), rw, CITY_SIZE * scale);
    }

    // Garage marker (cyan G square)
    const gx = toMapX(GARAGE_POS.x);
    const gy = toMapY(GARAGE_POS.z);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(gx - 6, gy - 6, 12, 12);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G', gx, gy + 0.5);

    // AI traffic dots
    ctx.fillStyle = '#94a3b8';
    for (const ai of trafficCars) {
      const tx = toMapX(ai.vehicle.position.x);
      const ty = toMapY(ai.vehicle.position.z);
      ctx.beginPath();
      ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Police dots (flashing when wanted)
    const flashRed = Math.floor(performance.now() / 160) % 2 === 0;
    for (const p of policeCars) {
      const px = toMapX(p.vehicle.position.x);
      const py = toMapY(p.vehicle.position.z);
      ctx.fillStyle = wantedLevel > 0 ? (flashRed ? '#ef4444' : '#3b82f6') : '#60a5fa';
      ctx.beginPath();
      ctx.arc(px, py, wantedLevel > 0 ? 3.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active mission beacon (clamped to radar edge if far away)
    if (mission) {
      let mx = toMapX(mission.x);
      let my = toMapY(mission.z);
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = cx - 10;
      if (dist > maxR) {
        mx = cx + (dx / dist) * maxR;
        my = cy + (dy / dist) * maxR;
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Player arrow at center
    ctx.save();
    ctx.translate(cx, cy);
    // In Three.js forward is (+sin(yaw), +cos(yaw)), so screen angle is -yaw + PI
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Outer ring border
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.strokeStyle = wantedLevel > 0
      ? (flashRed ? 'rgba(239,68,68,0.9)' : 'rgba(59,130,246,0.9)')
      : 'rgba(56,189,248,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // North badge
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 12);
  }
}
