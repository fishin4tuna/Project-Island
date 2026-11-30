import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createAtmosphereSky, createOceanShader } from './shaders.js';
import { buildOpenIslandWorld } from './worldBuilder.js';
import { createExplorer, createShark, EffectsManager, sfx } from './entities.js';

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

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const worldData = buildOpenIslandWorld(worldGroup);

const explorer = createExplorer();
explorer.mesh.position.set(0, worldData.groundY, 22.0);
scene.add(explorer.mesh);

function buildPirateSentry(homePos) {
  const root = new THREE.Group();
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.55 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.85, roughness: 0.25 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.82, 0.38), vestMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.4), sashMat);
  sash.position.y = 0.72;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
  head.position.y = 1.7;

  const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 16), sashMat);
  bandana.position.y = 1.84;

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.24), pantsMat);
  leftLeg.position.set(-0.17, 0.34, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.17;

  const musket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.25), gunMat);
  musket.position.set(0.38, 1.12, 0.38);

  const laserGeo = new THREE.CylinderGeometry(0.015, 0.015, 7.5, 6);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, 3.75);
  const laserSight = new THREE.Mesh(
    laserGeo,
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65 })
  );
  laserSight.position.set(0.38, 1.15, 0.95);

  root.add(torso, sash, head, bandana, leftLeg, rightLeg, musket, laserSight);
  root.position.copy(homePos);

  return {
    mesh: root,
    homePos: homePos.clone(),
    leftLeg,
    rightLeg,
    cooldown: 1.5 + Math.random(),
    patrolAngle: Math.random() * Math.PI * 2
  };
}

const pirates = [];
(worldData.pirateSpawns || []).forEach(pos => {
  const guard = buildPirateSentry(pos);
  worldGroup.add(guard.mesh);
  pirates.push(guard);
});

const shark = createShark();
scene.add(shark.mesh);

const fx = new EffectsManager(scene);
const wakeParticles = [];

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
    setObjective('🚤 Piloting Speedboat! Tap the ocean to visit Shipwreck Cove or East Sandbar!');
  } else {
    let landingPoint = null;
    for (let r = 2.5; r <= 7.5; r += 1.25) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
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
    setObjective('🧭 Disembarked on shore! Watch out for Pirate Sentries guarding the ruins.');
  }
}

document.getElementById('nav-boat').addEventListener('click', boardOrDisembarkBoat);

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

const armoryModal = document.getElementById('armory-modal');
document.getElementById('nav-gear').addEventListener('click', () => {
  sfx.unlock();
  armoryModal.classList.remove('hidden');
});
