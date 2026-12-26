import * as THREE from 'three';
import { BLOCK_CENTERS, BLOCK_SIZE } from './constants.js';

const SHIRT_COLORS = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0xf8fafc, 0x06b6d4];
const SKIN_COLORS = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524];

export class PedestrianManager {
  constructor(scene) {
    this.scene = scene;
    this.peds = [];
    this.spawn(22);
  }

  spawn(count) {
    const legGeo = new THREE.BoxGeometry(0.18, 0.62, 0.18);
    const armGeo = new THREE.BoxGeometry(0.16, 0.52, 0.16);
    const torsoGeo = new THREE.BoxGeometry(0.48, 0.62, 0.28);
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });

    for (let i = 0; i < count; i++) {
      const bx = i % BLOCK_CENTERS.length;
      const bz = Math.floor(i * 1.7) % BLOCK_CENTERS.length;
      const cx = BLOCK_CENTERS[bx];
      const cz = BLOCK_CENTERS[bz];
      const edge = BLOCK_SIZE / 2 - 1.6;
      const side = i % 4;

      const group = new THREE.Group();
      const shirtMat = new THREE.MeshStandardMaterial({
        color: SHIRT_COLORS[i % SHIRT_COLORS.length],
        roughness: 0.75
      });
      const skinMat = new THREE.MeshStandardMaterial({
        color: SKIN_COLORS[i % SKIN_COLORS.length],
        roughness: 0.75
      });

      const torso = new THREE.Mesh(torsoGeo, shirtMat);
      torso.position.y = 1.1;
      torso.castShadow = true;
      group.add(torso);

      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 1.6;
      head.castShadow = true;
      group.add(head);

      const lLeg = new THREE.Mesh(legGeo, pantsMat);
      lLeg.position.set(-0.13, 0.54, 0);
      const rLeg = new THREE.Mesh(legGeo, pantsMat);
      rLeg.position.set(0.13, 0.54, 0);
      const lArm = new THREE.Mesh(armGeo, shirtMat);
      lArm.position.set(-0.33, 1.08, 0);
      const rArm = new THREE.Mesh(armGeo, shirtMat);
      rArm.position.set(0.33, 1.08, 0);
      group.add(lLeg, rLeg, lArm, rArm);

      // Start on one edge of the block's sidewalk
      let x = cx;
      let z = cz;
      let axis = 'x';
      let dir = 1;
      if (side === 0) { x = cx; z = cz + edge; axis = 'x'; dir = 1; }
      else if (side === 1) { x = cx; z = cz - edge; axis = 'x'; dir = -1; }
      else if (side === 2) { x = cx + edge; z = cz; axis = 'z'; dir = 1; }
      else { x = cx - edge; z = cz; axis = 'z'; dir = -1; }

      group.position.set(x, 0.24, z);
      this.scene.add(group);

      this.peds.push({
        group,
        lLeg,
        rLeg,
        lArm,
        rArm,
        cx,
        cz,
        edge,
        axis,
        dir,
        speed: 1.7 + (i % 4) * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  update(dt, playerPos, playerSpeed) {
    for (const p of this.peds) {
      const g = p.group;
      const distPlayer = Math.hypot(g.position.x - playerPos.x, g.position.z - playerPos.z);

      // Quick sidestep panic animation when a speeding car passes closely
      const moveSpeed = distPlayer < 6.5 && Math.abs(playerSpeed) > 10 ? p.speed * 2.2 : p.speed;

      if (p.axis === 'x') {
        g.position.x += p.dir * moveSpeed * dt;
        g.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (g.position.x > p.cx + p.edge) p.dir = -1;
        if (g.position.x < p.cx - p.edge) p.dir = 1;
      } else {
        g.position.z += p.dir * moveSpeed * dt;
        g.rotation.y = p.dir > 0 ? 0 : Math.PI;
        if (g.position.z > p.cz + p.edge) p.dir = -1;
        if (g.position.z < p.cz - p.edge) p.dir = 1;
      }

      p.phase += dt * moveSpeed * 3.8;
      const swing = Math.sin(p.phase) * 0.55;
      p.lLeg.rotation.x = swing;
      p.rLeg.rotation.x = -swing;
      p.lArm.rotation.x = -swing * 0.7;
      p.rArm.rotation.x = swing * 0.7;
    }
  }
}
