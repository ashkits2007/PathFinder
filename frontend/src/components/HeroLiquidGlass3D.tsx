import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Sculptural optical glass shader: Fresnel edge highlights, internal reflection, subtle chromatic dispersion
const GLASS_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  void main() {
    vec3 p = position;
    // Imperceptible organic breathing on sculptural surfaces
    p += normal * sin(p.x * 2.4 + p.y * 2.0 + uTime * 0.45) * 0.018;
    vec4 worldPos = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLASS_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewDir);
    float ndv = max(dot(n, v), 0.0);

    // Chromatic Fresnel separation (subtle dispersion across RGB)
    float fresR = pow(1.0 - ndv, 2.2);
    float fresG = pow(1.0 - ndv, 2.75);
    float fresB = pow(1.0 - ndv, 3.4);

    vec3 keyDir = normalize(vec3(0.75, 0.65, 0.55));
    vec3 rimDir = normalize(vec3(-0.7, -0.4, 0.6));
    vec3 hKey = normalize(keyDir + v);
    vec3 hRim = normalize(rimDir + v);
    float specKey = pow(max(dot(n, hKey), 0.0), 42.0);
    float specRim = pow(max(dot(n, hRim), 0.0), 28.0);

    // Internal caustic reflection band sweeping gently
    float band = smoothstep(0.25, 0.85, sin(vWorldPos.x * 1.4 - vWorldPos.y * 1.1 + uTime * 0.48) * 0.5 + 0.5);

    vec3 bodyTint = vec3(0.03, 0.14, 0.12);
    vec3 dispersed = vec3(fresR * 0.34, fresG * 0.92, fresB * 0.88);
    vec3 specColor = vec3(0.78, 1.0, 0.94) * (specKey * 1.25 + specRim * 0.52);
    vec3 internal = mix(vec3(0.05, 0.48, 0.36), vec3(0.26, 0.78, 0.86), band) * (0.22 + (1.0 - ndv) * 0.32);

    vec3 col = bodyTint + internal + dispersed * 0.72 + specColor;
    float alpha = clamp(0.16 + fresG * 0.68 + specKey * 0.45, 0.0, 0.88);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Multi-layer underwater silk ribbon shader (independent speeds & colors)
const RIBBON_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uFreq;
  uniform float uAmp;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vCrest;

  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime * uSpeed + uPhase;
    float across = (uv.y - 0.5) * 2.0;

    float w1 = sin(p.x * uFreq - t + across * 0.85) * uAmp;
    float w2 = cos(p.x * (uFreq * 1.75) - t * 1.22 - across * 1.4) * (uAmp * 0.46);
    float w3 = sin(p.y * 1.1 + p.x * 0.4 - t * 0.65) * (uAmp * 0.32);

    p.y += w1 + w2;
    p.z += w3 + cos(p.x * (uFreq * 0.8) - t * 0.75) * (uAmp * 0.55);
    vCrest = clamp((w1 + w2) / (uAmp * 1.5) * 0.5 + 0.5, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  varying float vCrest;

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
    vec2 st = vec2(vUv.x * 4.5 - t * 0.45, vUv.y * 2.4);
    float w = noise(st * 1.1 + vec2(0.0, t * 0.15));
    float filament = noise(st * vec2(2.4, 4.0) + vec2(w * 1.5, -t * 0.12));
    float sheen = smoothstep(0.3, 0.9, filament * 0.65 + vCrest * 0.45);

    float edgeY = pow(sin(vUv.y * 3.14159265), 1.8);
    float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

    vec3 col = mix(uColorA, uColorB, sheen);
    col += vec3(0.6, 1.0, 0.92) * pow(sheen, 4.0) * 0.38;
    float alpha = edgeY * edgeX * uOpacity * (0.25 + sheen * 0.75);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function HeroLiquidGlass3D() {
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
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.1, 8.6);

    const heroGroup = new THREE.Group();
    heroGroup.position.set(2.0, 0.05, 0);
    scene.add(heroGroup);

    const glassMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERT,
      fragmentShader: GLASS_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });

    // Sculptural central twisted glass form (no boxy UI card slabs!)
    const knotGeo = new THREE.TorusKnotGeometry(1.18, 0.36, 160, 28, 2, 3);
    const knot = new THREE.Mesh(knotGeo, glassMat);
    knot.rotation.set(0.32, -0.5, 0.22);
    knot.renderOrder = 1;
    heroGroup.add(knot);

    // Original delicate fish, now with a clearly visible pearlescent body ombre.
    const fishCurvePoint = (u: number, out: THREE.Vector3) => {
      const p = 2;
      const q = 3;
      const r = 1.18;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      const quOverP = (q / p) * u;
      const cs = Math.cos(quOverP);
      out.set(
        r * (2 + cs) * 0.5 * cu,
        r * (2 + cs) * 0.5 * su,
        r * Math.sin(quOverP) * 0.5
      );
      return out;
    };

    const fishBodyMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vAlong;
        varying float vSide;
        void main() {
          vec3 pos = position;
          vAlong = clamp((pos.z + 0.14) / 0.29, 0.0, 1.0);
          vSide = normal.y;
          float tailMask = pow(1.0 - vAlong, 1.85);
          pos.x += sin(pos.z * 18.0 - uTime * 6.2) * 0.022 * tailMask;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vAlong;
        varying float vSide;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewDir);
          float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.25);
          vec3 keyDir = normalize(vec3(-0.38, 0.52, 0.76));
          vec3 halfDir = normalize(keyDir + v);
          float specular = pow(max(dot(n, halfDir), 0.0), 40.0);
          float flow = clamp(vAlong + 0.055 * sin(vSide * 2.6 + vAlong * 2.5), 0.0, 1.0);
          float pinkToIce = smoothstep(0.02, 0.60, flow);
          float iceToMint = smoothstep(0.42, 0.98, flow);
          vec3 blush = vec3(0.96, 0.79, 0.85);
          vec3 icy = vec3(0.72, 0.91, 0.98);
          vec3 emerald = vec3(0.31, 0.72, 0.56);
          vec3 ombre = mix(blush, icy, pinkToIce);
          ombre = mix(ombre, emerald, iceToMint * 0.78);
          vec3 pearlShift = mix(vec3(0.9, 0.75, 0.82), vec3(0.64, 0.87, 0.95), smoothstep(0.12, 0.92, fresnel + vSide * 0.12));
          float softPulse = 0.985 + sin(uTime * 1.35 - flow * 2.2) * 0.015;
          vec3 col = ombre * (0.88 + max(dot(n, keyDir), 0.0) * 0.12);
          col += pearlShift * fresnel * 0.3;
          col += vec3(0.86, 1.0, 0.97) * specular * 0.62;
          col *= softPulse;
          float alpha = clamp(0.43 + fresnel * 0.31 + specular * 0.16, 0.0, 0.9);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const fishFinMat = new THREE.MeshBasicMaterial({
      color: 0xb4e9e7,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const fishEyeMat = new THREE.MeshBasicMaterial({
      color: 0xb9f6ff,
      transparent: true,
      opacity: 0.92,
    });
    const fishGlowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float falloff = pow(max(dot(vNormal, vViewDir), 0.0), 2.6);
          float breath = 0.85 + sin(uTime * 1.9) * 0.15;
          gl_FragColor = vec4(vec3(0.32, 0.95, 0.78), falloff * 0.15 * breath);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const fishGroup = new THREE.Group();
    fishGroup.renderOrder = 0;
    const bodyPts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.012, -0.105),
      new THREE.Vector2(0.032, -0.055),
      new THREE.Vector2(0.049, 0.0),
      new THREE.Vector2(0.052, 0.05),
      new THREE.Vector2(0.04, 0.10),
      new THREE.Vector2(0.018, 0.135),
      new THREE.Vector2(0.0, 0.152),
    ];
    const fishBodyGeo = new THREE.LatheGeometry(bodyPts, 28);
    fishBodyGeo.rotateX(Math.PI / 2);
    fishBodyGeo.scale(0.62, 1.0, 1.0);
    const fishBody = new THREE.Mesh(fishBodyGeo, fishBodyMat);
    fishGroup.add(fishBody);

    const fishGlowGeo = new THREE.SphereGeometry(0.07, 20, 20);
    const fishGlow = new THREE.Mesh(fishGlowGeo, fishGlowMat);
    fishGlow.position.set(0, 0, 0.015);
    fishGroup.add(fishGlow);

    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.quadraticCurveTo(-0.045, 0.05, -0.105, 0.072);
    tailShape.quadraticCurveTo(-0.068, 0.018, -0.056, 0);
    tailShape.quadraticCurveTo(-0.068, -0.018, -0.105, -0.072);
    tailShape.quadraticCurveTo(-0.045, -0.05, 0, 0);
    const tailGeo = new THREE.ShapeGeometry(tailShape, 12);
    tailGeo.rotateY(Math.PI / 2);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.128);
    tailPivot.add(new THREE.Mesh(tailGeo, fishFinMat));
    fishGroup.add(tailPivot);

    const dorsalShape = new THREE.Shape();
    dorsalShape.moveTo(0.045, 0.04);
    dorsalShape.quadraticCurveTo(0.0, 0.095, -0.075, 0.058);
    dorsalShape.quadraticCurveTo(-0.05, 0.036, -0.065, 0.024);
    dorsalShape.lineTo(0.045, 0.04);
    const dorsalGeo = new THREE.ShapeGeometry(dorsalShape, 10);
    dorsalGeo.rotateY(-Math.PI / 2);
    const dorsalFin = new THREE.Mesh(dorsalGeo, fishFinMat);
    fishGroup.add(dorsalFin);

    const pecShape = new THREE.Shape();
    pecShape.moveTo(0, 0);
    pecShape.quadraticCurveTo(0.048, -0.01, 0.068, -0.042);
    pecShape.quadraticCurveTo(0.025, -0.038, 0, -0.012);
    const pecGeo = new THREE.ShapeGeometry(pecShape, 8);
    const leftFinPivot = new THREE.Group();
    leftFinPivot.position.set(-0.024, -0.008, 0.046);
    leftFinPivot.rotation.set(0.18, -2.3, -0.2);
    leftFinPivot.add(new THREE.Mesh(pecGeo, fishFinMat));
    fishGroup.add(leftFinPivot);
    const rightFinPivot = new THREE.Group();
    rightFinPivot.position.set(0.024, -0.008, 0.046);
    const rightFinMesh = new THREE.Mesh(pecGeo, fishFinMat);
    rightFinMesh.scale.x = -1;
    rightFinPivot.rotation.set(0.18, 2.3, 0.2);
    rightFinPivot.add(rightFinMesh);
    fishGroup.add(rightFinPivot);

    const eyeGeo = new THREE.SphereGeometry(0.0072, 12, 12);
    const leftEye = new THREE.Mesh(eyeGeo, fishEyeMat);
    leftEye.position.set(-0.017, 0.012, 0.102);
    const rightEye = new THREE.Mesh(eyeGeo, fishEyeMat);
    rightEye.position.set(0.017, 0.012, 0.102);
    fishGroup.add(leftEye, rightEye);

    knot.add(fishGroup);

    const fishPos = new THREE.Vector3();
    const fishNext = new THREE.Vector3();
    const fishPrev = new THREE.Vector3();
    const fishTangent = new THREE.Vector3();
    const fishRight = new THREE.Vector3();
    const fishUp = new THREE.Vector3();
    const fishBasis = new THREE.Matrix4();
    const worldUpRef = new THREE.Vector3(0, 0, 1);
    const altUpRef = new THREE.Vector3(0, 1, 0);
    const fishRollQuat = new THREE.Quaternion();
    const rollAxis = new THREE.Vector3(0, 0, 1);

    // Secondary irregular sculpted glass prism fragments
    const fragGeo1 = new THREE.OctahedronGeometry(0.68, 1);
    const frag1 = new THREE.Mesh(fragGeo1, glassMat);
    frag1.scale.set(0.68, 1.45, 0.52);
    frag1.position.set(-2.0, -0.7, 0.45);
    frag1.rotation.set(0.35, 0.55, 0.28);
    heroGroup.add(frag1);

    const fragGeo2 = new THREE.IcosahedronGeometry(0.46, 0);
    const frag2 = new THREE.Mesh(fragGeo2, glassMat);
    frag2.scale.set(0.85, 1.25, 0.72);
    frag2.position.set(1.85, 1.25, -0.55);
    frag2.rotation.set(-0.25, -0.35, 0.18);
    heroGroup.add(frag2);

    const fragGeo3 = new THREE.OctahedronGeometry(0.34, 0);
    const frag3 = new THREE.Mesh(fragGeo3, glassMat);
    frag3.position.set(1.4, -1.55, 0.75);
    heroGroup.add(frag3);

    // Three independent flowing silk liquid ribbons passing around the glass
    const configs = [
      {
        w: 11.5, h: 1.9, pos: [-0.2, -0.35, 0.9] as const, rot: [-0.24, 0.12, -0.22] as const,
        speed: 0.48, freq: 0.65, amp: 0.44, phase: 0.0, opacity: 0.4,
        cA: new THREE.Vector3(0.03, 0.4, 0.32), cB: new THREE.Vector3(0.32, 0.94, 0.76),
      },
      {
        w: 10.5, h: 1.45, pos: [0.35, 0.55, -0.6] as const, rot: [0.28, -0.18, 0.24] as const,
        speed: 0.31, freq: 0.82, amp: 0.34, phase: 2.1, opacity: 0.32,
        cA: new THREE.Vector3(0.04, 0.44, 0.44), cB: new THREE.Vector3(0.34, 0.88, 0.92),
      },
      {
        w: 9.8, h: 1.65, pos: [-0.5, -1.2, -0.2] as const, rot: [-0.14, 0.2, -0.08] as const,
        speed: 0.22, freq: 0.52, amp: 0.36, phase: 4.5, opacity: 0.26,
        cA: new THREE.Vector3(0.02, 0.3, 0.25), cB: new THREE.Vector3(0.24, 0.8, 0.66),
      },
    ];

    const ribGeos: THREE.PlaneGeometry[] = [];
    const ribMats: THREE.ShaderMaterial[] = [];
    for (const c of configs) {
      const geo = new THREE.PlaneGeometry(c.w, c.h, 128, 22);
      const mat = new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERT,
        fragmentShader: RIBBON_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: c.speed },
          uFreq: { value: c.freq },
          uAmp: { value: c.amp },
          uPhase: { value: c.phase },
          uOpacity: { value: c.opacity },
          uColorA: { value: c.cA },
          uColorB: { value: c.cB },
        },
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(c.pos[0], c.pos[1], c.pos[2]);
      mesh.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
      heroGroup.add(mesh);
      ribGeos.push(geo);
      ribMats.push(mat);
    }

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

    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const clock = new THREE.Clock();
    let rafId = 0;

    const renderFrame = (t: number) => {
      glassMat.uniforms.uTime.value = t;
      for (const m of ribMats) m.uniforms.uTime.value = t;

      // Update the original fish smoothly along the exact torus-knot tube path.
      const fishU = (t * 0.34) % (Math.PI * 4);
      fishCurvePoint(fishU, fishPos);
      fishCurvePoint(fishU + 0.025, fishNext);
      fishCurvePoint(fishU - 0.025, fishPrev);
      fishTangent.subVectors(fishNext, fishPrev).normalize();

      const upCandidate = Math.abs(fishTangent.dot(worldUpRef)) > 0.92 ? altUpRef : worldUpRef;
      fishRight.crossVectors(upCandidate, fishTangent).normalize();
      fishUp.crossVectors(fishTangent, fishRight).normalize();

      // Gentle radial weave staying strictly inside the 0.36 tube radius
      const weave = Math.sin(t * 1.45) * 0.032;
      fishGroup.position.copy(fishPos).addScaledVector(fishRight, weave);

      fishBasis.makeBasis(fishRight, fishUp, fishTangent);
      fishGroup.quaternion.setFromRotationMatrix(fishBasis);
      // Slight graceful bank into curvature
      fishRollQuat.setFromAxisAngle(rollAxis, Math.sin(t * 1.1) * 0.14);
      fishGroup.quaternion.multiply(fishRollQuat);

      fishBodyMat.uniforms.uTime.value = t;
      fishGlowMat.uniforms.uTime.value = t;
      tailPivot.rotation.y = Math.sin(t * 6.2 - 0.85) * 0.36;
      leftFinPivot.rotation.z = -0.2 + Math.sin(t * 4.4) * 0.16;
      rightFinPivot.rotation.z = 0.2 - Math.sin(t * 4.4 + 0.25) * 0.16;

      // Very calm sculptural drift
      knot.rotation.y = -0.5 + t * 0.06;
      knot.rotation.x = 0.32 + Math.sin(t * 0.18) * 0.08;
      frag1.position.y = -0.7 + Math.sin(t * 0.32) * 0.14;
      frag2.position.y = 1.25 + Math.cos(t * 0.28) * 0.12;
      frag3.position.y = -1.55 + Math.sin(t * 0.36 + 1.4) * 0.12;
      frag3.rotation.y = t * 0.12;

      heroGroup.rotation.y += (pointer.x * 0.16 - heroGroup.rotation.y) * 0.025;
      heroGroup.rotation.x += (pointer.y * 0.08 - heroGroup.rotation.x) * 0.025;
      renderer.render(scene, camera);
    };

    renderFrame(1.2);
    if (!reduced) {
      window.addEventListener("pointermove", onMove);
      const loop = () => {
        renderFrame(clock.getElapsedTime());
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(rafId);
      fishBodyGeo.dispose();
      fishGlowGeo.dispose();
      tailGeo.dispose();
      dorsalGeo.dispose();
      pecGeo.dispose();
      eyeGeo.dispose();
      fishBodyMat.dispose();
      fishFinMat.dispose();
      fishEyeMat.dispose();
      fishGlowMat.dispose();
      knotGeo.dispose();
      fragGeo1.dispose();
      fragGeo2.dispose();
      fragGeo3.dispose();
      glassMat.dispose();
      ribGeos.forEach((g) => g.dispose());
      ribMats.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] opacity-95"
    />
  );
}
