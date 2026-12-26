import * as THREE from 'three';
import { getRoadCenter, CAR_CATALOG } from './constants.js';
import { Vehicle } from './vehicle.js';

export const MISSION_CATALOG = [
  {
    id: 'delivery_1',
    type: 'Delivery',
    title: 'Express Courier',
    desc: 'Deliver the priority package to the Downtown Plaza checkpoint.',
    reward: 650,
    xp: 90,
    timeLimit: 55,
    checkpoints: [
      { x: getRoadCenter(4), z: getRoadCenter(2) }
    ]
  },
  {
    id: 'taxi_1',
    type: 'Taxi',
    title: 'VIP Airport Ride',
    desc: 'Pick up the VIP near North Park and drop them at South Central.',
    reward: 900,
    xp: 120,
    timeLimit: 75,
    checkpoints: [
      { x: getRoadCenter(1), z: getRoadCenter(1) },
      { x: getRoadCenter(3), z: getRoadCenter(5) }
    ]
  },
  {
    id: 'race_1',
    type: 'Race',
    title: 'City Circuit Race',
    desc: 'Beat 2 AI racing rivals across 4 checkpoints!',
    reward: 1600,
    xp: 220,
    timeLimit: 95,
    hasOpponents: true,
    checkpoints: [
      { x: getRoadCenter(5), z: getRoadCenter(3) },
      { x: getRoadCenter(5), z: getRoadCenter(1) },
      { x: getRoadCenter(1), z: getRoadCenter(1) },
      { x: getRoadCenter(1), z: getRoadCenter(4) }
    ]
  },
  {
    id: 'time_1',
    type: 'Time Trial',
    title: 'Neon Speed Sprint',
    desc: 'Hit all 3 checkpoints before the clock hits zero!',
    reward: 1250,
    xp: 160,
    timeLimit: 60,
    checkpoints: [
      { x: getRoadCenter(4), z: getRoadCenter(5) },
      { x: getRoadCenter(5), z: getRoadCenter(2) },
      { x: getRoadCenter(2), z: getRoadCenter(1) }
    ]
  },
  {
    id: 'police_chase',
    type: 'Chase',
    title: 'Getaway Run',
    desc: 'Outrun the police ambush and escape to the safe zone!',
    reward: 1400,
    xp: 190,
    timeLimit: 70,
    triggerWanted: 2,
    checkpoints: [
      { x: getRoadCenter(0) + 4, z: getRoadCenter(5) - 4 }
    ]
  },
  {
    id: 'taxi_2',
    type: 'Taxi',
    title: 'Executive Express',
    desc: 'Shuttle the executive from West Blvd to Northeast Gate.',
    reward: 1050,
    xp: 135,
    timeLimit: 70,
    checkpoints: [
      { x: getRoadCenter(1), z: getRoadCenter(5) },
      { x: getRoadCenter(5), z: getRoadCenter(1) }
    ]
  }
];

export class MissionManager {
  constructor(scene) {
    this.scene = scene;
    this.missionIndex = 0;
    this.activeMission = null;
    this.checkpointIndex = 0;
    this.timeRemaining = 0;
    this.opponents = []; // { vehicle, cpIdx, speed }

    // 3D glowing beacon
    this.beaconGroup = new THREE.Group();
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(4.0, 5.2, 32), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.25;
    this.beaconGroup.add(this.ring);

    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 38, 24, 1, true), this.beamMat);
    this.beam.position.y = 19;
    this.beaconGroup.add(this.beam);

    this.diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.diamond.position.y = 4.6;
    this.beaconGroup.add(this.diamond);

    scene.add(this.beaconGroup);
    this.startMissionById(MISSION_CATALOG[0].id);
  }

  getCurrentTarget() {
    if (!this.activeMission) return null;
    const cp = this.activeMission.checkpoints[this.checkpointIndex] || this.activeMission.checkpoints[0];
    return {
      ...this.activeMission,
      x: cp.x,
      z: cp.z,
      cpLabel: this.activeMission.checkpoints.length > 1
        ? `${this.checkpointIndex + 1}/${this.activeMission.checkpoints.length}`
        : ''
    };
  }

  clearOpponents() {
    for (const o of this.opponents) o.vehicle.dispose();
    this.opponents = [];
  }

  startNextMission() {
    const t = MISSION_CATALOG[this.missionIndex % MISSION_CATALOG.length];
    this.missionIndex++;
    this.startMissionById(t.id);
  }

  startMissionById(id, playerPos = null, onTriggerWanted = null) {
    this.clearOpponents();
    const t = MISSION_CATALOG.find((m) => m.id === id) || MISSION_CATALOG[0];
    this.activeMission = { ...t };
    this.checkpointIndex = 0;
    this.timeRemaining = t.timeLimit;

    const cp = t.checkpoints[0];
    this.beaconGroup.position.set(cp.x, 0, cp.z);
    this.beaconGroup.visible = true;

    const color = t.type === 'Race' ? 0xf97316 : t.type === 'Chase' ? 0xef4444 : t.type === 'Taxi' ? 0x38bdf8 : 0xfacc15;
    this.ringMat.color.setHex(color);
    this.beamMat.color.setHex(color);
    this.diamond.material.color.setHex(color);

    if (t.triggerWanted && onTriggerWanted) {
      onTriggerWanted(t.triggerWanted);
    }

    if (t.hasOpponents) {
      const startX = playerPos ? playerPos.x : getRoadCenter(3);
      const startZ = playerPos ? playerPos.z : getRoadCenter(3);
      const specA = CAR_CATALOG.find((c) => c.id === 'coupe') || CAR_CATALOG[0];
      const specB = CAR_CATALOG.find((c) => c.id === 'drift') || CAR_CATALOG[0];

      [
        { spec: specA, color: '#f97316', ox: 3.4, oz: 0, speed: 24.5 },
        { spec: specB, color: '#ec4899', ox: -3.4, oz: 0, speed: 22.8 }
      ].forEach((r) => {
        const v = new Vehicle(this.scene, r.spec, r.color, false);
        v.setTransform(startX + r.ox, 0, startZ + r.oz, 0);
        this.opponents.push({ vehicle: v, cpIdx: 0, cruiseSpeed: r.speed });
      });
    }
  }

  update(dt, time, playerPos, city, nightFactor, onCheckpoint, onComplete, onFail) {
    if (!this.activeMission) return;

    const cp = this.activeMission.checkpoints[this.checkpointIndex];
    const pulse = 1 + Math.sin(time * 4.5) * 0.12;
    this.ring.scale.set(pulse, pulse, 1);
    this.diamond.rotation.y += dt * 2.4;
    this.diamond.position.y = 4.6 + Math.sin(time * 3.2) * 0.55;

    // Update AI racing opponents
    for (const o of this.opponents) {
      const target = this.activeMission.checkpoints[Math.min(o.cpIdx, this.activeMission.checkpoints.length - 1)];
      const dx = target.x - o.vehicle.position.x;
      const dz = target.z - o.vehicle.position.z;
      const dist = Math.hypot(dx, dz);

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - o.vehicle.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      o.vehicle.yaw += Math.max(-3.0 * dt, Math.min(3.0 * dt, diff));
      o.vehicle.steerAngle = Math.max(-0.5, Math.min(0.5, diff * 0.6));
      o.vehicle.speed = THREE.MathUtils.lerp(o.vehicle.speed, o.cruiseSpeed, Math.min(1, dt * 3));
      o.vehicle.position.x += Math.sin(o.vehicle.yaw) * o.vehicle.speed * dt;
      o.vehicle.position.z += Math.cos(o.vehicle.yaw) * o.vehicle.speed * dt;
      city.resolveCircleCollision(o.vehicle.position, o.vehicle.radius);
      o.vehicle.updateVisuals(dt, false, nightFactor, false);

      if (dist < 8 && o.cpIdx < this.activeMission.checkpoints.length - 1) {
        o.cpIdx++;
      }
    }

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      const failed = this.activeMission;
      this.startNextMission();
      onFail?.(failed);
      return;
    }

    const dist = Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z);
    if (dist < 6.4) {
      if (this.checkpointIndex < this.activeMission.checkpoints.length - 1) {
        this.checkpointIndex++;
        const nextCp = this.activeMission.checkpoints[this.checkpointIndex];
        this.beaconGroup.position.set(nextCp.x, 0, nextCp.z);
        onCheckpoint?.(this.checkpointIndex, this.activeMission.checkpoints.length);
      } else {
        const done = this.activeMission;
        this.startNextMission();
        onComplete?.(done);
      }
    }
  }
}
