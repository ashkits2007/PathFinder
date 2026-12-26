import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const MOON_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = normalize(position);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MOON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
        mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x),
        f.y
      ),
      mix(
        mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
        mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p *= 2.04;
      a *= 0.48;
    }
    return v;
  }

  void main() {
    // Completely stationary celestial body with ultra-subtle ambient shift
    float hazeShift = sin(uTime * 0.22) * 0.04;
    vec3 lightDir = normalize(vec3(0.68 + hazeShift, 0.58, 0.45));
    float diff = smoothstep(-0.18, 0.95, dot(vNormal, lightDir));
    float ndv = max(dot(vNormal, vViewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 3.1);
    float broadRim = pow(1.0 - ndv, 1.8) * smoothstep(-0.2, 0.85, dot(vNormal, lightDir));

    // Static subtle geological texture (never rotates or swims)
    float surface = fbm(vLocalPos * 2.8);
    float micro = fbm(vLocalPos * 6.5) * 0.35;
    float craterShade = smoothstep(0.28, 0.82, surface + micro * 0.4);

    vec3 shadow = vec3(0.015, 0.032, 0.031);
    vec3 basalt = vec3(0.035, 0.14, 0.115);
    vec3 emeraldGlow = vec3(0.18, 0.68, 0.52);
    vec3 mintRim = vec3(0.45, 0.93, 0.78);
    vec3 tealTint = vec3(0.22, 0.72, 0.74);

    vec3 col = mix(shadow, basalt, craterShade * (0.28 + diff * 0.62));
    col += mix(emeraldGlow, tealTint, 0.3) * broadRim * 0.42;
    col += mix(mintRim, tealTint, 0.25) * fresnel * 1.15;

    // Gentle soft terminator fade
    float alpha = 0.92 - pow(1.0 - ndv, 5.5) * 0.18;
    gl_FragColor = vec4(col, alpha);
  }
`;

const HALO_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float rim = max(0.68 - dot(vNormal, vViewDir), 0.0);
    float intensity = pow(rim, 3.6);
    float breath = 0.92 + sin(uTime * 0.28) * 0.06;
    vec3 col = mix(vec3(0.05, 0.45, 0.35), vec3(0.32, 0.88, 0.76), intensity);
    gl_FragColor = vec4(col, intensity * 0.46 * breath);
  }
`;

// Flowing silk / underwater current shader with domain-warped FBM & specular caustics
const SILK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uFreq;
  uniform float uAmp;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vCrest;
  varying float vFlow;

  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime * uSpeed + uPhase;
    float across = (uv.y - 0.5) * 2.0;

    float wave1 = sin(p.x * uFreq - t + across * 0.9) * uAmp;
    float wave2 = cos(p.x * (uFreq * 1.82) - t * 1.24 - across * 1.6) * (uAmp * 0.48);
    float wave3 = sin(p.x * (uFreq * 0.55) + t * 0.62 + across * 2.1) * (uAmp * 0.36);
    float fold = sin(across * 3.14159 + sin(p.x * 0.35 - t * 0.55) * 1.1) * (uAmp * 0.52);

    p.y += wave1 + wave2 + wave3;
    p.z += fold + cos(p.x * (uFreq * 0.75) - t * 0.78) * (uAmp * 0.65);

    vCrest = clamp((wave1 + wave2 + fold) / (uAmp * 2.0) * 0.5 + 0.5, 0.0, 1.0);
    vFlow = sin(p.x * 0.9 - t * 1.35 + across * 2.4) * 0.5 + 0.5;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SILK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  varying float vCrest;
  varying float vFlow;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float t = uTime * uSpeed;
    // Domain-warped flowing silk fibers
    vec2 st = vec2(vUv.x * 5.0 - t * 0.42, vUv.y * 2.6);
    float warp = noise(st * 1.15 + vec2(0.0, t * 0.14));
    float strands = noise(st * vec2(2.6, 4.2) + vec2(warp * 1.4, -t * 0.12));
    float sheen = smoothstep(0.32, 0.88, strands * 0.65 + vCrest * 0.48);

    // Feathered silk edges with zero hard cutoff
    float edgeY = pow(sin(vUv.y * 3.14159265), 1.7);
    float edgeX = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

    vec3 col = mix(uColorA, uColorB, clamp(sheen * 0.78 + vFlow * 0.25, 0.0, 1.0));
    // Subtle specular crest highlight
    col += vec3(0.58, 0.98, 0.88) * pow(sheen, 3.8) * 0.42;

    float alpha = edgeY * edgeX * uOpacity * (0.28 + sheen * 0.72);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function EmeraldMoonScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.15, 8.2);

    const moonGroup = new THREE.Group();
    moonGroup.position.set(2.35, 0.85, -0.4);
    scene.add(moonGroup);

    // 1. Static Emerald Planetary Sphere
    const moonGeo = new THREE.SphereGeometry(2.35, 64, 64);
    const moonMat = new THREE.ShaderMaterial({
      vertexShader: MOON_VERTEX,
      fragmentShader: MOON_FRAGMENT,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
    });
    moonGroup.add(new THREE.Mesh(moonGeo, moonMat));

    // 2. Soft Stationary Atmospheric Halo
    const haloGeo = new THREE.SphereGeometry(2.85, 48, 48);
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      uniforms: { uTime: { value: 0 } },
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    moonGroup.add(new THREE.Mesh(haloGeo, haloMat));

    // 3. Three Independent Continuously Flowing Silk Liquid Layers
    const silkConfigs = [
      {
        w: 15.0,
        h: 2.3,
        pos: [1.1, -1.25, 0.7] as const,
        rot: [-0.28, 0.1, -0.14] as const,
        speed: 0.42,
        freq: 0.58,
        amp: 0.42,
        phase: 0.0,
        opacity: 0.34,
        colorA: new THREE.Vector3(0.03, 0.38, 0.3),
        colorB: new THREE.Vector3(0.28, 0.88, 0.72),
      },
      {
        w: 14.0,
        h: 1.75,
        pos: [1.4, -0.35, 1.35] as const,
        rot: [0.22, -0.14, 0.16] as const,
        speed: 0.28,
        freq: 0.72,
        amp: 0.32,
        phase: 2.4,
        opacity: 0.26,
        colorA: new THREE.Vector3(0.05, 0.44, 0.42),
        colorB: new THREE.Vector3(0.36, 0.86, 0.88),
      },
      {
        w: 13.0,
        h: 2.0,
        pos: [0.8, 1.45, -1.1] as const,
        rot: [-0.36, 0.08, -0.09] as const,
        speed: 0.19,
        freq: 0.48,
        amp: 0.38,
        phase: 4.8,
        opacity: 0.22,
        colorA: new THREE.Vector3(0.02, 0.32, 0.26),
        colorB: new THREE.Vector3(0.22, 0.78, 0.64),
      },
    ];

    const silkMeshes: THREE.Mesh[] = [];
    const silkMats: THREE.ShaderMaterial[] = [];
    const silkGeos: THREE.PlaneGeometry[] = [];

    for (const cfg of silkConfigs) {
      const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, 128, 24);
      const mat = new THREE.ShaderMaterial({
        vertexShader: SILK_VERTEX,
        fragmentShader: SILK_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: cfg.speed },
          uFreq: { value: cfg.freq },
          uAmp: { value: cfg.amp },
          uPhase: { value: cfg.phase },
          uOpacity: { value: cfg.opacity },
          uColorA: { value: cfg.colorA },
          uColorB: { value: cfg.colorB },
        },
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      scene.add(mesh);
      silkGeos.push(geo);
      silkMats.push(mat);
      silkMeshes.push(mesh);
    }

    // 4. Sparse hushed atmospheric dust (very restrained)
    const dCount = 54;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = -1.5 + Math.random() * 8.5;
      dPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    const dMat = new THREE.PointsMaterial({
      color: 0xa7f3d0,
      size: 0.028,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(dGeo, dMat));

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const clock = new THREE.Clock();
    let rafId = 0;

    const renderFrame = (t: number) => {
      moonMat.uniforms.uTime.value = t;
      haloMat.uniforms.uTime.value = t;
      for (const mat of silkMats) {
        mat.uniforms.uTime.value = t;
      }
      renderer.render(scene, camera);
    };

    renderFrame(1.5);

    if (!reduced) {
      const loop = () => {
        renderFrame(clock.getElapsedTime());
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
      moonGeo.dispose();
      moonMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      silkGeos.forEach((g) => g.dispose());
      silkMats.forEach((m) => m.dispose());
      dGeo.dispose();
      dMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-[-120px] top-[-100px] h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(110,231,183,0.34),rgba(8,66,52,0.22)_46%,transparent_72%)] blur-2xl"
      />
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-95"
    />
  );
}
