import * as THREE from 'three';

export class Vehicle {
  constructor(scene, spec, color, isPolice = false) {
    this.scene = scene;
    this.spec = spec;
    this.color = color;
    this.isPolice = isPolice || spec.bodyStyle === 'police';

    this.group = new THREE.Group();
    this.position = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.speed = 0;
    this.steerAngle = 0;
    this.nitro = 100;
    this.boosting = false;
    this.radius = Math.max(spec.width, spec.length) * 0.46;

    this.wheelMeshes = [];
    this.frontWheelPivots = [];
    this.bodyMat = null;
    this.headlightMats = [];
    this.brakelightMats = [];
    this.headlightSpot = null;
    this.sirenRedMat = null;
    this.sirenBlueMat = null;
    this.sirenPhase = 0;

    this.buildMesh();
    scene.add(this.group);
  }

  buildMesh() {
    const { length: L, width: W, bodyStyle } = this.spec;
    const isSUV = bodyStyle === 'suv';
    const isVan = bodyStyle === 'van';
    const isPickup = bodyStyle === 'pickup';
    const isTaxi = bodyStyle === 'taxi';
    const isSuper = bodyStyle === 'super';
    const isSports = bodyStyle === 'sports';
    const isMuscle = bodyStyle === 'muscle';

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: this.isPolice ? 0x111827 : new THREE.Color(this.color),
      roughness: 0.25,
      metalness: 0.65
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.86
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6, metalness: 0.3 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });

    const lowerH = isSUV || isPickup ? 0.82 : isVan ? 0.92 : isSuper ? 0.48 : 0.62;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(W, lowerH, L), this.bodyMat);
    lower.position.y = 0.36 + lowerH / 2;
    lower.castShadow = true;
    lower.receiveShadow = true;
    this.group.add(lower);

    if (this.isPolice) {
      const midBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, lowerH * 0.92, L * 0.44), whiteMat);
      midBand.position.y = lower.position.y;
      this.group.add(midBand);
    }

    // Cabin / greenhouse
    const cabinW = W * (isVan ? 0.96 : 0.86);
    const cabinH = isVan ? 0.86 : isSUV ? 0.72 : isPickup ? 0.68 : isSuper ? 0.44 : 0.56;
    const cabinL = isVan ? L * 0.82 : isSUV ? L * 0.66 : isPickup ? L * 0.38 : isSuper ? L * 0.44 : L * 0.5;
    const cabinZ = isPickup ? L * 0.1 : isVan ? -L * 0.04 : isSUV ? -L * 0.06 : isMuscle ? -L * 0.1 : -L * 0.05;

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW, cabinH, cabinL),
      isVan ? this.bodyMat : glassMat
    );
    cabin.position.set(0, lower.position.y + lowerH / 2 + cabinH / 2 - 0.04, cabinZ);
    cabin.castShadow = true;
    this.group.add(cabin);

    // Van windshield
    if (isVan) {
      const ws = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.88, cabinH * 0.56, 0.08), glassMat);
      ws.position.set(0, cabin.position.y + 0.08, cabinZ + cabinL / 2 + 0.02);
      this.group.add(ws);
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW * 0.96, 0.1, cabinL * 0.88),
      this.isPolice ? whiteMat : this.bodyMat
    );
    roof.position.set(0, cabin.position.y + cabinH / 2 + 0.01, cabinZ);
    roof.castShadow = true;
    this.group.add(roof);

    // Taxi roof sign
    if (isTaxi) {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.24, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.9 })
      );
      taxiSign.position.set(0, roof.position.y + 0.17, cabinZ + 0.1);
      this.group.add(taxiSign);
    }

    // Pickup bed rail
    if (isPickup) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.14, L * 0.42), trimMat);
      bed.position.set(0, lower.position.y + lowerH / 2 + 0.02, -L * 0.26);
      this.group.add(bed);
    }

    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, lowerH * 0.35, 0.12), trimMat);
    grille.position.set(0, 0.52, L / 2 + 0.02);
    this.group.add(grille);

    if (isMuscle) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.32, 0.16, 0.95), trimMat);
      scoop.position.set(0, lower.position.y + lowerH / 2 + 0.06, L * 0.24);
      this.group.add(scoop);
    }

    if (isSports || isSuper) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.08, 0.42), trimMat);
      wing.position.set(0, lower.position.y + lowerH / 2 + 0.42, -L / 2 + 0.32);
      this.group.add(wing);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.2), trimMat);
      strutL.position.set(-W * 0.3, lower.position.y + lowerH / 2 + 0.2, -L / 2 + 0.35);
      const strutR = strutL.clone();
      strutR.position.x = W * 0.3;
      this.group.add(strutL, strutR);
    }

    if (this.isPolice) {
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.72, 0.12, 0.28), trimMat);
      barBase.position.set(0, roof.position.y + 0.11, cabinZ + 0.1);
      this.group.add(barBase);

      this.sirenRedMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
      this.sirenBlueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
      const red = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.3, 0.16, 0.24), this.sirenRedMat);
      red.position.set(-cabinW * 0.18, roof.position.y + 0.2, cabinZ + 0.1);
      const blue = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.3, 0.16, 0.24), this.sirenBlueMat);
      blue.position.set(cabinW * 0.18, roof.position.y + 0.2, cabinZ + 0.1);
      this.group.add(red, blue);
    }

    const hlPositions = [-W * 0.34, W * 0.34];
    for (const hx of hlPositions) {
      const hlMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff8d6,
        emissiveIntensity: 0.45
      });
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.08), hlMat);
      hl.position.set(hx, lower.position.y + 0.06, L / 2 + 0.02);
      this.group.add(hl);
      this.headlightMats.push(hlMat);
    }

    for (const hx of hlPositions) {
      const blMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0xff2222,
        emissiveIntensity: 0.35
      });
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.08), blMat);
      bl.position.set(hx, lower.position.y + 0.08, -L / 2 - 0.02);
      this.group.add(bl);
      this.brakelightMats.push(blMat);
    }

    const wheelR = isSUV || isPickup || isVan ? 0.44 : 0.36;
    const wheelW = 0.28;
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, wheelW + 0.02, 8);
    rimGeo.rotateZ(Math.PI / 2);

    const offsets = [
      { x: -W / 2 - 0.02, z: L * 0.31, front: true },
      { x: W / 2 + 0.02, z: L * 0.31, front: true },
      { x: -W / 2 - 0.02, z: -L * 0.31, front: false },
      { x: W / 2 + 0.02, z: -L * 0.31, front: false }
    ];

    for (const off of offsets) {
      const pivot = new THREE.Group();
      pivot.position.set(off.x, wheelR, off.z);
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheel.add(rim);
      pivot.add(wheel);
      this.group.add(pivot);
      this.wheelMeshes.push(wheel);
      if (off.front) this.frontWheelPivots.push(pivot);
    }
  }

  attachHeadlightBeam() {
    if (this.headlightSpot) return;
    const spot = new THREE.SpotLight(0xfff5cc, 0, 44, Math.PI / 5, 0.55, 1.2);
    spot.position.set(0, 0.9, this.spec.length / 2);
    spot.target.position.set(0, 0.1, this.spec.length / 2 + 18);
    this.group.add(spot);
    this.group.add(spot.target);
    this.headlightSpot = spot;
  }

  setColor(hex) {
    this.color = hex;
    if (this.bodyMat && !this.isPolice) {
      this.bodyMat.color.set(hex);
    }
  }

  setTransform(x, y, z, yaw) {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }

  updateVisuals(dt, braking, nightFactor, sirenActive = false) {
    const wheelSpin = (this.speed / 0.38) * dt;
    for (const w of this.wheelMeshes) w.rotation.x += wheelSpin;
    for (const p of this.frontWheelPivots) p.rotation.y = this.steerAngle * 0.65;

    const hlInt = 0.4 + nightFactor * 2.4;
    for (const m of this.headlightMats) m.emissiveIntensity = hlInt;
    if (this.headlightSpot) {
      this.headlightSpot.intensity = nightFactor > 0.25 ? nightFactor * 55 : 0;
    }

    const blInt = braking ? 2.4 : 0.25 + nightFactor * 0.55;
    for (const m of this.brakelightMats) m.emissiveIntensity = blInt;

    if (this.isPolice && this.sirenRedMat && this.sirenBlueMat) {
      if (sirenActive) {
        this.sirenPhase += dt * 12;
        const flash = Math.sin(this.sirenPhase) > 0;
        this.sirenRedMat.color.setHex(flash ? 0xff2222 : 0x3b0000);
        this.sirenBlueMat.color.setHex(flash ? 0x00113b : 0x2563eb);
      } else {
        this.sirenRedMat.color.setHex(0x991b1b);
        this.sirenBlueMat.color.setHex(0x1e40af);
      }
    }

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }

  updatePlayerDriving(dt, input, city, sound, nightFactor) {
    const accelInput = (input.keys.KeyW || input.keys.ArrowUp ? 1 : 0) - (input.keys.KeyS || input.keys.ArrowDown ? 1 : 0);
    const steerInput = (input.keys.KeyA || input.keys.ArrowLeft ? 1 : 0) - (input.keys.KeyD || input.keys.ArrowRight ? 1 : 0);
    const handbrake = Boolean(input.keys.Space);
    const wantBoost = Boolean(input.keys.ShiftLeft || input.keys.ShiftRight) && accelInput > 0;

    let { maxSpeed, accel, brake, handling } = this.spec;

    // Nitro boost
    if (wantBoost && this.nitro > 1) {
      this.boosting = true;
      this.nitro = Math.max(0, this.nitro - 28 * dt);
      maxSpeed *= 1.32;
      accel *= 1.65;
    } else {
      this.boosting = false;
      this.nitro = Math.min(100, this.nitro + 6 * dt);
    }

    if (accelInput > 0) {
      this.speed += accel * dt;
    } else if (accelInput < 0) {
      if (this.speed > 1.5) this.speed -= brake * dt;
      else this.speed -= accel * 0.65 * dt;
    } else {
      const drag = 7.5 * dt;
      if (Math.abs(this.speed) <= drag) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag;
    }

    if (handbrake) {
      const hb = 26 * dt;
      if (Math.abs(this.speed) <= hb) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * hb;
    }

    this.speed = Math.max(-maxSpeed * 0.42, Math.min(maxSpeed, this.speed));

    const targetSteer = steerInput * (handbrake ? 0.85 : 0.65);
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, targetSteer, Math.min(1, dt * 10));

    if (Math.abs(this.speed) > 0.25) {
      const dir = this.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(1, Math.abs(this.speed) / 10);
      const driftBoost = handbrake ? 1.45 : 1.0;
      this.yaw += this.steerAngle * handling * speedFactor * driftBoost * dir * dt;
    }

    this.position.x += Math.sin(this.yaw) * this.speed * dt;
    this.position.z += Math.cos(this.yaw) * this.speed * dt;

    const hit = city.resolveCircleCollision(this.position, this.radius);
    if (hit && Math.abs(this.speed) > 4) {
      sound.playCollision(Math.abs(this.speed) / maxSpeed);
      this.speed *= -0.25;
    } else if (hit) {
      this.speed = 0;
    }

    const braking = accelInput < 0 || handbrake;
    const drifting = handbrake && Math.abs(this.speed) > 8 && Math.abs(steerInput) > 0;
    this.updateVisuals(dt, braking, nightFactor, this.isPolice && this.boosting);

    sound.updateEngine(true, Math.abs(this.speed) / this.spec.maxSpeed, accelInput > 0 || this.boosting);
    sound.updateTireScreech?.(drifting);

    return { hit, braking, drifting };
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
