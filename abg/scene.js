// The ABG logo as a 3D world. Scrolling moves the camera along the story:
// the agent's request leaves the first dot, is checked at the gateway,
// touches the trap and turns it red, then the analyst's screens appear.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const canvas = document.getElementById('scene');
const track = document.querySelector('.story-track');
const stories = [...document.querySelectorAll('.story')].map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to }));
const bar = document.querySelector('.progress i');
const flash = document.querySelector('.flash');

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const ramp = (p, a, b) => smooth((p - a) / (b - a));
const bump = (p, c, w) => Math.max(0, 1 - Math.abs(p - c) / w);

if (!root.classList.contains('static')) start();

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    root.classList.add('static');
    return;
  }
  window.ABG3D = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const BG = new THREE.Color('#0F1114');
  const RED_BG = new THREE.Color('#2B0E12');
  scene.background = BG.clone();
  scene.fog = new THREE.Fog(BG.clone(), 50, 160);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.6);
  key.position.set(-10, 18, 22);
  scene.add(key);

  const SAND = new THREE.Color('#E6B85C');
  const RED = new THREE.Color('#B23A3F');
  const metal = () => new THREE.MeshStandardMaterial({ color: SAND, metalness: 0.6, roughness: 0.3, emissive: SAND, emissiveIntensity: 0.1 });

  // The logo: two dots, the connectors, and the dashed trap ring with its red core.
  const A = -12, G = 0, T = 12, R = 3, RING = 3.5;
  const logo = new THREE.Group();
  scene.add(logo);
  const ball = new THREE.SphereGeometry(R, 64, 48);
  const agent = new THREE.Mesh(ball, metal());
  agent.position.x = A;
  const gate = new THREE.Mesh(ball, metal());
  gate.position.x = G;
  const barGeo = new THREE.CapsuleGeometry(0.42, 4.4, 8, 24);
  const bar1 = new THREE.Mesh(barGeo, metal());
  const bar2 = new THREE.Mesh(barGeo, metal());
  bar1.rotation.z = bar2.rotation.z = Math.PI / 2;
  bar1.position.x = (A + G) / 2;
  bar2.position.x = (G + R + T - RING) / 2;
  const ring = new THREE.Group();
  ring.position.x = T;
  const ringMat = metal();
  const N = 16;
  const dashGeo = new THREE.TorusGeometry(RING, 0.32, 12, 16, (Math.PI * 2 / N) * 0.55);
  for (let i = 0; i < N; i++) {
    const d = new THREE.Mesh(dashGeo, ringMat);
    d.rotation.z = (i / N) * Math.PI * 2;
    ring.add(d);
  }
  const coreMat = new THREE.MeshStandardMaterial({ color: '#6E1A1F', emissive: RED, emissiveIntensity: 0.6, metalness: 0.1, roughness: 0.45 });
  coreMat.envMapIntensity = 0.25;
  coreMat.toneMapped = false;
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.35, 48, 32), coreMat);
  core.position.x = T;
  const redLight = new THREE.PointLight(RED, 0, 40, 1.6);
  redLight.position.set(T - 2, 1, 6);
  logo.add(agent, gate, bar1, bar2, ring, core, redLight);

  // A thin ring that sweeps around the gateway while a request passes through it.
  const scan = new THREE.Mesh(new THREE.TorusGeometry(R + 0.55, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: SAND, transparent: true, opacity: 0 }));
  scan.position.x = G;
  logo.add(scan);

  // The request's path: it rolls over the top of each dot, then drops into the trap.
  const pts = [];
  for (let i = 0; i <= 120; i++) {
    const x = A + (T - A) * (i / 120);
    const over = (cx) => { const r = R + 0.6, dx = x - cx; return Math.abs(dx) < r ? Math.sqrt(r * r - dx * dx) : 0; };
    let y = Math.max(1.05, over(A), over(G));
    if (x > T - RING - 1) y *= 1 - smooth((x - (T - RING - 1)) / (RING + 1));
    pts.push(new THREE.Vector3(x, y, 0.4 * smooth((x - (T - RING - 1)) / (RING + 1))));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const pathGeo = new THREE.TubeGeometry(curve, 400, 0.06, 6, false);
  logo.add(new THREE.Mesh(pathGeo, new THREE.MeshBasicMaterial({ color: SAND, transparent: true, opacity: 0.18 })));
  const trailGeo = new THREE.TubeGeometry(curve, 400, 0.11, 8, false);
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  logo.add(trail);
  const trailCount = trailGeo.index.count;

  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,236,190,1)');
    r.addColorStop(0.25, 'rgba(230,184,92,.55)');
    r.addColorStop(1, 'rgba(230,184,92,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const runner = new THREE.Group();
  runner.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4dc })));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(4.2);
  runner.add(glow);
  const runLight = new THREE.PointLight(0xffd58a, 30, 18, 1.8);
  runner.add(runLight);
  logo.add(runner);

  // Dust in the air, for depth.
  const dust = (() => {
    const n = 1100, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 2] = -90 + Math.random() * 110;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xb59a62, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false }));
  })();
  scene.add(dust);

  // The analyst's screens: real screenshots from the demo, floating above the logo.
  const loader = new THREE.TextureLoader();
  const screens = ['img/alert.jpg', 'img/investigation.jpg', 'img/log.jpg'].map((src, i) => {
    const g = new THREE.Group();
    const tex = loader.load(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const w = 10, h = w * (i === 1 ? 760 : 790) / 1420;
    const img = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false }));
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.35, h + 0.35), new THREE.MeshBasicMaterial({ color: 0x2a3446, transparent: true, opacity: 0 }));
    frame.position.z = -0.02;
    g.add(frame, img);
    g.userData = { img, frame, h };
    scene.add(g);
    return g;
  });
  const SCREEN_Y = 10, SCREEN_Z = -16;

  // Camera stops. Between 0.08 and 0.6 the camera follows the request instead.
  let portrait = false;
  const stops = () => [
    { p: 0.0, pos: [0, 0, 42], look: [0, -6, 0] },
    { p: 0.08, pos: [0, 1, 38], look: [0, -5, 0] },
    { p: 0.6, pos: [6, 4, 16], look: [10, 2, 0] },
    { p: 0.68, pos: [0, SCREEN_Y + 2.6, 13], look: [0, SCREEN_Y - 1.4, SCREEN_Z] },
    { p: 0.78, pos: [0, SCREEN_Y + 2.8, 11], look: [0, SCREEN_Y - 1.4, SCREEN_Z] },
    { p: 0.86, pos: [0, 2, 44], look: [0, -6, 0] },
    { p: 1.0, pos: [0, 0, 40], look: [0, -6.5, 0] },
  ];
  const v = (a) => new THREE.Vector3(...a);
  const staticCam = (p, pos, look) => {
    const s = stops();
    let i = 0;
    while (i < s.length - 2 && p > s[i + 1].p) i++;
    const a = s[i], b = s[i + 1];
    const t = smooth((p - a.p) / (b.p - a.p));
    pos.copy(v(a.pos)).lerp(v(b.pos), t);
    look.copy(v(a.look)).lerp(v(b.look), t);
    if (portrait) { const off = pos.clone().sub(look); pos.copy(look).add(off.multiplyScalar(2.3)); }
  };

  const layoutScreens = () => {
    screens.forEach((g, i) => {
      if (portrait) g.userData.home = new THREE.Vector3(0, SCREEN_Y + (1 - i) * 6.6, SCREEN_Z);
      else g.userData.home = new THREE.Vector3((1 - i) * 12, SCREEN_Y, SCREEN_Z);
      g.rotation.y = portrait ? 0 : (i - 1) * 0.12;
    });
  };

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.9;
    camera.fov = portrait ? 46 : 38;
    camera.updateProjectionMatrix();
    layoutScreens();
  };
  addEventListener('resize', resize);
  resize();

  const shotNames = [...document.querySelectorAll('.shot-links button')];
  let current = -1, screensOn = false;
  let pTarget = 0, p = 0;
  const readScroll = () => {
    const max = track.offsetHeight - innerHeight;
    pTarget = clamp01(scrollY / Math.max(1, max));
  };
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();
  p = pTarget;

  let mx = 0, my = 0, smx = 0, smy = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const fPos = new THREE.Vector3(), fLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const t0 = performance.now();
  let last = t0;

  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    p += (pTarget - p) * (1 - Math.exp(-dt * 3));

    // Story text and progress bar.
    for (const s of stories) {
      const fadeIn = s.from <= 0 ? 1 : ramp(p, s.from, s.from + 0.025);
      const fadeOut = 1 - ramp(p, s.to - 0.025, s.to);
      const o = Math.min(fadeIn, fadeOut);
      s.el.style.opacity = o.toFixed(3);
      s.el.style.translate = `0 ${((1 - o) * 24).toFixed(1)}px`;
      s.el.classList.toggle('live', o > 0.5);
    }
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (scrollY > track.offsetHeight) return;

    // Opening: the logo builds itself, like the 2D logo animation.
    const intro = (a, b) => smooth((t - a) / (b - a));
    agent.scale.setScalar(Math.max(0.001, intro(0.15, 1.0)));
    bar1.scale.setScalar(Math.max(0.001, intro(0.6, 1.1)));
    gate.scale.setScalar(Math.max(0.001, intro(0.5, 1.3)));
    bar2.scale.setScalar(Math.max(0.001, intro(0.9, 1.4)));
    ring.children.forEach((d, i) => {
      const k = intro(1.0 + i * 0.04, 1.6 + i * 0.04);
      d.scale.setScalar(Math.max(0.001, k));
    });
    ring.rotation.z = -t * 0.12 * (1 + 3 * ramp(p, 0.5, 0.56));

    // The request moves along the path.
    const u = ramp(p, 0.1, 0.53);
    const caught = ramp(p, 0.5, 0.55);
    curve.getPointAt(u, runner.position);
    const born = intro(2.0, 2.5);
    runner.scale.setScalar(Math.max(0.001, born * (1 - caught) * (1 + 0.12 * Math.sin(t * 4))));
    trail.geometry.setDrawRange(0, Math.floor(trailCount * u / 3) * 3);

    // The gateway checks it as it passes.
    const near = bump(runner.position.x, G, 5);
    gate.material.emissiveIntensity = 0.04 + near * 0.35;
    scan.material.opacity = near * 0.9;
    scan.rotation.y = t * 2.4;
    scan.rotation.x = Math.PI / 2 + Math.sin(t * 1.3) * 0.4;

    // The trap: the core flares red and the room flushes red for a moment.
    const hit = bump(p, 0.535, 0.06);
    core.scale.setScalar(Math.max(0.001, intro(1.7, 2.1)) * (1 + caught * 0.45 + hit * 0.25));
    coreMat.emissiveIntensity = 0.6 + hit * 0.35;
    redLight.intensity = caught * 18 + hit * 45;
    ringMat.emissive.copy(SAND).lerp(RED, caught * 0.6);
    ringMat.emissiveIntensity = 0.04 + caught * 0.25;
    scene.background.copy(BG).lerp(RED_BG, hit * 0.9);
    scene.fog.color.copy(scene.background);
    flash.style.opacity = (hit * 0.9).toFixed(3);

    // Screens rise into place.
    const sv = ramp(p, 0.61, 0.67) * (1 - ramp(p, 0.79, 0.84));
    screens.forEach((g, i) => {
      const k = ramp(p, 0.61 + i * 0.015, 0.67 + i * 0.015) * (1 - ramp(p, 0.79, 0.84));
      g.position.copy(g.userData.home);
      g.position.y += (1 - k) * -4 + Math.sin(t * 0.8 + i) * 0.18;
      g.rotation.x = (1 - k) * 0.5;
      g.userData.img.material.opacity = k;
      g.userData.frame.material.opacity = k * 0.9;
      g.visible = sv > 0.001;
    });

    // Camera: follow the request in the middle, fixed stops elsewhere.
    staticCam(p, camPos, camLook);
    const fw = ramp(p, 0.07, 0.13) * (1 - ramp(p, 0.57, 0.63));
    if (fw > 0) {
      const side = portrait ? 0 : -3 + 6 * (ramp(p, 0.27, 0.3) - ramp(p, 0.44, 0.47));
      fLook.copy(runner.position).add(tmp.set(side, portrait ? -2.2 : -2.6, 0));
      // A phone screen is narrow, so the camera pulls further back the narrower it gets.
      const back = portrait ? Math.min(3.4, 1.4 / camera.aspect) : 1.45;
      fPos.copy(runner.position).add(tmp.set(-6 * back, 3.2 * back, 10.5 * back));
      if (caught > 0) { fPos.lerp(tmp.set(T - 4, 2.2, 8 * back), caught * 0.6); }
      camPos.lerp(fPos, fw);
      camLook.lerp(fLook, fw);
    }
    // The screens: on a wide screen the camera passes along them, right to left; on a phone it sees the stack.
    const sw = ramp(p, 0.61, 0.67) * (1 - ramp(p, 0.8, 0.86));
    current = -1;
    if (sw > 0) {
      if (portrait) {
        fPos.set(0, SCREEN_Y + 6.4, SCREEN_Z + 34);
        fLook.set(0, SCREEN_Y + 5.8, SCREEN_Z);
      } else {
        const pan = ramp(p, 0.665, 0.775);
        const sx = 12 - 24 * pan;
        current = Math.round(pan * 2);
        fPos.set(sx * 0.85, SCREEN_Y + 3.6, SCREEN_Z + 19);
        fLook.set(sx, SCREEN_Y + 3, SCREEN_Z);
      }
      camPos.lerp(fPos, sw);
      camLook.lerp(fLook, sw);
    }
    smx += (mx - smx) * 0.05;
    smy += (my - smy) * 0.05;
    camera.position.copy(camPos).add(tmp.set(smx * 1.6, -smy * 1.0, 0));
    camera.lookAt(camLook);
    shotNames.forEach((b, i) => b.classList.toggle('on', i === current));
    screensOn = sv > 0.5;

    dust.rotation.y = t * 0.01;
    dust.position.y = Math.sin(t * 0.2) * 0.6;

    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);

  // Clicking a floating screen opens it large.
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitScreen = (e) => {
    if (!screensOn || scrollY > track.offsetHeight - innerHeight) return -1;
    if (e.target.closest && e.target.closest('a, button, input, select, textarea, .topnav, .lightbox')) return -1;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(screens.map((g) => g.userData.img))[0];
    return hit ? screens.findIndex((g) => g.userData.img === hit.object) : -1;
  };
  addEventListener('click', (e) => { const i = hitScreen(e); if (i >= 0 && window.ABGOpenShot) window.ABGOpenShot(i); });
  addEventListener('pointermove', (e) => { document.body.style.cursor = hitScreen(e) >= 0 ? 'zoom-in' : ''; }, { passive: true });
}
