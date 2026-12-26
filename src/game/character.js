import * as THREE from 'three';

export class PlayerCharacter {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.position = new THREE.Vector3(0, 0, 12);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.onGround = true;
    this.radius = 0.55;
    this.walkPhase = 0;
    this.stepTimer = 0;
    this.visible = true;

    this.materials = {};
    this.buildMesh();
    this.group.position.copy(this.position);
    scene.add(this.group);
  }

  buildMesh() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.6, metalness: 0.1 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.85 });

    this.materials = { skinMat, jacketMat, shirtMat, pantsMat, shoeMat, hairMat };

    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.34), jacketMat);
    this.torso.position.y = 1.24;
    this.torso.castShadow = true;
    this.group.add(this.torso);

    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.36), shirtMat);
    shirt.position.y = 1.24;
    this.group.add(shirt);

    this.head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    this.head.position.y = 1.84;
    this.head.castShadow = true;
    this.group.add(this.head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.18, 0.43), hairMat);
    hair.position.set(0, 2.02, -0.02);
    hair.castShadow = true;
    this.group.add(hair);

    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.09, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.8, roughness: 0.15 })
    );
    shades.position.set(0, 1.87, 0.2);
    this.group.add(shades);

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.42, 1.54, 0);
    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), jacketMat);
    lArm.position.y = -0.28;
    lArm.castShadow = true;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinMat);
    lHand.position.y = -0.62;
    this.leftArmPivot.add(lArm, lHand);
    this.group.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.42, 1.54, 0);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), jacketMat);
    rArm.position.y = -0.28;
    rArm.castShadow = true;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinMat);
    rHand.position.y = -0.62;
    this.rightArmPivot.add(rArm, rHand);
    this.group.add(this.rightArmPivot);

    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.17, 0.88, 0);
    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), pantsMat);
    lLeg.position.y = -0.36;
    lLeg.castShadow = true;
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.34), shoeMat);
    lShoe.position.set(0, -0.78, 0.05);
    lShoe.castShadow = true;
    this.leftLegPivot.add(lLeg, lShoe);
    this.group.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.17, 0.88, 0);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), pantsMat);
    rLeg.position.y = -0.36;
    rLeg.castShadow = true;
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.34), shoeMat);
    rShoe.position.set(0, -0.78, 0.05);
    rShoe.castShadow = true;
    this.rightLegPivot.add(rLeg, rShoe);
    this.group.add(this.rightLegPivot);
  }

  applyOutfit(outfit) {
    if (!outfit) return;
    this.materials.jacketMat.color.set(outfit.jacket);
    this.materials.shirtMat.color.set(outfit.shirt);
    this.materials.pantsMat.color.set(outfit.pants);
    this.materials.shoeMat.color.set(outfit.shoe);
    this.materials.hairMat.color.set(outfit.hair);
    this.materials.skinMat.color.set(outfit.skin);
  }

  setVisible(v) {
    this.visible = v;
    this.group.visible = v;
  }

  update(dt, input, cameraYaw, city, sound) {
    if (!this.visible) return;

    let fwd = 0;
    let strafe = 0;
    if (input.keys.KeyW || input.keys.ArrowUp) fwd += 1;
    if (input.keys.KeyS || input.keys.ArrowDown) fwd -= 1;
    if (input.keys.KeyA || input.keys.ArrowLeft) strafe -= 1;
    if (input.keys.KeyD || input.keys.ArrowRight) strafe += 1;

    const moving = fwd !== 0 || strafe !== 0;
    const running = moving && (input.keys.ShiftLeft || input.keys.ShiftRight);
    const targetSpeed = running ? 11.8 : 6.4;

    if (moving) {
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;

      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const worldX = -sin * fwd + cos * strafe;
      const worldZ = -cos * fwd - sin * strafe;

      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, worldX * targetSpeed, Math.min(1, dt * 12));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, worldZ * targetSpeed, Math.min(1, dt * 12));

      const targetYaw = Math.atan2(worldX, worldZ);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 12);
    } else {
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, Math.min(1, dt * 10));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, 0, Math.min(1, dt * 10));
    }

    if (input.keys.Space && this.onGround) {
      this.velocity.y = 9.4;
      this.onGround = false;
      sound.playJump();
    }

    this.velocity.y -= 24 * dt;

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.position.y += this.velocity.y * dt;

    if (this.position.y <= 0.1) {
      this.position.y = 0.1;
      this.velocity.y = 0;
      this.onGround = true;
    }

    city.resolveCircleCollision(this.position, this.radius);

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (!this.onGround) {
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0.35, dt * 10);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -0.35, dt * 10);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.7, dt * 10);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.7, dt * 10);
    } else if (speed > 0.4) {
      const freq = running ? 13 : 8.5;
      this.walkPhase += dt * freq;
      const amp = running ? 0.85 : 0.52;
      this.leftLegPivot.rotation.x = Math.sin(this.walkPhase) * amp;
      this.rightLegPivot.rotation.x = -Math.sin(this.walkPhase) * amp;
      this.leftArmPivot.rotation.x = -Math.sin(this.walkPhase) * amp * 0.8;
      this.rightArmPivot.rotation.x = Math.sin(this.walkPhase) * amp * 0.8;
      this.torso.position.y = 1.24 + Math.abs(Math.cos(this.walkPhase)) * 0.05;
      this.head.position.y = 1.84 + Math.abs(Math.cos(this.walkPhase)) * 0.05;

      this.stepTimer += dt;
      const stepInterval = running ? 0.28 : 0.42;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        sound.playFootstep(running);
      }
    } else {
      this.walkPhase += dt * 2.2;
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, dt * 10);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, dt * 10);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, Math.sin(this.walkPhase) * 0.04, dt * 8);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -Math.sin(this.walkPhase) * 0.04, dt * 8);
      this.torso.position.y = 1.24;
      this.head.position.y = 1.84;
    }

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }
}
