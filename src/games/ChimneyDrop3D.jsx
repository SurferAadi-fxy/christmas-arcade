import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Heart,
  Flame,
  Wind,
  Gift,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  Loader2,
  Home,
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

// ==================== WEB AUDIO CHIMNEY SFX ====================
function playChimneySfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (fStart, fEnd, start, dur, wave = "triangle", peak = 0.085) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(fStart, now + start);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), now + start + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(peak * vol, now + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "drop") {
      tone(520, 220, 0, 0.16, "sine", 0.075);
    } else if (type === "deliver") {
      tone(587.33, 587.33, 0, 0.12, "triangle", 0.085);
      tone(880, 880, 0.06, 0.18, "sine", 0.09);
      tone(1174.66, 1318.5, 0.12, 0.22, "sine", 0.08);
    } else if (type === "vip") {
      [659.25, 880, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, f, i * 0.05, 0.24, "sine", 0.085)
      );
    } else if (type === "scorch") {
      tone(190, 62, 0, 0.28, "sawtooth", 0.1);
      tone(130, 50, 0.06, 0.3, "square", 0.065);
    } else if (type === "miss") {
      tone(240, 140, 0, 0.18, "triangle", 0.07);
    } else if (type === "slowmo") {
      tone(880, 440, 0, 0.28, "sine", 0.085);
      tone(1320, 660, 0.06, 0.32, "triangle", 0.08);
    } else if (type === "sector") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, f, i * 0.07, 0.4, "triangle", 0.09)
      );
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

// ==================== PROCEDURAL PBR CANVAS TEXTURES ====================
function createBrickTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 0, 256, 256);

  const bh = 32;
  const bw = 64;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 5; col++) {
      const r = 138 + ((row * 19 + col * 23) % 30);
      const g = 46 + ((row * 11 + col * 17) % 18);
      const b = 38 + ((row * 7 + col * 13) % 16);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(col * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTownGroundTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 36; i++) {
    const x = (i * 137) % 512;
    const y = (i * 89) % 512;
    const r = 28 + (i % 4) * 14;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.82)");
    grad.addColorStop(1, "rgba(219,234,254,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  [172, 340].forEach((cx) => {
    ctx.fillStyle = "#1e3a5f";
    ctx.fillRect(cx - 28, 0, 56, 512);
    ctx.fillStyle = "rgba(224, 242, 254, 0.35)";
    ctx.fillRect(cx - 28, 0, 5, 512);
    ctx.fillRect(cx + 23, 0, 5, 512);

    ctx.fillStyle = "rgba(244, 198, 106, 0.5)";
    for (let y = 14; y < 512; y += 64) {
      ctx.fillRect(cx - 2, y, 4, 28);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMidnightTownSkyTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#020714");
  grad.addColorStop(0.42, "#071a3f");
  grad.addColorStop(0.76, "#103566");
  grad.addColorStop(1, "#bae6fd");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  const aur = ctx.createLinearGradient(80, 40, 940, 240);
  aur.addColorStop(0, "rgba(52, 211, 153, 0)");
  aur.addColorStop(0.32, "rgba(52, 211, 153, 0.36)");
  aur.addColorStop(0.66, "rgba(56, 189, 248, 0.38)");
  aur.addColorStop(1, "rgba(192, 132, 252, 0)");
  ctx.fillStyle = aur;
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.bezierCurveTo(280, 60, 620, 255, 1024, 105);
  ctx.lineTo(1024, 225);
  ctx.bezierCurveTo(640, 340, 280, 165, 0, 270);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 200; i++) {
    const x = (i * 211) % 1024;
    const y = (i * 89) % 320;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + (i % 5) * 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) * 0.6 + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const moonGlow = ctx.createRadialGradient(780, 115, 18, 780, 115, 125);
  moonGlow.addColorStop(0, "rgba(254, 249, 195, 1)");
  moonGlow.addColorStop(0.38, "rgba(254, 240, 138, 0.4)");
  moonGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(780, 115, 125, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== SECTOR CONFIGS & CONSTANTS ====================
const LANE_X = [-7.6, 0, 7.6];
const SLEIGH_Y = 10.6;
const SLEIGH_Z = 3.2;
const CHIMNEY_TOP_Y = 5.3;
const GRAVITY = 28;
const INITIAL_VY = -2.2;
const DROP_START_Y = SLEIGH_Y - 0.8;
const FALL_DIST = DROP_START_Y - CHIMNEY_TOP_Y;
const FALL_TIME =
  (-Math.abs(INITIAL_VY) +
    Math.sqrt(INITIAL_VY * INITIAL_VY + 2 * GRAVITY * FALL_DIST)) /
  GRAVITY;

function getSectorConfig(sector) {
  if (sector === 1) {
    return {
      name: "Evergreen Suburbs",
      goal: 8,
      townSpeed: 11.2,
      maxWind: 2.2,
      blazingChance: 0.14,
      vipChance: 0.22,
      twinChance: 0,
    };
  }
  if (sector === 2) {
    return {
      name: "Frostwind Avenue",
      goal: 10,
      townSpeed: 13.0,
      maxWind: 4.5,
      blazingChance: 0.22,
      vipChance: 0.26,
      twinChance: 0.42,
    };
  }
  if (sector === 3) {
    return {
      name: "Blizzard Heights",
      goal: 12,
      townSpeed: 14.8,
      maxWind: 6.8,
      blazingChance: 0.28,
      vipChance: 0.3,
      twinChance: 0.58,
    };
  }
  return {
    name: `Midnight District ${sector}`,
    goal: 10 + sector * 2,
    townSpeed: Math.min(18.5, 13.0 + sector * 0.9),
    maxWind: Math.min(8.5, 4.0 + sector * 0.8),
    blazingChance: Math.min(0.34, 0.2 + sector * 0.02),
    vipChance: 0.28,
    twinChance: 0.62,
  };
}

// ==================== MAIN COMPONENT ====================
export default function ChimneyDrop3D({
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
  const storyMaxSector = 3;

  const initialSector = mode === "continue" && savedRun ? savedRun.level : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;

  const gameRef = useRef({
    score: initialScore,
    sector: initialSector,
    deliveredInSector: 0,
    sectorGoal: getSectorConfig(initialSector).goal,
    hearts: 3,
    combo: 0,
    slowMoCharge: 25,
    slowMoTimer: 0,
    windX: 0,
    lockedOnType: null,
    banner: `Sector ${initialSector} • ${getSectorConfig(initialSector).name}`,
    bannerTone: "gold",
    bannerTimer: 2.4,
    over: false,
    victory: false,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [hud, setHud] = useState({
    score: initialScore,
    sector: initialSector,
    sectorName: getSectorConfig(initialSector).name,
    deliveredInSector: 0,
    sectorGoal: getSectorConfig(initialSector).goal,
    hearts: 3,
    combo: 0,
    slowMoCharge: 25,
    slowMoActive: false,
    windX: 0,
    lockedOnType: null,
    banner: `Sector ${initialSector} • ${getSectorConfig(initialSector).name}`,
    bannerTone: "gold",
    over: false,
    victory: false,
  });

  const inputRef = useRef({
    left: false,
    right: false,
  });

  const actionsRef = useRef({
    dropGift: () => {},
    triggerSlowMo: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffMult =
      settings?.difficulty === "Hard"
        ? 1.18
        : settings?.difficulty === "Cozy"
        ? 0.82
        : 1.0;

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041026);
    scene.fog = new THREE.FogExp2(0x071936, 0.009);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 220);
    camera.position.set(0, 15.8, 17.6);
    camera.lookAt(0, 4.4, -7.5);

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
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.66;

    // 2. FIXED LIGHT RIG (ZERO LIGHTS SPAWNED MID-GAME!)
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.88));

    const moonDir = new THREE.DirectionalLight(0xe0f2fe, 1.38);
    moonDir.position.set(20, 36, 16);
    moonDir.castShadow = true;
    moonDir.shadow.mapSize.width = 1024;
    moonDir.shadow.mapSize.height = 1024;
    moonDir.shadow.camera.left = -28;
    moonDir.shadow.camera.right = 28;
    moonDir.shadow.camera.top = 28;
    moonDir.shadow.camera.bottom = -28;
    moonDir.shadow.bias = -0.0005;
    scene.add(moonDir);

    const warmTownGlow = new THREE.DirectionalLight(0xfde68a, 0.45);
    warmTownGlow.position.set(-14, 18, -16);
    scene.add(warmTownGlow);

    const hitFxLight = new THREE.PointLight(0xfde047, 0, 18);
    hitFxLight.position.set(0, 6, 0);
    scene.add(hitFxLight);

    // 3. SNOWY TOWN GROUND & MIDNIGHT SKY BACKDROP
    const brickTex = createBrickTexture();
    const groundTex = createTownGroundTexture();
    const skyTex = createMidnightTownSkyTexture();

    const skyBackdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(110, 110, 64, 40, 1, true, Math.PI * 0.54, Math.PI * 0.92),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    skyBackdrop.position.set(0, 22, -38);
    scene.add(skyBackdrop);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 210),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.82,
        metalness: 0.05,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -76);
    ground.receiveShadow = true;
    scene.add(ground);

    // 4. PLAYER SLEIGH, SANTA & REINDEER RIG
    const sleighRig = new THREE.Group();
    sleighRig.position.set(0, SLEIGH_Y, SLEIGH_Z);
    const sleighLantern = new THREE.PointLight(0xfde68a, 14, 22);
    sleighLantern.position.set(0, 0.6, -1.5);
    sleighRig.add(sleighLantern);
    scene.add(sleighRig);

    const sleighVisual = new THREE.Group();
    sleighRig.add(sleighVisual);

    // 5. SHARED GEOMETRIES & MATERIALS (FAST ZERO-GC POOLING)
    const sharedGeo = {
      chimneyBody: new THREE.BoxGeometry(1.55, 2.55, 1.55),
      chimneyRim: new THREE.BoxGeometry(1.86, 0.34, 1.86),
      chimneyFlue: new THREE.PlaneGeometry(1.22, 1.22),
      targetRing: new THREE.RingGeometry(1.25, 1.65, 28),
      reticleOuter: new THREE.RingGeometry(1.45, 1.82, 32),
      reticleInner: new THREE.CircleGeometry(0.32, 18),
      arcDot: new THREE.SphereGeometry(0.16, 8, 8),
      trailSpark: new THREE.OctahedronGeometry(0.16, 0),
      smokePuff: new THREE.SphereGeometry(0.38, 8, 8),
      particle: new THREE.BoxGeometry(0.24, 0.24, 0.24),
    };

    const sharedMat = {
      brick: new THREE.MeshStandardMaterial({
        map: brickTex,
        roughness: 0.78,
        metalness: 0.08,
      }),
      snowRim: new THREE.MeshStandardMaterial({
        color: 0xf0f9ff,
        roughness: 0.42,
      }),
      flueDark: new THREE.MeshBasicMaterial({ color: 0x090d16 }),
      flueFire: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      ringNormal: new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      }),
      ringVip: new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      }),
      ringBlazing: new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      }),
      ringDelivered: new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
      reticleMat: new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      }),
      arcDotMat: new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.78,
      }),
      smokeGray: new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.55,
      }),
      smokeFire: new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.78,
      }),
      particleGold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleEmerald: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      particleCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      particleRed: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      particleSnow: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
    };

    // 6. 3D PARABOLIC DROP-SIGHT ARC & ROOFTOP LANDING RETICLE
    const reticleGroup = new THREE.Group();
    const retOuter = new THREE.Mesh(sharedGeo.reticleOuter, sharedMat.reticleMat);
    retOuter.rotation.x = -Math.PI / 2;
    const retInner = new THREE.Mesh(sharedGeo.reticleInner, sharedMat.reticleMat);
    retInner.rotation.x = -Math.PI / 2;
    reticleGroup.add(retOuter, retInner);
    reticleGroup.position.set(0, CHIMNEY_TOP_Y + 0.16, SLEIGH_Z - 6);
    scene.add(reticleGroup);

    const arcDots = [];
    for (let i = 0; i < 9; i++) {
      const dot = new THREE.Mesh(sharedGeo.arcDot, sharedMat.arcDotMat);
      scene.add(dot);
      arcDots.push(dot);
    }

    // 7. FALLING 3D SNOWFLAKES
    const snowCount = 300;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 60;
      snowPos[i * 3 + 1] = Math.random() * 22 + 0.5;
      snowPos[i * 3 + 2] = -76 + Math.random() * 96;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.24,
          transparent: true,
          opacity: 0.82,
        })
      )
    );

    // ==================== RUNTIME STATE & MODEL TEMPLATES ====================
    const templates = {
      houses: [],
      giftBox: null,
      teddy: null,
      train: null,
      tree: null,
      lamp: null,
      snowman: null,
    };
    let modelsReady = false;

    const neighborhoodRows = [];
    const fallingGifts = [];
    const smokePuffs = [];
    const particles = [];

    let sleighX = 0;
    let sleighVx = 0;
    let dropCooldown = 0;
    let spawnDistAccum = 0;
    let windPhase = 0;
    let fxLightTimer = 0;
    let shake = 0;
    let hudFrame = 0;
    let lastTargetLane = -1;

    let sectorCfg = getSectorConfig(gameRef.current.sector);

    const spawnBurst = (pos, mat, count = 16, speed = 0.36) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sharedGeo.particle, mat);
        m.position.copy(pos);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * speed,
            Math.random() * speed * 0.95 + 0.1,
            (Math.random() - 0.5) * speed
          ),
          life: 1,
          decay: 0.036,
          gravity: 0.015,
        });
      }
    };
    const spawnGiftTrailSpark = (pos, isSlow) => {
      const m = new THREE.Mesh(
        sharedGeo.trailSpark,
        isSlow ? sharedMat.particleCyan : sharedMat.particleGold
      );
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.3,
        pos.y + 0.15,
        pos.z + (Math.random() - 0.5) * 0.3
      );
      scene.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.04,
          0.03 + Math.random() * 0.04,
          (Math.random() - 0.5) * 0.04
        ),
        life: 0.85,
        decay: 0.045,
        gravity: 0.001,
      });
    };

    const flashHitLight = (pos, hex, intensity = 22, dur = 0.22) => {
      hitFxLight.position.copy(pos);
      hitFxLight.color.setHex(hex);
      hitFxLight.intensity = intensity;
      fxLightTimer = dur;
    };

    const setBanner = (msg, tone = "gold", dur = 1.9) => {
      gameRef.current.banner = msg;
      gameRef.current.bannerTone = tone;
      gameRef.current.bannerTimer = dur;
    };

    const syncHud = () => {
      const g = gameRef.current;
      setHud({
        score: g.score,
        sector: g.sector,
        sectorName: sectorCfg.name,
        deliveredInSector: g.deliveredInSector,
        sectorGoal: g.sectorGoal,
        hearts: g.hearts,
        combo: g.combo,
        slowMoCharge: Math.round(g.slowMoCharge),
        slowMoActive: g.slowMoTimer > 0,
        windX: Number(g.windX.toFixed(1)),
        lockedOnType: g.lockedOnType,
        banner: g.bannerTimer > 0 ? g.banner : "",
        bannerTone: g.bannerTone,
        over: g.over,
        victory: g.victory,
      });
    };

    const buildChimneyTower = (type) => {
      const cGroup = new THREE.Group();

      const body = new THREE.Mesh(sharedGeo.chimneyBody, sharedMat.brick);
      body.position.y = CHIMNEY_TOP_Y - 1.32;
      body.castShadow = true;

      const rim = new THREE.Mesh(sharedGeo.chimneyRim, sharedMat.snowRim);
      rim.position.y = CHIMNEY_TOP_Y - 0.08;

      const flue = new THREE.Mesh(
        sharedGeo.chimneyFlue,
        type === "blazing" ? sharedMat.flueFire : sharedMat.flueDark
      );
      flue.rotation.x = -Math.PI / 2;
      flue.position.y = CHIMNEY_TOP_Y + 0.1;

      const ringMat =
        type === "vip"
          ? sharedMat.ringVip
          : type === "blazing"
          ? sharedMat.ringBlazing
          : sharedMat.ringNormal;
      const ring = new THREE.Mesh(sharedGeo.targetRing, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = CHIMNEY_TOP_Y + 0.14;

      cGroup.add(body, rim, flue, ring);
      return { group: cGroup, ring };
    };

    const spawnNeighborhoodRow = (spawnZ = -88) => {
      const rowGroup = new THREE.Group();
      rowGroup.position.set(0, 0, spawnZ);

      // Pick primary chimney lane (avoid repeating exact same lane too often)
      let lane1 = Math.floor(Math.random() * 3);
      if (lane1 === lastTargetLane && Math.random() < 0.65) {
        lane1 = (lane1 + 1 + Math.floor(Math.random() * 2)) % 3;
      }
      lastTargetLane = lane1;

      // Sector 2+ can spawn twin-chimney rows (VIP + Blazing trap OR Normal + VIP double-drop!)
      const isTwinRow = Math.random() < (sectorCfg.twinChance || 0);
      const laneAssignments = new Map();

      if (isTwinRow) {
        const otherLanes = [0, 1, 2].filter((l) => l !== lane1);
        const lane2 = otherLanes[Math.floor(Math.random() * otherLanes.length)];

        if (Math.random() < 0.55) {
          // High-stakes pair: Golden VIP right next to a Blazing fireplace!
          laneAssignments.set(lane1, "vip");
          laneAssignments.set(lane2, "blazing");
        } else {
          // Double-delivery opportunity: Normal + Golden VIP!
          laneAssignments.set(lane1, "normal");
          laneAssignments.set(lane2, "vip");
        }
      } else {
        const roll = Math.random();
        const type1 =
          roll < sectorCfg.blazingChance
            ? "blazing"
            : roll < sectorCfg.blazingChance + sectorCfg.vipChance
            ? "vip"
            : "normal";
        laneAssignments.set(lane1, type1);
      }

      const targets = [];
      let totalDeliverables = 0;

      LANE_X.forEach((lx, idx) => {
        const assignedType = laneAssignments.get(idx) || null;
        const houseHolder = new THREE.Group();
        houseHolder.position.set(lx, 0, 0);

        if (templates.houses.length > 0) {
          const picked =
            templates.houses[Math.floor(Math.random() * templates.houses.length)].clone(true);
          picked.rotation.y = idx === 0 ? 0.25 : idx === 2 ? -0.25 : 0;
          houseHolder.add(picked);
        } else {
          const fallback = new THREE.Mesh(
            new THREE.BoxGeometry(4.2, 4.0, 4.2),
            new THREE.MeshStandardMaterial({ color: 0x7c2d12 })
          );
          fallback.position.y = 2.0;
          houseHolder.add(fallback);
        }

        if (templates.tree && Math.random() < 0.72) {
          const tr = templates.tree.clone(true);
          tr.scale.multiplyScalar(0.8 + Math.random() * 0.25);
          tr.position.set(idx === 0 ? -3.1 : 3.1, 0, 1.4);
          houseHolder.add(tr);
        }
        if (templates.lamp && idx !== 1) {
          const lm = templates.lamp.clone(true);
          lm.position.set(idx === 0 ? 3.2 : -3.2, 0, 1.9);
          houseHolder.add(lm);
        }
        if (templates.snowman && !assignedType && Math.random() < 0.45) {
          const sm = templates.snowman.clone(true);
          sm.position.set(0, 0, 3.0);
          houseHolder.add(sm);
        }

        if (assignedType) {
          const chimney = buildChimneyTower(assignedType);
          houseHolder.add(chimney.group);
          if (assignedType !== "blazing") totalDeliverables++;
          targets.push({
            laneX: lx,
            type: assignedType,
            delivered: false,
            ring: chimney.ring,
            smokeCooldown: Math.random() * 0.4,
          });
        }

        rowGroup.add(houseHolder);
      });

      if (templates.tree) {
        [-15.2, 15.2].forEach((fx) => {
          const borderTree = templates.tree.clone(true);
          borderTree.scale.multiplyScalar(1.25);
          borderTree.position.set(fx, 0, (Math.random() - 0.5) * 4);
          rowGroup.add(borderTree);
        });
      }

      scene.add(rowGroup);
      neighborhoodRows.push({
        group: rowGroup,
        targets,
        totalDeliverables,
        deliverablesDelivered: 0,
        missedChecked: false,
      });
    };

    // Load all real .glb models concurrently (including Santa seated in the sleigh!)
    Promise.all([
      loadGameModel("/models/santa-sleigh.glb", 1.85, Math.PI),
      loadGameModel("/models/santa.glb", 1.38, Math.PI),
      loadGameModel("/models/reindeer.glb", 1.65, Math.PI),
      loadGameModel("/models/snow-house.glb", 4.45, 0),
      loadGameModel("/models/snow-house-2.glb", 4.45, 0),
      loadGameModel("/models/gingerbread-house.glb", 4.45, 0),
      loadGameModel("/models/gift-box.glb", 1.2, 0),
      loadGameModel("/models/teddy-bear.glb", 1.25, 0),
      loadGameModel("/models/toy-train.glb", 1.15, 0),
      loadGameModel("/models/xmas-tree.glb", 4.6, 0),
      loadGameModel("/models/lamp-post.glb", 4.4, 0),
      loadGameModel("/models/snowman.glb", 2.1, 0),
    ]).then(
      ([
        sleighModel,
        santaModel,
        reindeerModel,
        snowHouse1,
        snowHouse2,
        gingerHouse,
        giftBoxModel,
        teddyModel,
        trainModel,
        treeModel,
        lampModel,
        snowmanModel,
      ]) => {
        if (!isMounted) return;

        if (sleighModel) {
          sleighModel.position.set(0, 0, 0.75);
          sleighVisual.add(sleighModel);
        } else {
          const fallback = new THREE.Mesh(
            new THREE.BoxGeometry(1.8, 0.9, 2.8),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45 })
          );
          fallback.position.set(0, 0.45, 0.6);
          sleighVisual.add(fallback);
        }

        // Seat Santa right inside the sleigh cockpit!
        if (santaModel) {
          santaModel.position.set(0, 0.42, 0.85);
          sleighVisual.add(santaModel);
        }

        if (reindeerModel) {
          reindeerModel.position.set(0, 0.05, -2.25);
          sleighVisual.add(reindeerModel);

          const reinMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
          const reinGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6);
          [-0.38, 0.38].forEach((rx) => {
            const rein = new THREE.Mesh(reinGeo, reinMat);
            rein.rotation.x = Math.PI / 2;
            rein.position.set(rx, 0.85, -0.75);
            sleighVisual.add(rein);
          });
        }

        if (snowHouse1) templates.houses.push(snowHouse1);
        if (snowHouse2) templates.houses.push(snowHouse2);
        if (gingerHouse) templates.houses.push(gingerHouse);

        templates.giftBox = giftBoxModel;
        templates.teddy = teddyModel;
        templates.train = trainModel;
        templates.tree = treeModel;
        templates.lamp = lampModel;
        templates.snowman = snowmanModel;

        spawnNeighborhoodRow(-26);
        spawnNeighborhoodRow(-52);
        spawnNeighborhoodRow(-78);

        modelsReady = true;
        setModelsLoading(false);
        syncHud();
      }
    );

    // ==================== GAME ACTIONS ====================
    const advanceSectorIfReady = () => {
      const g = gameRef.current;
      if (g.deliveredInSector < g.sectorGoal) return;

      playChimneySfx("sector", settings);
      if (isStory && g.sector >= storyMaxSector) {
        g.over = true;
        g.victory = true;
        g.score += 1200 + g.hearts * 300;
        syncHud();
        return;
      }

      g.sector++;
      sectorCfg = getSectorConfig(g.sector);
      g.deliveredInSector = 0;
      g.sectorGoal = sectorCfg.goal;
      g.score += 500;
      setBanner(`SECTOR ${g.sector} • ${sectorCfg.name.toUpperCase()}!`, "gold", 2.5);
      syncHud();
    };

    const dropPresent = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady || dropCooldown > 0) return;

      dropCooldown = 0.25;
      playChimneySfx("drop", settings);

      const roll = Math.random();
      let mesh = null;
      if (roll < 0.72 && templates.giftBox) {
        mesh = templates.giftBox.clone(true);
      } else if (roll < 0.86 && templates.teddy) {
        mesh = templates.teddy.clone(true);
      } else if (templates.train) {
        mesh = templates.train.clone(true);
      } else if (templates.giftBox) {
        mesh = templates.giftBox.clone(true);
      } else {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.1, 1.1),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.3 })
        );
      }

      mesh.position.set(sleighX, DROP_START_Y, SLEIGH_Z);
      scene.add(mesh);

      const effectiveWind = g.slowMoTimer > 0 ? 0 : g.windX;
      fallingGifts.push({
        mesh,
        vx: 0,
        vy: INITIAL_VY,
        ax: effectiveWind * 0.85,
        trailTimer: 0.02,
        sinkingRow: null,
        sinkTimer: 0,
      });
    };

    const triggerSlowMo = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady || g.slowMoCharge < 100 || g.slowMoTimer > 0) return;
      g.slowMoCharge = 0;
      g.slowMoTimer = 5.5;
      playChimneySfx("slowmo", settings);
      setBanner("STARLIGHT SLOW-MO! ZERO WIND & 2X SCORE!", "cyan", 2.2);
      syncHud();
    };

    actionsRef.current = {
      dropGift: dropPresent,
      triggerSlowMo,
    };

    // ==================== INPUT HANDLERS ====================
    const dom = renderer.domElement;

    const onPointerDown = (e) => {
      if (e.button === 0) dropPresent();
    };

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || k === "d") inputRef.current.right = true;
      if ((e.code === "Space" || e.key === "ArrowDown" || k === "s") && !e.repeat) {
        e.preventDefault();
        dropPresent();
      }
      if ((e.key === "Shift" || k === "e") && !e.repeat) {
        e.preventDefault();
        triggerSlowMo();
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") inputRef.current.left = false;
      if (e.key === "ArrowRight" || k === "d") inputRef.current.right = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // ==================== MAIN 60 FPS 3D GAME LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const g = gameRef.current;

      if (g.bannerTimer > 0) g.bannerTimer = Math.max(0, g.bannerTimer - dt);
      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);

      const slowActive = g.slowMoTimer > 0;
      if (slowActive) g.slowMoTimer = Math.max(0, g.slowMoTimer - dt);

      if (fxLightTimer > 0) {
        fxLightTimer -= dt;
        if (fxLightTimer <= 0) hitFxLight.intensity = 0;
      }

      windPhase += dt * (0.45 + g.sector * 0.12);
      g.windX = slowActive ? 0 : Math.sin(windPhase) * sectorCfg.maxWind * diffMult;

      const activeTownSpeed =
        modelsReady && !g.over
          ? sectorCfg.townSpeed * diffMult * (slowActive ? 0.45 : 1.0)
          : 0;

      if (modelsReady && !g.over) {
        groundTex.offset.y += activeTownSpeed * dt * 0.043;

        // Smooth Sleigh Steering
        const steer = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        const targetVx = steer * 15.8;
        sleighVx = THREE.MathUtils.lerp(sleighVx, targetVx, 1 - Math.exp(-11.5 * dt));
        sleighX = THREE.MathUtils.clamp(sleighX + sleighVx * dt, -9.4, 9.4);

        sleighRig.position.x = sleighX;
        sleighRig.position.y = SLEIGH_Y + Math.sin(now * 0.0045) * 0.22;
        sleighVisual.rotation.z = THREE.MathUtils.lerp(
          sleighVisual.rotation.z,
          -sleighVx * 0.025,
          0.16
        );
        sleighVisual.rotation.y = THREE.MathUtils.lerp(
          sleighVisual.rotation.y,
          -sleighVx * 0.015,
          0.14
        );

        // Compute Exact Lead-Aiming Reticle & Curved 3D Drop Arc
        const windAccel = g.windX * 0.85;
        const landX = sleighX + 0.5 * windAccel * FALL_TIME * FALL_TIME;
        const leadZ = SLEIGH_Z - activeTownSpeed * FALL_TIME;

        reticleGroup.position.set(landX, CHIMNEY_TOP_Y + 0.18, leadZ);
        reticleGroup.rotation.y += dt * 2.2;

        for (let i = 0; i < arcDots.length; i++) {
          const u = (i + 1) / (arcDots.length + 1);
          const t = u * FALL_TIME;
          arcDots[i].position.set(
            sleighX + 0.5 * windAccel * t * t,
            DROP_START_Y + INITIAL_VY * t - 0.5 * GRAVITY * t * t,
            SLEIGH_Z - activeTownSpeed * t
          );
        }

        // Check Closest Chimney Lock-On Across All Targets (Supports Twin Rows!)
        let lockedType = null;
        let bestDist = slowActive ? 2.4 : 1.95;
        for (let i = 0; i < neighborhoodRows.length; i++) {
          const row = neighborhoodRows[i];
          for (let j = 0; j < row.targets.length; j++) {
            const t = row.targets[j];
            if (t.delivered) continue;
            const dist = Math.hypot(t.laneX - landX, row.group.position.z - leadZ);
            if (dist < bestDist) {
              bestDist = dist;
              lockedType = t.type;
            }
          }
        }
        g.lockedOnType = lockedType;
        if (lockedType === "blazing") {
          sharedMat.reticleMat.color.setHex(0xef4444);
          sharedMat.arcDotMat.color.setHex(0xfca5a5);
        } else if (lockedType === "vip") {
          sharedMat.reticleMat.color.setHex(0xfde047);
          sharedMat.arcDotMat.color.setHex(0xfde047);
        } else if (lockedType === "normal") {
          sharedMat.reticleMat.color.setHex(0x34d399);
          sharedMat.arcDotMat.color.setHex(0x6ee7b7);
        } else {
          sharedMat.reticleMat.color.setHex(0x38bdf8);
          sharedMat.arcDotMat.color.setHex(0xfde68a);
        }

        // Spawn New Neighborhood Rows
        spawnDistAccum += activeTownSpeed * dt;
        const rowSpacing = Math.max(21, 27 - g.sector * 1.4);
        if (spawnDistAccum >= rowSpacing) {
          spawnDistAccum = 0;
          spawnNeighborhoodRow(-88);
        }

        // Scroll Neighborhood Rows, Emit Chimney Smoke & Check Missed Rows
        for (let i = neighborhoodRows.length - 1; i >= 0; i--) {
          const row = neighborhoodRows[i];
          row.group.position.z += activeTownSpeed * dt;

          for (let j = 0; j < row.targets.length; j++) {
            const tgt = row.targets[j];
            if (!tgt.delivered) {
              const pulse = 1 + Math.sin(now * 0.008 + i + j) * 0.1;
              tgt.ring.scale.setScalar(pulse);
            }

            tgt.smokeCooldown -= dt;
            if (tgt.smokeCooldown <= 0 && row.group.position.z > -65 && row.group.position.z < 12) {
              tgt.smokeCooldown = tgt.type === "blazing" ? 0.14 : 0.34;
              const puff = new THREE.Mesh(
                sharedGeo.smokePuff,
                tgt.type === "blazing" ? sharedMat.smokeFire : sharedMat.smokeGray
              );
              puff.position.set(
                tgt.laneX + (Math.random() - 0.5) * 0.4,
                CHIMNEY_TOP_Y + 0.35,
                row.group.position.z + (Math.random() - 0.5) * 0.4
              );
              scene.add(puff);
              smokePuffs.push({
                mesh: puff,
                vy: tgt.type === "blazing" ? 3.8 : 2.1,
                life: 1.0,
              });
            }
          }

          // Only penalize a row if it had deliverable chimney(s) and NONE were delivered
          if (
            !row.missedChecked &&
            row.totalDeliverables > 0 &&
            row.deliverablesDelivered === 0 &&
            row.group.position.z > SLEIGH_Z + 4.4
          ) {
            row.missedChecked = true;
            g.hearts--;
            g.combo = 0;
            shake = 0.35;
            playChimneySfx("miss", settings);
            setBanner("MISSED CHIMNEY! WATCH THE DROP SIGHT!", "rose", 1.4);
            if (g.hearts <= 0) {
              g.over = true;
              g.victory = false;
              syncHud();
            }
          }

          if (row.group.position.z > 24) {
            scene.remove(row.group);
            neighborhoodRows.splice(i, 1);
          }
        }

        // Update Falling 3D Gifts, Stardust Trails & Chimney Landings
        for (let i = fallingGifts.length - 1; i >= 0; i--) {
          const fg = fallingGifts[i];

          if (fg.sinkingRow) {
            fg.sinkTimer -= dt;
            fg.mesh.position.z += activeTownSpeed * dt;
            fg.mesh.position.y -= 5.5 * dt;
            fg.mesh.scale.setScalar(Math.max(0.1, fg.sinkTimer * 3.5));
            if (fg.sinkTimer <= 0) {
              scene.remove(fg.mesh);
              fallingGifts.splice(i, 1);
            }
            continue;
          }

          fg.vx += fg.ax * dt;
          fg.vy -= GRAVITY * dt;
          fg.mesh.position.x += fg.vx * dt;
          fg.mesh.position.y += fg.vy * dt;
          fg.mesh.rotation.x += dt * 2.8;
          fg.mesh.rotation.y += dt * 3.4;

          // Emit glowing golden/cyan stardust trail behind every falling present!
          fg.trailTimer -= dt;
          if (fg.trailTimer <= 0) {
            fg.trailTimer = 0.042;
            spawnGiftTrailSpark(fg.mesh.position, slowActive);
          }

          // Check Chimney Catch Plane Across All Targets in Each Row
          if (fg.mesh.position.y <= CHIMNEY_TOP_Y + 0.35 && fg.mesh.position.y >= CHIMNEY_TOP_Y - 1.2) {
            let caught = false;
            const catchRadius = slowActive ? 2.45 : 1.95;

            for (let rIdx = 0; rIdx < neighborhoodRows.length && !caught; rIdx++) {
              const row = neighborhoodRows[rIdx];
              for (let tIdx = 0; tIdx < row.targets.length; tIdx++) {
                const tgt = row.targets[tIdx];
                if (tgt.delivered) continue;

                const dist = Math.hypot(
                  fg.mesh.position.x - tgt.laneX,
                  fg.mesh.position.z - row.group.position.z
                );
                if (dist <= catchRadius) {
                  tgt.delivered = true;
                  tgt.ring.material = sharedMat.ringDelivered;
                  caught = true;

                  const impactPos = new THREE.Vector3(
                    tgt.laneX,
                    CHIMNEY_TOP_Y + 0.4,
                    row.group.position.z
                  );

                  if (tgt.type === "blazing") {
                    g.hearts--;
                    g.combo = 0;
                    shake = 0.5;
                    playChimneySfx("scorch", settings);
                    flashHitLight(impactPos, 0xef4444, 24, 0.25);
                    spawnBurst(impactPos, sharedMat.particleRed, 24, 0.48);
                    setBanner("FIREPLACE LIT! GIFT SCORCHED! -1 HEART", "rose", 1.6);
                    scene.remove(fg.mesh);
                    fallingGifts.splice(i, 1);

                    if (g.hearts <= 0) {
                      g.over = true;
                      g.victory = false;
                      syncHud();
                    }
                  } else {
                    const isBullseye = dist < 0.85;
                    const isVip = tgt.type === "vip";
                    g.combo++;
                    g.deliveredInSector++;
                    row.deliverablesDelivered++;

                    const isTwinSweep =
                      row.totalDeliverables >= 2 &&
                      row.deliverablesDelivered >= row.totalDeliverables;

                    const basePts = isVip ? 450 : 200;
                    const bullBonus = isBullseye ? 100 : 0;
                    const twinBonus = isTwinSweep ? 250 : 0;
                    const mult = slowActive ? 2 : 1;
                    const pts =
                      (basePts + bullBonus + twinBonus + Math.min(15, g.combo) * 25) * mult;
                    g.score += pts;

                    if (!slowActive) {
                      g.slowMoCharge = Math.min(
                        100,
                        g.slowMoCharge + (isVip ? 26 : 16) + (isTwinSweep ? 14 : 0)
                      );
                    }

                    playChimneySfx(isVip || isTwinSweep ? "vip" : "deliver", settings);
                    flashHitLight(
                      impactPos,
                      isVip || isTwinSweep ? 0xfde047 : 0x34d399,
                      24,
                      0.22
                    );
                    spawnBurst(
                      impactPos,
                      isVip || isTwinSweep
                        ? sharedMat.particleGold
                        : sharedMat.particleEmerald,
                      isVip || isTwinSweep ? 28 : 18,
                      0.44
                    );
                    setBanner(
                      isTwinSweep
                        ? `TWIN ROOF SWEEP! +${pts} PTS!`
                        : `${isBullseye ? "BULLSEYE! " : ""}${
                            isVip ? "VIP CHIMNEY " : ""
                          }+${pts} PTS!`,
                      isVip || isTwinSweep ? "gold" : "emerald",
                      1.35
                    );

                    fg.mesh.position.set(tgt.laneX, CHIMNEY_TOP_Y + 0.2, row.group.position.z);
                    fg.sinkingRow = row;
                    fg.sinkTimer = 0.28;

                    advanceSectorIfReady();
                  }
                  break;
                }
              }
            }
            if (caught) continue;
          }

          if (fg.mesh.position.y <= 0.4) {
            spawnBurst(fg.mesh.position.clone(), sharedMat.particleSnow, 10, 0.26);
            scene.remove(fg.mesh);
            fallingGifts.splice(i, 1);
          }
        }
      }

      // Smooth Follow Camera + Subtle Shake
      const camTargetX = sleighX * 0.42;
      if (shake > 0.01 && settings?.screenShake !== false) {
        camera.position.x = camTargetX + (Math.random() - 0.5) * shake;
        camera.position.y = 15.8 + (Math.random() - 0.5) * shake;
        shake *= 0.85;
      } else {
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTargetX, 0.1);
        camera.position.y = 15.8;
      }
      camera.lookAt(sleighX * 0.3, 4.4, -7.5);

      // Update Rising Smoke Puffs
      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const sp = smokePuffs[i];
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.x += g.windX * 0.42 * dt;
        sp.mesh.position.z += activeTownSpeed * dt;
        sp.life -= dt * 0.95;
        const sc = 0.6 + (1 - sp.life) * 1.4;
        sp.mesh.scale.setScalar(sc);
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          smokePuffs.splice(i, 1);
        }
      }

      // Falling 3D Snow
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3] += g.windX * 0.6 * dt;
        sArr[i * 3 + 1] -= 0.08;
        sArr[i * 3 + 2] += activeTownSpeed * dt * 0.5;
        if (sArr[i * 3 + 1] < 0.2) sArr[i * 3 + 1] = 22.5;
        if (sArr[i * 3] > 30) sArr[i * 3] = -30;
        if (sArr[i * 3] < -30) sArr[i * 3] = 30;
        if (sArr[i * 3 + 2] > 20) sArr[i * 3 + 2] = -76;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Pooled Stardust Trail & Celebration Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.vel.y -= pt.gravity;
        pt.mesh.position.add(pt.vel);
        pt.mesh.rotation.x += 0.16;
        pt.mesh.rotation.y += 0.16;
        pt.life -= pt.decay;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }

      hudFrame++;
      if (hudFrame % 5 === 0 && modelsReady) syncHud();

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      Object.values(sharedGeo).forEach((geo) => geo.dispose());
      Object.values(sharedMat).forEach((mat) => mat.dispose());
      brickTex.dispose();
      groundTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars =
    hud.score >= 6200 ? 3 : hud.score >= 3400 ? 2 : hud.score >= 1100 ? 1 : 1;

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
          {/* Hearts */}
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((n) => (
              <Heart
                key={n}
                className={`h-4 w-4 ${
                  n <= hud.hearts ? "fill-rose-500 text-rose-400" : "text-slate-700"
                }`}
              />
            ))}
          </div>

          {/* Sector Deliveries */}
          <span className="flex items-center gap-1.5 text-[#fde68a]">
            <Home className="h-4 w-4 text-emerald-300" />
            S{hud.sector}
            {isStory ? `/${storyMaxSector}` : ""} • {hud.deliveredInSector}/{hud.sectorGoal}
          </span>

          {/* Live Wind Indicator */}
          <span className="flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-[#040d21] px-2.5 py-0.5 text-sky-200">
            <Wind className="h-3.5 w-3.5 text-cyan-300" />
            {Math.abs(hud.windX) < 0.4
              ? "Calm"
              : hud.windX > 0
              ? `Wind ${hud.windX} →`
              : `← Wind ${Math.abs(hud.windX)}`}
          </span>

          {/* Starlight Slow-Mo Button / Charge */}
          <button
            disabled={hud.slowMoCharge < 100 && !hud.slowMoActive}
            onClick={() => actionsRef.current.triggerSlowMo()}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
              hud.slowMoActive
                ? "border-cyan-200 bg-cyan-400 text-[#061634]"
                : hud.slowMoCharge >= 100
                ? "animate-pulse border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                : "border-white/20 bg-[#040d21] text-sky-200"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {hud.slowMoActive ? (
              <span className="text-[11px] font-black">STARLIGHT 2X!</span>
            ) : hud.slowMoCharge >= 100 ? (
              <span className="text-[11px] font-black">SHIFT: SLOW-MO!</span>
            ) : (
              <span className="font-mono text-[10px]">SLOW-MO {hud.slowMoCharge}%</span>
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
              level: hud.sector,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D WebGL Midnight Town Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full cursor-pointer overflow-hidden rounded-[22px] sm:h-[600px]"
        />

        {/* Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Approaching Snowy Rooftops...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Seating Santa, Packing Gift Boxes &amp; Lighting Brick Chimneys
            </p>
          </div>
        )}

        {/* Top Lock-On & Event Banner */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-col items-center gap-2">
            {hud.lockedOnType && (
              <div
                className={`rounded-full border px-4 py-1 text-[11px] font-black uppercase tracking-[0.18em] shadow-xl backdrop-blur-md ${
                  hud.lockedOnType === "blazing"
                    ? "border-rose-300 bg-rose-950/90 text-rose-200"
                    : hud.lockedOnType === "vip"
                    ? "border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                    : "border-emerald-300 bg-emerald-500 text-[#061634]"
                }`}
              >
                {hud.lockedOnType === "blazing"
                  ? "WARNING: FIREPLACE LIT — DO NOT DROP!"
                  : hud.lockedOnType === "vip"
                  ? "VIP CHIMNEY LOCKED — DROP NOW! (2X)"
                  : "CHIMNEY LOCKED — DROP GIFT!"}
              </div>
            )}

            {hud.banner && (
              <div
                className={`rounded-full border px-5 py-1.5 text-xs font-black uppercase tracking-[0.16em] shadow-xl backdrop-blur-md ${
                  hud.bannerTone === "rose"
                    ? "border-rose-300/80 bg-rose-950/90 text-rose-100"
                    : hud.bannerTone === "cyan"
                    ? "border-cyan-300/80 bg-sky-950/90 text-cyan-200"
                    : hud.bannerTone === "emerald"
                    ? "border-emerald-300/80 bg-emerald-950/90 text-emerald-100"
                    : "border-[#fde68a]/85 bg-[#061634]/92 text-[#fde68a]"
                }`}
              >
                {hud.banner}
              </div>
            )}
          </div>
        )}

        {/* Bottom On-Screen Touch / Click Controls */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onPointerDown={() => (inputRef.current.left = true)}
                onPointerUp={() => (inputRef.current.left = false)}
                onPointerLeave={() => (inputRef.current.left = false)}
                className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#fff9eb] active:scale-95"
                aria-label="Fly Left"
              >
                <ChevronLeft className="h-6 w-6 text-[#f4c66a]" />
              </button>
              <button
                onPointerDown={() => (inputRef.current.right = true)}
                onPointerUp={() => (inputRef.current.right = false)}
                onPointerLeave={() => (inputRef.current.right = false)}
                className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#fff9eb] active:scale-95"
                aria-label="Fly Right"
              >
                <ChevronRight className="h-6 w-6 text-[#f4c66a]" />
              </button>
            </div>

            <div className="royal-panel hidden items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold text-sky-100 md:flex">
              <SnowmanBadgeIcon className="h-4 w-4 text-sky-200" />
              <span>
                {hud.sectorName} • Align the Rooftop Ring &amp; Avoid Lit Red Fireplaces!
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={() => actionsRef.current.dropGift()}
                className="flex items-center gap-2 rounded-2xl border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#061634] shadow-xl active:scale-95"
              >
                <Gift className="h-4 w-4" /> Drop Gift
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Victory / Shift Over Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "Every Stocking Filled!" : "Midnight Shift Cut Short!"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Reached Sector {hud.sector} • Final Score:{" "}
              <span className="font-retro text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>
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
        Fly Left/Right with <span className="text-[#fde68a]">A / D</span> or{" "}
        <span className="text-[#fde68a]">← / →</span> • Press{" "}
        <span className="text-emerald-300">SPACE / Left-Click</span> when the rooftop ring locks •{" "}
        <span className="text-cyan-300">SHIFT</span> triggers Starlight Slow-Mo!
      </p>
    </div>
  );
}