import * as THREE from 'three';

export function createProceduralTexture(baseHex, accentHex, mode = 'noise', repeat = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (mode === 'stone') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let y = 0; y < 512; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 512; x += 64) {
        ctx.strokeRect(x + offset, y, 64, 32);
      }
    }
  } else if (mode === 'wood') {
    ctx.fillStyle = accentHex;
    for (let y = 0; y < 512; y += 16) {
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, y, 512, 2);
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.08;
        ctx.fillRect(Math.random() * 512, y + 3, 45, 2);
      }
    }
  } else {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 12000; i++) {
      ctx.globalAlpha = Math.random() * 0.24;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  return tex;
}

export function createAtmosphereSky() {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x145da0) },
    uHorizonColor: { value: new THREE.Color(0xbae6fd) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xfffbeb) }
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.52));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunAmt, 18.0) * 0.45;
        sky += vec3(1.0, 0.98, 0.9) * smoothstep(0.997, 0.9995, sunAmt) * 2.2;
        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 20), mat);
  return { mesh, uniforms };
}

export function createOceanShader() {
  const uniforms = {
    uTime: { value: 0 },
    uIslandRadius: { value: 18.5 },
    uRiverMode: { value: 0.0 },
    uDeepColor: { value: new THREE.Color(0x032539) },
    uShallowColor: { value: new THREE.Color(0x0ea5e9) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      uniform float uRiverMode;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float amp = mix(0.22, 0.06, uRiverMode);
        float w1 = sin(wp.x * 0.38 + uTime * 2.1) * amp;
        float w2 = cos(wp.z * 0.42 + uTime * 1.7) * amp;
        float w3 = sin((wp.x + wp.z) * 0.75 - uTime * 2.9) * (amp * 0.45);
        wp.y += w1 + w2 + w3;

        float dx = cos(wp.x * 0.38 + uTime * 2.1) * 0.38 * amp;
        float dz = -sin(wp.z * 0.42 + uTime * 1.7) * 0.42 * amp;
        vNormal = normalize(vec3(-dx, 1.0, -dz));
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIslandRadius;
      uniform float uRiverMode;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        float dist = length(vWorldPos.xz);
        float shallow = mix(1.0 - smoothstep(14.5, 27.0, dist), 0.35, uRiverMode);
        vec3 col = mix(uDeepColor, uShallowColor, shallow);

        // Fresnel sky reflection
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0);
        col = mix(col, vec3(0.75, 0.92, 1.0), fresnel * 0.48);

        // Specular sun sparkle
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(vNormal, halfVec), 0.0), 96.0);
        col += vec3(1.0, 0.96, 0.85) * spec * 1.4;

        // Animated shoreline foam (disabled in Paris river mode)
        if (uRiverMode < 0.5) {
          float surf = sin(dist * 2.6 - uTime * 3.6) * 0.5 + 0.5;
          float foamBand = smoothstep(uIslandRadius + 0.8, uIslandRadius - 1.8, dist) *
                           smoothstep(14.6, 16.5, dist);
          col = mix(col, vec3(0.96, 0.99, 1.0), foamBand * surf * 0.85);
        }

        gl_FragColor = vec4(col, 0.93);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 140, 140), mat);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, uniforms };
}
