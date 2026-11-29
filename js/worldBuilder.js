import * as THREE from 'three';
import { createProceduralTexture } from './shaders.js';

export function buildOpenIslandWorld(worldGroup) {
  const data = {
    barrels: [],
    relics: [],
    palms: [],
    torches: [],
    pedestals: [],
    pirateSpawns: [],
    beacon: null,
    boat: null,
    lavaLight: null,
    mainIslandRadius: 34.0,
    sandbarPos: new THREE.Vector3(46.0, 0, -18.0),
    sandbarRadius: 11.5,
    groundY: 1.35
  };

  // --- MAIN ISLAND TERRAIN (34-unit radius) ---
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
    if (Math.hypot(gx, gz + 12) < 7.5) continue;
    dummy.position.set(gx, 1.38, gz);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.scale.setScalar(0.8 + Math.random() * 0.8);
    dummy.updateMatrix();
    instancedGrass.setMatrixAt(i, dummy.matrix);
  }
  worldGroup.add(instancedGrass);

  // --- BIOME 1: HARBOR TIKI VILLAGE, WATCHTOWER, PIER & LIGHTHOUSE (South) ---
  const woodTex = createProceduralTexture('#7c4d2b', '#4a2c16', 'wood', 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 });

  const buildHut = (hx, hz, rotY, roofHex = 0x991b1b) => {
    const hut = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 3.2), woodMat);
    walls.position.y = 1.2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 1.65, 4),
      new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.75 })
    );
    roof.position.y = 3.15;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const lantern = new THREE.PointLight(0xfbbf24, 5, 13);
    lantern.position.set(0, 2.1, 2.0);
    hut.add(walls, roof, lantern);
    hut.position.set(hx, 1.38, hz);
    hut.rotation.y = rotY;
    worldGroup.add(hut);
  };

  buildHut(-6.2, 20.5, 0.25, 0x991b1b);
  buildHut(6.5, 21.0, -0.35, 0xb45309);

  // Wooden Harbor Watchtower
  const watchtower = new THREE.Group();
  const legCoords = new Array([-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]);
  legCoords.forEach(pair => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.4, 8), woodMat);
    leg.position.set(pair.at(0), 2.7, pair.at(1));
    leg.castShadow = true;
    watchtower.add(leg);
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.6), woodMat);
  deck.position.y = 5.3; deck.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), thatchMat);
  canopy.position.y = 7.4; canopy.rotation.y = Math.PI / 4;
  watchtower.add(deck, canopy);
  watchtower.position.set(11.5, 1.38, 18.5);
  worldGroup.add(watchtower);

  // Golden Relic Monument Plaza (Lights up as relics are recovered!)
  const stoneTex = createProceduralTexture('#94a3b8', '#475569', 'stone', 10);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 0.06, roughness: 0.86 });
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.25, 24), stoneMat);
  plazaBase.position.set(0, 1.45, 15.5);
  plazaBase.receiveShadow = true;
  worldGroup.add(plazaBase);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.95, 12), stoneMat);
    ped.position.set(Math.cos(angle) * 2.6, 1.95, 15.5 + Math.sin(angle) * 2.6);
    ped.castShadow = true;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0x334155, emissive: 0xf59e0b, emissiveIntensity: 0.0, metalness: 0.9, roughness: 0.15
      })
    );
    orb.position.set(ped.position.x, 2.75, ped.position.z);
    worldGroup.add(ped, orb);
    data.pedestals.push(orb);
  }

  // Flickering Tiki Torches along Harbor Path
  const addTorch = (tx, tz) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 6), woodMat);
    pole.position.set(tx, 2.25, tz);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.38, 6),
      new THREE.MeshStandardMaterial({ color: 0xff9e00, emissive: 0xff5400, emissiveIntensity: 2.8 })
    );
    flame.position.set(tx, 3.3, tz);
    const tLight = new THREE.PointLight(0xff7b00, 3.5, 9);
    tLight.position.set(tx, 3.4, tz);
    worldGroup.add(pole, flame, tLight);
    data.torches.push({ flame, light: tLight, phase: tx + tz });
  };
  addTorch(-2.4, 24.5);
  addTorch(2.4, 24.5);
  addTorch(-3.2, 19.5);
  addTorch(3.2, 19.5);

  // Wooden Pier & Speedboat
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

  // Coastal Lighthouse (Southwest headland)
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

  // --- SUNKEN PIRATE GALLEON SHIPWRECK (Shipwreck Cove - East Lagoon) ---
  const wreck = new THREE.Group();
