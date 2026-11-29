import * as THREE from 'three';
import { createProceduralTexture } from './shaders.js';

export function buildTunaCove(worldGroup) {
  const data = {
    barrels: [],
    relics: [],
    palms: [],
    beacon: null,
    boat: null,
    streetLights: [],
    boundsRadius: 18.4,
    groundY: 1.35
  };

  const sandTex = createProceduralTexture('#edd59e', '#c69f59', 'noise', 12);
  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(16.0, 20.2, 1.45, 56),
    new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.05, roughness: 0.88 })
  );
  beach.position.y = 0.25;
  beach.receiveShadow = true;
  worldGroup.add(beach);

  const grassTex = createProceduralTexture('#2f853b', '#1c5424', 'noise', 10);
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(11.4, 13.2, 0.65, 48),
    new THREE.MeshStandardMaterial({ map: grassTex, bumpMap: grassTex, bumpScale: 0.06, roughness: 0.82 })
  );
  grass.position.y = 1.05;
  grass.receiveShadow = true;
  worldGroup.add(grass);

  const bladeGeo = new THREE.ConeGeometry(0.08, 0.45, 3);
  bladeGeo.translate(0, 0.22, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3da34d, roughness: 0.7 });
  const grassCount = 420;
  const instancedGrass = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < grassCount; i++) {
    const r = Math.sqrt(Math.random()) * 10.6;
    const theta = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(theta) * r, 1.36, Math.sin(theta) * r);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.scale.setScalar(0.75 + Math.random() * 0.7);
    dummy.updateMatrix();
    instancedGrass.setMatrixAt(i, dummy.matrix);
  }
  worldGroup.add(instancedGrass);

  const woodTex = createProceduralTexture('#7c4d2b', '#4a2c16', 'wood', 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 7.5), woodMat);
  pier.position.set(0, 1.15, 17.8);
  pier.castShadow = true;
  pier.receiveShadow = true;
  worldGroup.add(pier);

  const pierXs = [-1.05, 1.05];
  const pierZs = [15.2, 18.0, 20.8];
  pierXs.forEach(px => {
    pierZs.forEach(pz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), woodMat);
      post.position.set(px, 0.4, pz);
      post.castShadow = true;
      worldGroup.add(post);
    });
  });

  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.65, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.3 })
  );
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.18, 3.65),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
  );
  stripe.position.y = 0.15;
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.4, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 })
  );
  windshield.position.set(0, 0.48, 0.3);
  boat.add(hull, stripe, windshield);
  boat.position.set(2.5, 0.28, 19.2);
  worldGroup.add(boat);
  data.boat = boat;

  const lighthouse = new THREE.Group();
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 2.4, 20), towerMat);
  base.position.y = 1.2; base.castShadow = true;
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.0, 20), redBandMat);
  mid.position.y = 3.4; mid.castShadow = true;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.8, 20), towerMat);
  top.position.y = 5.3; top.castShadow = true;
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 })
  );
  lantern.position.y = 6.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.1, 16), redBandMat);
  roof.position.y = 7.6;

  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 6.6;
  const beaconLight = new THREE.SpotLight(0xfef08a, 16, 45, 0.42, 0.5, 1);
  beaconLight.target.position.set(20, 0, 0);
  beaconPivot.add(beaconLight, beaconLight.target);

  lighthouse.add(base, mid, top, lantern, roof, beaconPivot);
  lighthouse.position.set(-9.2, 1.32, -8.5);
  worldGroup.add(lighthouse);
  data.beacon = beaconPivot;

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, flatShading: true });
  const addRock = (rx, rz, rs) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), rockMat);
    rock.position.set(rx, 0.9, rz);
    rock.rotation.set(rx, rz, 0.4);
    rock.scale.y = 0.65;
    rock.castShadow = true;
    rock.receiveShadow = true;
    worldGroup.add(rock);
  };
  addRock(12.6, 5.2, 1.45);
  addRock(-12.2, -5.0, 1.6);
  addRock(7.2, -12.8, 1.25);
  addRock(-7.5, 12.2, 1.5);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6, side: THREE.DoubleSide });
  const addPalm = (px, pz, lx, lz) => {
    const tree = new THREE.Group();
    let parent = tree;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - i * 0.015, 0.23 - i * 0.015, 0.88, 8), barkMat);
      seg.position.y = i === 0 ? 0.4 : 0.8;
      seg.rotation.z = lx * 0.08;
      seg.rotation.x = lz * 0.08;
      seg.castShadow = true;
      parent.add(seg);
      parent = seg;
    }
    const crown = new THREE.Group();
    crown.position.y = 0.45;
    for (let i = 0; i < 7; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.68, 3.0, 4), frondMat);
      frond.scale.z = 0.16;
      frond.position.y = 0.2;
      frond.rotation.z = 1.2;
      frond.rotation.y = (i * Math.PI * 2) / 7;
      frond.castShadow = true;
      crown.add(frond);
    }
    parent.add(crown);
    tree.position.set(px, 1.3, pz);
    worldGroup.add(tree);
    data.palms.push({ crown, offset: px + pz });
  };
  addPalm(-5.8, -3.5, 0.7, 0.4);
  addPalm(6.8, -5.5, -0.7, 0.5);
  addPalm(-7.6, 4.4, 0.6, -0.6);
  addPalm(0.5, -9.2, -0.3, 0.8);
  addPalm(5.8, 7.0, -0.8, -0.4);

  const barrelMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.45, roughness: 0.35 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.3 });
  const addBarrel = (bx, bz) => {
    const b = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.25, 18), barrelMat);
    cyl.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 18), bandMat);
    b.add(cyl, band);
    b.position.set(bx, 1.98, bz);
    worldGroup.add(b);
    data.barrels.push(b);
  };
  addBarrel(5.2, -3.0);
  addBarrel(-5.2, 4.2);
  addBarrel(3.5, 6.2);
  addBarrel(-2.5, -6.5);

  const relicMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.8, metalness: 0.9, roughness: 0.1
  });
  const addRelic = (rx, rz) => {
    const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), relicMat);
    r.position.set(rx, 2.1, rz);
    worldGroup.add(r);
    data.relics.push(r);
  };
  addRelic(-8.5, -1.8);
  addRelic(8.4, 2.8);
  addRelic(0.2, -10.2);

  return data;
}

export function buildParisScene(worldGroup) {
  const data = {
    barrels: [],
    relics: [],
    palms: [],
    beacon: null,
    boat: null,
    streetLights: [],
    boundsRadius: 21.0,
    groundY: 1.0
  };

  const stoneTex = createProceduralTexture('#cbd5e1', '#64748b', 'stone', 14);
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(36, 1.2, 36),
    new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 0.04, roughness: 0.85 })
  );
  plaza.position.y = 0.4;
  plaza.receiveShadow = true;
  worldGroup.add(plaza);

  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
  [-6.5, 6.5].forEach(lx => {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 16), lawnMat);
    lawn.position.set(lx, 1.04, 4.5);
    lawn.receiveShadow = true;
    worldGroup.add(lawn);
  });

  const tower = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.72, roughness: 0.35 });
  const addLeg = (ox, oz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), ironMat);
    leg.position.set(ox * 0.78, 3.0, oz * 0.78);
    leg.rotation.z = ox > 0 ? 0.22 : -0.22;
    leg.rotation.x = oz > 0 ? -0.22 : 0.22;
    leg.castShadow = true;
    tower.add(leg);
  };
  addLeg(-2.6, -2.6);
  addLeg(2.6, -2.6);
  addLeg(-2.6, 2.6);
  addLeg(2.6, 2.6);

  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 4.4), ironMat);
  deck1.position.y = 5.8; deck1.castShadow = true;
  const midSection = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.85, 6.2, 4, 1, true), ironMat);
  midSection.position.y = 9.0; midSection.rotation.y = Math.PI / 4;
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 2.3), ironMat);
  deck2.position.y = 12.1;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 7.5, 4), ironMat);
  spire.position.y = 16.0; spire.rotation.y = Math.PI / 4;
  const beaconTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 3.0 })
  );
  beaconTip.position.y = 20.0;

  const towerGlow = new THREE.PointLight(0xfbbf24, 14, 28);
  towerGlow.position.set(0, 8.5, 0);
  tower.add(deck1, midSection, deck2, spire, beaconTip, towerGlow);
  tower.position.set(0, 1.0, -8.5);
  worldGroup.add(tower);

