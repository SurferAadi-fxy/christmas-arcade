import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Heart,
  Flame,
  Zap,
  Gauge,
  Flag,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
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

// ==================== WEB AUDIO DRIFT SFX ====================
function playDriftSfx(type, settings) {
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

    if (type === "pickup") {
      tone(660, 990, 0, 0.1, "sine", 0.08);
      tone(990, 1320, 0.05, 0.14, "triangle", 0.075);
    } else if (type === "gift") {
      tone(587.33, 587.33, 0, 0.1, "triangle", 0.085);
      tone(880, 880, 0.06, 0.14, "sine", 0.085);
      tone(1174.66, 1396.91, 0.12, 0.22, "sine", 0.085);
    } else if (type === "jump") {
      tone(240, 620, 0, 0.2, "sine", 0.085);
    } else if (type === "ramp") {
      tone(320, 960, 0, 0.28, "triangle", 0.09);
      tone(640, 1280, 0.06, 0.28, "sine", 0.075);
    } else if (type === "nearMiss") {
      tone(740, 1120, 0, 0.12, "sine", 0.07);
    } else if (type === "turbo") {
      tone(220, 880, 0, 0.35, "sawtooth", 0.075);
      tone(440, 1320, 0.05, 0.42, "triangle", 0.085);
    } else if (type === "smash") {
      tone(540, 180, 0, 0.16, "sawtooth", 0.09);
      tone(880, 1180, 0.04, 0.14, "triangle", 0.08);
    } else if (type === "crash") {
      tone(175, 55, 0, 0.28, "sawtooth", 0.11);
      tone(120, 48, 0.05, 0.32, "square", 0.07);
    } else if (type === "finish") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, f, i * 0.075, 0.42, "triangle", 0.09)
      );
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

// ==================== PROCEDURAL PBR CANVAS TEXTURES ====================
function createIceHighwayTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Deep glacial ice asphalt base
  const bg = ctx.createLinearGradient(0, 0, 512, 0);
  bg.addColorStop(0, "#bae6fd");
  bg.addColorStop(0.07, "#0f2547");
  bg.addColorStop(0.5, "#15325e");
  bg.addColorStop(0.93, "#0f2547");
  bg.addColorStop(1, "#bae6fd");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle frozen tire/runner streaks & sheen
  ctx.fillStyle = "rgba(186, 230, 253, 0.06)";
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(46 + ((i * 31) % 410), (i * 47) % 512, 10, 90);
  }

  // Golden side border curbs
  ctx.fillStyle = "#f4c66a";
  ctx.fillRect(36, 0, 8, 512);
  ctx.fillRect(468, 0, 8, 512);

  // Dashed cyan/gold lane dividers (3 lanes)
  ctx.fillStyle = "rgba(125, 211, 252, 0.72)";
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(174, y, 8, 52);
    ctx.fillRect(330, y, 8, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowBankTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 24; i++) {
    const x = (i * 67) % 256;
    const y = (i * 89) % 256;
    const r = 24 + (i % 4) * 12;
    const g = ctx.createRadialGradient(x, y, 3, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? "rgba(255,255,255,0.85)" : "rgba(147,197,253,0.4)");
    g.addColorStop(1, "rgba(219,234,254,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuroraHighwaySkyTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#020714");
  grad.addColorStop(0.42, "#071a3e");
  grad.addColorStop(0.76, "#103a6e");
  grad.addColorStop(1, "#bae6fd");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Vivid Northern Lights Ribbons
  const aur1 = ctx.createLinearGradient(60, 40, 960, 240);
  aur1.addColorStop(0, "rgba(16, 185, 129, 0)");
  aur1.addColorStop(0.28, "rgba(52, 211, 153, 0.48)");
  aur1.addColorStop(0.58, "rgba(56, 189, 248, 0.45)");
  aur1.addColorStop(0.85, "rgba(168, 85, 247, 0.34)");
  aur1.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = aur1;
  ctx.beginPath();
  ctx.moveTo(0, 185);
  ctx.bezierCurveTo(280, 45, 620, 255, 1024, 95);
  ctx.lineTo(1024, 220);
  ctx.bezierCurveTo(640, 345, 280, 160, 0, 280);
  ctx.closePath();
  ctx.fill();

  // Stars
  for (let i = 0; i < 220; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 83) % 315;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + (i % 5) * 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) * 0.65 + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Full Moon
  const moonGlow = ctx.createRadialGradient(512, 130, 18, 512, 130, 120);
  moonGlow.addColorStop(0, "rgba(254, 249, 195, 1)");
  moonGlow.addColorStop(0.36, "rgba(254, 240, 138, 0.42)");
  moonGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(512, 130, 120, 0, Math.PI * 2);
  ctx.fill();

  // Alpine Mountain Silhouette
  ctx.fillStyle = "#162e52";
  ctx.beginPath();
  ctx.moveTo(0, 445);
  ctx.lineTo(115, 295);
  ctx.lineTo(240, 390);
  ctx.lineTo(410, 248);
  ctx.lineTo(590, 385);
  ctx.lineTo(760, 260);
  ctx.lineTo(920, 365);
  ctx.lineTo(1024, 320);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== SECTOR NAMES & LANE CONSTANTS ====================
const LANE_X = [-4.2, 0, 4.2];
const STORY_GOAL_METERS = 3000;

function getSectorName(sector) {
  if (sector === 1) return "Frostbite Expressway";
  if (sector === 2) return "Aurora Canyon Run";
  if (sector === 3) return "North Pole Final Stretch";
  return `Blizzard Highway ${sector}`;
}

// ==================== MAIN COMPONENT ====================
export default function SleighDrift3D({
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

  const initialSector = mode === "continue" && savedRun ? savedRun.level : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;
  const initialDist = (initialSector - 1) * 1000;

  const gameRef = useRef({
    score: initialScore,
    distance: initialDist,
    sector: initialSector,
    hearts: 3,
    nitro: 35,
    turboTimer: 0,
    speedKmh: 120,
    combo: 0,
    comboTimer: 0,
    invulnTimer: 0,
    banner: `Sector ${initialSector} • ${getSectorName(initialSector)}`,
    bannerTone: "gold",
    bannerTimer: 2.3,
    over: false,
    victory: false,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [hud, setHud] = useState({
    score: initialScore,
    distance: initialDist,
    sector: initialSector,
    sectorName: getSectorName(initialSector),
    hearts: 3,
    nitro: 35,
    turboActive: false,
    speedKmh: 120,
    combo: 0,
    banner: `Sector ${initialSector} • ${getSectorName(initialSector)}`,
    bannerTone: "gold",
    over: false,
    victory: false,
  });

  const inputRef = useRef({
    left: false,
    right: false,
  });

  const actionsRef = useRef({
    jump: () => {},
    triggerTurbo: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffMult =
      settings?.difficulty === "Hard"
        ? 1.2
        : settings?.difficulty === "Cozy"
        ? 0.82
        : 1.0;

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041026);
    scene.fog = new THREE.FogExp2(0x071a3a, 0.0085);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 240);
    camera.position.set(0, 5.2, 11.4);
    camera.lookAt(0, 1.8, -14);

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
    renderer.toneMappingExposure = 1.16;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.68;

    // 2. FIXED LIGHT RIG (ZERO LIGHTS SPAWNED MID-GAME!)
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.86));

    const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.4);
    moonLight.position.set(16, 30, 18);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.left = -22;
    moonLight.shadow.camera.right = 22;
    moonLight.shadow.camera.top = 26;
    moonLight.shadow.camera.bottom = -26;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    // Warm headlight glow attached to player rig + dynamic turbo glow
    const sleighHeadLight = new THREE.PointLight(0xfde68a, 14, 24);
    const turboFxLight = new THREE.PointLight(0x38bdf8, 0, 20);

    // 3. FROZEN AURORA HIGHWAY, SNOWBANKS & SKY BACKDROP
    const roadTex = createIceHighwayTexture();
    const snowTex = createSnowBankTexture();
    const skyTex = createAuroraHighwaySkyTexture();

    const skyBackdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(115, 115, 70, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    skyBackdrop.position.set(0, 24, -40);
    scene.add(skyBackdrop);

    const highway = new THREE.Mesh(
      new THREE.PlaneGeometry(14.6, 220),
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.24,
        metalness: 0.32,
      })
    );
    highway.rotation.x = -Math.PI / 2;
    highway.position.set(0, 0.02, -88);
    highway.receiveShadow = true;
    scene.add(highway);

    // Snowy Valley Flanks on Both Sides of Highway
    const snowMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    const snowFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 230), snowMat);
    snowFloor.rotation.x = -Math.PI / 2;
    snowFloor.position.set(0, -0.04, -88);
    snowFloor.receiveShadow = true;
    scene.add(snowFloor);

    // Raised Snowbank Guard Rails
    const bankGeo = new THREE.CylinderGeometry(1.1, 1.8, 220, 8);
    const bankL = new THREE.Mesh(bankGeo, snowMat);
    bankL.rotation.x = Math.PI / 2;
    bankL.position.set(-8.6, 0.45, -88);
    const bankR = bankL.clone();
    bankR.position.x = 8.6;
    scene.add(bankL, bankR);

    // 4. PLAYER HERO SLEIGH RIG (santa-sleigh-2.glb + reindeer.glb)
    const playerRig = new THREE.Group();
    playerRig.position.set(0, 0.08, 2.2);
    sleighHeadLight.position.set(0, 2.2, -3.5);
    turboFxLight.position.set(0, 1.3, 2.0);
    playerRig.add(sleighHeadLight, turboFxLight);
    scene.add(playerRig);

    const sleighVisual = new THREE.Group();
    playerRig.add(sleighVisual);

    // Glowing Aurora Shield Shell (visible during Nitro Turbo)
    const turboAuraMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      wireframe: true,
    });
    const turboAura = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 2.1, 5.4, 16, 1, true),
      turboAuraMat
    );
    turboAura.rotation.x = Math.PI / 2;
    turboAura.position.set(0, 1.25, -0.4);
    playerRig.add(turboAura);

    // 5. SHARED GEOMETRIES & MATERIALS (ZERO-STUTTER POOLING)
    const sharedGeo = {
      barrier: new THREE.BoxGeometry(3.4, 1.45, 1.15),
      barrierCap: new THREE.BoxGeometry(3.55, 0.28, 1.25),
      ramp: new THREE.BoxGeometry(3.3, 0.24, 4.4),
      ring: new THREE.RingGeometry(0.95, 1.25, 22),
      particle: new THREE.BoxGeometry(0.24, 0.24, 0.24),
      speedLine: new THREE.BoxGeometry(0.08, 0.08, 4.6),
    };

    const sharedMat = {
      barrierIce: new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.7,
        roughness: 0.12,
        metalness: 0.45,
      }),
      barrierStripe: new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
      rampGlow: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
      pickupRing: new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
      dangerRing: new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
      particleGold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      particleSnow: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      particleRed: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      speedLineMat: new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0,
      }),
    };

    // Turbo Wind Speed Lines Pool
    const speedLines = [];
    for (let i = 0; i < 18; i++) {
      const sl = new THREE.Mesh(sharedGeo.speedLine, sharedMat.speedLineMat);
      sl.position.set(
        (Math.random() - 0.5) * 18,
        1.2 + Math.random() * 6.5,
        -10 - Math.random() * 65
      );
      scene.add(sl);
      speedLines.push(sl);
    }

    // 6. FALLING 3D SNOWFLAKES
    const snowCount = 320;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 56;
      snowPos[i * 3 + 1] = Math.random() * 22 + 0.5;
      snowPos[i * 3 + 2] = -90 + Math.random() * 108;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.24,
          transparent: true,
          opacity: 0.84,
        })
      )
    );

    // ==================== RUNTIME STATE & MODEL TEMPLATES ====================
    const templates = {
      snowman: null,
      robot: null,
      candyCane: null,
      teddy: null,
      train: null,
      tree: null,
      lamp: null,
      house: null,
      santa: null,
    };

    let modelsReady = false;
    let finishGateGroup = null;
    let finishSpawned = false;

    const sceneryProps = [];
    const obstacles = [];
    const pickups = [];
    const ramps = [];
    const particles = [];

    let playerX = 0;
    let playerVx = 0;
    let playerY = 0;
    let playerVy = 0;
    let isGrounded = true;
    let spawnDistAccum = 0;
    let shake = 0;
    let hudFrame = 0;

    const spawnBurst = (pos, mat, count = 14, speed = 0.36) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sharedGeo.particle, mat);
        m.position.copy(pos);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * speed,
            Math.random() * speed * 0.9 + 0.08,
            (Math.random() - 0.5) * speed
          ),
          life: 1,
        });
      }
    };

    const setBanner = (msg, tone = "gold", dur = 1.8) => {
      gameRef.current.banner = msg;
      gameRef.current.bannerTone = tone;
      gameRef.current.bannerTimer = dur;
    };

    const syncHud = () => {
      const g = gameRef.current;
      setHud({
        score: Math.round(g.score),
        distance: Math.round(g.distance),
        sector: g.sector,
        sectorName: getSectorName(g.sector),
        hearts: g.hearts,
        nitro: Math.round(g.nitro),
        turboActive: g.turboTimer > 0,
        speedKmh: Math.round(g.speedKmh),
        combo: g.combo,
        banner: g.bannerTimer > 0 ? g.banner : "",
        bannerTone: g.bannerTone,
        over: g.over,
        victory: g.victory,
      });
    };

    // Populate looping roadside winter highway props
    const initRoadsideScenery = () => {
      for (let z = 8; z >= -155; z -= 14) {
        [-1, 1].forEach((side) => {
          const isLampRow = Math.abs(Math.round(z)) % 28 === 0;
          if (isLampRow && templates.lamp) {
            const lamp = templates.lamp.clone(true);
            lamp.position.set(side * 9.8, 0, z);
            lamp.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
            scene.add(lamp);
            sceneryProps.push(lamp);
          }

          if (templates.tree) {
            const tree = templates.tree.clone(true);
            const jitter = ((Math.abs(z) * 13 + side * 7) % 5) * 0.7;
            tree.scale.multiplyScalar(0.9 + (Math.abs(z) % 3) * 0.22);
            tree.position.set(side * (12.8 + jitter), 0, z - 4);
            scene.add(tree);
            sceneryProps.push(tree);
          }
          if (Math.abs(Math.round(z)) % 42 === 0 && templates.house) {
            const house = templates.house.clone(true);
            house.position.set(side * 19.5, 0, z - 6);
            house.rotation.y = side === -1 ? Math.PI * 0.35 : -Math.PI * 0.35;
            scene.add(house);
            sceneryProps.push(house);
          }
        });
      }
    };

    // Build Grand Finish Line Gate for Story Mode (3,000m)
    const spawnFinishGate = () => {
      if (finishSpawned) return;
      finishSpawned = true;
      finishGateGroup = new THREE.Group();
      finishGateGroup.position.set(0, 0, -145);

      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        metalness: 0.4,
        roughness: 0.3,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf4c66a,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        metalness: 0.85,
        roughness: 0.2,
      });

      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.5, 14), pillarMat);
      pL.position.set(-7.6, 4.25, 0);
      const pR = pL.clone();
      pR.position.x = 7.6;

      const arch = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.3, 1.1), goldMat);
      arch.position.set(0, 8.2, 0);
      finishGateGroup.add(pL, pR, arch);

      if (templates.santa) {
        const cheeringSanta = templates.santa.clone(true);
        cheeringSanta.position.set(9.4, 0, 0.8);
        cheeringSanta.rotation.y = -0.6;
        finishGateGroup.add(cheeringSanta);
      }

      scene.add(finishGateGroup);
    };

    // Load all real .glb models concurrently (featuring santa-sleigh-2.glb!)
    Promise.all([
      loadGameModel("/models/santa-sleigh-2.glb", 2.05, Math.PI),
      loadGameModel("/models/reindeer.glb", 1.85, Math.PI),
      loadGameModel("/models/snowman.glb", 2.85, 0),
      loadGameModel("/models/gingerbread-robot.glb", 3.15, 0),
      loadGameModel("/models/candy-cane.glb", 1.95, 0),
      loadGameModel("/models/teddy-bear.glb", 1.75, 0),
      loadGameModel("/models/toy-train.glb", 1.55, 0),
      loadGameModel("/models/xmas-tree.glb", 6.5, 0),
      loadGameModel("/models/lamp-post.glb", 6.2, 0),
      loadGameModel("/models/gingerbread-house.glb", 6.4, 0),
      loadGameModel("/models/santa.glb", 3.6, 0),
    ]).then(
      ([
        sleigh2Model,
        reindeerModel,
        snowmanModel,
        robotModel,
        candyModel,
        teddyModel,
        trainModel,
        treeModel,
        lampModel,
        houseModel,
        santaModel,
      ]) => {
        if (!isMounted) return;

        // Assemble Hero Drift Sleigh #2 + Lead Reindeer
        if (sleigh2Model) {
          sleigh2Model.position.set(0, 0, 0.85);
          sleighVisual.add(sleigh2Model);
        } else {
          const fallback = new THREE.Mesh(
            new THREE.BoxGeometry(1.9, 1.0, 3.2),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45 })
          );
          fallback.position.set(0, 0.55, 0.8);
          sleighVisual.add(fallback);
        }

        if (reindeerModel) {
          reindeerModel.position.set(0, 0.05, -2.55);
          sleighVisual.add(reindeerModel);

          const reinMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
          const reinGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.5, 6);
          [-0.4, 0.4].forEach((rx) => {
            const rein = new THREE.Mesh(reinGeo, reinMat);
            rein.rotation.x = Math.PI / 2;
            rein.position.set(rx, 0.92, -0.85);
            sleighVisual.add(rein);
          });
        }

        templates.snowman = snowmanModel;
        templates.robot = robotModel;
        templates.candyCane = candyModel;
        templates.teddy = teddyModel;
        templates.train = trainModel;
        templates.tree = treeModel;
        templates.lamp = lampModel;
        templates.house = houseModel;
        templates.santa = santaModel;

        initRoadsideScenery();
        modelsReady = true;
        setModelsLoading(false);
        syncHud();
      }
    );

    // ==================== SPAWN WAVE PATTERNS ON HIGHWAY ====================
    const spawnHighwayRow = () => {
      const g = gameRef.current;
      const spawnZ = -138;

      // Choose 1 or 2 obstacle lanes (always guarantee at least 1 clear lane!)
      const lanes = [0, 1, 2];
      const obsCount = Math.random() < Math.min(0.58, 0.26 + g.sector * 0.1) ? 2 : 1;
      const shuffled = lanes.sort(() => Math.random() - 0.5);
      const obsLanes = shuffled.slice(0, obsCount);
      const openLane = shuffled[obsCount];

      obsLanes.forEach((laneIdx) => {
        const lx = LANE_X[laneIdx];
        const roll = Math.random();
        const root = new THREE.Group();
        root.position.set(lx, 0, spawnZ);

        let kind = "snowman";
        let jumpable = false;

        if (roll < 0.36 && templates.snowman) {
          kind = "snowman";
          root.add(templates.snowman.clone(true));
        } else if (roll < 0.68 && templates.robot) {
          kind = "robot";
          root.add(templates.robot.clone(true));
        } else {
          kind = "barrier";
          jumpable = true;
          const bar = new THREE.Mesh(sharedGeo.barrier, sharedMat.barrierIce);
          bar.position.y = 0.72;
          bar.castShadow = true;
          const cap = new THREE.Mesh(sharedGeo.barrierCap, sharedMat.barrierStripe);
          cap.position.y = 1.5;
          root.add(bar, cap);
        }

        const ring = new THREE.Mesh(sharedGeo.ring, sharedMat.dangerRing);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.08;
        root.add(ring);

        scene.add(root);
        obstacles.push({
          root,
          kind,
          jumpable,
          nearMissed: false,
          phase: Math.random() * Math.PI * 2,
        });
      });

      // Spawn a Pickup or Glowing Jump Ramp in the open lane
      const openX = LANE_X[openLane];
      const bonusRoll = Math.random();

      if (bonusRoll < 0.18) {
        // Glowing Blue Ice Jump Ramp!
        const rampGroup = new THREE.Group();
        rampGroup.position.set(openX, 0.12, spawnZ);
        const deck = new THREE.Mesh(sharedGeo.ramp, sharedMat.rampGlow);
        deck.rotation.x = 0.22;
        deck.position.y = 0.42;
        rampGroup.add(deck);
        scene.add(rampGroup);
        ramps.push({ root: rampGroup, triggered: false });
      } else if (bonusRoll < 0.85) {
        // Collectible Candy Cane, Teddy Bear, or Toy Train
        const pGroup = new THREE.Group();
        pGroup.position.set(openX, 0.35, spawnZ);

        const isSpecialGift = Math.random() < 0.28;
        let kind = "candy";

        if (isSpecialGift && templates.teddy && Math.random() < 0.55) {
          kind = "teddy";
          pGroup.add(templates.teddy.clone(true));
        } else if (isSpecialGift && templates.train) {
          kind = "train";
          pGroup.add(templates.train.clone(true));
        } else if (templates.candyCane) {
          kind = "candy";
          pGroup.add(templates.candyCane.clone(true));
        } else {
          const fallback = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.7, 0),
            sharedMat.particleGold
          );
          fallback.position.y = 0.9;
          pGroup.add(fallback);
        }

        const pRing = new THREE.Mesh(sharedGeo.ring, sharedMat.pickupRing);
        pRing.rotation.x = -Math.PI / 2;
        pRing.position.y = -0.25;
        pGroup.add(pRing);

        scene.add(pGroup);
        pickups.push({
          root: pGroup,
          kind,
          isSpecialGift: kind !== "candy",
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    // ==================== PLAYER ACTIONS ====================
    const triggerJump = (boosted = false) => {
      const g = gameRef.current;
      if (g.over || !modelsReady) return;
      if (!isGrounded && !boosted) return;

      isGrounded = false;
      playerVy = boosted ? 17.5 : 12.8;
      playDriftSfx(boosted ? "ramp" : "jump", settings);
      spawnBurst(
        new THREE.Vector3(playerX, 0.4, 2.5),
        boosted ? sharedMat.particleCyan : sharedMat.particleSnow,
        boosted ? 18 : 10,
        0.34
      );
      if (boosted) {
        g.score += 250;
        g.nitro = Math.min(100, g.nitro + 18);
        setBanner("ICE RAMP BIG AIR! +250", "cyan", 1.4);
      }
    };

    const triggerTurbo = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady || g.nitro < 100 || g.turboTimer > 0) return;
      g.nitro = 0;
      g.turboTimer = 4.6;
      shake = 0.25;
      playDriftSfx("turbo", settings);
      setBanner("AURORA NITRO TURBO! SMASH THROUGH OBSTACLES!", "cyan", 2.0);
      syncHud();
    };

    actionsRef.current = {
      jump: () => triggerJump(false),
      triggerTurbo,
    };

    // ==================== INPUT HANDLERS ====================
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || k === "d") inputRef.current.right = true;
      if ((e.code === "Space" || e.key === "ArrowUp" || k === "w") && !e.repeat) {
        e.preventDefault();
        triggerJump(false);
      }
      if ((e.key === "Shift" || k === "e") && !e.repeat) {
        e.preventDefault();
        triggerTurbo();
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
      if (g.invulnTimer > 0) g.invulnTimer = Math.max(0, g.invulnTimer - dt);
      if (g.comboTimer > 0) {
        g.comboTimer -= dt;
        if (g.comboTimer <= 0) g.combo = 0;
      }

      const turboActive = g.turboTimer > 0;
      if (turboActive) g.turboTimer = Math.max(0, g.turboTimer - dt);

      // Compute forward highway speed
      const baseSpeed = (34 + (g.sector - 1) * 7.5 + Math.min(18, g.distance * 0.004)) * diffMult;
      const currentSpeed = modelsReady && !g.over ? baseSpeed * (turboActive ? 1.52 : 1.0) : 0;
      g.speedKmh = currentSpeed * 3.4;

      // Dynamic Turbo FOV Warp, Aura & Speed Lines
      const targetFov = turboActive ? 72 : 58;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1);
        camera.updateProjectionMatrix();
      }
      turboAuraMat.opacity = turboActive ? 0.32 + Math.sin(now * 0.025) * 0.14 : 0;
      turboAura.rotation.z += dt * 4.5;
      turboFxLight.intensity = turboActive ? 20 : 0;
      sharedMat.speedLineMat.opacity = turboActive ? 0.65 : 0;

      if (modelsReady && !g.over) {
        // Scroll highway & snowbanks
        roadTex.offset.y += currentSpeed * dt * 0.068;
        snowTex.offset.y += currentSpeed * dt * 0.095;

        // Distance & Sector Progression
        const distStep = currentSpeed * dt * 0.65;
        g.distance += distStep;
        g.score += distStep * (turboActive ? 2.4 : 1.1);

        const nextSector = Math.floor(g.distance / 1000) + 1;
        if (nextSector > g.sector && (!isStory || nextSector <= 3)) {
          g.sector = nextSector;
          g.score += 400;
          setBanner(`SECTOR ${g.sector} • ${getSectorName(g.sector).toUpperCase()}!`, "gold", 2.4);
          playDriftSfx("gift", settings);
        }

        // Story Mode Finish Gate at 3,000m
        if (isStory && g.distance >= STORY_GOAL_METERS - 95 && !finishSpawned) {
          spawnFinishGate();
        }
        if (finishGateGroup) {
          finishGateGroup.position.z += currentSpeed * dt;
          if (finishGateGroup.position.z >= 2.2) {
            g.over = true;
            g.victory = true;
            g.score += 1500 + g.hearts * 350;
            playDriftSfx("finish", settings);
            spawnBurst(playerRig.position.clone(), sharedMat.particleGold, 36, 0.55);
            syncHud();
          }
        }

        // Smooth Analog Drift Steering
        const steerDir = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        const targetVx = steerDir * 14.5;
        playerVx = THREE.MathUtils.lerp(playerVx, targetVx, 1 - Math.exp(-12 * dt));
        playerX = THREE.MathUtils.clamp(playerX + playerVx * dt, -5.6, 5.6);

        // Jump & Gravity Physics
        if (!isGrounded) {
          playerY += playerVy * dt;
          playerVy -= 34 * dt;
          if (playerY <= 0) {
            playerY = 0;
            playerVy = 0;
            isGrounded = true;
            spawnBurst(new THREE.Vector3(playerX, 0.2, 2.4), sharedMat.particleSnow, 8, 0.25);
          }
        }

        // Apply Sleigh Position, Drift Yaw, Chassis Banking & Pitch
        playerRig.position.x = playerX;
        playerRig.position.y = 0.08 + playerY + (isGrounded ? Math.sin(now * 0.018) * 0.045 : 0);
        sleighVisual.rotation.z = THREE.MathUtils.lerp(
          sleighVisual.rotation.z,
          -playerVx * 0.022,
          0.18
        );
        sleighVisual.rotation.y = THREE.MathUtils.lerp(
          sleighVisual.rotation.y,
          -playerVx * 0.018,
          0.16
        );
        sleighVisual.rotation.x = isGrounded
          ? 0
          : THREE.MathUtils.clamp(playerVy * 0.022, -0.32, 0.34);

        // Blink sleigh during post-hit invulnerability
        sleighVisual.visible = g.invulnTimer <= 0 || Math.floor(now / 70) % 2 === 0;

        // Drift Runner Sparks when carving hard or in Turbo
        if (isGrounded && (Math.abs(playerVx) > 6.5 || turboActive) && Math.random() < 0.65) {
          spawnBurst(
            new THREE.Vector3(playerX + (Math.random() - 0.5) * 1.4, 0.16, 3.2),
            turboActive ? sharedMat.particleCyan : sharedMat.particleGold,
            1,
            0.18
          );
        }

        // Recycle Roadside Scenery Props
        for (let i = 0; i < sceneryProps.length; i++) {
          const prop = sceneryProps[i];
          prop.position.z += currentSpeed * dt;
          if (prop.position.z > 22) {
            prop.position.z -= 168;
          }
        }

        // Spawn Highway Rows on Distance Interval (stop spawning right before Finish Gate)
        spawnDistAccum += currentSpeed * dt;
        const rowSpacing = Math.max(20, 29 - g.sector * 2.2);
        if (spawnDistAccum >= rowSpacing && (!isStory || g.distance < STORY_GOAL_METERS - 130)) {
          spawnDistAccum = 0;
          spawnHighwayRow();
        }

        // Move & Check Jump Ramps
        for (let i = ramps.length - 1; i >= 0; i--) {
          const r = ramps[i];
          r.root.position.z += currentSpeed * dt;

          if (
            !r.triggered &&
            isGrounded &&
            Math.abs(r.root.position.z - 2.0) < 2.4 &&
            Math.abs(r.root.position.x - playerX) < 2.1
          ) {
            r.triggered = true;
            triggerJump(true);
          }

          if (r.root.position.z > 18) {
            scene.remove(r.root);
            ramps.splice(i, 1);
          }
        }

        // Move & Check Pickups (Candy Canes, Teddy Bears, Toy Trains)
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.root.position.z += currentSpeed * dt;
          p.phase += dt * 3.8;
          p.root.rotation.y += dt * 2.4;
          p.root.position.y = 0.35 + Math.sin(p.phase) * 0.22;

          const dz = Math.abs(p.root.position.z - 1.4);
          const dx = Math.abs(p.root.position.x - playerX);
          if (dz < 2.5 && dx < 2.1 && playerY < 3.4) {
            g.combo++;
            g.comboTimer = 3.2;
            const pts = (p.isSpecialGift ? 320 : 120) + Math.min(15, g.combo) * 15;
            g.score += pts;
            if (!turboActive) {
              g.nitro = Math.min(100, g.nitro + (p.isSpecialGift ? 22 : 13));
            }
            playDriftSfx(p.isSpecialGift ? "gift" : "pickup", settings);
            spawnBurst(
              p.root.position.clone().add(new THREE.Vector3(0, 0.9, 0)),
              p.isSpecialGift ? sharedMat.particleGold : sharedMat.particleCyan,
              14,
              0.36
            );
            if (p.isSpecialGift) {
              setBanner(`BONUS TOY PICKUP! +${pts}`, "emerald", 1.2);
            }
            scene.remove(p.root);
            pickups.splice(i, 1);
            continue;
          }

          if (p.root.position.z > 18) {
            scene.remove(p.root);
            pickups.splice(i, 1);
          }
        }

        // Move & Check Obstacles (Snowmen, Gingerbread Robots, Frost Barriers)
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.root.position.z += currentSpeed * dt;
          ob.phase += dt * 5.2;
          if (ob.kind !== "barrier") {
            ob.root.position.y = Math.abs(Math.sin(ob.phase)) * 0.16;
          }

          const dz = ob.root.position.z - 1.5;
          const dx = Math.abs(ob.root.position.x - playerX);

          // Near-Miss Detection
          if (!ob.nearMissed && dz > 1.2 && dz < 3.5 && dx >= 1.85 && dx <= 3.45) {
            ob.nearMissed = true;
            g.combo++;
            g.comboTimer = 3.0;
            g.score += 150;
            if (!turboActive) g.nitro = Math.min(100, g.nitro + 12);
            playDriftSfx("nearMiss", settings);
            setBanner("NEAR MISS DRIFT! +150", "gold", 0.95);
          }

          // Collision Check
          const clearedByJump = ob.jumpable ? playerY > 1.35 : playerY > 2.45;
          if (Math.abs(dz) < 2.25 && dx < 1.8 && !clearedByJump) {
            if (turboActive) {
              // Smash right through during Aurora Nitro Turbo!
              g.score += 280;
              g.combo++;
              g.comboTimer = 3.2;
              shake = 0.24;
              playDriftSfx("smash", settings);
              spawnBurst(
                ob.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)),
                ob.kind === "robot" ? sharedMat.particleRed : sharedMat.particleSnow,
                22,
                0.52
              );
              setBanner("NITRO SMASH! +280", "cyan", 1.0);
              scene.remove(ob.root);
              obstacles.splice(i, 1);
              continue;
            } else if (g.invulnTimer <= 0) {
              g.hearts--;
              g.combo = 0;
              g.invulnTimer = 1.65;
              shake = 0.55;
              playDriftSfx("crash", settings);
              spawnBurst(
                ob.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)),
                sharedMat.particleRed,
                22,
                0.48
              );
              setBanner("SLEIGH IMPACT! WATCH THE LANE!", "rose", 1.4);
              scene.remove(ob.root);
              obstacles.splice(i, 1);

              if (g.hearts <= 0) {
                g.over = true;
                g.victory = false;
                syncHud();
              }
              continue;
            }
          }
          if (ob.root.position.z > 18) {
            scene.remove(ob.root);
            obstacles.splice(i, 1);
          }
        }
      }

      // Smooth Chase Camera + Shake
      const camTargetX = playerX * 0.45;
      if (shake > 0.01 && settings?.screenShake !== false) {
        camera.position.x = camTargetX + (Math.random() - 0.5) * shake;
        camera.position.y = 5.2 + playerY * 0.35 + (Math.random() - 0.5) * shake;
        shake *= 0.86;
      } else {
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTargetX, 0.12);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, 5.2 + playerY * 0.35, 0.12);
      }
      camera.lookAt(playerX * 0.35, 1.7 + playerY * 0.25, -16);

      // Animate Turbo Speed Lines
      if (turboActive) {
        for (let i = 0; i < speedLines.length; i++) {
          speedLines[i].position.z += 125 * dt;
          if (speedLines[i].position.z > 14) speedLines[i].position.z = -70;
        }
      }

      // Falling Snow
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.08;
        sArr[i * 3 + 2] += currentSpeed * dt * 0.55;
        if (sArr[i * 3 + 1] < 0.2) sArr[i * 3 + 1] = 22.5;
        if (sArr[i * 3 + 2] > 18) sArr[i * 3 + 2] = -90;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Pooled Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.vel.y -= 0.015;
        pt.mesh.position.add(pt.vel);
        pt.mesh.rotation.x += 0.16;
        pt.mesh.rotation.y += 0.16;
        pt.life -= 0.036;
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
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      Object.values(sharedGeo).forEach((geo) => geo.dispose());
      Object.values(sharedMat).forEach((mat) => mat.dispose());
      roadTex.dispose();
      snowTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isStory, settings]);

  const progressPct = Math.min(100, Math.round((hud.distance / STORY_GOAL_METERS) * 100));
  const earnedStars =
    hud.score >= 7000 ? 3 : hud.score >= 3800 ? 2 : hud.score >= 1200 ? 1 : 1;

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

          {/* Distance / Progress */}
          <div className="flex items-center gap-2 text-[#fde68a]">
            <Flag className="h-4 w-4 text-emerald-300" />
            <span>
              {hud.distance.toLocaleString()}m{isStory ? ` / ${STORY_GOAL_METERS}m` : ""}
            </span>
            {isStory && (
              <div className="hidden h-2 w-20 overflow-hidden rounded-full bg-[#040d21] sm:block">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-[#fde68a]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Speedometer */}
          <span className="flex items-center gap-1 text-sky-200">
            <Gauge className="h-4 w-4 text-cyan-300" />
            {hud.speedKmh} km/h
          </span>

          {/* Nitro Turbo Meter / Button */}
          <button
            disabled={hud.nitro < 100 && !hud.turboActive}
            onClick={() => actionsRef.current.triggerTurbo()}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
              hud.turboActive
                ? "border-cyan-200 bg-cyan-400 text-[#061634]"
                : hud.nitro >= 100
                ? "animate-pulse border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                : "border-white/20 bg-[#040d21] text-sky-200"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {hud.turboActive ? (
              <span className="text-[11px] font-black">AURORA TURBO!</span>
            ) : hud.nitro >= 100 ? (
              <span className="text-[11px] font-black">SHIFT: NITRO READY!</span>
            ) : (
              <span className="font-mono text-[10px]">NITRO {hud.nitro}%</span>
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

      {/* 3D WebGL Sleigh Drift Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full overflow-hidden rounded-[22px] sm:h-[600px]"
        />

        {/* Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Tuning Santa&apos;s Hero Drift Sleigh...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Harnessing Reindeer &amp; Freezing the Aurora Highway
            </p>
          </div>
        )}

        {/* Top Dynamic Drift / Sector Banner */}
        {!modelsLoading && !hud.over && hud.banner && (
          <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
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
                aria-label="Drift Left"
              >
                <ChevronLeft className="h-6 w-6 text-[#f4c66a]" />
              </button>
              <button
                onPointerDown={() => (inputRef.current.right = true)}
                onPointerUp={() => (inputRef.current.right = false)}
                onPointerLeave={() => (inputRef.current.right = false)}
                className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#fff9eb] active:scale-95"
                aria-label="Drift Right"
              >
                <ChevronRight className="h-6 w-6 text-[#f4c66a]" />
              </button>
            </div>

            <div className="royal-panel hidden items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold text-sky-100 md:flex">
              <SnowmanBadgeIcon className="h-4 w-4 text-sky-200" />
              <span>{hud.sectorName} • Collect Candy Canes &amp; Near-Miss for Nitro!</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={() => actionsRef.current.jump()}
                className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-wider text-[#fff9eb] active:scale-95"
              >
                <ArrowUp className="h-4 w-4 text-cyan-300" /> Jump
              </button>
              <button
                disabled={hud.nitro < 100}
                onClick={() => actionsRef.current.triggerTurbo()}
                className={`flex items-center gap-1.5 rounded-2xl border-2 px-4 py-3 text-xs font-black uppercase tracking-wider transition ${
                  hud.nitro >= 100
                    ? "border-cyan-200 bg-cyan-400 text-[#061634] shadow-[0_0_24px_rgba(34,211,238,0.75)]"
                    : "border-white/20 bg-[#061634]/85 text-sky-200/60"
                }`}
              >
                <Zap className="h-4 w-4" /> Nitro
              </button>
            </div>
          </div>
        )}

        {/* Finish / Crash Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "Aurora Highway Conquered!" : "Sleigh Spun Out!"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Distance:{" "}
              <span className="text-emerald-300">{hud.distance.toLocaleString()}m</span> •
              Final Score:{" "}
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
        Steer with <span className="text-[#fde68a]">A / D</span> or{" "}
        <span className="text-[#fde68a]">← / →</span> •{" "}
        <span className="text-cyan-300">SPACE / W</span> to Jump over barriers &amp; hit Ice Ramps •{" "}
        <span className="text-sky-300">SHIFT</span> to unleash Aurora Nitro &amp; smash obstacles!
      </p>
    </div>
  );
}