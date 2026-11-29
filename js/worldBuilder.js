import * as THREE from 'three';
import { createProceduralTexture } from './shaders.js';

export function buildOpenIslandWorld(worldGroup) {
  const data = {
    barrels: [],
    relics: [],
    palms: [],
    torches: [],
    beacon: null,
    boat: null,
    lavaLight: null,
    mainIslandRadius: 34.0,
    sandbarPos: new THREE.Vector3(46.0, 0, -18.0),
    sandbarRadius: 11.5,
    groundY: 1.35
  };

  // --- MAIN ISLAND TERRAIN (Expanded 34-unit radius) ---
  const sandTex = createProceduralTexture('#edd59e', '#c69f59', 'noise', 18);
  const mainBeach = new THREE.Mesh(
    new THREE.CylinderGeometry(30.5, 35.5, 1.5, 72),
    new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.05, roughness: 0.88 })
  );
  mainBeach.position.y = 0.25;
  mainBeach.receiveShadow = true;
  worldGroup.add(mainBeach);

  const grassTex = createProceduralTexture('#2f853b', '#1c5424', 'noise', 16);
  const mainMeadow = new THREE.Mesh(
    new THREE.CylinderGeometry(24.5, 27.0, 0.7, 64),
    new THREE.MeshStandardMaterial({ map: grassTex, bumpMap: grassTex, bumpScale: 0.06, roughness: 0.82 })
  );
  mainMeadow.position.y = 1.05;
  mainMeadow.receiveShadow = true;
  worldGroup.add(mainMeadow);

  // --- OFFSHORE CORAL SANDBAR ISLET (East across the lagoon) ---
  const sandbarBeach = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 12.2, 1.4, 40),
    new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.05, roughness: 0.88 })
  );
  sandbarBeach.position.set(data.sandbarPos.x, 0.22, data.sandbarPos.z);
  sandbarBeach.receiveShadow = true;
  worldGroup.add(sandbarBeach);

  const sandbarGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 7.5, 0.55, 32),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.82 })
  );
  sandbarGrass.position.set(data.sandbarPos.x, 0.98, data.sandbarPos.z);
  sandbarGrass.receiveShadow = true;
  worldGroup.add(sandbarGrass);

  // --- INSTANCED 3D LUSH GRASS ACROSS MEADOW ---
  const bladeGeo = new THREE.ConeGeometry(0.09, 0.5, 3);
  bladeGeo.translate(0, 0.25, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3da34d, roughness: 0.7 });
  const grassCount = 950;
  const instancedGrass = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < grassCount; i++) {
    const r = Math.sqrt(Math.random()) * 23.5;
    const theta = Math.random() * Math.PI * 2;
    const gx = Math.cos(theta) * r;
    const gz = Math.sin(theta) * r;
    // Skip volcano base footprint
    if (Math.hypot(gx, gz + 12) < 7.5) continue;
    dummy.position.set(gx, 1.38, gz);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.scale.setScalar(0.8 + Math.random() * 0.8);
    dummy.updateMatrix();
    instancedGrass.setMatrixAt(i, dummy.matrix);
  }
  worldGroup.add(instancedGrass);

  // --- BIOME 1: HARBOR BASE CAMP, PIER & LIGHTHOUSE (South) ---
  const woodTex = createProceduralTexture('#7c4d2b', '#4a2c16', 'wood', 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });

  // Harbor Outpost Cabin
  const cabin = new THREE.Group();
  const cabinWalls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 3.4), woodMat);
  cabinWalls.position.y = 1.25;
  cabinWalls.castShadow = true;
  cabinWalls.receiveShadow = true;
  const cabinRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.3, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 })
  );
  cabinRoof.position.y = 3.2;
  cabinRoof.rotation.y = Math.PI / 4;
  cabinRoof.castShadow = true;
  const porchLight = new THREE.PointLight(0xfbbf24, 6, 14);
  porchLight.position.set(0, 2.2, 2.2);
  cabin.add(cabinWalls, cabinRoof, porchLight);
  cabin.position.set(-5.5, 1.38, 20.5);
  worldGroup.add(cabin);

  // Wooden Pier extending into South Bay
  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 9.5), woodMat);
  pier.position.set(0, 1.15, 31.5);
  pier.castShadow = true;
  pier.receiveShadow = true;
  worldGroup.add(pier);

  const pierXs = new Array(-1.25, 1.25);
  const pierZs = new Array(28.0, 31.5, 35.0);
  pierXs.forEach(px => {
    pierZs.forEach(pz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 8), woodMat);
      post.position.set(px, 0.4, pz);
      post.castShadow = true;
      worldGroup.add(post);
    });
  });

  // Drivable Twin-Hull Speedboat moored at Pier
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.75, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.35 })
  );
  hull.castShadow = true;
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(1.34, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.35 })
  );
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.y = 0.56;
  bow.position.set(0, 0, 2.95);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.2, 4.45),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
  );
  stripe.position.y = 0.18;

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.48, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.92 })
  );
  windshield.position.set(0, 0.56, 0.6);

  const boatHeadlight = new THREE.SpotLight(0xe0f2fe, 12, 35, 0.5, 0.5, 1);
  boatHeadlight.position.set(0, 0.6, 2.2);
  boatHeadlight.target.position.set(0, 0, 15);

  boat.add(hull, bow, stripe, windshield, boatHeadlight, boatHeadlight.target);
  boat.position.set(3.2, 0.32, 33.5);
  worldGroup.add(boat);
  data.boat = boat;

  // Tall Coastal Lighthouse (Southwest headland)
  const lighthouse = new THREE.Group();
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.65, 3.0, 20), towerMat);
  lhBase.position.y = 1.5; lhBase.castShadow = true;
  const lhMid = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 2.6, 20), redBandMat);
  lhMid.position.y = 4.3; lhMid.castShadow = true;
  const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 2.2, 20), towerMat);
  lhTop.position.y = 6.7; lhTop.castShadow = true;
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.0, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.5 })
  );
  lantern.position.y = 8.3;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.3, 16), redBandMat);
  lhRoof.position.y = 9.45;

  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 8.3;
  const beaconLight = new THREE.SpotLight(0xfef08a, 22, 65, 0.45, 0.5, 1);
  beaconLight.target.position.set(30, 0, 0);
  beaconPivot.add(beaconLight, beaconLight.target);

  lighthouse.add(lhBase, lhMid, lhTop, lantern, lhRoof, beaconPivot);
  lighthouse.position.set(-19.5, 1.35, 17.5);
  worldGroup.add(lighthouse);
  data.beacon = beaconPivot;

  // --- BIOME 2: VOLCANIC CALDERA PEAK (North) ---
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.94, flatShading: true });
  const volcano = new THREE.Group();
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(9.5, 9.2, 14, 1, true), basaltMat);
  cone1.position.y = 4.6;
  cone1.castShadow = true;
  cone1.receiveShadow = true;
  const craterRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.85, 8, 14),
    basaltMat
  );
  craterRim.rotation.x = Math.PI / 2;
  craterRim.position.y = 8.8;
  const lavaPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xff5400, emissive: 0xff4500, emissiveIntensity: 3.2 })
  );
  lavaPool.rotation.x = -Math.PI / 2;
  lavaPool.position.y = 8.6;
  const lavaLight = new THREE.PointLight(0xff5400, 18, 32);
  lavaLight.position.set(0, 10.5, 0);
  volcano.add(cone1, craterRim, lavaPool, lavaLight);
  volcano.position.set(0, 1.3, -13.5);
  worldGroup.add(volcano);
  data.lavaLight = lavaLight;

  // --- BIOME 3: ANCIENT JUNGLE TEMPLE RUINS (West) ---
  const stoneTex = createProceduralTexture('#94a3b8', '#475569', 'stone', 10);
  const ruinMat = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 0.06, roughness: 0.86 });
  const temple = new THREE.Group();

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 8.5), ruinMat);
  step1.position.y = 0.55; step1.castShadow = true; step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 6.2), ruinMat);
  step2.position.y = 1.65; step2.castShadow = true; step2.receiveShadow = true;
  const step3 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.1, 4.0), ruinMat);
  step3.position.y = 2.75; step3.castShadow = true;

  // Stone Archway & Glowing Torches
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.2, 0.8), ruinMat);
  pillarL.position.set(-1.5, 4.8, 0); pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.5;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 1.1), ruinMat);
  lintel.position.set(0, 6.6, 0); lintel.castShadow = true;

  temple.add(step1, step2, step3, pillarL, pillarR, lintel);
  temple.position.set(-16.5, 1.35, -3.5);
  worldGroup.add(temple);

  // --- COASTAL BOULDERS & PALM GROVES ---
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, flatShading: true });
  const addRock = (rx, rz, rs) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), rockMat);
    rock.position.set(rx, 0.95, rz);
    rock.rotation.set(rx, rz, 0.4);
    rock.scale.y = 0.65;
    rock.castShadow = true;
    rock.receiveShadow = true;
    worldGroup.add(rock);
  };
  addRock(24.5, 11.2, 1.9);
  addRock(-25.2, -9.0, 2.1);
  addRock(15.2, -24.8, 1.8);
