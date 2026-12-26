import './style.css';
import { CAR_CATALOG, CAR_COLORS } from './game/constants.js';
import { GameEngine } from './game/engine.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');

const screens = {
  menu: document.getElementById('screen-menu'),
  hud: document.getElementById('screen-hud'),
  pause: document.getElementById('screen-pause'),
  garage: document.getElementById('screen-garage'),
  settings: document.getElementById('screen-settings'),
  about: document.getElementById('screen-about')
};

let previousScreen = 'menu';
let toastTimer = null;

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    if (!el) return;
    if (key === name) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
}

function showToast(message, accent = '#38bdf8') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.style.borderColor = accent;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('visible');
  }, 3400);
}

const ui = {
  minimapCanvas,
  showScreen,
  showToast,
  updateHUD(data) {
    document.getElementById('hud-money').textContent = `$${data.money.toLocaleString()}`;
    document.getElementById('hud-clock').textContent = data.clock;

    // Wanted stars
    const starsEl = document.getElementById('hud-wanted');
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += `<span class="star ${i <= data.wantedLevel ? 'active' : ''}">★</span>`;
    }
    starsEl.innerHTML = starsHtml;

    // Mission card
    if (data.mission) {
      document.getElementById('mission-title').textContent = data.mission.title;
      document.getElementById('mission-desc').textContent = data.mission.desc;
      document.getElementById('mission-meta').textContent =
        `${data.missionDist}m • ${data.missionTime}s • +$${data.mission.reward}`;
    }

    // Speedometer
    const speedCard = document.getElementById('speed-card');
    if (data.inVehicle) {
      speedCard.classList.remove('hidden');
      document.getElementById('hud-speed').textContent = String(data.speedKmh);
      document.getElementById('hud-car-name').textContent = data.carName;
    } else {
      speedCard.classList.add('hidden');
    }

    // Interaction prompt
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
          ${owned ? (selected ? 'Drive This Car' : 'Select & Drive') : `Buy for $${car.price.toLocaleString()}`}
        </button>
      `;

      card.querySelector('.garage-action').addEventListener('click', () => {
        const ok = engine.selectOrBuyCar(car.id, engine.selectedColor);
        if (ok) {
          engine.closeGarage();
        } else {
          ui.renderGarage(engine);
        }
      });

      list.appendChild(card);
    });

    // Color swatches
    const swatches = document.getElementById('garage-colors');
    swatches.innerHTML = '';
    CAR_COLORS.forEach((hex) => {
      const sw = document.createElement('button');
      sw.className = `color-swatch ${engine.selectedColor === hex ? 'active' : ''}`;
      sw.style.backgroundColor = hex;
      sw.title = hex;
      sw.addEventListener('click', () => {
        engine.recolorCurrentCar(hex);
        ui.renderGarage(engine);
      });
      swatches.appendChild(sw);
    });
  }
};

const engine = new GameEngine(canvas, ui);

// Main menu buttons
document.getElementById('btn-play').addEventListener('click', () => engine.startGame());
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
document.getElementById('btn-hud-garage').addEventListener('click', () => engine.openGarage());
document.getElementById('btn-hud-pause').addEventListener('click', () => engine.pause());

const musicBtn = document.getElementById('btn-hud-music');
function toggleMusic() {
  engine.sound.init();
  engine.sound.resume();
  const next = !engine.sound.musicEnabled;
  engine.sound.setMusicEnabled(next);
  musicBtn.textContent = next ? '🎵' : '🔇';
  showToast(next ? 'Music Enabled' : 'Music Muted', '#a855f7');
}
musicBtn.addEventListener('click', toggleMusic);
ui.onToggleMusic = toggleMusic;

// Pause menu buttons
document.getElementById('btn-resume').addEventListener('click', () => engine.resume());
document.getElementById('btn-pause-garage').addEventListener('click', () => engine.openGarage());
document.getElementById('btn-pause-settings').addEventListener('click', () => {
  engine.sound.playClick();
  previousScreen = 'pause';
  showScreen('settings');
});
document.getElementById('btn-pause-reset').addEventListener('click', () => engine.resetToGarage());
document.getElementById('btn-pause-menu').addEventListener('click', () => engine.goToMainMenu());

// Garage close
document.getElementById('btn-garage-close').addEventListener('click', () => engine.closeGarage());

// Settings controls
document.getElementById('btn-settings-back').addEventListener('click', () => {
  engine.sound.playClick();
  if (previousScreen === 'pause') showScreen('pause');
  else showScreen('menu');
});

document.getElementById('set-music').addEventListener('change', (e) => {
  engine.sound.init();
  engine.sound.setMusicEnabled(e.target.checked);
  musicBtn.textContent = e.target.checked ? '🎵' : '🔇';
});
document.getElementById('set-sfx-vol').addEventListener('input', (e) => {
  engine.sound.setSfxVolume(Number(e.target.value));
});
document.getElementById('set-music-vol').addEventListener('input', (e) => {
  engine.sound.setMusicVolume(Number(e.target.value));
});
document.getElementById('set-sens').addEventListener('input', (e) => {
  engine.mouseSensitivity = Number(e.target.value) * 0.001;
});
document.getElementById('set-quality').addEventListener('change', (e) => {
  engine.setQuality(e.target.value);
});

document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.sky.setTimePreset(btn.dataset.time);
    engine.sound.playClick();
    showToast(`Time set to ${btn.textContent}`, '#f59e0b');
  });
});

// Start on main menu with live 3D city flyover
showScreen('menu');
