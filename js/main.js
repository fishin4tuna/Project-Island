import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createAtmosphereSky, createOceanShader } from './shaders.js';
import { buildOpenIslandWorld } from './worldBuilder.js';
import { createExplorer, createShark, EffectsManager, sfx } from './entities.js';

// --- RENDERER & POST-PROCESSING ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0068);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 350);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.55, 0.4, 0.85
);
composer.addPass(bloomPass);

// --- ATMOSPHERE, OCEAN & LIGHTING ---
const sky = createAtmosphereSky();
scene.add(sky.mesh);

const ocean = createOceanShader();
ocean.uniforms.uIslandRadius.value = 34.0;
scene.add(ocean.mesh);

const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0xd4a373, 0.82);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.95);
sunLight.position.set(35, 48, 28);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 140;
const d = 44;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// --- WORLD & ENTITIES ---
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const worldData = buildOpenIslandWorld(worldGroup);

const explorer = createExplorer();
explorer.mesh.position.set(0, worldData.groundY, 22.0);
scene.add(explorer.mesh);

const shark = createShark();
scene.add(shark.mesh);

const fx = new EffectsManager(scene);
const wakeParticles = [];

// --- GAME STATE ---
const state = {
  inBoat: false,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  cash: 0,
  relicsFound: 0,
  hasPulseRifle: false,
  hasTurboBoat: false,
  hasKevlar: false,
  timeIndex: 0,
  qualityIndex: 0,
  shake: 0,
  sharkRepelTimer: 0,
  walkCycle: 0,
  moveTarget: new THREE.Vector3(0, worldData.groundY, 22.0),
  boatTarget: null
};

const camState = {
  yaw: 0,
  pitch: 0.78,
  distance: 19.5,
  isDragging: false,
  dragMoved: false,
  lastX: 0,
  lastY: 0,
  pinchDist: 0
};

function setObjective(text) {
  document.getElementById('objective-text').textContent = text;
}

function updateHUD() {
  document.getElementById('hp-fill').style.width = `${(state.hp / state.maxHp) * 100}%`;
  document.getElementById('stam-fill').style.width = `${state.stamina}%`;
  document.getElementById('relic-counter').textContent = `💎 ${state.relicsFound} / 6`;
  document.getElementById('cash-counter').textContent = `🪙 $${state.cash}`;
}

function isWalkableLand(x, z) {
  const onMain = Math.hypot(x, z) <= worldData.mainIslandRadius;
  const onPier = Math.abs(x) <= 1.8 && z >= 26.5 && z <= 36.2;
  const onSandbar = Math.hypot(x - worldData.sandbarPos.x, z - worldData.sandbarPos.z) <= worldData.sandbarRadius;
  return onMain || onPier || onSandbar;
}

function boardOrDisembarkBoat() {
  sfx.unlock();
  const boat = worldData.boat;

  if (!state.inBoat) {
    // Board speedboat if nearby OR quick-board from Harbor Pier
    const distToBoat = explorer.mesh.position.distanceTo(boat.position);
    if (distToBoat > 14.0 && Math.hypot(explorer.mesh.position.x, explorer.mesh.position.z - 28) > 12.0) {
      setObjective('🚤 Walk closer to the shoreline or pier to board your speedboat!');
      return;
    }
    state.inBoat = true;
    state.boatTarget = null;
    explorer.mesh.position.set(boat.position.x, boat.position.y + 0.35, boat.position.z);
    document.getElementById('mode-label').textContent = 'Piloting';
    document.getElementById('boat-label').textContent = 'Disembark';
    document.getElementById('location-label').textContent = 'OPEN LAGOON // SPEEDBOAT';
    setObjective('🚤 Piloting Speedboat! Tap anywhere on the ocean to steer toward the East Sandbar!');
  } else {
    // Disembark onto nearest beach/sandbar if close to shore
    const angles = 16;
    let landingPoint = null;
    for (let r = 2.5; r <= 7.5; r += 1.25) {
      for (let i = 0; i < angles; i++) {
        const a = (i / angles) * Math.PI * 2;
        const tx = boat.position.x + Math.cos(a) * r;
        const tz = boat.position.z + Math.sin(a) * r;
        if (isWalkableLand(tx, tz)) {
          landingPoint = new THREE.Vector3(tx, worldData.groundY, tz);
          break;
        }
      }
      if (landingPoint) break;
    }

    if (!landingPoint) {
      setObjective('🌊 Steer closer to a sandy beach, pier, or the East Sandbar to disembark!');
      return;
    }

    state.inBoat = false;
    state.boatTarget = null;
    explorer.mesh.position.copy(landingPoint);
    state.moveTarget.copy(landingPoint);
    document.getElementById('mode-label').textContent = 'On Foot';
    document.getElementById('boat-label').textContent = 'Board Boat';
    document.getElementById('location-label').textContent = 'EXPLORING // TUNA ISLAND';
    setObjective('🧭 Disembarked on shore! Tap land to explore or tap targets to fire.');
  }
}

document.getElementById('nav-boat').addEventListener('click', boardOrDisembarkBoat);

// --- TIME OF DAY & GRAPHICS QUALITY CONTROLS ---
const timePresets = new Array(
  {
    icon: '☀️',
    top: 0x145da0, horizon: 0xbae6fd, fog: 0x7dd3fc,
    sunCol: 0xfffbeb, sunInt: 1.95, sunPos: new Array(35, 48, 28), hemiInt: 0.82
  },
  {
    icon: '🌅',
    top: 0x3b1d5e, horizon: 0xfb923c, fog: 0xfdba74,
    sunCol: 0xffedd5, sunInt: 1.65, sunPos: new Array(-42, 18, 30), hemiInt: 0.65
  },
  {
    icon: '🌙',
    top: 0x020617, horizon: 0x0f172a, fog: 0x091326,
    sunCol: 0x93c5fd, sunInt: 0.55, sunPos: new Array(-28, 38, -28), hemiInt: 0.35
  }
);

document.getElementById('btn-time').addEventListener('click', () => {
  sfx.unlock();
  state.timeIndex = (state.timeIndex + 1) % timePresets.length;
  const p = timePresets.at(state.timeIndex);
  document.getElementById('btn-time').textContent = p.icon;
  sky.uniforms.uTopColor.value.setHex(p.top);
  sky.uniforms.uHorizonColor.value.setHex(p.horizon);
  scene.fog.color.setHex(p.fog);
  sunLight.color.setHex(p.sunCol);
  sunLight.intensity = p.sunInt;
  sunLight.position.set(...p.sunPos);
  sky.uniforms.uSunDir.value.copy(sunLight.position).normalize();
  ocean.uniforms.uSunDir.value.copy(sunLight.position).normalize();
  hemiLight.intensity = p.hemiInt;
});

const qualityTiers = new Array('ULTRA', 'HIGH', 'PERF');
document.getElementById('btn-quality').addEventListener('click', () => {
  sfx.unlock();
  state.qualityIndex = (state.qualityIndex + 1) % qualityTiers.length;
  const tier = qualityTiers.at(state.qualityIndex);
  document.getElementById('btn-quality').textContent = tier;

  if (tier === 'ULTRA') {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    bloomPass.enabled = true;
  } else if (tier === 'HIGH') {
    renderer.setPixelRatio(1.25);
    renderer.shadowMap.enabled = true;
    bloomPass.enabled = false;
  } else {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    bloomPass.enabled = false;
  }
});

// --- ARMORY & UPGRADE SHOP ---
const armoryModal = document.getElementById('armory-modal');
document.getElementById('nav-gear').addEventListener('click', () => {
  sfx.unlock();
  armoryModal.classList.remove('hidden');
});
document.getElementById('close-armory').addEventListener('click', () => {
  armoryModal.classList.add('hidden');
});

document.getElementById('buy-rifle').addEventListener('click', () => {
  if (state.hasPulseRifle) return;
  if (state.cash >= 150) {
    state.cash -= 150;
    state.hasPulseRifle = true;
    explorer.opticMat.color.setHex(0xf43f5e);
    explorer.opticMat.emissive.setHex(0xe11d48);
    document.getElementById('weapon-label').textContent = 'Pulse Rifle';
    document.getElementById('buy-rifle').textContent = 'EQUIPPED';
    updateHUD();
    setObjective('Heavy Pulse Rifle equipped! Blast radius & velocity upgraded.');
  } else {
    setObjective('Need $150! Detonate barrels & collect relics to earn cash.');
  }
});

document.getElementById('buy-turbo').addEventListener('click', () => {
  if (state.hasTurboBoat) return;
  if (state.cash >= 120) {
    state.cash -= 120;
    state.hasTurboBoat = true;
    document.getElementById('buy-turbo').textContent = 'EQUIPPED';
    updateHUD();
    setObjective('🚤 Twin-Turbo Boat Engine installed! Top speed doubled.');
  } else {
    setObjective('Need $120 for Twin-Turbo Boat Engine.');
  }
});

document.getElementById('buy-armor').addEventListener('click', () => {
  if (state.hasKevlar) return;
  if (state.cash >= 100) {
    state.cash -= 100;
    state.hasKevlar = true;
    state.maxHp = 150;
    state.hp = 150;
    document.getElementById('buy-armor').textContent = 'EQUIPPED';
    updateHUD();
    setObjective('Kevlar Vest equipped! Max HP increased to 150.');
  } else {
    setObjective('Need $100 for Kevlar Vest.');
  }
});

document.getElementById('buy-med').addEventListener('click', () => {
  if (state.cash >= 50 && state.hp < state.maxHp) {
    state.cash -= 50;
    state.hp = state.maxHp;
    updateHUD();
