import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Heart,
  Flame,
  Snowflake,
  TreePine,
  Zap,
  Gift,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { loadGameModel } from "../utils/modelLoader";

// ==================== CUSTOM SNOWMAN SVG ICON ====================
function SnowmanBadgeIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="8.5" y="2.2" width="7" height="3.2" rx="0.8" fill="currentColor" />
      <rect x="7" y="5" width="10" height="1.4" rx="0.7" fill="currentColor" />
      <circle cx="12" cy="9.2" r="3" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="16.5" r="4.8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 9.4l2.4.5" stroke="#f97316" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="15.2" r="0.7" fill="currentColor" />
      <circle cx="12" cy="17.8" r="0.7" fill="currentColor" />
    </svg>
  );
}

// ==================== WEB AUDIO WORKSHOP SFX ====================
function playWorkshopSfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const note = (freq, start, dur, wave = "triangle", peak = 0.085) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(peak * vol, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "nice") {
      note(587.33, 0, 0.14, "triangle", 0.09);
      note(880, 0.06, 0.22, "sine", 0.09);
      note(1174.66, 0.12, 0.28, "sine", 0.075);
    } else if (type === "naughty") {
      note(392, 0, 0.12, "triangle", 0.09);
      note(523.25, 0.06, 0.18, "triangle", 0.085);
    } else if (type === "thaw") {
      note(1320, 0, 0.08, "sine", 0.09);
      note(1760, 0.04, 0.14, "triangle", 0.08);
      note(2093, 0.08, 0.18, "sine", 0.07);
    } else if (type === "overdrive") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        note(f, i * 0.055, 0.35, "sine", 0.09)
      );
    } else if (type === "wrong") {
      note(190, 0, 0.18, "sawtooth", 0.09);
      note(135, 0.12, 0.28, "sawtooth", 0.09);
    } else if (type === "wave") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        note(f, i * 0.07, 0.4, "triangle", 0.09)
      );
    }
  } catch {
    // Ignore autoplay errors
  }
}

// ==================== PROCEDURAL PBR CANVAS TEXTURES ====================
function createWoodFloorTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#4b2c1a";
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const toneShift = (row % 3) * 8 - 8;
    ctx.fillStyle = `rgb(${76 + toneShift}, ${45 + Math.floor(toneShift * 0.6)}, ${27 + Math.floor(toneShift * 0.4)})`;
    ctx.fillRect(0, y + 2, 512, plankH - 4);

    // Subtle wood grain lines
    ctx.strokeStyle = "rgba(32, 16, 8, 0.26)";
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = y + 8 + g * 9;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (g % 2 ? 3 : -3), 340, gy - (g % 2 ? 3 : -3), 512, gy);
      ctx.stroke();
    }

    // Plank vertical joint
    const jointX = ((row * 173 + 90) % 440) + 36;
    ctx.fillStyle = "#24130a";
    ctx.fillRect(jointX, y, 3, plankH);
    ctx.fillRect(0, y, 512, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConveyorTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#162033";
  ctx.fillRect(0, 0, 256, 256);

  // Heavy rubber slats
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = "#1e2c44";
    ctx.fillRect(10, y + 4, 236, 20);
    ctx.fillStyle = "#0c1322";
    ctx.fillRect(0, y, 256, 4);

    // Gold directional chevron
    ctx.strokeStyle = "rgba(244, 198, 106, 0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, y + 9);
    ctx.lineTo(128, y + 19);
    ctx.lineTo(160, y + 9);
    ctx.stroke();
  }

  // Brass edge rivets
  ctx.fillStyle = "#d4a24c";
  for (let y = 14; y < 256; y += 32) {
    ctx.beginPath();
    ctx.arc(16, y, 3.2, 0, Math.PI * 2);
    ctx.arc(240, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowSkyBackdropTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, "#040d21");
  skyGrad.addColorStop(0.45, "#0a244f");
  skyGrad.addColorStop(0.8, "#164278");
  skyGrad.addColorStop(1, "#dbeafe");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Glowing Northern Lights Ribbons
  const aurora1 = ctx.createLinearGradient(120, 60, 880, 260);
  aurora1.addColorStop(0, "rgba(52, 211, 153, 0)");
  aurora1.addColorStop(0.35, "rgba(52, 211, 153, 0.34)");
  aurora1.addColorStop(0.65, "rgba(56, 189, 248, 0.38)");
  aurora1.addColorStop(1, "rgba(167, 139, 250, 0)");
  ctx.fillStyle = aurora1;
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.bezierCurveTo(280, 70, 620, 260, 1024, 110);
  ctx.lineTo(1024, 240);
  ctx.bezierCurveTo(640, 340, 300, 175, 0, 265);
  ctx.closePath();
  ctx.fill();

  // Twinkling Stars
  for (let i = 0; i < 160; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 83) % 310;
    const r = (i % 3) * 0.7 + 0.8;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.4 + (i % 5) * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Full Winter Moon
  const moonGlow = ctx.createRadialGradient(780, 115, 16, 780, 115, 110);
  moonGlow.addColorStop(0, "rgba(254, 249, 195, 1)");
  moonGlow.addColorStop(0.35, "rgba(254, 240, 138, 0.45)");
  moonGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(780, 115, 110, 0, Math.PI * 2);
  ctx.fill();

  // Distant Snowy Alpine Peaks Silhouette
  ctx.fillStyle = "#1e3a5f";
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(140, 285);
  ctx.lineTo(290, 390);
  ctx.lineTo(460, 255);
  ctx.lineTo(650, 375);
  ctx.lineTo(830, 270);
  ctx.lineTo(1024, 385);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Snow Caps on Peaks
  ctx.fillStyle = "#e0f2fe";
  [
    [140, 285, 42],
    [460, 255, 52],
    [830, 270, 46],
  ].forEach(([px, py, w]) => {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - w, py + w * 0.9);
    ctx.lineTo(px - w * 0.35, py + w * 0.65);
    ctx.lineTo(px, py + w * 0.95);
    ctx.lineTo(px + w * 0.4, py + w * 0.65);
    ctx.lineTo(px + w, py + w * 0.9);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFoilGiftTexture(bgHex, patternHex) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = patternHex;
  ctx.lineWidth = 2;
  for (let x = 24; x < 256; x += 48) {
    for (let y = 24; y < 256; y += 48) {
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y);
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x, y + 10);
      ctx.moveTo(x - 7, y - 7);
      ctx.lineTo(x + 7, y + 7);
      ctx.moveTo(x + 7, y - 7);
      ctx.lineTo(x - 7, y + 7);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCoalEmberTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#1c1917";
  ctx.fillRect(0, 0, 256, 256);

  // Glowing molten magma cracks
  for (let i = 0; i < 28; i++) {
    const x = (i * 71) % 240 + 8;
    const y = (i * 53) % 240 + 8;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 24);
    grad.addColorStop(0, "#fde047");
    grad.addColorStop(0.35, "#f97316");
    grad.addColorStop(0.75, "#b91c1c");
    grad.addColorStop(1, "rgba(28, 25, 23, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorChuteLabel(title, sub, borderHex, bgRgba) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgRgba;
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 84, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff9eb";
  ctx.font = "900 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 160, 50);

  ctx.fillStyle = borderHex;
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText(sub, 160, 78);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.12),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  mesh.rotation.x = -Math.PI / 3.4;
  return mesh;
}

// ==================== HIGH-DETAIL PROCEDURAL SPECIAL ITEMS ====================
function buildVipGoldGift(goldFoilTex) {
  const group = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 1.24, 1.42),
    new THREE.MeshStandardMaterial({
      map: goldFoilTex,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.22,
    })
  );
  box.position.y = 0.62;
  box.castShadow = true;

  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    metalness: 0.85,
    roughness: 0.18,
  });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.28, 0.24), ribMat);
  r1.position.y = 0.62;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.28, 1.48), ribMat);
  r2.position.y = 0.62;

  const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 18), ribMat);
  bow1.position.set(-0.22, 1.4, 0);
  bow1.rotation.y = 0.4;
  const bow2 = bow1.clone();
  bow2.position.x = 0.22;
  bow2.rotation.y = -0.4;

  const vipGlow = new THREE.PointLight(0xfde047, 5, 5);
  vipGlow.position.y = 1.6;

  group.add(box, r1, r2, bow1, bow2, vipGlow);
  return group;
}

function buildCoalPrankBomb(coalTex) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.76, 1),
    new THREE.MeshStandardMaterial({
      map: coalTex,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.75,
      metalness: 0.2,
    })
  );
  core.position.y = 0.78;
  core.castShadow = true;

  // Metallic danger spikes & sizzling fuse
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.8,
    roughness: 0.3,
  });
  [
    [0.62, 0.85, 0],
    [-0.62, 0.85, 0],
    [0, 0.85, 0.62],
    [0, 0.85, -0.62],
  ].forEach(([x, y, z]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 8), spikeMat);
    sp.position.set(x, y, z);
    sp.lookAt(x * 3, y, z * 3);
    sp.rotateX(Math.PI / 2);
    group.add(sp);
  });

  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
  );
  fuse.position.set(0, 1.58, 0);

  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.19, 0),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  spark.position.set(0, 1.88, 0);

  const redGlow = new THREE.PointLight(0xef4444, 5, 5);
  redGlow.position.y = 1.4;

  group.add(core, fuse, spark, redGlow);
  return group;
}

// ==================== MAIN 3D WORKSHOP RUSH COMPONENT ====================
export default function WorkshopRush3D({
  game,
  mode,
  savedRun,
  settings,
  onSaveCheckpoint,
  onFinishRun,
  onExit,
}) {
  const mountRef = useRef(null);
  const isStory = mode === "story";
  const storyMaxWave = 3;

  const initialWave = mode === "continue" && savedRun ? savedRun.level : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;

  const gameRef = useRef({
    score: initialScore,
    wave: initialWave,
    sortedInWave: 0,
    waveGoal: 10 + initialWave * 2,
    hearts: 3,
    combo: 0,
    bestCombo: 0,
    overdrive: 0,
    overdriveTimer: 0,
    over: false,
    victory: false,
    feedback: "",
    feedbackTone: "gold",
    feedbackTimer: 0,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [hud, setHud] = useState({
    score: initialScore,
    wave: initialWave,
    sortedInWave: 0,
    waveGoal: 10 + initialWave * 2,
    hearts: 3,
    combo: 0,
    overdrive: 0,
    frostActive: false,
    activeItem: null,
    feedback: "",
    feedbackTone: "gold",
    over: false,
    victory: false,
  });

  const actionsRef = useRef({
    sort: () => {},
    thaw: () => {},
    triggerFrost: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffMult =
      settings?.difficulty === "Hard"
        ? 1.24
        : settings?.difficulty === "Cozy"
        ? 0.78
        : 1.0;

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06142e);
    scene.fog = new THREE.FogExp2(0x071734, 0.014);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 160);
    camera.position.set(0, 7.2, 13.8);
    camera.lookAt(0, 1.55, -2.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Real PBR reflections so .glb metals, sleigh gold, wood & snow gleam naturally
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // 2. CINEMATIC WARM WORKSHOP + WINTER MOONLIGHT LIGHTING
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x3b2214, 0.85));

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    keyLight.position.set(6, 17, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimBlue = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimBlue.position.set(-10, 9, -14);
    scene.add(rimBlue);

    const niceDockLight = new THREE.PointLight(0x34d399, 14, 15);
    niceDockLight.position.set(-6.4, 3.2, 1.9);
    const furnaceLight = new THREE.PointLight(0xf97316, 18, 16);
    furnaceLight.position.set(6.4, 3.1, 1.9);
    const lampLightL = new THREE.PointLight(0xfde68a, 14, 16);
    lampLightL.position.set(-8.6, 5.2, -5.0);
    const lampLightR = new THREE.PointLight(0xfde68a, 14, 16);
    lampLightR.position.set(8.6, 5.2, -5.0);
    scene.add(niceDockLight, furnaceLight, lampLightL, lampLightR);

    // 3. TEXTURED WOOD WORKSHOP FLOOR + PANORAMIC SNOWY SKY BACKDROP
    const woodTex = createWoodFloorTexture();
    const beltTex = createConveyorTexture();
    const skyTex = createSnowSkyBackdropTexture();
    const goldFoilTex = createFoilGiftTexture("#b91c1c", "#fde68a");
    const coalTex = createCoalEmberTexture();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 36),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.62,
        metalness: 0.08,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Curved Winter Sky Panorama Outside Workshop Windows
    const skyBackdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 42, 26, 36, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    skyBackdrop.position.set(0, 9.5, -14);
    scene.add(skyBackdrop);

    // Snowy Hills Outside the Windows
    const outsideSnow = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 32),
      new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.85 })
    );
    outsideSnow.rotation.x = -Math.PI / 2;
    outsideSnow.position.set(0, 0.35, -26);
    scene.add(outsideSnow);

    // Warm Timber Workshop Window Beams & Snow-Frosted Sill
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x4a2511,
      roughness: 0.72,
    });
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 0.9), timberMat);
    wallLeft.position.set(-16.5, 7, -14.2);
    const wallRight = wallLeft.clone();
    wallRight.position.x = 16.5;
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(40, 1.3, 1.0), timberMat);
    beamTop.position.set(0, 12.2, -14.2);
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(34, 2.0, 0.9), timberMat);
    lowWall.position.set(0, 1.0, -14.2);
    const snowSill = new THREE.Mesh(
      new THREE.BoxGeometry(27, 0.42, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.5 })
    );
    snowSill.position.set(0, 2.15, -14.1);
    scene.add(wallLeft, wallRight, beamTop, lowWall, snowSill);

    [-6.2, 6.2].forEach((mx) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 10.4, 0.65), timberMat);
      mullion.position.set(mx, 7.1, -14.2);
      scene.add(mullion);
    });

    // 4. INDUSTRIAL 3D CONVEYOR BELT + BRASS ROLLERS + GOLDEN SCANNER ARCH
    const beltLength = 20.5;
    const beltWidth = 3.5;

    const beltFrame = new THREE.Mesh(
      new THREE.BoxGeometry(beltWidth + 0.7, 1.18, beltLength),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.42,
        metalness: 0.55,
      })
    );
    beltFrame.position.set(0, 0.59, -4.6);
    beltFrame.receiveShadow = true;
    scene.add(beltFrame);

    const beltSurfaceMat = new THREE.MeshStandardMaterial({
      map: beltTex,
      emissive: 0x020617,
      roughness: 0.58,
      metalness: 0.25,
    });
    
    const beltSurface = new THREE.Mesh(
      new THREE.BoxGeometry(beltWidth, 0.14, beltLength),
      beltSurfaceMat
    );
    beltSurface.position.set(0, 1.23, -4.6);
    beltSurface.receiveShadow = true;
    scene.add(beltSurface);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      roughness: 0.24,
      metalness: 0.85,
    });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, beltLength), brassMat);
    railL.position.set(-beltWidth / 2 - 0.16, 1.35, -4.6);
    const railR = railL.clone();
    railR.position.x = beltWidth / 2 + 0.16;
    scene.add(railL, railR);

    // Front End Brass Roller
    const endRoller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, beltWidth + 0.4, 18),
      brassMat
    );
    endRoller.rotation.z = Math.PI / 2;
    endRoller.position.set(0, 1.05, 5.65);
    scene.add(endRoller);

    // Red-and-Gold Toy Factory Entry Tunnel (Back of Belt)
    const tunnelArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.44, 14, 28, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.32,
        metalness: 0.35,
      })
    );
    tunnelArch.position.set(0, 1.25, -14.1);
    const tunnelTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.12, 10, 28, Math.PI),
      brassMat
    );
    tunnelTrim.position.set(0, 1.25, -13.68);
    scene.add(tunnelArch, tunnelTrim);

    // Glowing Golden Laser Scanner Arch (Foreground Perfect Zone)
    const scanArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.42, 0.14, 12, 32, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0xf4c66a,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        metalness: 0.88,
        roughness: 0.18,
      })
    );
    scanArch.position.set(0, 1.25, 2.0);
    scene.add(scanArch);

    const scanBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 2.3), scanBeamMat);
    scanBeam.position.set(0, 2.4, 2.0);
    scene.add(scanBeam);

    const perfectZonePad = new THREE.Mesh(
      new THREE.PlaneGeometry(beltWidth - 0.18, 2.9),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.18,
      })
    );
    perfectZonePad.rotation.x = -Math.PI / 2;
    perfectZonePad.position.set(0, 1.32, 2.0);
    scene.add(perfectZonePad);

    // 5. LEFT (NICE SLEIGH LOADING DOCK) & RIGHT (NAUGHTY COAL FURNACE)
    const niceRing = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.95, 0.32, 32),
      new THREE.MeshStandardMaterial({
        color: 0x065f46,
        metalness: 0.35,
        roughness: 0.35,
      })
    );
    niceRing.position.set(-6.4, 0.16, 2.0);
    niceRing.receiveShadow = true;
    const niceGlowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 32),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.38 })
    );
    niceGlowDisc.rotation.x = -Math.PI / 2;
    niceGlowDisc.position.set(-6.4, 0.34, 2.0);
    const niceLabel = createFloorChuteLabel(
      "NICE TOYS",
      "← / A • LOAD SLEIGH",
      "#6ee7b7",
      "rgba(6, 78, 59, 0.92)"
    );
    niceLabel.position.set(-6.4, 0.95, 5.25);
    scene.add(niceRing, niceGlowDisc, niceLabel);

    const furnaceBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.95, 0.55, 24),
      new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        roughness: 0.65,
        metalness: 0.3,
      })
    );
    furnaceBase.position.set(6.4, 0.28, 2.0);
    furnaceBase.receiveShadow = true;
    const furnacePit = new THREE.Mesh(
      new THREE.CircleGeometry(2.25, 24),
      new THREE.MeshStandardMaterial({
        map: coalTex,
        emissive: 0xea580c,
        emissiveIntensity: 1.45,
        roughness: 0.6,
      })
    );
    furnacePit.rotation.x = -Math.PI / 2;
    furnacePit.position.set(6.4, 0.58, 2.0);
    const naughtyLabel = createFloorChuteLabel(
      "NAUGHTY",
      "D / → • COAL PIT",
      "#fca5a5",
      "rgba(127, 29, 29, 0.92)"
    );
    naughtyLabel.position.set(6.4, 0.95, 5.25);
    scene.add(furnaceBase, furnacePit, naughtyLabel);

    // Clickable Invisible Chute Hitboxes
    const niceHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.1, 3.8, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    niceHit.position.set(-6.4, 1.9, 2.0);
    niceHit.userData = { action: "nice" };

    const naughtyHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.1, 3.8, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    naughtyHit.position.set(6.4, 1.9, 2.0);
    naughtyHit.userData = { action: "naughty" };
    scene.add(niceHit, naughtyHit);

    // Mechanical 3D Brass Pusher Arms
    const armLeftPivot = new THREE.Group();
    armLeftPivot.position.set(-2.22, 1.85, 3.4);
    const armLeftBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 2.2), brassMat);
    armLeftBar.position.z = -1.1;
    armLeftPivot.add(armLeftBar);

    const armRightPivot = new THREE.Group();
    armRightPivot.position.set(2.22, 1.85, 3.4);
    const armRightBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 2.2), brassMat);
    armRightBar.position.z = -1.1;
    armRightPivot.add(armRightBar);
    scene.add(armLeftPivot, armRightPivot);

    // 6. FALLING 3D SNOWFLAKES OUTSIDE THE WORKSHOP WINDOWS
    const snowCount = 380;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 44;
      snowPos[i * 3 + 1] = Math.random() * 17 + 1;
      snowPos[i * 3 + 2] = -15.2 - Math.random() * 20;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.24,
          transparent: true,
          opacity: 0.88,
        })
      )
    );

    // ==================== ASYNC REAL .GLB MODEL LOADING ====================
    let heroSnowman = null;
    let heroSanta = null;
    let heroSleigh = null;
    const templates = {
      teddy: null,
      train: null,
      candyCane: null,
      gingerbreadBot: null,
    };
    let modelsReady = false;

    const beltItems = [];
    const flyingItems = [];
    const particles = [];

    let itemUid = 1;
    let spawnCooldown = 0.5;
    let armLeftKick = 0;
    let armRightKick = 0;
    let snowmanCheer = 0;
    let santaCheer = 0;
    let sleighBounce = 0;
    let shake = 0;
    let hudFrame = 0;

    const spawnBurst = (pos, colorHex, count = 20) => {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.36,
            Math.random() * 0.34 + 0.09,
            (Math.random() - 0.5) * 0.36
          ),
          life: 1,
        });
      }
    };

    const setFeedback = (msg, tone = "gold") => {
      gameRef.current.feedback = msg;
      gameRef.current.feedbackTone = tone;
      gameRef.current.feedbackTimer = 1.3;
    };

    const syncHud = () => {
      const g = gameRef.current;
      const front = beltItems[0] || null;
      setHud({
        score: g.score,
        wave: g.wave,
        sortedInWave: g.sortedInWave,
        waveGoal: g.waveGoal,
        hearts: g.hearts,
        combo: g.combo,
        overdrive: Math.round(g.overdrive),
        frostActive: g.overdriveTimer > 0,
        activeItem: front
          ? {
              id: front.id,
              label: front.label,
              verdict: front.verdict,
              isVip: front.isVip,
              isFrozen: front.isFrozen,
              inPerfectZone: front.mesh.position.z >= 0.4 && front.mesh.position.z <= 3.7,
            }
          : null,
        feedback: g.feedbackTimer > 0 ? g.feedback : "",
        feedbackTone: g.feedbackTone,
        over: g.over,
        victory: g.victory,
      });
    };

    // Build a conveyor item using your real .glb models + textured specials
    const spawnBeltItem = () => {
      const g = gameRef.current;
      const roll = Math.random();

      let kind = "teddy";
      let label = "Cuddly Teddy Bear";
      let verdict = "nice";
      let isVip = false;

      if (roll < 0.22) {
        kind = "teddy";
        label = "Cuddly Teddy Bear";
        verdict = "nice";
      } else if (roll < 0.40) {
        kind = "train";
        label = "Classic Toy Train";
        verdict = "nice";
      } else if (roll < 0.53) {
        kind = "candyCane";
        label = "Peppermint Candy Cane";
        verdict = "nice";
      } else if (roll < 0.65) {
        kind = "vipGift";
        label = "Golden VIP Express Gift";
        verdict = "nice";
        isVip = true;
      } else if (roll < 0.85) {
        kind = "gingerbreadBot";
        label = "Rogue Gingerbread Bot";
        verdict = "naughty";
      } else {
        kind = "coalBomb";
        label = "Sizzling Coal Prank Bomb";
        verdict = "naughty";
      }

      const isFrozen =
        !isVip && Math.random() < Math.min(0.32, 0.14 + (g.wave - 1) * 0.06);

      const containerGroup = new THREE.Group();

      let visualMesh = null;
      if (kind === "teddy" && templates.teddy) {
        visualMesh = templates.teddy.clone(true);
      } else if (kind === "train" && templates.train) {
        visualMesh = templates.train.clone(true);
      } else if (kind === "candyCane" && templates.candyCane) {
        visualMesh = templates.candyCane.clone(true);
      } else if (kind === "gingerbreadBot" && templates.gingerbreadBot) {
        visualMesh = templates.gingerbreadBot.clone(true);
      } else if (kind === "coalBomb") {
        visualMesh = buildCoalPrankBomb(coalTex);
      } else {
        visualMesh = buildVipGoldGift(goldFoilTex);
      }
      containerGroup.add(visualMesh);

      // Subtle base turntable ring (Red ember danger ring on NAUGHTY bots/bombs, gold shimmer on VIP)
      if (verdict === "naughty") {
        const warnRing = new THREE.Mesh(
          new THREE.RingGeometry(0.85, 1.08, 24),
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
          })
        );
        warnRing.rotation.x = -Math.PI / 2;
        warnRing.position.y = 0.04;
        containerGroup.add(warnRing);
      } else if (isVip) {
        const vipRing = new THREE.Mesh(
          new THREE.RingGeometry(0.9, 1.15, 24),
          new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
          })
        );
        vipRing.rotation.x = -Math.PI / 2;
        vipRing.position.y = 0.04;
        containerGroup.add(vipRing);
      }

      // Optional 3D Crystal Ice Block for Frozen Mystery Items
      let iceShell = null;
      if (isFrozen) {
        iceShell = new THREE.Mesh(
          new THREE.BoxGeometry(2.05, 2.2, 2.05),
          new THREE.MeshStandardMaterial({
            color: 0x7dd3fc,
            emissive: 0x0284c7,
            emissiveIntensity: 0.65,
            transparent: true,
            opacity: 0.54,
            roughness: 0.08,
            metalness: 0.22,
          })
        );
        iceShell.position.y = 1.12;
        containerGroup.add(iceShell);
      }

      containerGroup.position.set(0, 1.32, -13.6);
      scene.add(containerGroup);

      beltItems.push({
        id: itemUid++,
        mesh: containerGroup,
        iceShell,
        label,
        verdict,
        isVip,
        isFrozen,
        phase: Math.random() * Math.PI * 2,
      });
    };

    // Load all real .glb workshop props & toy templates concurrently
    Promise.all([
      loadGameModel("/models/santa-sleigh.glb", 2.45, 0.55),
      loadGameModel("/models/xmas-tree.glb", 6.2, 0),
      loadGameModel("/models/snowman.glb", 3.55, -0.52),
      loadGameModel("/models/santa.glb", 3.65, 0.42),
      loadGameModel("/models/lamp-post.glb", 5.8, 0),
      loadGameModel("/models/gingerbread-house.glb", 5.4, 0.25),
      loadGameModel("/models/teddy-bear.glb", 1.75, 0),
      loadGameModel("/models/toy-train.glb", 1.55, Math.PI / 5),
      loadGameModel("/models/candy-cane.glb", 1.85, 0.35),
      loadGameModel("/models/gingerbread-robot.glb", 1.9, 0),
    ]).then(
      ([
        sleighModel,
        treeModel,
        snowmanModel,
        santaModel,
        lampModel,
        houseModel,
        teddyModel,
        trainModel,
        candyModel,
        botModel,
      ]) => {
        if (!isMounted) return;

        // Place Hero Workshop Props
        if (sleighModel) {
          heroSleigh = sleighModel;
          heroSleigh.position.set(-6.4, 0.32, 1.9);
          scene.add(heroSleigh);
        }

        if (treeModel) {
          const leftTree = treeModel.clone(true);
          leftTree.position.set(-9.8, 0, -4.4);
          scene.add(leftTree);

          // Extra snowy outdoor pine trees visible through the workshop windows
          [-11.5, -4.5, 4.5, 11.5].forEach((tx, idx) => {
            const outTree = treeModel.clone(true);
            outTree.scale.multiplyScalar(0.85 + (idx % 2) * 0.2);
            outTree.position.set(tx, 0.35, -21 - (idx % 2) * 3.5);
            scene.add(outTree);
          });
        }

        if (snowmanModel) {
          heroSnowman = snowmanModel;
          heroSnowman.position.set(9.1, 0, -2.8);
          scene.add(heroSnowman);
        }

        if (santaModel) {
          heroSanta = santaModel;
          heroSanta.position.set(-4.7, 0, -6.2);
          scene.add(heroSanta);
        }

        if (lampModel) {
          const lampL = lampModel.clone(true);
          lampL.position.set(-8.6, 0, -8.5);
          const lampR = lampModel.clone(true);
          lampR.position.set(8.6, 0, -8.5);
          scene.add(lampL, lampR);
        }

        if (houseModel) {
          const houseL = houseModel.clone(true);
          houseL.position.set(-8.2, 0.35, -23.5);
          houseL.rotation.y = 0.35;
          const houseR = houseModel.clone(true);
          houseR.position.set(8.6, 0.35, -24.5);
          houseR.rotation.y = -0.35;
          scene.add(houseL, houseR);
        }

        // Store belt toy templates for instant 60fps cloning
        templates.teddy = teddyModel;
        templates.train = trainModel;
        templates.candyCane = candyModel;
        templates.gingerbreadBot = botModel;

        modelsReady = true;
        setModelsLoading(false);
        spawnBeltItem();
        syncHud();
      }
    );

    // ==================== GAME ACTIONS ====================
    const thawFrontItem = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady) return;
      const front = beltItems[0];
      if (!front || !front.isFrozen) return;

      front.isFrozen = false;
      if (front.iceShell) {
        front.mesh.remove(front.iceShell);
        front.iceShell = null;
      }
      g.score += 80;
      playWorkshopSfx("thaw", settings);
      spawnBurst(
        front.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0)),
        0x7dd3fc,
        24
      );
      setFeedback(`ICE SHATTERED! IT'S A ${front.label.toUpperCase()}!`, "cyan");
      syncHud();
    };

    const triggerFrostOverdrive = () => {
      const g = gameRef.current;
      if (g.over || g.overdrive < 100 || g.overdriveTimer > 0) return;
      g.overdrive = 0;
      g.overdriveTimer = 5.5;
      snowmanCheer = 1.4;
      playWorkshopSfx("overdrive", settings);
      spawnBurst(new THREE.Vector3(0, 2.2, 2.0), 0x38bdf8, 32);
      setFeedback("SNOWMAN FROST SLOW-MO! 2X SCORE", "cyan");
      syncHud();
    };

    const sortFrontItem = (choice) => {
      const g = gameRef.current;
      if (g.over || !modelsReady) return;
      const front = beltItems[0];
      if (!front) return;

      if (front.isFrozen) {
        shake = 0.16;
        playWorkshopSfx("wrong", settings);
        setFeedback("FROZEN! Press SPACE or Click the Ice Block first!", "cyan");
        syncHud();
        return;
      }

      beltItems.shift();
      const targetPos = new THREE.Vector3(
        choice === "nice" ? -6.4 : 6.4,
        choice === "nice" ? 1.55 : 0.8,
        2.0
      );
      const startPos = front.mesh.position.clone();
      const midPos = new THREE.Vector3()
        .addVectors(startPos, targetPos)
        .multiplyScalar(0.5);
      midPos.y += 3.4;

      if (choice === "nice") armRightKick = 1.0;
      else armLeftKick = 1.0;

      const isCorrect = choice === front.verdict;
      const inPerfect = startPos.z >= 0.4 && startPos.z <= 3.7;

      flyingItems.push({
        mesh: front.mesh,
        curve: new THREE.QuadraticBezierCurve3(startPos, midPos, targetPos),
        t: 0,
        spin: new THREE.Vector3(0.14, choice === "nice" ? 0.22 : -0.22, 0.1),
        burstColor: isCorrect
          ? choice === "nice"
            ? 0x34d399
            : 0xf97316
          : 0xef4444,
        hitSleigh: choice === "nice",
      });

      if (isCorrect) {
        g.combo++;
        g.bestCombo = Math.max(g.bestCombo, g.combo);
        g.sortedInWave++;

        const basePts = front.isVip ? 320 : 160;
        const perfectBonus = inPerfect ? 90 : 0;
        const frostMult = g.overdriveTimer > 0 ? 2 : 1;
        const pts = (basePts + perfectBonus + g.combo * 20) * frostMult;
        g.score += pts;

        if (g.overdriveTimer <= 0) {
          g.overdrive = Math.min(100, g.overdrive + (front.isVip ? 28 : 20));
        }

        snowmanCheer = 1.0;
        if (choice === "nice") sleighBounce = 1.0;
        playWorkshopSfx(choice, settings);
        setFeedback(
          `${inPerfect ? "PERFECT " : ""}${front.isVip ? "VIP " : ""}+${pts}!`,
          choice === "nice" ? "emerald" : "gold"
        );

        if (g.sortedInWave >= g.waveGoal) {
          santaCheer = 1.6;
          playWorkshopSfx("wave", settings);
          if (isStory && g.wave >= storyMaxWave) {
            g.over = true;
            g.victory = true;
          } else {
            g.wave++;
            g.sortedInWave = 0;
            g.waveGoal = 10 + g.wave * 2;
            setFeedback(`SHIFT WAVE ${g.wave} — BELT SPEEDING UP!`, "gold");
          }
        }
      } else {
        g.hearts--;
        g.combo = 0;
        shake = 0.42;
        playWorkshopSfx("wrong", settings);
        setFeedback(
          `WRONG DOCK! ${front.label} belongs to ${front.verdict.toUpperCase()}!`,
          "rose"
        );
        if (g.hearts <= 0) {
          g.over = true;
          g.victory = false;
        }
      }

      syncHud();
    };

    actionsRef.current = {
      sort: sortFrontItem,
      thaw: thawFrontItem,
      triggerFrost: triggerFrostOverdrive,
    };

    // ==================== INPUT HANDLERS ====================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e) => {
      if (gameRef.current.over || !modelsReady) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const front = beltItems[0];
      if (front && front.isFrozen) {
        const parcelHits = raycaster.intersectObject(front.mesh, true);
        if (parcelHits.length > 0) {
          thawFrontItem();
          return;
        }
      }

      const chuteHits = raycaster.intersectObjects([niceHit, naughtyHit], false);
      if (chuteHits.length > 0) {
        sortFrontItem(chuteHits[0].object.userData.action);
      }
    };

    const onKeyDown = (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") {
        e.preventDefault();
        sortFrontItem("nice");
      } else if (e.key === "ArrowRight" || k === "d") {
        e.preventDefault();
        sortFrontItem("naughty");
      } else if (e.code === "Space") {
        e.preventDefault();
        thawFrontItem();
      } else if (e.key === "Shift") {
        e.preventDefault();
        triggerFrostOverdrive();
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    // ==================== MAIN 60 FPS 3D LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const g = gameRef.current;

      if (g.feedbackTimer > 0) g.feedbackTimer = Math.max(0, g.feedbackTimer - dt);

      const frostActive = g.overdriveTimer > 0;
      if (frostActive) g.overdriveTimer = Math.max(0, g.overdriveTimer - dt);

      const beltSpeed =
        (2.8 + (g.wave - 1) * 0.6) * diffMult * (frostActive ? 0.42 : 1.0);

      // Animate conveyor belt texture & brass roller
      if (modelsReady && !g.over) {
        beltTex.offset.y -= beltSpeed * dt * 0.27;
        endRoller.rotation.x += beltSpeed * dt * 2.2;
      }

      beltSurfaceMat.emissive.setHex(frostActive ? 0x0369a1 : 0x020617);
      scanBeamMat.color.setHex(frostActive ? 0x67e8f9 : 0xfde047);
      scanBeamMat.opacity = 0.13 + Math.sin(now * 0.008) * 0.06;
      furnaceLight.intensity = 16 + Math.sin(now * 0.012) * 3.5;

      // Animate Hero .glb Characters (Idle Breathing + Reactive Cheers!)
      if (heroSnowman) {
        if (snowmanCheer > 0.01) {
          heroSnowman.position.y = Math.sin(snowmanCheer * Math.PI) * 0.85;
          heroSnowman.rotation.z = Math.sin(snowmanCheer * Math.PI * 2) * 0.08;
          snowmanCheer = Math.max(0, snowmanCheer - dt * 2.4);
        } else {
          heroSnowman.position.y = 0;
          heroSnowman.rotation.z = Math.sin(now * 0.0024) * 0.035;
        }
      }

      if (heroSanta) {
        if (santaCheer > 0.01) {
          heroSanta.position.y = Math.abs(Math.sin(santaCheer * Math.PI * 2)) * 0.65;
          santaCheer = Math.max(0, santaCheer - dt * 1.4);
        } else {
          heroSanta.position.y = Math.sin(now * 0.0028) * 0.05;
        }
      }

      if (heroSleigh && sleighBounce > 0.01) {
        heroSleigh.position.y = 0.32 + Math.sin(sleighBounce * Math.PI) * 0.28;
        sleighBounce = Math.max(0, sleighBounce - dt * 4.5);
      } else if (heroSleigh) {
        heroSleigh.position.y = 0.32;
      }

      // Brass Diverter Arm Swing
      if (armLeftKick > 0) armLeftKick = Math.max(0, armLeftKick - dt * 5.2);
      if (armRightKick > 0) armRightKick = Math.max(0, armRightKick - dt * 5.2);
      armLeftPivot.rotation.y = Math.sin(armLeftKick * Math.PI) * 1.15;
      armRightPivot.rotation.y = -Math.sin(armRightKick * Math.PI) * 1.15;

      // Camera Shake Recovery
      if (shake > 0.01 && settings?.screenShake !== false) {
        camera.position.x = (Math.random() - 0.5) * shake;
        camera.position.y = 7.2 + (Math.random() - 0.5) * shake;
        shake *= 0.84;
      } else {
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, 0.12);
        camera.position.y = 7.2;
      }

      if (modelsReady && !g.over) {
        spawnCooldown -= dt;
        const lastOnBelt = beltItems[beltItems.length - 1];
        const hasSpace = !lastOnBelt || lastOnBelt.mesh.position.z > -7.8;
        if (spawnCooldown <= 0 && hasSpace && beltItems.length < 4) {
          spawnBeltItem();
          spawnCooldown = Math.max(1.2, 2.5 - g.wave * 0.22) / diffMult;
        }

        for (let i = beltItems.length - 1; i >= 0; i--) {
          const item = beltItems[i];
          item.mesh.position.z += beltSpeed * dt;
          item.phase += dt * (item.isVip ? 5.2 : 2.8);

          // Front item gently turns to show off its 3D silhouette
          if (i === 0) {
            item.mesh.rotation.y = Math.sin(item.phase) * 0.35;
          }

          if (item.mesh.position.z > 5.45) {
            beltItems.splice(i, 1);
            const startPos = item.mesh.position.clone();
            const endPos = new THREE.Vector3(0, -1.8, 7.6);
            const midPos = new THREE.Vector3(0, 1.4, 6.6);
            flyingItems.push({
              mesh: item.mesh,
              curve: new THREE.QuadraticBezierCurve3(startPos, midPos, endPos),
              t: 0,
              spin: new THREE.Vector3(0.24, 0.08, 0.14),
              burstColor: 0xef4444,
              hitSleigh: false,
            });

            g.hearts--;
            g.combo = 0;
            shake = 0.45;
            playWorkshopSfx("wrong", settings);
            setFeedback("BELT DROP! Toy fell off the conveyor!", "rose");
            if (g.hearts <= 0) {
              g.over = true;
              g.victory = false;
            }
            syncHud();
          }
        }
      }

      // Animate Sorted / Dropped Items Flying in 3D Arcs
      for (let i = flyingItems.length - 1; i >= 0; i--) {
        const fp = flyingItems[i];
        fp.t = Math.min(1, fp.t + dt * 3.1);
        fp.mesh.position.copy(fp.curve.getPoint(fp.t));
        fp.mesh.rotation.x += fp.spin.x;
        fp.mesh.rotation.y += fp.spin.y;
        fp.mesh.rotation.z += fp.spin.z;
        fp.mesh.scale.setScalar(Math.max(0.22, 1 - fp.t * 0.65));

        if (fp.t >= 1) {
          spawnBurst(fp.mesh.position.clone(), fp.burstColor, 18);
          scene.remove(fp.mesh);
          flyingItems.splice(i, 1);
        }
      }

      // Falling Snow Outside Windows
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= frostActive ? 0.095 : 0.055;
        sArr[i * 3] += Math.sin(now * 0.001 + i) * 0.014;
        if (sArr[i * 3 + 1] < 0.8) sArr[i * 3 + 1] = 17.5;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Particle Bursts
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.vel.y -= 0.014;
        pt.mesh.position.add(pt.vel);
        pt.mesh.rotation.x += 0.14;
        pt.mesh.rotation.y += 0.14;
        pt.life -= 0.032;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }

      hudFrame++;
      if (hudFrame % 6 === 0 && modelsReady) syncHud();

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars =
    hud.score >= 5600 ? 3 : hud.score >= 3000 ? 2 : hud.score >= 1000 ? 1 : 1;

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 py-4">
      {/* Top Royal Sapphire HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="ice-glass flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#fff9eb]"
        >
          <ArrowLeft className="h-4 w-4 text-[#f4c66a]" /> Lobby
        </button>

        <div className="royal-panel flex flex-wrap items-center gap-4 rounded-2xl px-5 py-2.5 text-xs font-bold">
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((n) => (
              <Heart
                key={n}
                className={`h-4 w-4 ${
                  n <= hud.hearts
                    ? "fill-rose-500 text-rose-400"
                    : "text-slate-700"
                }`}
              />
            ))}
          </div>

          <span className="flex items-center gap-1.5 text-[#fde68a]">
            <TreePine className="h-4 w-4 text-emerald-300" />
            Wave {hud.wave}
            {isStory ? `/${storyMaxWave}` : ""} • {hud.sortedInWave}/{hud.waveGoal}
          </span>

          <button
            disabled={hud.overdrive < 100 && !hud.frostActive}
            onClick={() => actionsRef.current.triggerFrost()}
            className={`flex items-center gap-2 rounded-full border px-3 py-1 transition ${
              hud.frostActive
                ? "border-cyan-200 bg-cyan-400 text-[#061634]"
                : hud.overdrive >= 100
                ? "animate-pulse border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                : "border-white/20 bg-[#040d21] text-sky-200"
            }`}
          >
            <SnowmanBadgeIcon className="h-4 w-4" />
            {hud.frostActive ? (
              <span className="text-[11px] font-black">FROST 2X ACTIVE</span>
            ) : hud.overdrive >= 100 ? (
              <span className="text-[11px] font-black">PRESS SHIFT: FROST 2X!</span>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-[#fde68a]"
                    style={{ width: `${hud.overdrive}%` }}
                  />
                </div>
                <span className="font-mono text-[10px]">{hud.overdrive}%</span>
              </div>
            )}
          </button>

          {hud.combo >= 2 && (
            <span className="flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[#fde68a]">
              <Flame className="h-3.5 w-3.5" /> {hud.combo}x
            </span>
          )}

          <span className="font-retro text-sm font-bold text-[#fff9eb]">
            {hud.score.toLocaleString()} PTS
          </span>
        </div>

        <button
          onClick={() =>
            onSaveCheckpoint(game.id, {
              mode: isStory ? "Story" : "Arcade",
              level: hud.wave,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D WebGL Santa's Workshop Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full cursor-pointer overflow-hidden rounded-[22px] sm:h-[600px]"
        />

        {/* Smooth 3D Model Preload Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/85 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Loading Santa&apos;s 3D Workshop...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Starting conveyor belts, sleigh &amp; toys
            </p>
          </div>
        )}

        {/* Compact Top Visual Scanner Pill (Never Blocks the 3D Scene!) */}
        {!modelsLoading && !hud.over && hud.activeItem && (
          <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-col items-center">
            <div
              className={`royal-panel flex flex-wrap items-center justify-center gap-2.5 rounded-full px-5 py-2 text-xs font-black uppercase tracking-[0.14em] transition-all ${
                hud.activeItem.isFrozen
                  ? "border-cyan-300 shadow-[0_0_24px_rgba(56,189,248,0.6)]"
                  : hud.activeItem.isVip
                  ? "border-[#fde68a] shadow-[0_0_24px_rgba(244,198,106,0.55)]"
                  : ""
              }`}
            >
              {hud.activeItem.isFrozen ? (
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <Snowflake className="h-4 w-4 animate-spin" />
                  FROZEN CRATE — TAP SPACE OR CLICK ICE TO REVEAL!
                </span>
              ) : (
                <>
                  {hud.activeItem.isVip ? (
                    <Gift className="h-4 w-4 text-[#fde68a]" />
                  ) : hud.activeItem.verdict === "naughty" ? (
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                  ) : (
                    <TreePine className="h-4 w-4 text-emerald-300" />
                  )}
                  <span className="text-[#fff9eb]">{hud.activeItem.label}</span>
                  {hud.activeItem.isVip && (
                    <span className="rounded-full bg-[#f4c66a] px-2 py-0.5 text-[10px] text-[#061634]">
                      2X VIP
                    </span>
                  )}
                  {hud.activeItem.inPerfectZone && (
                    <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] text-[#061634]">
                      PERFECT ZONE
                    </span>
                  )}
                </>
              )}
            </div>

          {hud.feedback && (
              <div
                className={`mt-2 rounded-full border px-4 py-1 text-xs font-black uppercase tracking-wider shadow-lg ${
                  hud.feedbackTone === "rose"
                    ? "border-rose-300/70 bg-rose-950/90 text-rose-200"
                    : hud.feedbackTone === "cyan"
                    ? "border-cyan-300/80 bg-sky-950/90 text-cyan-200"
                    : hud.feedbackTone === "emerald"
                    ? "border-emerald-300/80 bg-emerald-950/90 text-emerald-200"
                    : "border-[#fde68a]/80 bg-[#061634]/95 text-[#fde68a]"
                }`}
              >
                {hud.feedback}
              </div>
            )}
          </div>
        )}

        {/* Bottom Tactile Controls */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-3">
            <button
              onClick={() => actionsRef.current.sort("nice")}
              className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-emerald-300/85 bg-emerald-950/88 px-5 py-3 text-xs font-black uppercase tracking-wider text-emerald-100 shadow-[0_8px_24px_rgba(2,10,28,0.85)] backdrop-blur-md transition hover:scale-105 hover:bg-emerald-900 active:scale-95"
            >
              <TreePine className="h-4 w-4 text-emerald-300" />
              NICE TOY • SLEIGH (← / A)
            </button>

            {hud.activeItem?.isFrozen && (
              <button
                onClick={() => actionsRef.current.thaw()}
                className="pointer-events-auto animate-bounce flex items-center gap-2 rounded-2xl border-2 border-cyan-200 bg-cyan-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#061634] shadow-[0_0_26px_rgba(34,211,238,0.75)]"
              >
                <Zap className="h-4 w-4" /> SHATTER ICE (SPACE)
              </button>
            )}

            <button
              onClick={() => actionsRef.current.sort("naughty")}
              className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-rose-300/85 bg-rose-950/88 px-5 py-3 text-xs font-black uppercase tracking-wider text-rose-100 shadow-[0_8px_24px_rgba(2,10,28,0.85)] backdrop-blur-md transition hover:scale-105 hover:bg-rose-900 active:scale-95"
            >
              <SnowmanBadgeIcon className="h-4 w-4 text-amber-300" />
              NAUGHTY • FURNACE (D / →)
            </button>
          </div>
        )}

        {/* Victory / Shift Over Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "Workshop Shift Complete!" : "Conveyor Overloaded!"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Final Score:{" "}
              <span className="font-retro text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>{" "}
              • Reached Wave {hud.wave}
            </p>
            <button
              onClick={() =>
                onFinishRun(game, {
                  mode: isStory ? "Story" : "Arcade",
                  score: hud.score,
                  stars: earnedStars,
                })
              }
              className="mt-6 rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-8 py-3 text-xs font-black uppercase tracking-[0.2em] text-[#061634] shadow-2xl transition hover:scale-105"
            >
              Claim Score, Stars &amp; Candy Canes
            </button>
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-xs font-semibold text-sky-100/90">
        Send <span className="text-emerald-300">Teddy Bears, Toy Trains, Candy Canes &amp; Gold Gifts</span> Left (<span className="text-emerald-300">← / A</span>) • Send{" "}
        <span className="text-rose-300">Gingerbread Bots &amp; Coal Bombs</span> Right (<span className="text-rose-300">→ / D</span>) • Press{" "}
        <span className="text-cyan-300">SPACE</span> to smash Frozen Crates!
      </p>
    </div>
  );
}