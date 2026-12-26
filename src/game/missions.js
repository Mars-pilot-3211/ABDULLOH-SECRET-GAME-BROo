import * as THREE from 'three';
import { getRoadCenter } from './constants.js';

const MISSION_TEMPLATES = [
  {
    id: 'delivery_1',
    title: 'Express Courier',
    desc: 'Deliver the package to the Downtown Plaza checkpoint.',
    reward: 650,
    timeLimit: 55,
    x: getRoadCenter(4),
    z: getRoadCenter(2)
  },
  {
    id: 'taxi_1',
    title: 'VIP Ride',
    desc: 'Pick up the VIP near North Park avenue.',
    reward: 850,
    timeLimit: 60,
    x: getRoadCenter(1),
    z: getRoadCenter(1)
  },
  {
    id: 'race_1',
    title: 'Midnight Sprint',
    desc: 'Reach the East Side checkpoint before time runs out!',
    reward: 1100,
    timeLimit: 45,
    x: getRoadCenter(5),
    z: getRoadCenter(5)
  },
  {
    id: 'package_2',
    title: 'Tech Drop',
    desc: 'Collect the priority crate on West Boulevard.',
    reward: 750,
    timeLimit: 55,
    x: getRoadCenter(1),
    z: getRoadCenter(5)
  },
  {
    id: 'vip_2',
    title: 'City Tour Drop-off',
    desc: 'Drive to the South Central intersection.',
    reward: 950,
    timeLimit: 55,
    x: getRoadCenter(3),
    z: getRoadCenter(5)
  },
  {
    id: 'high_stakes',
    title: 'High-Stakes Run',
    desc: 'Make it to the far Northeast highway gate!',
    reward: 1500,
    timeLimit: 50,
    x: getRoadCenter(5),
    z: getRoadCenter(1)
  }
];

export class MissionManager {
  constructor(scene) {
    this.scene = scene;
    this.missionIndex = 0;
    this.activeMission = null;
    this.timeRemaining = 0;
    this.completedCount = 0;

    // 3D glowing mission beacon
    this.beaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(4.0, 5.2, 32);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.25;
    this.beaconGroup.add(this.ring);

    const beamGeo = new THREE.CylinderGeometry(3.8, 3.8, 38, 24, 1, true);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beam = new THREE.Mesh(beamGeo, this.beamMat);
    this.beam.position.y = 19;
    this.beaconGroup.add(this.beam);

    // Floating diamond marker
    this.diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.diamond.position.y = 4.6;
    this.beaconGroup.add(this.diamond);

    scene.add(this.beaconGroup);
    this.startNextMission();
  }

  startNextMission() {
    const t = MISSION_TEMPLATES[this.missionIndex % MISSION_TEMPLATES.length];
    this.missionIndex++;
    this.activeMission = { ...t };
    this.timeRemaining = t.timeLimit;
    this.beaconGroup.position.set(t.x, 0, t.z);
    this.beaconGroup.visible = true;
  }

  update(dt, time, playerPos, onComplete, onFail) {
    if (!this.activeMission) return;

    // Animate beacon
    const pulse = 1 + Math.sin(time * 4.5) * 0.12;
    this.ring.scale.set(pulse, pulse, 1);
    this.diamond.rotation.y += dt * 2.4;
    this.diamond.position.y = 4.6 + Math.sin(time * 3.2) * 0.55;

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      const failed = this.activeMission;
      this.startNextMission();
      onFail?.(failed);
      return;
    }

    const dist = Math.hypot(playerPos.x - this.activeMission.x, playerPos.z - this.activeMission.z);
    if (dist < 6.0) {
      const done = this.activeMission;
      this.completedCount++;
      this.startNextMission();
      onComplete?.(done);
    }
  }
}
