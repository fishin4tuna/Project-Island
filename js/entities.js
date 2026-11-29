import * as THREE from 'three';

// --- PROCEDURAL WEB AUDIO FOLEY SYNTHESIZER ---
class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playShot(isPulse = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isPulse ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(isPulse ? 540 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playExplosion() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 0.95;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 0.9);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.95);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playRelic() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66, 1567.98].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.2, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.45);
    });
  }
}

export const sfx = new SoundEngine();

// --- ARTICULATED TACTICAL EXPLORER RIG ---
export function createExplorer() {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.88, roughness: 0.22 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.8, 0.36), coatMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.24), vestMat);
  pack.position.set(0, 1.1, -0.26);
  pack.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
  head.position.y = 1.7;
  head.castShadow = true;

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 18), hatMat);
  hatBrim.position.y = 1.87;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.24, 18), hatMat);
  hatCrown.position.y = 1.99;

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.24), pantsMat);
  leftLeg.position.set(-0.17, 0.34, 0);
  leftLeg.castShadow = true;

  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.17;

  const weapon = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.2), gunMat);
  const optic = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4 })
  );
  optic.position.set(0, 0.1, 0.05);
  weapon.add(barrel, optic);
  weapon.position.set(0.38, 1.12, 0.36);

  root.add(torso, pack, head, hatBrim, hatCrown, leftLeg, rightLeg, weapon);

  return {
    mesh: root,
    leftLeg,
    rightLeg,
    weapon,
    opticMat: optic.material
  };
}

// --- ARTICULATED GREAT WHITE SHARK ---
export function createShark() {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.22 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });

  const hull = new THREE.Mesh(new THREE.ConeGeometry(0.58, 3.0, 14), bodyMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.y = 0.72;

  const underbelly = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.7, 14), bellyMat);
  underbelly.rotation.x = Math.PI / 2;
  underbelly.position.y = -0.14;
  underbelly.scale.y = 0.55;

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.05, 4), bodyMat);
  dorsal.position.set(0, 0.58, -0.05);
  dorsal.rotation.x = -0.28;

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.05, -1.45);
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.05, 4), bodyMat);
  tailFin.rotation.x = -Math.PI / 2;
  tailFin.position.z = -0.35;
  tailPivot.add(tailFin);

  root.add(hull, underbelly, dorsal, tailPivot);
  return { mesh: root, tailPivot };
}

// --- BALLISTICS & CINEMA EXPLOSION PARTICLE SYSTEM ---
export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.tracers = [];
    this.scorches = [];
    this.flashLight = new THREE.PointLight(0xff8800, 0, 32);
    scene.add(this.flashLight);
  }

  clear() {
    this.particles.forEach(p => this.scene.remove(p));
    this.tracers.forEach(t => this.scene.remove(t.line));
    this.scorches.forEach(s => this.scene.remove(s));
    this.particles = [];
    this.tracers = [];
    this.scorches = [];
  }

  spawnTracer(startPos, endPos, isPulse = false) {
    sfx.playShot(isPulse);
    this.flashLight.color.setHex(isPulse ? 0x38bdf8 : 0xfbbf24);
    this.flashLight.position.copy(startPos);
    this.flashLight.intensity = 14;

    const geo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
    const mat = new THREE.LineBasicMaterial({ color: isPulse ? 0x7dd3fc : 0xfef08a });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.1 });
  }

  spawnExplosion(pos, groundY, isPulse = false) {
    sfx.playExplosion();
    this.flashLight.color.setHex(isPulse ? 0x0ea5e9 : 0xff5400);
    this.flashLight.position.set(pos.x, pos.y + 1.6, pos.z);
    this.flashLight.intensity = isPulse ? 30 : 24;

    const scorch = new THREE.Mesh(
      new THREE.CircleGeometry(isPulse ? 2.4 : 1.8, 22),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.72 })
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(pos.x, groundY + 0.03, pos.z);
    this.scene.add(scorch);
    this.scorches.push(scorch);

    const count = isPulse ? 46 : 34;
    for (let i = 0; i < count; i++) {
      const isSmoke = i > count * 0.6;
      const color = isSmoke
        ? 0x1e293b
        : isPulse
          ? (i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe)
          : (i % 2 === 0 ? 0xf97316 : 0xfacc15);

      const p = new THREE.Mesh(
        new THREE.DodecahedronGeometry(isSmoke ? 0.48 : 0.3, 0),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: isSmoke ? 0.68 : 1.0 })
      );
      p.position.copy(pos);
      const spread = isSmoke ? 6 : (isPulse ? 17 : 13);
      p.userData = {
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * spread,
          Math.random() * (isSmoke ? 6.5 : 11) + 2,
          (Math.random() - 0.5) * spread
        ),
        life: isSmoke ? 1.2 : 0.6,
        isSmoke
      };
      this.scene.add(p);
      this.particles.push(p);
    }
  }

  update(dt) {
    if (this.flashLight.intensity > 0) {
      this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 55);
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        this.scene.remove(this.tracers[i].line);
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.userData.life -= dt;
      if (!p.userData.isSmoke) p.userData.vel.y -= 20 * dt;
      p.position.addScaledVector(p.userData.vel, dt);
      const scale = p.userData.isSmoke
        ? (1.4 - p.userData.life) * 1.9
        : Math.max(0.01, p.userData.life * 1.85);
      p.scale.setScalar(scale);
      if (p.userData.life <= 0) {
        this.scene.remove(p);
        this.particles.splice(i, 1);
      }
    }
  }
}
