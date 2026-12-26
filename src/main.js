import './style.css';
import {
  GameEngine,
  CAR_CATALOG,
  CAR_COLORS,
  OUTFIT_CATALOG,
  SHOP_ITEMS,
  ACHIEVEMENTS_CATALOG
} from './game.js';
import { MISSION_CATALOG } from './game/missions.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');
const fullMapCanvas = document.getElementById('fullmap-canvas');

const screens = {
  menu: document.getElementById('screen-menu'),
  hud: document.getElementById('screen-hud'),
  pause: document.getElementById('screen-pause'),
  garage: document.getElementById('screen-garage'),
  missions: document.getElementById('screen-missions'),
  shop: document.getElementById('screen-shop'),
  customize: document.getElementById('screen-customize'),
  achievements: document.getElementById('screen-achievements'),
  map: document.getElementById('screen-map'),
  settings: document.getElementById('screen-settings'),
  about: document.getElementById('screen-about')
};

let previousScreen = 'menu';
let toastTimer = null;

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    if (!el) return;
    el.classList.toggle('hidden', key !== name);
  });
}

function showToast(message, accent = '#38bdf8') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.style.borderColor = accent;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 3400);
}

const ui = {
  minimapCanvas,
  fullMapCanvas,
  showScreen,
  showToast,
  updateHUD(data) {
    document.getElementById('hud-money').textContent = `$${data.money.toLocaleString()}`;
    document.getElementById('hud-clock').textContent = data.clock;
    document.getElementById('hud-weather').textContent = data.weather;
    document.getElementById('hud-health-val').textContent = String(data.health);
    document.getElementById('hud-health-fill').style.width = `${(data.health / data.maxHealth) * 100}%`;
    document.getElementById('hud-level').textContent = String(data.level);
    document.getElementById('hud-xp-fill').style.width = `${Math.min(100, (data.xp / data.xpNeeded) * 100)}%`;

    const starsEl = document.getElementById('hud-wanted');
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += `<span class="star ${i <= data.wantedLevel ? 'active' : ''}">★</span>`;
    }
    starsEl.innerHTML = starsHtml;

    if (data.mission) {
      document.getElementById('mission-type').textContent =
        `${data.mission.type.toUpperCase()} ${data.mission.cpLabel || ''}`;
      document.getElementById('mission-title').textContent = data.mission.title;
      document.getElementById('mission-desc').textContent = data.mission.desc;
      document.getElementById('mission-meta').textContent =
        `${data.missionDist}m • ${data.missionTime}s • +$${data.mission.reward}`;
    }

    const speedCard = document.getElementById('speed-card');
    if (data.inVehicle) {
      speedCard.classList.remove('hidden');
      document.getElementById('hud-speed').textContent = String(data.speedKmh);
      document.getElementById('hud-nitro-fill').style.width = `${data.nitro}%`;
      document.getElementById('hud-car-name').textContent = data.carName;
    } else {
      speedCard.classList.add('hidden');
    }

    const promptEl = document.getElementById('hud-prompt');
    if (data.prompt) {
      promptEl.innerHTML = data.prompt;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }
  },
  renderGarage(engine) {
    document.getElementById('garage-wallet').textContent = `$${engine.money.toLocaleString()}`;
    const list = document.getElementById('garage-list');
    list.innerHTML = '';

    CAR_CATALOG.forEach((car) => {
      const owned = engine.ownedCars.has(car.id);
      const selected = engine.selectedCarId === car.id;
      const card = document.createElement('div');
      card.className = `garage-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="garage-card-top">
          <div>
            <div class="garage-category">${car.category}</div>
            <div class="garage-name">${car.name}</div>
          </div>
          <div class="garage-price ${owned ? 'owned' : ''}">
            ${owned ? (selected ? 'SELECTED' : 'OWNED') : `$${car.price.toLocaleString()}`}
          </div>
        </div>
        <div class="garage-stats">
          <div class="stat-row"><span>Speed</span><div class="bar"><div style="width:${car.stats.speed}%"></div></div></div>
          <div class="stat-row"><span>Accel</span><div class="bar"><div style="width:${car.stats.accel}%"></div></div></div>
          <div class="stat-row"><span>Handling</span><div class="bar"><div style="width:${car.stats.handling}%"></div></div></div>
        </div>
        <button class="btn ${selected ? 'btn-secondary' : 'btn-primary'} garage-action">
          ${owned ? (selected ? 'Drive This Car' : 'Select & Drive') : `Buy $${car.price.toLocaleString()}`}
        </button>
      `;
      card.querySelector('.garage-action').addEventListener('click', () => {
        if (engine.selectOrBuyCar(car.id, engine.selectedColor)) {
          engine.closeModalToPlay();
        } else {
          ui.renderGarage(engine);
        }
      });
      list.appendChild(card);
    });

    const swatches = document.getElementById('garage-colors');
    swatches.innerHTML = '';
    CAR_COLORS.forEach((hex) => {
      const sw = document.createElement('button');
      sw.className = `color-swatch ${engine.selectedColor === hex ? 'active' : ''}`;
      sw.style.backgroundColor = hex;
      sw.addEventListener('click', () => {
        engine.recolorCurrentCar(hex);
        ui.renderGarage(engine);
      });
      swatches.appendChild(sw);
    });
  },
  renderMissions(engine) {
    const list = document.getElementById('missions-list');
    list.innerHTML = '';
    MISSION_CATALOG.forEach((m) => {
      const card = document.createElement('div');
      card.className = 'garage-card';
      card.innerHTML = `
        <div class="garage-card-top">
          <div>
            <div class="garage-category">${m.type}</div>
            <div class="garage-name">${m.title}</div>
          </div>
          <div class="garage-price">+$${m.reward}</div>
        </div>
        <div class="mission-desc">${m.desc}</div>
        <div style="font-size:11px; color:#94a3b8;">⏱ ${m.timeLimit}s • +${m.xp} XP</div>
        <button class="btn btn-primary btn-sm">START MISSION</button>
      `;
      card.querySelector('button').addEventListener('click', () => engine.selectMission(m.id));
      list.appendChild(card);
    });
  },
  renderShop(engine) {
    document.getElementById('shop-wallet').textContent = `$${engine.money.toLocaleString()}`;
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    SHOP_ITEMS.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'garage-card';
      card.innerHTML = `
        <div class="garage-card-top">
          <div>
            <div class="garage-name">${item.icon} ${item.name}</div>
            <div class="mission-desc" style="margin-top:3px;">${item.desc}</div>
          </div>
          <button class="btn btn-primary btn-sm">$${item.price}</button>
        </div>
      `;
      card.querySelector('button').addEventListener('click', () => {
        engine.buyShopItem(item.id);
        ui.renderShop(engine);
      });
      list.appendChild(card);
    });
  },
  renderCustomize(engine) {
    document.getElementById('outfit-wallet').textContent = `$${engine.money.toLocaleString()}`;
    const list = document.getElementById('outfit-list');
    list.innerHTML = '';
    OUTFIT_CATALOG.forEach((o) => {
      const owned = engine.ownedOutfits.has(o.id);
      const active = engine.selectedOutfitId === o.id;
      const card = document.createElement('div');
      card.className = `garage-card ${active ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="garage-card-top">
          <div class="garage-name">${o.name}</div>
          <div class="garage-price ${owned ? 'owned' : ''}">${owned ? (active ? 'EQUIPPED' : 'OWNED') : `$${o.price}`}</div>
        </div>
        <div class="outfit-preview">
          <span class="outfit-dot" style="background:${o.jacket}"></span>
          <span class="outfit-dot" style="background:${o.shirt}"></span>
          <span class="outfit-dot" style="background:${o.pants}"></span>
          <span class="outfit-dot" style="background:${o.shoe}"></span>
        </div>
        <button class="btn ${active ? 'btn-secondary' : 'btn-primary'} btn-sm">${owned ? 'EQUIP' : `BUY $${o.price}`}</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        engine.selectOrBuyOutfit(o.id);
        ui.renderCustomize(engine);
      });
      list.appendChild(card);
    });
  },
  renderAchievements(engine) {
    document.getElementById('ach-progress').textContent = `${engine.achievements.size} / ${ACHIEVEMENTS_CATALOG.length}`;
    const list = document.getElementById('ach-list');
    list.innerHTML = '';
    ACHIEVEMENTS_CATALOG.forEach((a) => {
      const unlocked = engine.achievements.has(a.id);
      const card = document.createElement('div');
      card.className = `garage-card ${unlocked ? 'selected' : ''}`;
      card.style.opacity = unlocked ? '1' : '0.62';
      card.innerHTML = `
        <div class="garage-card-top">
          <div class="garage-name">${a.icon} ${a.name}</div>
          <div class="garage-price ${unlocked ? 'owned' : ''}">${unlocked ? 'DONE' : `+$${a.reward}`}</div>
        </div>
        <div class="mission-desc">${a.desc}</div>
      `;
      list.appendChild(card);
    });
  }
};

const engine = new GameEngine(canvas, ui);

// Main menu buttons
document.getElementById('btn-play').addEventListener('click', () => engine.startGame());
document.getElementById('btn-menu-garage').addEventListener('click', () => engine.openGarage());
document.getElementById('btn-menu-missions').addEventListener('click', () => engine.openMissions());
document.getElementById('btn-settings').addEventListener('click', () => {
  engine.sound.init();
  engine.sound.playClick();
  previousScreen = 'menu';
  showScreen('settings');
});
document.getElementById('btn-about').addEventListener('click', () => {
  engine.sound.init();
  engine.sound.playClick();
  showScreen('about');
});
document.getElementById('btn-about-back').addEventListener('click', () => {
  engine.sound.playClick();
  showScreen('menu');
});

// HUD buttons
document.getElementById('btn-hud-missions').addEventListener('click', () => engine.openMissions());
document.getElementById('btn-hud-garage').addEventListener('click', () => engine.openGarage());
document.getElementById('btn-hud-shop').addEventListener('click', () => engine.openShop());
document.getElementById('btn-hud-outfit').addEventListener('click', () => engine.openCustomize());
document.getElementById('btn-hud-ach').addEventListener('click', () => engine.openAchievements());
document.getElementById('btn-hud-map').addEventListener('click', () => engine.openMap());
document.getElementById('btn-hud-pause').addEventListener('click', () => engine.pause());

const musicBtn = document.getElementById('btn-hud-music');
musicBtn.addEventListener('click', () => {
  engine.sound.init();
  engine.sound.resume();
  const next = !engine.sound.musicEnabled;
  engine.sound.setMusicEnabled(next);
  musicBtn.textContent = next ? '🎵' : '🔇';
  showToast(next ? 'Music Enabled' : 'Music Muted', '#a855f7');
});

// Pause buttons
document.getElementById('btn-resume').addEventListener('click', () => engine.resume());
document.getElementById('btn-pause-garage').addEventListener('click', () => engine.openGarage());
document.getElementById('btn-pause-missions').addEventListener('click', () => engine.openMissions());
document.getElementById('btn-pause-outfit').addEventListener('click', () => engine.openCustomize());
document.getElementById('btn-pause-ach').addEventListener('click', () => engine.openAchievements());
document.getElementById('btn-pause-settings').addEventListener('click', () => {
  engine.sound.playClick();
  previousScreen = 'pause';
  showScreen('settings');
});
document.getElementById('btn-pause-reset').addEventListener('click', () => engine.resetToGarage());
document.getElementById('btn-pause-menu').addEventListener('click', () => engine.goToMainMenu());

// Modal close buttons
document.getElementById('btn-garage-close').addEventListener('click', () => engine.closeModalToPlay());
document.getElementById('btn-missions-close').addEventListener('click', () => engine.closeModalToPlay());
document.getElementById('btn-shop-close').addEventListener('click', () => engine.closeModalToPlay());
document.getElementById('btn-outfit-close').addEventListener('click', () => engine.closeModalToPlay());
document.getElementById('btn-ach-close').addEventListener('click', () => engine.closeModalToPlay());
document.getElementById('btn-map-close').addEventListener('click', () => engine.closeModalToPlay());

// Settings controls
document.getElementById('btn-settings-back').addEventListener('click', () => {
  engine.sound.playClick();
  showScreen(previousScreen === 'pause' ? 'pause' : 'menu');
});
document.getElementById('set-music').addEventListener('change', (e) => {
  engine.sound.init();
  engine.sound.setMusicEnabled(e.target.checked);
  musicBtn.textContent = e.target.checked ? '🎵' : '🔇';
});
document.getElementById('set-sfx-vol').addEventListener('input', (e) => engine.sound.setSfxVolume(Number(e.target.value)));
document.getElementById('set-music-vol').addEventListener('input', (e) => engine.sound.setMusicVolume(Number(e.target.value)));
document.getElementById('set-sens').addEventListener('input', (e) => { engine.mouseSensitivity = Number(e.target.value) * 0.001; });
document.getElementById('set-quality').addEventListener('change', (e) => engine.setQuality(e.target.value));

document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.sky.setTimePreset(btn.dataset.time);
    engine.sound.playClick();
    showToast(`Time set to ${btn.textContent}`, '#f59e0b');
  });
});

document.querySelectorAll('[data-weather]').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.weather.setMode(btn.dataset.weather);
    engine.sound.playClick();
    showToast(`Weather set to ${btn.textContent}`, '#38bdf8');
  });
});

showScreen('menu');
