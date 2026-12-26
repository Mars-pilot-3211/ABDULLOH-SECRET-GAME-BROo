import * as THREE from 'three';
import {
  ROAD_CENTERS,
  HALF_CITY,
  LANE_OFFSET,
  CAR_CATALOG,
  TRAFFIC_COLORS
} from './constants.js';
import { Vehicle } from './vehicle.js';

const POLICE_SPEC = {
  id: 'police',
  name: 'Interceptor PD',
  maxSpeed: 38,
  accel: 24,
  brake: 34,
  handling: 2.3,
  length: 4.65,
  width: 2.0,
  height: 1.48,
  bodyStyle: 'sedan'
};

export class TrafficManager {
  constructor(scene, city) {
    this.scene = scene;
    this.city = city;
    this.cars = [];       // AI civilian traffic
    this.policeCars = []; // AI police cruisers

    this.wantedLevel = 0; // 0..5
    this.wantedTimer = 0; // cooldown timer when out of sight
    this.heatPoints = 0;
    this.bustedTimer = 0;

    this.spawnTraffic(16);
    this.spawnPolice(4);
  }

  spawnTraffic(count) {
    const specs = [CAR_CATALOG[0], CAR_CATALOG[1], CAR_CATALOG[2]];
    for (let i = 0; i < count; i++) {
      const spec = specs[i % specs.length];
      const color = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
      const vehicle = new Vehicle(this.scene, spec, color, false);

      const horizontal = i % 2 === 0;
      const dir = i % 4 < 2 ? 1 : -1;
      const roadIdx = (i * 2) % ROAD_CENTERS.length;
      const roadCoord = ROAD_CENTERS[roadIdx];
      const startAlong = -HALF_CITY + 30 + ((i * 47) % (HALF_CITY * 2 - 60));

      let x, z, yaw;
      if (horizontal) {
        // Travelling +X => lane is +LANE_OFFSET in Z; -X => -LANE_OFFSET in Z
        z = roadCoord + (dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
        x = startAlong;
        yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        // Travelling +Z => lane is -LANE_OFFSET in X; -Z => +LANE_OFFSET in X
        x = roadCoord + (dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
        z = startAlong;
        yaw = dir > 0 ? 0 : Math.PI;
      }

      vehicle.setTransform(x, 0, z, yaw);
      vehicle.speed = 11 + (i % 5) * 1.4;

      this.cars.push({
        vehicle,
        horizontal,
        dir,
        roadIdx,
        cruiseSpeed: 10 + (i % 5) * 1.6,
        stopCooldown: 0
      });
    }
  }

  spawnPolice(count) {
    for (let i = 0; i < count; i++) {
      const vehicle = new Vehicle(this.scene, POLICE_SPEC, '#111827', true);
      const horizontal = i % 2 === 0;
      const dir = i < 2 ? 1 : -1;
      const roadIdx = (i + 1) % (ROAD_CENTERS.length - 1);
      const roadCoord = ROAD_CENTERS[roadIdx];
      const startAlong = -110 + i * 70;

      let x, z, yaw;
      if (horizontal) {
        z = roadCoord + (dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
        x = startAlong;
        yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        x = roadCoord + (dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
        z = startAlong;
        yaw = dir > 0 ? 0 : Math.PI;
      }

      vehicle.setTransform(x, 0, z, yaw);
      this.policeCars.push({
        vehicle,
        horizontal,
        dir,
        roadIdx,
        cruiseSpeed: 12.5,
        chaseSpeed: 23 + i * 1.5
      });
    }
  }

  addHeat(amount) {
    this.heatPoints = Math.min(100, this.heatPoints + amount);
    const newStars = Math.min(5, Math.ceil(this.heatPoints / 18));
    if (newStars > this.wantedLevel) {
      this.wantedLevel = newStars;
    }
    this.wantedTimer = 11; // seconds to lose police if far away
  }

  clearWanted() {
    this.wantedLevel = 0;
    this.heatPoints = 0;
    this.wantedTimer = 0;
    this.bustedTimer = 0;
  }

  update(dt, playerPos, playerSpeed, playerVehicle, nightFactor, sound, onPlayerHit, onBusted, onEscaped) {
    // Update civilian traffic
    for (const ai of this.cars) {
      const v = ai.vehicle;
      let targetSpeed = ai.cruiseSpeed;
      let braking = false;

      // Check traffic light ahead
      const aheadX = v.position.x + Math.sin(v.yaw) * 11;
      const aheadZ = v.position.z + Math.cos(v.yaw) * 11;
      const axis = ai.horizontal ? 'ew' : 'ns';
      const sig = this.city.getSignalAt(aheadX, aheadZ, axis);
      if (sig === 'red') {
        targetSpeed = 0;
        braking = true;
      }

      // Check obstacle (other car or player) directly ahead
      if (targetSpeed > 0) {
        const fx = Math.sin(v.yaw);
        const fz = Math.cos(v.yaw);
        const dpX = playerPos.x - v.position.x;
        const dpZ = playerPos.z - v.position.z;
        const pDist = Math.hypot(dpX, dpZ);
        if (pDist < 9.5 && (dpX * fx + dpZ * fz) / Math.max(0.1, pDist) > 0.72) {
          targetSpeed = 0;
          braking = true;
        }
        for (const other of this.cars) {
          if (other === ai) continue;
          const ox = other.vehicle.position.x - v.position.x;
          const oz = other.vehicle.position.z - v.position.z;
          const oDist = Math.hypot(ox, oz);
          if (oDist < 10 && (ox * fx + oz * fz) / Math.max(0.1, oDist) > 0.8) {
            targetSpeed = 0;
            braking = true;
            break;
          }
        }
      }

      v.speed = THREE.MathUtils.lerp(v.speed, targetSpeed, Math.min(1, dt * (braking ? 5.5 : 2.5)));
      v.position.x += Math.sin(v.yaw) * v.speed * dt;
      v.position.z += Math.cos(v.yaw) * v.speed * dt;

      // Wrap smoothly around city boundary
      const edge = HALF_CITY + 4;
      if (ai.horizontal) {
        if (v.position.x > edge && ai.dir > 0) v.position.x = -edge;
        if (v.position.x < -edge && ai.dir < 0) v.position.x = edge;
      } else {
        if (v.position.z > edge && ai.dir > 0) v.position.z = -edge;
        if (v.position.z < -edge && ai.dir < 0) v.position.z = edge;
      }

      v.updateVisuals(dt, braking, nightFactor, false);

      // Collision with player vehicle or character
      const hitDist = playerVehicle ? playerVehicle.radius + v.radius : 2.4;
      const dx = playerPos.x - v.position.x;
      const dz = playerPos.z - v.position.z;
      const d = Math.hypot(dx, dz);
      if (d < hitDist && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        const overlap = hitDist - d;
        if (playerVehicle) {
          playerVehicle.position.x += nx * overlap * 0.7;
          playerVehicle.position.z += nz * overlap * 0.7;
          if (Math.abs(playerVehicle.speed) > 6) {
            sound.playCollision(Math.abs(playerVehicle.speed) / 40);
            this.addHeat(14);
            onPlayerHit?.();
          }
          playerVehicle.speed *= 0.45;
        } else {
          playerPos.x += nx * overlap;
          playerPos.z += nz * overlap;
        }
        v.speed = 0;
      }
    }

    // Update police cars
    let minPoliceDist = 999;
    const chasing = this.wantedLevel > 0;

    for (const p of this.policeCars) {
      const v = p.vehicle;
      const dx = playerPos.x - v.position.x;
      const dz = playerPos.z - v.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minPoliceDist) minPoliceDist = dist;

      // Speeding right next to a cop raises wanted level
      if (!chasing && dist < 24 && Math.abs(playerSpeed) > 28) {
        this.addHeat(12);
      }

      if (chasing) {
        // Steer directly towards player while avoiding buildings
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
        v.steerAngle = Math.max(-0.6, Math.min(0.6, diff * 0.7));

        const targetSpd = Math.min(p.chaseSpeed + this.wantedLevel * 2.5, 34);
        v.speed = THREE.MathUtils.lerp(v.speed, targetSpd, Math.min(1, dt * 3));
        v.position.x += Math.sin(v.yaw) * v.speed * dt;
        v.position.z += Math.cos(v.yaw) * v.speed * dt;

        const hitWall = this.city.resolveCircleCollision(v.position, v.radius);
        if (hitWall) {
          v.yaw += 1.4 * dt;
          v.speed *= 0.65;
        }

        // Collision with player
        const hitDist = playerVehicle ? playerVehicle.radius + v.radius : 2.5;
        if (dist < hitDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          if (playerVehicle) {
            playerVehicle.position.x += nx * (hitDist - dist) * 0.6;
            playerVehicle.position.z += nz * (hitDist - dist) * 0.6;
            playerVehicle.speed *= 0.55;
            sound.playCollision(0.7);
          }
          v.speed *= 0.35;
        }
      } else {
        // Calm lane patrol
        const aheadX = v.position.x + Math.sin(v.yaw) * 11;
        const aheadZ = v.position.z + Math.cos(v.yaw) * 11;
        const axis = p.horizontal ? 'ew' : 'ns';
        const sig = this.city.getSignalAt(aheadX, aheadZ, axis);
        const targetSpd = sig === 'red' ? 0 : p.cruiseSpeed;
        v.speed = THREE.MathUtils.lerp(v.speed, targetSpd, Math.min(1, dt * 3.5));
        v.position.x += Math.sin(v.yaw) * v.speed * dt;
        v.position.z += Math.cos(v.yaw) * v.speed * dt;

        const edge = HALF_CITY + 4;
        if (p.horizontal) {
          if (v.position.x > edge && p.dir > 0) v.position.x = -edge;
          if (v.position.x < -edge && p.dir < 0) v.position.x = edge;
        } else {
          if (v.position.z > edge && p.dir > 0) v.position.z = -edge;
          if (v.position.z < -edge && p.dir < 0) v.position.z = edge;
        }
      }

      v.updateVisuals(dt, v.speed < 1.5, nightFactor, chasing);
    }

    // Siren volume based on proximity to closest cop
    const sirenProx = chasing ? Math.max(0, 1 - minPoliceDist / 95) : 0;
    sound.updateSiren(chasing, sirenProx, dt);

    // Wanted cooldown / busted logic
    if (chasing) {
      if (minPoliceDist > 52) {
        this.wantedTimer -= dt;
        if (this.wantedTimer <= 0) {
          this.clearWanted();
          onEscaped?.();
        }
      } else {
        this.wantedTimer = 10;
      }

      if (minPoliceDist < 7.2 && Math.abs(playerSpeed) < 3.5) {
        this.bustedTimer += dt;
        if (this.bustedTimer > 2.2) {
          this.clearWanted();
          onBusted?.();
        }
      } else {
        this.bustedTimer = Math.max(0, this.bustedTimer - dt * 1.5);
      }
    }
  }
}
