import * as THREE from 'three';

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.mode = 'clear'; // 'clear' | 'rain' | 'storm'
    this.intensity = 0;

    // 3D Raindrop particles centered around player
    this.dropCount = 1400;
    this.area = 90;
    const positions = new Float32Array(this.dropCount * 3);
    for (let i = 0; i < this.dropCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.area;
      positions[i * 3 + 1] = Math.random() * 42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.area;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.mat = new THREE.PointsMaterial({
      color: 0xa5d8ff,
      size: 0.34,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.rainPoints = new THREE.Points(geo, this.mat);
    this.rainPoints.visible = false;
    scene.add(this.rainPoints);

    this.autoTimer = 65;
    this.lightningTimer = 7;
    this.flashIntensity = 0;
  }

  setMode(mode) {
    this.mode = mode;
    this.autoTimer = 75;
  }

  getLabel() {
    if (this.mode === 'storm') return '⛈ Storm';
    if (this.mode === 'rain') return '🌧 Rain';
    return '☀ Clear';
  }

  update(dt, focusPos, sceneFog, sound) {
    // Gentle automatic weather variety
    this.autoTimer -= dt;
    if (this.autoTimer <= 0) {
      const r = Math.random();
      if (r < 0.55) this.mode = 'clear';
      else if (r < 0.85) this.mode = 'rain';
      else this.mode = 'storm';
      this.autoTimer = 75 + Math.random() * 45;
    }

    const targetInt = this.mode === 'storm' ? 1.0 : this.mode === 'rain' ? 0.65 : 0.0;
    this.intensity = THREE.MathUtils.lerp(this.intensity, targetInt, Math.min(1, dt * 0.8));

    if (this.intensity > 0.03) {
      this.rainPoints.visible = true;
      this.mat.opacity = this.intensity * 0.68;
      this.rainPoints.position.set(focusPos.x, 0, focusPos.z);

      const posAttr = this.rainPoints.geometry.getAttribute('position');
      const arr = posAttr.array;
      const fallSpeed = 36 + this.intensity * 18;
      const driftX = this.mode === 'storm' ? 6.5 : 2.0;

      for (let i = 0; i < this.dropCount; i++) {
        const idx = i * 3;
        arr[idx] -= driftX * dt;
        arr[idx + 1] -= fallSpeed * dt;
        if (arr[idx + 1] < 0) {
          arr[idx + 1] = 42;
          arr[idx] = (Math.random() - 0.5) * this.area;
          arr[idx + 2] = (Math.random() - 0.5) * this.area;
        }
      }
      posAttr.needsUpdate = true;
    } else {
      this.rainPoints.visible = false;
    }

    if (sceneFog) {
      const targetDensity = 0.0022 + this.intensity * 0.0022;
      sceneFog.density = THREE.MathUtils.lerp(sceneFog.density, targetDensity, Math.min(1, dt * 1.2));
    }

    sound?.updateRain?.(this.intensity);
  }
}
