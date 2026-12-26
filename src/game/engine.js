import * as THREE from 'three';
import {
  CAR_CATALOG,
  GARAGE_POS,
  STARTING_MONEY,
  getRoadCenter
} from './constants.js';
import { SoundManager } from './audio.js';
import { DayNightSky } from './sky.js';
import { CityBuilder } from './city.js';
import { PlayerCharacter } from './character.js';
import { Vehicle } from './vehicle.js';
import { TrafficManager } from './traffic.js';
import { MissionManager } from './missions.js';
import { Minimap } from './minimap.js';

export class GameEngine {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    // Game state
    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'garage'
    this.money = STARTING_MONEY;
    this.ownedCars = new Set(CAR_CATALOG.filter((c) => c.unlocked).map((c) => c.id));
    this.selectedCarId = 'sedan';
    this.selectedColor = CAR_CATALOG[0].defaultColor;
    this.inVehicle = false;

    // Camera state
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.mouseSensitivity = 0.0028;
    this.menuAngle = 0;
    this.dragging = false;

    // Input state
    this.input = {
      keys: {}
    };

    // Graphics setting
    this.quality = 'high';

    // Three.js renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 950);

    // Core subsystems
    this.sound = new SoundManager();
    this.sky = new DayNightSky(this.scene);
    this.city = new CityBuilder(this.scene);
    this.player = new PlayerCharacter(this.scene);
    this.traffic = new TrafficManager(this.scene, this.city);
    this.missions = new MissionManager(this.scene);
    this.minimap = new Minimap(ui.minimapCanvas);

    // Spawn player car on main road right next to the player
    this.playerCar = null;
    this.spawnPlayerCar(this.selectedCarId, this.selectedColor, getRoadCenter(3), getRoadCenter(3) + 12, Math.PI / 2);
    this.player.position.set(getRoadCenter(3) - 4.2, 0.1, getRoadCenter(3) + 12);
    this.player.yaw = Math.PI / 2;
    this.player.group.position.copy(this.player.position);

    // Timing
    this.lastTime = performance.now();
    this.elapsed = 0;
    this.hudTick = 0;

    this.bindEvents();
    this.updateHUD();
    this.animate(this.lastTime);
  }

  spawnPlayerCar(carId, color, x, z, yaw) {
    const spec = CAR_CATALOG.find((c) => c.id === carId) || CAR_CATALOG[0];
    if (this.playerCar) {
      this.playerCar.dispose();
    }
    this.playerCar = new Vehicle(this.scene, spec, color, false);
    this.playerCar.attachHeadlightBeam();
    this.playerCar.setTransform(x, 0, z, yaw);
    this.selectedCarId = spec.id;
    this.selectedColor = color;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.onResize());

    window.addEventListener('keydown', (e) => {
      this.input.keys[e.code] = true;

      if (e.code === 'Escape') {
        if (this.mode === 'playing') {
          this.pause();
        } else if (this.mode === 'paused') {
          this.resume();
        } else if (this.mode === 'garage') {
          this.closeGarage();
        }
        return;
      }

      if (this.mode !== 'playing') return;

      if (e.code === 'KeyE') {
        this.toggleVehicle();
      } else if (e.code === 'KeyG') {
        this.openGarage();
      } else if (e.code === 'KeyH' && this.inVehicle) {
        this.sound.playHorn();
      } else if (e.code === 'KeyM') {
        this.ui.onToggleMusic?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.input.keys[e.code] = false;
    });

    // Mouse look: works with both Pointer Lock and drag-to-look
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'playing') return;
      this.dragging = true;
      if (e.button === 0 && document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        try {
          this.canvas.requestPointerLock();
        } catch {
          // Ignore pointer lock rejection
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.mode !== 'playing') return;
      const locked = document.pointerLockElement === this.canvas;
      if (!locked && !this.dragging) return;
      this.cameraYaw -= e.movementX * this.mouseSensitivity;
      this.cameraPitch = Math.max(-0.08, Math.min(0.75, this.cameraPitch + e.movementY * this.mouseSensitivity * 0.75));
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  setQuality(q) {
    this.quality = q;
    if (q === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
    }
  }

  startGame() {
    this.sound.init();
    this.sound.resume();
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
    this.showToast('Welcome to CITY LIFE! Reach the yellow beacon for missions.', '#38bdf8');
  }

  pause() {
    this.mode = 'paused';
    this.sound.updateEngine(false, 0, false);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    this.ui.showScreen('pause');
  }

  resume() {
    this.sound.resume();
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
  }

  goToMainMenu() {
    this.mode = 'menu';
    this.sound.updateEngine(false, 0, false);
    this.sound.updateSiren(false, 0, 0.016);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    this.ui.showScreen('menu');
  }

  openGarage() {
    this.sound.playClick();
    this.mode = 'garage';
    this.sound.updateEngine(false, 0, false);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    this.ui.renderGarage(this);
    this.ui.showScreen('garage');
  }

  closeGarage() {
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
  }

  selectOrBuyCar(carId, color) {
    const spec = CAR_CATALOG.find((c) => c.id === carId);
    if (!spec) return false;

    if (!this.ownedCars.has(carId)) {
      if (this.money < spec.price) {
        this.showToast(`Not enough money! Need $${spec.price.toLocaleString()}.`, '#ef4444');
        return false;
      }
      this.money -= spec.price;
      this.ownedCars.add(carId);
      this.sound.playCash();
      this.showToast(`Purchased ${spec.name}!`, '#10b981');
    } else {
      this.sound.playClick();
    }

    const chosenColor = color || spec.defaultColor;
    // Place car cleanly outside the garage bay or at player's current car spot
    const spawnX = GARAGE_POS.x;
    const spawnZ = GARAGE_POS.z + 6;
    this.spawnPlayerCar(carId, chosenColor, spawnX, spawnZ, 0);
    this.player.position.set(spawnX - 3.6, 0.1, spawnZ);
    this.player.yaw = 0;
    this.inVehicle = true;
    this.player.setVisible(false);
    this.cameraYaw = Math.PI;
    this.updateHUD();
    return true;
  }

  recolorCurrentCar(hex) {
    this.selectedColor = hex;
    if (this.playerCar) {
      this.playerCar.setColor(hex);
    }
    this.sound.playClick();
  }

  resetToGarage() {
    this.sound.playClick();
    this.inVehicle = false;
    this.player.setVisible(true);
    this.player.position.set(GARAGE_POS.x, 0.1, GARAGE_POS.z + 5);
    this.player.velocity.set(0, 0, 0);
    this.playerCar.setTransform(GARAGE_POS.x + 6, 0, GARAGE_POS.z + 5, 0);
    this.playerCar.speed = 0;
    this.traffic.clearWanted();
    this.resume();
  }

  toggleVehicle() {
    if (this.inVehicle) {
      // Exit car
      this.inVehicle = false;
      const sideX = -Math.cos(this.playerCar.yaw) * 2.4;
      const sideZ = Math.sin(this.playerCar.yaw) * 2.4;
      this.player.position.set(
        this.playerCar.position.x + sideX,
        0.1,
        this.playerCar.position.z + sideZ
      );
      this.player.yaw = this.playerCar.yaw;
      this.player.velocity.set(0, 0, 0);
      this.player.setVisible(true);
      this.sound.playCarDoor();
      this.sound.updateEngine(false, 0, false);
    } else {
      // Try entering player's car if nearby
      const dist = Math.hypot(
        this.player.position.x - this.playerCar.position.x,
        this.player.position.z - this.playerCar.position.z
      );
      if (dist < 4.8) {
        this.inVehicle = true;
        this.player.setVisible(false);
        this.cameraYaw = this.playerCar.yaw + Math.PI;
        this.sound.playCarDoor();
      } else {
        this.showToast('Move closer to your car to enter (or press G for Garage).', '#94a3b8');
      }
    }
  }

  showToast(message, accent = '#38bdf8') {
    this.ui.showToast(message, accent);
  }

  getActivePosition() {
    return this.inVehicle ? this.playerCar.position : this.player.position;
  }

  getActiveYaw() {
    return this.inVehicle ? this.playerCar.yaw : this.player.yaw;
  }

  updateCamera(dt) {
    if (this.mode === 'menu') {
      // Smooth aerial flyover camera around downtown
      this.menuAngle += dt * 0.14;
      const r = 115;
      this.camera.position.set(
        Math.cos(this.menuAngle) * r,
        52 + Math.sin(this.menuAngle * 1.4) * 10,
        Math.sin(this.menuAngle) * r
      );
      this.camera.lookAt(0, 10, 0);
      return;
    }

    const focus = this.getActivePosition();
    const isDriving = this.inVehicle;

    // Gentle auto-follow behind vehicle when driving and not dragging mouse
    if (isDriving && Math.abs(this.playerCar.speed) > 1.5 && !this.dragging && document.pointerLockElement !== this.canvas) {
      const targetYaw = this.playerCar.yaw + Math.PI;
      let diff = targetYaw - this.cameraYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.cameraYaw += diff * Math.min(1, dt * 3.8);
    }

    const dist = isDriving ? 10.2 : 6.4;
    const height = isDriving ? 3.8 : 2.9;

    const camX = focus.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * dist;
    const camY = Math.max(1.2, focus.y + height + Math.sin(this.cameraPitch) * dist * 0.75);
    const camZ = focus.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * dist;

    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 11));
    this.camera.lookAt(focus.x, focus.y + (isDriving ? 1.3 : 1.7), focus.z);
  }

  updateHUD() {
    const pos = this.getActivePosition();
    const speedKmh = this.inVehicle ? Math.round(Math.abs(this.playerCar.speed) * 3.6) : 0;

    // Contextual prompt
    let prompt = '';
    if (this.mode === 'playing') {
      const distGarage = Math.hypot(pos.x - GARAGE_POS.x, pos.z - GARAGE_POS.z);
      const distCar = Math.hypot(pos.x - this.playerCar.position.x, pos.z - this.playerCar.position.z);
      if (distGarage < 6.8) {
        prompt = 'Press <kbd>G</kbd> to open City Garage';
      } else if (!this.inVehicle && distCar < 4.8) {
        prompt = `Press <kbd>E</kbd> to enter ${this.playerCar.spec.name}`;
      }
    }

    const mission = this.missions.activeMission;
    const missionDist = mission ? Math.round(Math.hypot(pos.x - mission.x, pos.z - mission.z)) : 0;

    this.ui.updateHUD({
      money: this.money,
      clock: this.sky.getFormattedClock(),
      wantedLevel: this.traffic.wantedLevel,
      inVehicle: this.inVehicle,
      speedKmh,
      carName: this.playerCar.spec.name,
      mission,
      missionDist,
      missionTime: Math.max(0, Math.ceil(this.missions.timeRemaining)),
      prompt
    });
  }

  animate(now) {
    requestAnimationFrame((t) => this.animate(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    const focusPos = this.mode === 'menu' ? new THREE.Vector3(0, 0, 0) : this.getActivePosition();

    // Sky & city animations run even behind menu for living world
    this.sky.update(this.mode === 'paused' ? 0 : dt, focusPos);
    this.city.update(this.mode === 'paused' ? 0 : dt, this.elapsed, this.sky.nightFactor);

    if (this.mode === 'playing') {
      if (this.inVehicle) {
        this.playerCar.updatePlayerDriving(dt, this.input, this.city, this.sound, this.sky.nightFactor);
      } else {
        this.player.update(dt, this.input, this.cameraYaw, this.city, this.sound);
        this.playerCar.updateVisuals(dt, false, this.sky.nightFactor, false);
        this.sound.updateEngine(false, 0, false);
      }

      const activePos = this.getActivePosition();
      const activeSpeed = this.inVehicle ? this.playerCar.speed : 0;

      this.traffic.update(
        dt,
        activePos,
        activeSpeed,
        this.inVehicle ? this.playerCar : null,
        this.sky.nightFactor,
        this.sound,
        () => {
          this.showToast('Watch out! Police spotted a collision.', '#f97316');
        },
        () => {
          const fine = Math.min(this.money, 250);
          this.money -= fine;
          this.sound.playCollision(0.9);
          this.showToast(`BUSTED! Paid $${fine} fine.`, '#ef4444');
          this.resetToGarage();
        },
        () => {
          this.money += 300;
          this.sound.playCash();
          this.showToast('ESCAPED POLICE! +$300 bonus.', '#10b981');
        }
      );

      this.missions.update(
        dt,
        this.elapsed,
        activePos,
        (done) => {
          this.money += done.reward;
          this.sound.playMissionComplete();
          this.showToast(`Mission Complete: ${done.title}! +$${done.reward}`, '#facc15');
        },
        (failed) => {
          this.showToast(`Time up on "${failed.title}"! New mission assigned.`, '#f97316');
        }
      );

      // Minimap & HUD throttled slightly for crisp 60fps
      this.hudTick += dt;
      if (this.hudTick >= 0.05) {
        this.hudTick = 0;
        this.updateHUD();
        this.minimap.render(
          activePos,
          this.getActiveYaw(),
          this.traffic.cars,
          this.traffic.policeCars,
          this.missions.activeMission,
          this.city,
          this.traffic.wantedLevel
        );
      }
    } else if (this.mode === 'menu') {
      // Animate ambient traffic in main menu flyover
      this.traffic.update(
        dt,
        new THREE.Vector3(999, 0, 999),
        0,
        null,
        this.sky.nightFactor,
        this.sound
      );
      this.playerCar.updateVisuals(dt, false, this.sky.nightFactor, false);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
