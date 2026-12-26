import * as THREE from 'three';
import {
  GRID_COUNT,
  BLOCK_SIZE,
  ROAD_WIDTH,
  CITY_SIZE,
  HALF_CITY,
  ROAD_CENTERS,
  BLOCK_CENTERS,
  GARAGE_BLOCK,
  GARAGE_POS,
  SHOPS_BLOCKS,
  HOUSES_CATALOG,
  SECRET_LOCATIONS,
  BUILDING_PALETTES
} from './constants.js';
import {
  createAsphaltTexture,
  createIntersectionTexture,
  createSidewalkTexture,
  createGrassTexture,
  createBuildingFacadeTextures
} from './textures.js';

export class CityBuilder {
  constructor(scene) {
    this.scene = scene;
    this.colliders = []; // { minX, maxX, minZ, maxZ, height }
    this.buildingMaterials = [];
    this.lampBulbs = [];
    this.lampLights = [];
    this.trafficLights = [];
    this.lightCycleTime = 0;
    this.garageRing = null;
    this.garageBeaconMat = null;
    this.parks = new Set(['1,1', '4,1', '1,4', '4,4']);
    this.parkBounds = [];
    this.fountainWaters = [];

    // Interactive world points
    this.shopPoints = [];     // { id, name, x, z, ring }
    this.housePoints = [];    // { id, name, price, income, x, z, ringMat, ring }
    this.cashPickups = [];    // { id, x, z, amount, mesh, active, respawnTimer }
    this.secretPoints = [];   // { id, name, x, z, reward, ring }

    this.build();
  }

  addCollider(x, z, w, d, height = 10) {
    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      height
    });
  }

  buildSignTexture(text, bg, border, fg) {
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 128;
    const sctx = sc.getContext('2d');
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = border;
    sctx.lineWidth = 10;
    sctx.strokeRect(5, 5, 502, 118);
    sctx.fillStyle = fg;
    sctx.font = 'bold 62px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(text, 256, 68);
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  build() {
    const asphaltH = createAsphaltTexture(true);
    const asphaltV = createAsphaltTexture(false);
    const intersectionTex = createIntersectionTexture();
    const sidewalkTex = createSidewalkTexture();
    const grassTex = createGrassTexture();

    // Outer ground terrain
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ color: 0x2e4c36, roughness: 0.96 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.18;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    const cityBase = new THREE.Mesh(
      new THREE.BoxGeometry(CITY_SIZE + 28, 0.2, CITY_SIZE + 28),
      new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.92 })
    );
    cityBase.position.y = -0.1;
    cityBase.receiveShadow = true;
    this.scene.add(cityBase);

    // Distant rolling hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x294132, roughness: 0.95 });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const dist = HALF_CITY + 150 + (i % 3) * 35;
      const r = 45 + (i % 4) * 20;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, 24 + (i % 3) * 14, 7), hillMat);
      hill.position.set(Math.cos(ang) * dist, 8, Math.sin(ang) * dist);
      hill.scale.set(1.6, 1, 1.2);
      this.scene.add(hill);
    }

    // Roads: Intersections & Traffic Lights + Road Signs
    const interMat = new THREE.MeshStandardMaterial({ map: intersectionTex, roughness: 0.85, metalness: 0.05 });
    const interGeo = new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH);
    for (let rx = 0; rx < ROAD_CENTERS.length; rx++) {
      for (let rz = 0; rz < ROAD_CENTERS.length; rz++) {
        const mesh = new THREE.Mesh(interGeo, interMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(ROAD_CENTERS[rx], 0.01, ROAD_CENTERS[rz]);
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        if (rx > 0 && rx < ROAD_CENTERS.length - 1 && rz > 0 && rz < ROAD_CENTERS.length - 1) {
          this.buildTrafficLightsAt(ROAD_CENTERS[rx], ROAD_CENTERS[rz], rx, rz);
          if ((rx + rz) % 2 === 0) {
            this.placeStopSign(ROAD_CENTERS[rx] - ROAD_WIDTH / 2 - 1.2, ROAD_CENTERS[rz] + ROAD_WIDTH / 2 + 1.2);
          }
        }
      }
    }

    // Road segments
    const roadMatH = new THREE.MeshStandardMaterial({ map: asphaltH, roughness: 0.85, metalness: 0.05 });
    const roadMatV = new THREE.MeshStandardMaterial({ map: asphaltV, roughness: 0.85, metalness: 0.05 });
    asphaltH.repeat.set(BLOCK_SIZE / 14, 1);
    asphaltV.repeat.set(1, BLOCK_SIZE / 14);
    const segGeoH = new THREE.PlaneGeometry(BLOCK_SIZE, ROAD_WIDTH);
    const segGeoV = new THREE.PlaneGeometry(ROAD_WIDTH, BLOCK_SIZE);

    for (let r = 0; r < ROAD_CENTERS.length; r++) {
      for (let b = 0; b < BLOCK_CENTERS.length; b++) {
        const hSeg = new THREE.Mesh(segGeoH, roadMatH);
        hSeg.rotation.x = -Math.PI / 2;
        hSeg.position.set(BLOCK_CENTERS[b], 0.01, ROAD_CENTERS[r]);
        hSeg.receiveShadow = true;
        this.scene.add(hSeg);

        const vSeg = new THREE.Mesh(segGeoV, roadMatV);
        vSeg.rotation.x = -Math.PI / 2;
        vSeg.position.set(ROAD_CENTERS[r], 0.01, BLOCK_CENTERS[b]);
        vSeg.receiveShadow = true;
        this.scene.add(vSeg);
      }
    }

    // Building facade materials
    for (const pal of BUILDING_PALETTES) {
      const { map, emissiveMap } = createBuildingFacadeTextures(pal, 6, 10);
      const mat = new THREE.MeshStandardMaterial({
        map,
        emissive: new THREE.Color(0xffffff),
        emissiveMap,
        emissiveIntensity: 0.0,
        roughness: 0.45,
        metalness: 0.28
      });
      this.buildingMaterials.push(mat);
    }

    const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 });
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });

    const shopMap = new Map(SHOPS_BLOCKS.map((s) => [`${s.bx},${s.bz}`, s]));
    const houseMap = new Map(HOUSES_CATALOG.map((h) => [`${h.bx},${h.bz}`, h]));

    // Populate blocks
    for (let bx = 0; bx < GRID_COUNT; bx++) {
      for (let bz = 0; bz < GRID_COUNT; bz++) {
        const cx = BLOCK_CENTERS[bx];
        const cz = BLOCK_CENTERS[bz];

        const sw = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE, 0.24, BLOCK_SIZE), sidewalkMat);
        sw.position.set(cx, 0.12, cz);
        sw.receiveShadow = true;
        this.scene.add(sw);

        this.placeStreetLamp(cx - BLOCK_SIZE / 2 + 1.4, cz - BLOCK_SIZE / 2 + 1.4, (bx + bz) % 2 === 0);
        this.placeStreetLamp(cx + BLOCK_SIZE / 2 - 1.4, cz + BLOCK_SIZE / 2 - 1.4, false);

        const key = `${bx},${bz}`;
        if (bx === GARAGE_BLOCK.bx && bz === GARAGE_BLOCK.bz) {
          this.buildGarageBlock(cx, cz);
        } else if (shopMap.has(key)) {
          this.buildShopBlock(cx, cz, shopMap.get(key));
        } else if (houseMap.has(key)) {
          this.buildHouseBlock(cx, cz, houseMap.get(key));
        } else if (this.parks.has(key)) {
          this.buildParkBlock(cx, cz, grassMat);
        } else {
          this.buildBuildingsBlock(cx, cz, bx, bz);
        }
      }
    }

    this.spawnCashPickups();
    this.buildSecretMarkers();
  }

  placeStopSign(x, z) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    pole.position.set(x, 1.6, z);
    this.scene.add(pole);

    const oct = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    oct.rotation.x = Math.PI / 2;
    oct.position.set(x, 3.3, z);
    this.scene.add(oct);
  }

  buildShopBlock(cx, cz, shop) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(28, 9, 18),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.55, metalness: 0.25 })
    );
    building.position.set(cx, 4.74, cz - 7);
    building.castShadow = true;
    building.receiveShadow = true;
    this.scene.add(building);
    this.addCollider(cx, cz - 7, 28.6, 18.6, 9);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(28.8, 0.75, 18.8),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 0.85 })
    );
    awning.position.set(cx, 9.5, cz - 7);
    this.scene.add(awning);

    const signTex = this.buildSignTexture('SHOP 24/7', '#1e1b4b', '#ec4899', '#f9a8d4');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.5),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(cx, 7.2, cz + 2.25);
    this.scene.add(sign);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.0, 28),
      new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.3, cz + 12);
    this.scene.add(ring);

    this.shopPoints.push({ id: shop.id, name: shop.name, x: cx, z: cz + 12, ring });
  }

  buildHouseBlock(cx, cz, house) {
    // Cozy lawn
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(BLOCK_SIZE - 5, 0.14, BLOCK_SIZE - 5),
      new THREE.MeshStandardMaterial({ color: 0x3b7a44, roughness: 0.95 })
    );
    lawn.position.set(cx, 0.28, cz);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Modern house villa
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(20, 7.5, 14),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 })
    );
    walls.position.set(cx, 4.0, cz - 6);
    walls.castShadow = true;
    walls.receiveShadow = true;
    this.scene.add(walls);
    this.addCollider(cx, cz - 6, 20.6, 14.6, 8);

    // Pitched/modern overhang roof
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(22.5, 1.0, 16.5),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
    );
    roof.position.set(cx, 8.2, cz - 6);
    roof.castShadow = true;
    this.scene.add(roof);

    // Warm glowing front windows
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.45 });
    for (const wx of [-5.5, 5.5]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 0.2), winMat);
      win.position.set(cx + wx, 4.2, cz + 1.1);
      this.scene.add(win);
    }

    // Front trees
    this.placeTree(cx - 14, cz + 6, 0.85);
    this.placeTree(cx + 14, cz + 6, 0.85);

    // Interaction ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.8, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.36, cz + 12);
    this.scene.add(ring);

    this.housePoints.push({
      id: house.id,
      name: house.name,
      price: house.price,
      income: house.income,
      x: cx,
      z: cz + 12,
      ring,
      ringMat
    });
  }

  spawnCashPickups() {
    const spots = [
      [BLOCK_CENTERS[1], BLOCK_CENTERS[1] - 12, 200],
      [BLOCK_CENTERS[4], BLOCK_CENTERS[1] + 12, 250],
      [BLOCK_CENTERS[1] + 12, BLOCK_CENTERS[4], 250],
      [BLOCK_CENTERS[4] - 12, BLOCK_CENTERS[4], 300],
      [ROAD_CENTERS[2], ROAD_CENTERS[4], 200],
      [ROAD_CENTERS[5], ROAD_CENTERS[2], 350],
      [ROAD_CENTERS[0] + 4, ROAD_CENTERS[3], 400],
      [ROAD_CENTERS[6] - 4, ROAD_CENTERS[1], 450],
      [BLOCK_CENTERS[3] - 8, BLOCK_CENTERS[2] + 8, 500],
      [ROAD_CENTERS[3], ROAD_CENTERS[0] + 4, 300]
    ];

    const billMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.9,
      roughness: 0.3
    });
    const geo = new THREE.BoxGeometry(1.4, 0.65, 0.85);

    spots.forEach(([x, z, amount], idx) => {
      const mesh = new THREE.Mesh(geo, billMat);
      mesh.position.set(x, 1.4, z);
      this.scene.add(mesh);
      this.cashPickups.push({
        id: `cash_${idx}`,
        x,
        z,
        amount,
        mesh,
        active: true,
        respawnTimer: 0
      });
    });
  }

  buildSecretMarkers() {
    for (const s of SECRET_LOCATIONS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 3.0, 24),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(s.x, 0.34, s.z);
      this.scene.add(ring);
      this.secretPoints.push({ ...s, ring });
    }
  }

  buildBuildingsBlock(cx, cz, bx, bz) {
    const subOffsets = [
      { dx: -10, dz: -10 },
      { dx: 10, dz: -10 },
      { dx: -10, dz: 10 },
      { dx: 10, dz: 10 }
    ];
    const isDowntown = bx >= 2 && bx <= 3 && bz >= 2 && bz <= 3;

    subOffsets.forEach((off, idx) => {
      const seed = (bx * 31 + bz * 17 + idx * 13) % 100;
      const w = 13.5 + (seed % 4) * 1.1;
      const d = 13.5 + ((seed * 3) % 4) * 1.1;
      const h = isDowntown ? 30 + (seed % 5) * 9 : 11 + (seed % 6) * 5.2;

      const mat = this.buildingMaterials[(seed + idx) % this.buildingMaterials.length];
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      const px = cx + off.dx;
      const pz = cz + off.dz;
      bMesh.position.set(px, 0.24 + h / 2, pz);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      this.scene.add(bMesh);
      this.addCollider(px, pz, w + 0.6, d + 0.6, h);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.4, 0.9, d + 0.4),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
      );
      roof.position.set(px, 0.24 + h + 0.45, pz);
      roof.receiveShadow = true;
      this.scene.add(roof);

      if (h > 28) {
        const tierH = 6 + (seed % 5);
        const tier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, tierH, d * 0.62), mat);
        tier.position.set(px, 0.24 + h + 0.9 + tierH / 2, pz);
        tier.castShadow = true;
        this.scene.add(tier);

        const antenna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.25, 10, 6),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
        );
        antenna.position.set(px, 0.24 + h + 0.9 + tierH + 5, pz);
        this.scene.add(antenna);

        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff3b3b })
        );
        beacon.position.set(px, 0.24 + h + 0.9 + tierH + 10.2, pz);
        this.scene.add(beacon);
      } else if (seed % 2 === 0) {
        const ac = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 1.4, 2.2),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
        );
        ac.position.set(px + (seed % 3) - 1, 0.24 + h + 1.5, pz - 1);
        this.scene.add(ac);
      }

      if (seed % 3 === 0) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.55, 0.35, 1.8),
          new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x0ea5e9 : 0xf59e0b, roughness: 0.5 })
        );
        awning.position.set(px, 4.2, pz + d / 2 + 0.7);
        this.scene.add(awning);
      }
    });
  }

  buildParkBlock(cx, cz, grassMat) {
    this.parkBounds.push({
      minX: cx - BLOCK_SIZE / 2,
      maxX: cx + BLOCK_SIZE / 2,
      minZ: cz - BLOCK_SIZE / 2,
      maxZ: cz + BLOCK_SIZE / 2
    });

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE - 5.5, 0.14, BLOCK_SIZE - 5.5), grassMat);
    lawn.position.set(cx, 0.28, cz);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.9 });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE - 5.5, 0.16, 4.2), pathMat);
    p1.position.set(cx, 0.29, cz);
    p1.receiveShadow = true;
    this.scene.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, BLOCK_SIZE - 5.5), pathMat);
    p2.position.set(cx, 0.29, cz);
    p2.receiveShadow = true;
    this.scene.add(p2);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 5.0, 1.0, 20),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
    );
    rim.position.set(cx, 0.7, cz);
    rim.receiveShadow = true;
    rim.castShadow = true;
    this.scene.add(rim);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.8, 0.4, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.25, emissive: 0x0c4a6e, emissiveIntensity: 0.25 })
    );
    water.position.set(cx, 1.05, cz);
    this.scene.add(water);
    this.fountainWaters.push(water);

    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    spout.position.set(cx, 1.8, cz);
    this.scene.add(spout);

    const treeOffsets = [
      [-13, -13], [-7, -14], [-14, -7],
      [13, -13], [7, -14], [14, -7],
      [-13, 13], [-7, 14], [-14, 7],
      [13, 13], [7, 14], [14, 7]
    ];
    treeOffsets.forEach(([dx, dz], idx) => {
      this.placeTree(cx + dx, cz + dz, 0.9 + (idx % 3) * 0.2);
    });

    const benchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const benchPositions = [
      { x: cx - 7, z: cz + 3.2, r: 0 },
      { x: cx + 7, z: cz - 3.2, r: 0 },
      { x: cx + 3.2, z: cz + 7, r: Math.PI / 2 },
      { x: cx - 3.2, z: cz - 7, r: Math.PI / 2 }
    ];
    for (const bp of benchPositions) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.85), benchMat);
      bench.position.set(bp.x, 0.6, bp.z);
      bench.rotation.y = bp.r;
      bench.castShadow = true;
      this.scene.add(bench);
    }
  }

  placeTree(x, z, scale = 1) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 3.2 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
    );
    trunk.position.y = 1.6 * scale;
    trunk.castShadow = true;
    group.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({
      color: scale > 1.05 ? 0x2d7a3e : 0x3b9448,
      roughness: 0.85
    });
    const f1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4 * scale, 0), foliageMat);
    f1.position.y = 4.2 * scale;
    f1.castShadow = true;
    group.add(f1);

    const f2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7 * scale, 0), foliageMat);
    f2.position.set(0.6 * scale, 5.5 * scale, -0.3 * scale);
    f2.castShadow = true;
    group.add(f2);

    group.position.set(x, 0.24, z);
    this.scene.add(group);
  }

  buildGarageBlock(cx, cz) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(34, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 })
    );
    building.position.set(cx, 5.24, cz - 7);
    building.castShadow = true;
    building.receiveShadow = true;
    this.scene.add(building);
    this.addCollider(cx, cz - 7, 34.6, 18.6, 10);

    const bayMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
    for (let i = -1; i <= 1; i++) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 0.5), bayMat);
      bay.position.set(cx + i * 9.5, 3.0, cz + 2.1);
      this.scene.add(bay);
    }

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(34.6, 0.7, 18.6),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.1 })
    );
    trim.position.set(cx, 10.4, cz - 7);
    this.scene.add(trim);

    const signTex = this.buildSignTexture('GARAGE', '#0f172a', '#06b6d4', '#22d3ee');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(cx, 8.1, cz + 2.25);
    this.scene.add(sign);

    this.garageBeaconMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    this.garageRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.1, 32), this.garageBeaconMat);
    this.garageRing.rotation.x = -Math.PI / 2;
    this.garageRing.position.set(GARAGE_POS.x, 0.3, GARAGE_POS.z);
    this.scene.add(this.garageRing);
  }

  placeStreetLamp(x, z, withLight = false) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 7.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
    );
    pole.position.set(x, 3.84, z);
    this.scene.add(pole);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd166,
      emissiveIntensity: 0.0
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bulbMat);
    bulb.position.set(x, 7.5, z);
    this.scene.add(bulb);
    this.lampBulbs.push(bulbMat);

    if (withLight && this.lampLights.length < 10) {
      const pl = new THREE.PointLight(0xffcf7a, 0, 26, 1.5);
      pl.position.set(x, 7.2, z);
      this.scene.add(pl);
      this.lampLights.push(pl);
    }
  }

  buildTrafficLightsAt(x, z, rx, rz) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const corners = [
      { ox: ROAD_WIDTH / 2 + 1.2, oz: ROAD_WIDTH / 2 + 1.2, dir: 'ns' },
      { ox: -ROAD_WIDTH / 2 - 1.2, oz: -ROAD_WIDTH / 2 - 1.2, dir: 'ew' }
    ];

    const nsMats = [];
    const ewMats = [];

    for (const c of corners) {
      const px = x + c.ox;
      const pz = z + c.oz;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.8, 6), poleMat);
      pole.position.set(px, 2.9, pz);
      this.scene.add(pole);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 0.65), poleMat);
      box.position.set(px, 5.4, pz);
      this.scene.add(box);

      const rMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
      const yMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x052e16 });

      const r = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), rMat);
      const y = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), yMat);
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), gMat);
      r.position.set(px, 6.0, pz);
      y.position.set(px, 5.4, pz);
      g.position.set(px, 4.8, pz);
      this.scene.add(r, y, g);

      if (c.dir === 'ns') nsMats.push({ r: rMat, y: yMat, g: gMat });
      else ewMats.push({ r: rMat, y: yMat, g: gMat });
    }

    this.trafficLights.push({
      x,
      z,
      offset: ((rx + rz) % 2) * 8,
      nsMats,
      ewMats,
      nsState: 'green',
      ewState: 'red'
    });
  }

  getSignalAt(x, z, axis) {
    for (const tl of this.trafficLights) {
      if (Math.abs(tl.x - x) < 12 && Math.abs(tl.z - z) < 12) {
        return axis === 'ns' ? tl.nsState : tl.ewState;
      }
    }
    return 'green';
  }

  updateHouseOwnershipVisuals(ownedHousesSet) {
    for (const h of this.housePoints) {
      h.ringMat.color.setHex(ownedHousesSet.has(h.id) ? 0x22c55e : 0xf97316);
    }
  }

  update(dt, time, nightFactor) {
    const winIntensity = Math.max(0.06, nightFactor * 1.15);
    for (const mat of this.buildingMaterials) {
      mat.emissiveIntensity = winIntensity;
    }

    const lampOn = Math.max(0, (nightFactor - 0.25) / 0.75);
    for (const bm of this.lampBulbs) bm.emissiveIntensity = lampOn * 2.2;
    for (const pl of this.lampLights) pl.intensity = lampOn * 22;

    if (this.garageRing) {
      const s = 1 + Math.sin(time * 3.5) * 0.08;
      this.garageRing.scale.set(s, s, 1);
      this.garageBeaconMat.opacity = 0.55 + Math.sin(time * 3.5) * 0.25;
    }

    // Animate cash pickups
    for (const c of this.cashPickups) {
      if (!c.active) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.active = true;
          c.mesh.visible = true;
        }
        continue;
      }
      c.mesh.rotation.y += dt * 2.5;
      c.mesh.position.y = 1.4 + Math.sin(time * 3.2 + c.x) * 0.28;
    }

    for (let i = 0; i < this.fountainWaters.length; i++) {
      this.fountainWaters[i].position.y = 1.04 + Math.sin(time * 4 + i) * 0.03;
    }

    this.lightCycleTime += dt;
    for (const tl of this.trafficLights) {
      const c = (this.lightCycleTime + tl.offset) % 16;
      if (c < 6) {
        tl.nsState = 'green';
        tl.ewState = 'red';
      } else if (c < 8) {
        tl.nsState = 'yellow';
        tl.ewState = 'red';
      } else if (c < 14) {
        tl.nsState = 'red';
        tl.ewState = 'green';
      } else {
        tl.nsState = 'red';
        tl.ewState = 'yellow';
      }

      const paint = (arr, state) => {
        for (const m of arr) {
          m.r.color.setHex(state === 'red' ? 0xff2b2b : 0x3b0d0d);
          m.y.color.setHex(state === 'yellow' ? 0xfacc15 : 0x3b2c0d);
          m.g.color.setHex(state === 'green' ? 0x22c55e : 0x0d3b1e);
        }
      };
      paint(tl.nsMats, tl.nsState);
      paint(tl.ewMats, tl.ewState);
    }
  }

  resolveCircleCollision(pos, radius) {
    let collided = false;
    for (const b of this.colliders) {
      const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = Math.abs(pos.x - b.minX);
          const right = Math.abs(b.maxX - pos.x);
          const top = Math.abs(pos.z - b.minZ);
          const bottom = Math.abs(b.maxZ - pos.z);
          const m = Math.min(left, right, top, bottom);
          if (m === left) pos.x = b.minX - radius;
          else if (m === right) pos.x = b.maxX + radius;
          else if (m === top) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        }
      }
    }

    const bound = HALF_CITY + 6;
    if (pos.x < -bound) { pos.x = -bound; collided = true; }
    if (pos.x > bound) { pos.x = bound; collided = true; }
    if (pos.z < -bound) { pos.z = -bound; collided = true; }
    if (pos.z > bound) { pos.z = bound; collided = true; }
    return collided;
  }
}
