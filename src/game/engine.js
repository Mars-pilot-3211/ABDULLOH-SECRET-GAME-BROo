import * as THREE from 'three';
import {
  CAR_CATALOG,
  OUTFIT_CATALOG,
  SHOP_ITEMS,
  ACHIEVEMENTS_CATALOG,
  GARAGE_POS,
  getRoadCenter
} from './constants.js';
import { loadSave, persistSave } from './save.js';
import { SoundManager } from './audio.js';
import { DayNightSky } from './sky.js';
import { WeatherSystem } from './weather.js';
import { CityBuilder } from './city.js';
import { PlayerCharacter } from './character.js';
import { PedestrianManager } from './pedestrians.js';
import { Vehicle } from './vehicle.js';
import { TrafficManager } from './traffic.js';
import { MissionManager } from './missions.js';
import { Minimap } from './minimap.js';

export class GameEngine {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    // Load persistent progress
    const saved = loadSave();
    this.money = saved.money;
    this.xp = saved.xp;
    this.level = saved.level;
    this.health = saved.health;
    this.maxHealth = 100;
    this.ownedCars = new Set(saved.ownedCars);
    this.selectedCarId = saved.selectedCarId;
    this.selectedColor = saved.selectedColor;
    this.ownedOutfits = new Set(saved.ownedOutfits);
    this.selectedOutfitId = saved.selectedOutfitId;
    this.ownedHouses = new Set(saved.ownedHouses);
    this.achievements = new Set(saved.achievements);
    this.discoveredSecrets = new Set(saved.discoveredSecrets);
    this.completedMissions = saved.completedMissions;
    this.collectedPickups = saved.collectedPickups;
    this.racesWon = saved.racesWon;

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'garage' | 'missions' | 'shop' | 'map' | 'customize' | 'achievements'
    this.inVehicle = false;
    this.nearbyInteract = null; // { type: 'garage'|'shop'|'house', data }
    this.incomeTimer = 25;

    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.mouseSensitivity = 0.0028;
    this.menuAngle = 0;
    this.dragging = false;
    this.input = { keys: {} };
    this.quality = 'high';

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 950);

    // Subsystems
    this.sound = new SoundManager();
    this.sky = new DayNightSky(this.scene);
    this.weather = new WeatherSystem(this.scene);
    this.city = new CityBuilder(this.scene);
    this.city.updateHouseOwnershipVisuals(this.ownedHouses);
    this.player = new PlayerCharacter(this.scene);
    this.applySavedOutfit();
    this.pedestrians = new PedestrianManager(this.scene);
    this.traffic = new TrafficManager(this.scene, this.city);
    this.missions = new MissionManager(this.scene);
    this.minimap = new Minimap(ui.minimapCanvas, ui.fullMapCanvas);

    // Spawn player and car
    this.playerCar = null;
    this.spawnPlayerCar(this.selectedCarId, this.selectedColor, getRoadCenter(3), getRoadCenter(3) + 12, Math.PI / 2);
    this.player.position.set(getRoadCenter(3) - 4.2, 0.1, getRoadCenter(3) + 12);
    this.player.yaw = Math.PI / 2;
    this.player.group.position.copy(this.player.position);

    this.lastTime = performance.now();
    this.elapsed = 0;
    this.hudTick = 0;

    this.bindEvents();
    this.updateHUD();
    this.animate(this.lastTime);
  }

  saveProgress() {
    persistSave({
      money: this.money,
      xp: this.xp,
      level: this.level,
      health: this.health,
      ownedCars: Array.from(this.ownedCars),
      selectedCarId: this.selectedCarId,
      selectedColor: this.selectedColor,
      ownedOutfits: Array.from(this.ownedOutfits),
      selectedOutfitId: this.selectedOutfitId,
      ownedHouses: Array.from(this.ownedHouses),
      achievements: Array.from(this.achievements),
      discoveredSecrets: Array.from(this.discoveredSecrets),
      completedMissions: this.completedMissions,
      collectedPickups: this.collectedPickups,
      racesWon: this.racesWon
    });
  }

  applySavedOutfit() {
    const outfit = OUTFIT_CATALOG.find((o) => o.id === this.selectedOutfitId) || OUTFIT_CATALOG[0];
    this.player.applyOutfit(outfit);
  }

  addXP(amount) {
    this.xp += amount;
    const needed = this.level * 250;
    if (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      const bonus = 400 + this.level * 100;
      this.money += bonus;
      this.health = this.maxHealth;
      this.sound.playLevelUp();
      this.showToast(`LEVEL UP! Level ${this.level} • +$${bonus} bonus!`, '#facc15');
    }
    this.saveProgress();
  }

  unlockAchievement(id) {
    if (this.achievements.has(id)) return;
    const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    if (!ach) return;
    this.achievements.add(id);
    this.money += ach.reward;
    this.addXP(120);
    this.sound.playMissionComplete();
    this.showToast(`Achievement Unlocked: ${ach.name} (+$${ach.reward})`, '#a855f7');
    this.saveProgress();
  }

  spawnPlayerCar(carId, color, x, z, yaw) {
    const spec = CAR_CATALOG.find((c) => c.id === carId) || CAR_CATALOG[0];
    if (this.playerCar) this.playerCar.dispose();
    this.playerCar = new Vehicle(this.scene, spec, color, spec.bodyStyle === 'police');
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
        if (this.mode === 'playing') this.pause();
        else if (this.mode === 'paused') this.resume();
        else if (['garage', 'missions', 'shop', 'map', 'customize', 'achievements'].includes(this.mode)) {
          this.closeModalToPlay();
        }
        return;
      }

      if (e.code === 'KeyM') {
        if (this.mode === 'playing') this.openMap();
        else if (this.mode === 'map') this.closeModalToPlay();
        return;
      }

      if (this.mode !== 'playing') return;

      if (e.code === 'KeyE') this.toggleVehicle();
      else if (e.code === 'KeyF') this.triggerInteract();
      else if (e.code === 'KeyG') this.openGarage();
      else if (e.code === 'KeyH' && this.inVehicle) this.sound.playHorn();
    });

    window.addEventListener('keyup', (e) => {
      this.input.keys[e.code] = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'playing') return;
      this.dragging = true;
      if (e.button === 0 && document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        try { this.canvas.requestPointerLock(); } catch { /* ignore */ }
      }
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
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

  releasePointer() {
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    this.sound.updateEngine(false, 0, false);
    this.sound.updateTireScreech(false);
  }

  startGame() {
    this.sound.init();
    this.sound.resume();
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
    this.showToast('Welcome to CITY LIFE! Press M for Map, F to interact, G for Garage.', '#38bdf8');
  }

  pause() {
    this.mode = 'paused';
    this.releasePointer();
    this.ui.showScreen('pause');
  }

  resume() {
    this.sound.resume();
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
  }

  closeModalToPlay() {
    this.sound.playClick();
    this.mode = 'playing';
    this.ui.showScreen('hud');
  }

  goToMainMenu() {
    this.mode = 'menu';
    this.releasePointer();
    this.sound.updateSiren(false, 0, 0.016);
    this.ui.showScreen('menu');
  }

  openGarage() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'garage';
    this.releasePointer();
    this.ui.renderGarage(this);
    this.ui.showScreen('garage');
  }

  openMissions() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'missions';
    this.releasePointer();
    this.ui.renderMissions(this);
    this.ui.showScreen('missions');
  }

  openShop() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'shop';
    this.releasePointer();
    this.ui.renderShop(this);
    this.ui.showScreen('shop');
  }

  openCustomize() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'customize';
    this.releasePointer();
    this.ui.renderCustomize(this);
    this.ui.showScreen('customize');
  }

  openAchievements() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'achievements';
    this.releasePointer();
    this.ui.renderAchievements(this);
    this.ui.showScreen('achievements');
  }

  openMap() {
    this.sound.init();
    this.sound.playClick();
    this.mode = 'map';
    this.releasePointer();
    this.ui.showScreen('map');
    this.minimap.renderFullMap(
      this.getActivePosition(),
      this.getActiveYaw(),
      this.traffic.cars,
      this.traffic.policeCars,
      this.missions.getCurrentTarget(),
      this.city,
      this.traffic.wantedLevel,
      this.ownedHouses,
      this.missions.opponents
    );
  }

  triggerInteract() {
    if (!this.nearbyInteract) return;
    const { type, data } = this.nearbyInteract;
    if (type === 'garage') {
      this.openGarage();
    } else if (type === 'shop') {
      this.openShop();
    } else if (type === 'house') {
      if (this.ownedHouses.has(data.id)) {
        this.health = this.maxHealth;
        this.playerCar.nitro = 100;
        this.sound.playCash();
        this.showToast(`Rested at ${data.name}! Health & Nitro 100%.`, '#22c55e');
      } else if (this.money >= data.price) {
        this.money -= data.price;
        this.ownedHouses.add(data.id);
        this.city.updateHouseOwnershipVisuals(this.ownedHouses);
        this.addXP(200);
        this.sound.playCash();
        this.showToast(`Bought ${data.name}! Earns $${data.income} rent periodically.`, '#22c55e');
        this.unlockAchievement('homeowner');
      } else {
        this.showToast(`Need $${data.price.toLocaleString()} to buy ${data.name}!`, '#ef4444');
      }
      this.saveProgress();
    }
  }

  buyShopItem(itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;
    if (this.money < item.price) {
      this.showToast(`Not enough money for ${item.name}!`, '#ef4444');
      return false;
    }
    this.money -= item.price;
    if (item.id === 'medkit') this.health = Math.min(this.maxHealth, this.health + 50);
    else if (item.id === 'full_heal') {
      this.health = this.maxHealth;
      this.playerCar.nitro = 100;
    } else if (item.id === 'nitro') this.playerCar.nitro = 100;
    else if (item.id === 'bribe') this.traffic.clearWanted();

    this.sound.playCash();
    this.showToast(`Purchased ${item.name}!`, '#10b981');
    this.saveProgress();
    return true;
  }

  selectOrBuyOutfit(outfitId) {
    const outfit = OUTFIT_CATALOG.find((o) => o.id === outfitId);
    if (!outfit) return false;
    if (!this.ownedOutfits.has(outfit.id)) {
      if (this.money < outfit.price) {
        this.showToast(`Need $${outfit.price} for ${outfit.name}!`, '#ef4444');
        return false;
      }
      this.money -= outfit.price;
      this.ownedOutfits.add(outfit.id);
      this.sound.playCash();
      this.showToast(`Unlocked outfit: ${outfit.name}!`, '#10b981');
    } else {
      this.sound.playClick();
    }
    this.selectedOutfitId = outfit.id;
    this.player.applyOutfit(outfit);
    this.saveProgress();
    return true;
  }

  selectMission(missionId) {
    this.sound.playClick();
    this.missions.startMissionById(
      missionId,
      this.getActivePosition(),
      (stars) => this.traffic.addHeat(stars * 20)
    );
    this.mode = 'playing';
    this.ui.showScreen('hud');
    this.showToast(`Mission Started: ${this.missions.activeMission.title}!`, '#facc15');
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
      this.unlockAchievement('first_car');
    } else {
      this.sound.playClick();
    }
    const chosenColor = color || spec.defaultColor;
    const spawnX = GARAGE_POS.x;
    const spawnZ = GARAGE_POS.z + 6;
    this.spawnPlayerCar(carId, chosenColor, spawnX, spawnZ, 0);
    this.player.position.set(spawnX - 3.6, 0.1, spawnZ);
    this.player.yaw = 0;
    this.inVehicle = true;
    this.player.setVisible(false);
    this.cameraYaw = Math.PI;
    this.saveProgress();
    this.updateHUD();
    return true;
  }

  recolorCurrentCar(hex) {
    this.selectedColor = hex;
    if (this.playerCar) this.playerCar.setColor(hex);
    this.sound.playClick();
    this.saveProgress();
  }

  resetToGarage() {
    this.sound.playClick();
    this.inVehicle = false;
    this.health = this.maxHealth;
    this.player.setVisible(true);
    this.player.position.set(GARAGE_POS.x, 0.1, GARAGE_POS.z + 5);
    this.player.velocity.set(0, 0, 0);
    this.playerCar.setTransform(GARAGE_POS.x + 6, 0, GARAGE_POS.z + 5, 0);
    this.playerCar.speed = 0;
    this.traffic.clearWanted();
    this.saveProgress();
    this.resume();
  }

  toggleVehicle() {
    if (this.inVehicle) {
      this.inVehicle = false;
      const sideX = -Math.cos(this.playerCar.yaw) * 2.4;
      const sideZ = Math.sin(this.playerCar.yaw) * 2.4;
      this.player.position.set(this.playerCar.position.x + sideX, 0.1, this.playerCar.position.z + sideZ);
      this.player.yaw = this.playerCar.yaw;
      this.player.velocity.set(0, 0, 0);
      this.player.setVisible(true);
      this.sound.playCarDoor();
      this.sound.updateEngine(false, 0, false);
      this.sound.updateTireScreech(false);
    } else {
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

  checkWorldPickupsAndLocations(pos) {
    // Cash pickups
    for (const c of this.city.cashPickups) {
      if (!c.active) continue;
      if (Math.hypot(pos.x - c.x, pos.z - c.z) < 3.4) {
        c.active = false;
        c.respawnTimer = 45;
        c.mesh.visible = false;
        this.money += c.amount;
        this.collectedPickups++;
        this.addXP(40);
        this.sound.playCash();
        this.showToast(`Found $${c.amount} Cash!`, '#22c55e');
        if (this.collectedPickups >= 5) this.unlockAchievement('collector');
      }
    }

    // Secret locations
    for (const s of this.city.secretPoints) {
      if (this.discoveredSecrets.has(s.id)) continue;
      if (Math.hypot(pos.x - s.x, pos.z - s.z) < 4.5) {
        this.discoveredSecrets.add(s.id);
        this.money += s.reward;
        this.addXP(150);
        this.sound.playLevelUp();
        this.showToast(`Secret Discovered: ${s.name}! +$${s.reward}`, '#a855f7');
        this.unlockAchievement('secret_finder');
      }
    }

    // Context interact target
    this.nearbyInteract = null;
    if (Math.hypot(pos.x - GARAGE_POS.x, pos.z - GARAGE_POS.z) < 6.8) {
      this.nearbyInteract = { type: 'garage', data: null };
      return;
    }
    for (const s of this.city.shopPoints) {
      if (Math.hypot(pos.x - s.x, pos.z - s.z) < 6.0) {
        this.nearbyInteract = { type: 'shop', data: s };
        return;
      }
    }
    for (const h of this.city.housePoints) {
      if (Math.hypot(pos.x - h.x, pos.z - h.z) < 6.0) {
        this.nearbyInteract = { type: 'house', data: h };
        return;
      }
    }
  }

  updateCamera(dt) {
    if (this.mode === 'menu') {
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

    let prompt = '';
    if (this.mode === 'playing') {
      if (this.nearbyInteract?.type === 'garage') {
        prompt = 'Press <kbd>F</kbd> or <kbd>G</kbd> to open City Garage';
      } else if (this.nearbyInteract?.type === 'shop') {
        prompt = `Press <kbd>F</kbd> to enter ${this.nearbyInteract.data.name}`;
      } else if (this.nearbyInteract?.type === 'house') {
        const h = this.nearbyInteract.data;
        prompt = this.ownedHouses.has(h.id)
          ? `Press <kbd>F</kbd> to rest at ${h.name} (Heal + Nitro)`
          : `Press <kbd>F</kbd> to buy ${h.name} ($${h.price.toLocaleString()})`;
      } else if (!this.inVehicle && Math.hypot(pos.x - this.playerCar.position.x, pos.z - this.playerCar.position.z) < 4.8) {
        prompt = `Press <kbd>E</kbd> to enter ${this.playerCar.spec.name}`;
      }
    }

    const mission = this.missions.getCurrentTarget();
    const missionDist = mission ? Math.round(Math.hypot(pos.x - mission.x, pos.z - mission.z)) : 0;

    this.ui.updateHUD({
      money: this.money,
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      level: this.level,
      xp: this.xp,
      xpNeeded: this.level * 250,
      weather: this.weather.getLabel(),
      clock: this.sky.getFormattedClock(),
      wantedLevel: this.traffic.wantedLevel,
      inVehicle: this.inVehicle,
      speedKmh,
      nitro: Math.round(this.playerCar.nitro),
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

    this.sky.update(this.mode === 'paused' ? 0 : dt, focusPos);
    this.weather.update(this.mode === 'paused' ? 0 : dt, focusPos, this.scene.fog, this.sound);
    this.city.update(this.mode === 'paused' ? 0 : dt, this.elapsed, this.sky.nightFactor);

    if (this.mode === 'playing') {
      if (this.inVehicle) {
        const res = this.playerCar.updatePlayerDriving(dt, this.input, this.city, this.sound, this.sky.nightFactor);
        if (Math.abs(this.playerCar.speed) * 3.6 >= 160) {
          this.unlockAchievement('speed_demon');
        }
        if (res.hit && Math.abs(this.playerCar.speed) > 12) {
          this.health = Math.max(5, this.health - 6);
        }
      } else {
        this.player.update(dt, this.input, this.cameraYaw, this.city, this.sound);
        this.playerCar.updateVisuals(dt, false, this.sky.nightFactor, false);
        this.sound.updateEngine(false, 0, false);
      }

      const activePos = this.getActivePosition();
      const activeSpeed = this.inVehicle ? this.playerCar.speed : 0;

      this.pedestrians.update(dt, activePos, activeSpeed);
      this.checkWorldPickupsAndLocations(activePos);

      // Passive rental income from owned houses
      if (this.ownedHouses.size > 0) {
        this.incomeTimer -= dt;
        if (this.incomeTimer <= 0) {
          this.incomeTimer = 30;
          let rent = 0;
          for (const h of this.city.housePoints) {
            if (this.ownedHouses.has(h.id)) rent += h.income;
          }
          if (rent > 0) {
            this.money += rent;
            this.showToast(`Property Rent Collected: +$${rent}`, '#4ade80');
            this.saveProgress();
          }
        }
      }

      this.traffic.update(
        dt,
        activePos,
        activeSpeed,
        this.inVehicle ? this.playerCar : null,
        this.sky.nightFactor,
        this.sound,
        () => {
          this.health = Math.max(10, this.health - 8);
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
          this.addXP(100);
          this.sound.playCash();
          this.showToast('ESCAPED POLICE! +$300 bonus.', '#10b981');
          this.unlockAchievement('evader');
        }
      );

      this.missions.update(
        dt,
        this.elapsed,
        activePos,
        this.city,
        this.sky.nightFactor,
        (idx, total) => {
          this.sound.playCash();
          this.showToast(`Checkpoint ${idx}/${total} reached!`, '#facc15');
        },
        (done) => {
          this.money += done.reward;
          this.completedMissions++;
          this.addXP(done.xp || 100);
          this.sound.playMissionComplete();
          this.showToast(`Mission Complete: ${done.title}! +$${done.reward}`, '#facc15');
          if (done.type === 'Race') {
            this.racesWon++;
            this.unlockAchievement('race_winner');
          }
          if (this.completedMissions >= 3) this.unlockAchievement('mission_pro');
          this.saveProgress();
        },
        (failed) => {
          this.showToast(`Time up on "${failed.title}"! New mission assigned.`, '#f97316');
        }
      );

      this.hudTick += dt;
      if (this.hudTick >= 0.05) {
        this.hudTick = 0;
        this.updateHUD();
        this.minimap.render(
          activePos,
          this.getActiveYaw(),
          this.traffic.cars,
          this.traffic.policeCars,
          this.missions.getCurrentTarget(),
          this.city,
          this.traffic.wantedLevel,
          this.ownedHouses,
          this.missions.opponents
        );
      }
    } else if (this.mode === 'menu') {
      this.pedestrians.update(dt, new THREE.Vector3(999, 0, 999), 0);
      this.traffic.update(dt, new THREE.Vector3(999, 0, 999), 0, null, this.sky.nightFactor, this.sound);
      this.playerCar.updateVisuals(dt, false, this.sky.nightFactor, false);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
