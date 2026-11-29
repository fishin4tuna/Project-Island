import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createAtmosphereSky, createOceanShader } from './shaders.js';
import { buildTunaCove, buildParisScene } from './worldBuilder.js';
import { createExplorer, createShark, EffectsManager, sfx } from './entities.js';

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0085);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 300);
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

const sky = createAtmosphereSky();
scene.add(sky.mesh);

const ocean = createOceanShader();
scene.add(ocean.mesh);

const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0xd4a373, 0.8);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
sunLight.position.set(28, 38, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 105;
const d = 28;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const explorer = createExplorer();
scene.add(explorer.mesh);

const shark = createShark();
scene.add(shark.mesh);

const fx = new EffectsManager(scene);

const state = {
  location: 'island',
  worldData: null,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  cash: 0,
  relicsFound: 0,
  parisUnlocked: false,
  hasPulseRifle: false,
  hasKevlar: false,
  timeIndex: 0,
  qualityIndex: 0,
  shake: 0,
  sharkRepelTimer: 0,
  walkCycle: 0,
  moveTarget: new THREE.Vector3(0, 1.35, 0)
};

const camState = {
  yaw: 0,
  pitch: 0.78,
  distance: 17.5,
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
  document.getElementById('relic-counter').textContent = `💎 ${state.relicsFound} / 3`;
  document.getElementById('cash-counter').textContent = `🪙 $${state.cash}`;
}

function loadLocation(loc) {
  state.location = loc;
  fx.clear();
  while (worldGroup.children.length > 0) {
    worldGroup.remove(worldGroup.children.at(0));
  }

  state.relicsFound = 0;
  if (loc === 'island') {
    state.worldData = buildTunaCove(worldGroup);
    ocean.uniforms.uRiverMode.value = 0.0;
    shark.mesh.visible = true;
    document.getElementById('location-label').textContent = 'LEG 01 // TUNA COVE';
    setObjective('Explore Tuna Cove • Tap targets to fire • Collect 3 Relics to unlock Paris');
  } else {
    state.worldData = buildParisScene(worldGroup);
    ocean.uniforms.uRiverMode.value = 1.0;
    shark.mesh.visible = false;
    document.getElementById('location-label').textContent = 'LEG 02 // PARIS, FRANCE';
    setObjective('Champ de Mars • Clear security canisters & recover 3 Parisian Clues!');
  }

  const gy = state.worldData.groundY;
  explorer.mesh.position.set(0, gy, 3.0);
  state.moveTarget.set(0, gy, 3.0);
  updateHUD();
}

loadLocation('island');

const timePresets = new Array(
  {
    icon: '☀️',
    top: 0x145da0, horizon: 0xbae6fd, fog: 0x7dd3fc,
    sunCol: 0xfffbeb, sunInt: 1.9, sunPos: new Array(28, 38, 22), hemiInt: 0.8
  },
  {
    icon: '🌅',
    top: 0x3b1d5e, horizon: 0xfb923c, fog: 0xfdba74,
    sunCol: 0xffedd5, sunInt: 1.65, sunPos: new Array(-32, 16, 24), hemiInt: 0.65
  },
  {
    icon: '🌙',
    top: 0x020617, horizon: 0x0f172a, fog: 0x091326,
    sunCol: 0x93c5fd, sunInt: 0.55, sunPos: new Array(-20, 32, -20), hemiInt: 0.35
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

const armoryModal = document.getElementById('armory-modal');
document.getElementById('nav-gear').addEventListener('click', () => {
  sfx.unlock();
  armoryModal.classList.remove('hidden');
});
document.getElementById('close-armory').addEventListener('click', () => {
  armoryModal.classList.add('hidden');
});

document.getElementById('nav-travel').addEventListener('click', () => {
  sfx.unlock();
  if (!state.parisUnlocked) {
    setObjective('Collect all 3 Golden Relics on Tuna Cove to unlock Paris!');
    return;
  }
  loadLocation(state.location === 'island' ? 'paris' : 'island');
  document.getElementById('travel-label').textContent =
    state.location === 'island' ? 'Fly to Paris' : 'Tuna Cove HQ';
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
    setObjective('Medkit used — Health restored to 100%!');
  }
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function handleTapAction(clientX, clientY) {
  sfx.unlock();
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const wd = state.worldData;
  const muzzlePos = new THREE.Vector3(
    explorer.mesh.position.x,
    explorer.mesh.position.y + 1.15,
    explorer.mesh.position.z
  );

  const hitBarrels = raycaster.intersectObjects(wd.barrels, true);
  if (hitBarrels.length > 0) {
    let target = hitBarrels.at(0).object;
    while (target.parent && !wd.barrels.includes(target)) target = target.parent;
    explorer.mesh.lookAt(target.position.x, explorer.mesh.position.y, target.position.z);
    fx.spawnTracer(muzzlePos, target.position, state.hasPulseRifle);
    fx.spawnExplosion(target.position, wd.groundY, state.hasPulseRifle);
    worldGroup.remove(target);
    wd.barrels.splice(wd.barrels.indexOf(target), 1);
    state.shake = state.hasPulseRifle ? 1.1 : 0.8;
    state.cash += 50;
    updateHUD();
    setObjective('💥 Target neutralized! +$50 bounty awarded.');
    return;
  }

  if (state.location === 'island') {
    const hitShark = raycaster.intersectObject(shark.mesh, true);
    if (hitShark.length > 0) {
      explorer.mesh.lookAt(shark.mesh.position.x, explorer.mesh.position.y, shark.mesh.position.z);
      fx.spawnTracer(muzzlePos, shark.mesh.position, state.hasPulseRifle);
      state.sharkRepelTimer = 4.5;
      state.cash += 25;
      updateHUD();
      setObjective('🔫 Direct hit! Great White repelled into deep water (+$25).');
      return;
    }
  }

  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -wd.groundY);
  const hitPoint = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
