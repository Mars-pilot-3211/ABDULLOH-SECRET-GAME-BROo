import * as THREE from 'three';

const KEYFRAMES = [
  { t: 0.0, top: 0x070b1a, mid: 0x111a33, fog: 0x0e162a, sunCol: 0x4f74b3, sunInt: 0.18, ambCol: 0x1f2a44, ambInt: 0.35, hemiSky: 0x1e293b, hemiGround: 0x0f172a, hemiInt: 0.32, night: 1.0 },
  { t: 0.22, top: 0x1a264f, mid: 0x8b4f6e, fog: 0x5c3e5a, sunCol: 0xff9b6a, sunInt: 0.55, ambCol: 0x59425a, ambInt: 0.45, hemiSky: 0x9b6b82, hemiGround: 0x2b2430, hemiInt: 0.45, night: 0.65 },
  { t: 0.32, top: 0x2f70c9, mid: 0x9fd0f8, fog: 0xaad4f5, sunCol: 0xfff1d6, sunInt: 1.35, ambCol: 0xffffff, ambInt: 0.45, hemiSky: 0x87ceeb, hemiGround: 0x4b5563, hemiInt: 0.65, night: 0.05 },
  { t: 0.52, top: 0x1d68c4, mid: 0x8fc9f9, fog: 0x9dd1f7, sunCol: 0xffffff, sunInt: 1.5, ambCol: 0xffffff, ambInt: 0.48, hemiSky: 0x93d1ff, hemiGround: 0x4b5563, hemiInt: 0.72, night: 0.0 },
  { t: 0.72, top: 0x2e5ca8, mid: 0xe69f73, fog: 0xcf8e76, sunCol: 0xffa65c, sunInt: 1.05, ambCol: 0xffcfb0, ambInt: 0.42, hemiSky: 0xe89c79, hemiGround: 0x3b3340, hemiInt: 0.55, night: 0.25 },
  { t: 0.82, top: 0x141d3c, mid: 0x5d375c, fog: 0x3b2a47, sunCol: 0x748dc2, sunInt: 0.35, ambCol: 0x2e2e4f, ambInt: 0.38, hemiSky: 0x3b3c60, hemiGround: 0x161828, hemiInt: 0.36, night: 0.82 },
  { t: 1.0, top: 0x070b1a, mid: 0x111a33, fog: 0x0e162a, sunCol: 0x4f74b3, sunInt: 0.18, ambCol: 0x1f2a44, ambInt: 0.35, hemiSky: 0x1e293b, hemiGround: 0x0f172a, hemiInt: 0.32, night: 1.0 }
];

function lerpColor(aHex, bHex, t, out) {
  const cA = new THREE.Color(aHex);
  const cB = new THREE.Color(bHex);
  out.copy(cA).lerp(cB, t);
  return out;
}

export class DayNightSky {
  constructor(scene) {
    this.scene = scene;
    // Start in bright golden afternoon
    this.timeOfDay = 0.42; // 0..1 (0 = midnight, 0.5 = noon)
    this.speed = 0.0045;   // full cycle ~220 seconds
    this.nightFactor = 0;

    // Gradient sky dome shader
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x1d68c4) },
        uMid: { value: new THREE.Color(0x9fd0f8) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uMid, uTop, pow(h, 0.6));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(560, 24, 16), this.skyMat);
    scene.add(this.skyDome);

    // Sun & Moon glowing discs
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff5cc })
    );
    scene.add(this.sunMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(9, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    scene.add(this.moonMesh);

    // Stars
    const starCount = 600;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const r = 490;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, transparent: true, opacity: 0 });
    this.stars = new THREE.Points(starGeo, this.starMat);
    scene.add(this.stars);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x4b5563, 0.7);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.45);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 90;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.tmpCol = new THREE.Color();
    this.scene.fog = new THREE.FogExp2(0x9dd1f7, 0.0022);
    this.update(0, new THREE.Vector3());
  }

  setTimePreset(preset) {
    if (preset === 'day') this.timeOfDay = 0.5;
    else if (preset === 'sunset') this.timeOfDay = 0.74;
    else if (preset === 'night') this.timeOfDay = 0.02;
    else if (preset === 'morning') this.timeOfDay = 0.30;
  }

  getFormattedClock() {
    const totalMinutes = Math.floor(this.timeOfDay * 24 * 60) % (24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  update(dt, focusPos) {
    this.timeOfDay = (this.timeOfDay + dt * this.speed) % 1.0;

    // Find bounding keyframes
    let a = KEYFRAMES[0];
    let b = KEYFRAMES[1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (this.timeOfDay >= KEYFRAMES[i].t && this.timeOfDay <= KEYFRAMES[i + 1].t) {
        a = KEYFRAMES[i];
        b = KEYFRAMES[i + 1];
        break;
      }
    }
    const f = (this.timeOfDay - a.t) / Math.max(0.0001, b.t - a.t);

    lerpColor(a.top, b.top, f, this.skyMat.uniforms.uTop.value);
    lerpColor(a.mid, b.mid, f, this.skyMat.uniforms.uMid.value);
    lerpColor(a.fog, b.fog, f, this.scene.fog.color);
    lerpColor(a.sunCol, b.sunCol, f, this.sunLight.color);
    lerpColor(a.hemiSky, b.hemiSky, f, this.hemiLight.color);
    lerpColor(a.hemiGround, b.hemiGround, f, this.hemiLight.groundColor);

    this.sunLight.intensity = a.sunInt + (b.sunInt - a.sunInt) * f;
    this.hemiLight.intensity = a.hemiInt + (b.hemiInt - a.hemiInt) * f;
    this.nightFactor = a.night + (b.night - a.night) * f;
    this.starMat.opacity = Math.max(0, (this.nightFactor - 0.35) / 0.65);

    // Sun & moon orbit angle
    const angle = (this.timeOfDay - 0.25) * Math.PI * 2;
    const sunDirX = Math.cos(angle);
    const sunDirY = Math.sin(angle);
    const sunDirZ = 0.38;

    const sunVec = new THREE.Vector3(sunDirX, sunDirY, sunDirZ).normalize();
    this.sunMesh.position.copy(focusPos).addScaledVector(sunVec, 420);
    this.sunMesh.visible = sunDirY > -0.15;

    this.moonMesh.position.copy(focusPos).addScaledVector(sunVec, -420);
    this.moonMesh.visible = sunDirY < 0.15;

    // Keep shadow camera centered around player/focus for crisp shadows everywhere
    const activeDirY = Math.max(0.32, Math.abs(sunDirY));
    const sign = sunDirY >= 0 ? 1 : -1;
    this.sunLight.position.set(
      focusPos.x + sunVec.x * sign * 110,
      focusPos.y + activeDirY * 130,
      focusPos.z + sunVec.z * sign * 110
    );
    this.sunLight.target.position.copy(focusPos);
    this.sunLight.target.updateMatrixWorld();

    this.skyDome.position.copy(focusPos);
    this.stars.position.copy(focusPos);
  }
}
