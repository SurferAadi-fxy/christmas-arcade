import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Shield,
  Flame,
  Snowflake,
  TreePine,
  Crosshair,
  Zap,
  Skull,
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

// ==================== WEB AUDIO SIEGE SFX ====================
function playSiegeSfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freqStart, freqEnd, start, dur, wave = "triangle", peak = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now + start);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + start + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(peak * vol, now + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "shoot") {
      tone(880, 260, 0, 0.09, "triangle", 0.065);
    } else if (type === "shootOverdrive") {
      tone(1240, 340, 0, 0.1, "sawtooth", 0.055);
      tone(660, 440, 0, 0.08, "sine", 0.05);
    } else if (type === "hit") {
      tone(420, 620, 0, 0.06, "sine", 0.06);
    } else if (type === "kill") {
      tone(520, 880, 0, 0.12, "triangle", 0.085);
      tone(220, 90, 0.03, 0.16, "sawtooth", 0.07);
    } else if (type === "frostNova") {
      tone(1100, 180, 0, 0.34, "sine", 0.1);
      tone(640, 120, 0.04, 0.4, "triangle", 0.09);
      tone(1560, 980, 0.06, 0.28, "sine", 0.07);
    } else if (type === "wallHit") {
      tone(150, 58, 0, 0.25, "sawtooth", 0.11);
    } else if (type === "supply") {
      tone(587.33, 587.33, 0, 0.12, "sine", 0.085);
      tone(880, 880, 0.07, 0.18, "sine", 0.085);
      tone(1174.66, 1174.66, 0.14, 0.25, "triangle", 0.085);
    } else if (type === "wave") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, f, i * 0.07, 0.35, "triangle", 0.085)
      );
    } else if (type === "boss") {
      tone(140, 80, 0, 0.45, "sawtooth", 0.1);
      tone(110, 65, 0.25, 0.55, "sawtooth", 0.1);
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

// ==================== PROCEDURAL PBR CANVAS TEXTURES ====================
function createSnowGroundTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(0, 0, 512, 512);

  // Sculpted snowdrifts & soft blue shadows
  for (let i = 0; i < 42; i++) {
    const x = (i * 137) % 512;
    const y = (i * 89) % 512;
    const rx = 38 + (i % 5) * 18;
    const ry = 16 + (i % 4) * 10;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, rx);
    grad.addColorStop(0, i % 2 === 0 ? "rgba(255,255,255,0.88)" : "rgba(147,197,253,0.42)");
    grad.addColorStop(1, "rgba(219,234,254,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 3) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle crystalline snow sparkles
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 73) % 512, (i * 191) % 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFortressStoneTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 256);

  const brickH = 42;
  const brickW = 84;
  for (let row = 0; row < 7; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 8; col++) {
      const shade = 44 + ((row * 17 + col * 29) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade + 14}, ${shade + 32})`;
      ctx.fillRect(col * brickW + offset + 3, row * brickH + 3, brickW - 6, brickH - 6);
    }
  }

  // Frost rim at the top edge of the wall
  const frost = ctx.createLinearGradient(0, 0, 0, 52);
  frost.addColorStop(0, "rgba(240, 249, 255, 0.92)");
  frost.addColorStop(0.55, "rgba(186, 230, 253, 0.45)");
  frost.addColorStop(1, "rgba(186, 230, 253, 0)");
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, 512, 52);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuroraSkyTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#020919");
  grad.addColorStop(0.42, "#071b3f");
  grad.addColorStop(0.78, "#123b70");
  grad.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Sweeping Northern Lights
  const aur1 = ctx.createLinearGradient(80, 50, 940, 250);
  aur1.addColorStop(0, "rgba(16, 185, 129, 0)");
  aur1.addColorStop(0.3, "rgba(52, 211, 153, 0.42)");
  aur1.addColorStop(0.65, "rgba(56, 189, 248, 0.4)");
  aur1.addColorStop(1, "rgba(192, 132, 252, 0)");
  ctx.fillStyle = aur1;
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.bezierCurveTo(260, 40, 620, 260, 1024, 95);
  ctx.lineTo(1024, 225);
  ctx.bezierCurveTo(640, 355, 290, 165, 0, 285);
  ctx.closePath();
  ctx.fill();

  // Stars
  for (let i = 0; i < 200; i++) {
    const x = (i * 211) % 1024;
    const y = (i * 97) % 315;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + (i % 5) * 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) * 0.65 + 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing Arctic Moon
  const moonGlow = ctx.createRadialGradient(770, 125, 18, 770, 125, 118);
  moonGlow.addColorStop(0, "rgba(254, 249, 195, 1)");
  moonGlow.addColorStop(0.38, "rgba(254, 240, 138, 0.4)");
  moonGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(770, 125, 118, 0, Math.PI * 2);
  ctx.fill();

  // Jagged Snowy Mountain Range
  ctx.fillStyle = "#172e4f";
  ctx.beginPath();
  ctx.moveTo(0, 435);
  ctx.lineTo(130, 290);
  ctx.lineTo(270, 395);
  ctx.lineTo(445, 255);
  ctx.lineTo(620, 385);
  ctx.lineTo(800, 265);
  ctx.lineTo(955, 365);
  ctx.lineTo(1024, 330);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== WAVE DEFINITIONS ====================
function getWaveConfig(waveNum) {
  if (waveNum === 1) {
    return {
      title: "Wave 1 • Snowman Vanguard",
      totalEnemies: 10,
      spawnInterval: 1.55,
      robotChance: 0.22,
      hasBoss: false,
    };
  }
  if (waveNum === 2) {
    return {
      title: "Wave 2 • Gingerbread Siege",
      totalEnemies: 14,
      spawnInterval: 1.25,
      robotChance: 0.52,
      hasBoss: false,
    };
  }
  if (waveNum % 3 === 0) {
    return {
      title: `Wave ${waveNum} • Mega Gingerbread Titan`,
      totalEnemies: 12 + waveNum * 2,
      spawnInterval: Math.max(0.82, 1.35 - waveNum * 0.06),
      robotChance: 0.55,
      hasBoss: true,
    };
  }
  return {
    title: `Wave ${waveNum} • Blizzard Onslaught`,
    totalEnemies: 12 + waveNum * 3,
    spawnInterval: Math.max(0.75, 1.3 - waveNum * 0.07),
    robotChance: Math.min(0.72, 0.35 + waveNum * 0.05),
    hasBoss: false,
  };
}

// ==================== MAIN COMPONENT ====================
export default function NorthPoleSiege3D({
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
    wallHp: 100,
    maxWallHp: 100,
    kills: 0,
    waveKills: 0,
    waveTarget: getWaveConfig(initialWave).totalEnemies,
    combo: 0,
    comboTimer: 0,
    novaCooldown: 0,
    novaMaxCooldown: 7.0,
    overdrive: 0,
    overdriveTimer: 0,
    bossHp: 0,
    bossMaxHp: 0,
    banner: getWaveConfig(initialWave).title,
    bannerTimer: 2.4,
    bannerTone: "gold",
    over: false,
    victory: false,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [reticle, setReticle] = useState({ x: 50, y: 50, hit: false });
  const [hud, setHud] = useState({
    score: initialScore,
    wave: initialWave,
    wallHp: 100,
    waveKills: 0,
    waveTarget: getWaveConfig(initialWave).totalEnemies,
    combo: 0,
    novaReady: true,
    novaPct: 100,
    overdrive: 0,
    overdriveActive: false,
    bossHp: 0,
    bossMaxHp: 0,
    banner: getWaveConfig(initialWave).title,
    bannerTone: "gold",
    over: false,
    victory: false,
  });

  const actionsRef = useRef({
    fireNova: () => {},
    triggerOverdrive: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffMult =
      settings?.difficulty === "Hard"
        ? 1.25
        : settings?.difficulty === "Cozy"
        ? 0.78
        : 1.0;

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041026);
    scene.fog = new THREE.FogExp2(0x081a38, 0.0115);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 180);
    camera.position.set(0, 6.2, 13.4);
    camera.lookAt(0, 2.2, -16);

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
    scene.environmentIntensity = 0.62;

    // 2. FIXED LIGHT RIG (ZERO LIGHTS SPAWNED MID-GAME = ZERO SHADER STUTTER!)
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.82));

    const moonDir = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    moonDir.position.set(16, 28, 12);
    moonDir.castShadow = true;
    moonDir.shadow.mapSize.width = 1024;
    moonDir.shadow.mapSize.height = 1024;
    moonDir.shadow.camera.left = -26;
    moonDir.shadow.camera.right = 26;
    moonDir.shadow.camera.top = 26;
    moonDir.shadow.camera.bottom = -26;
    moonDir.shadow.bias = -0.0005;
    scene.add(moonDir);

    // Warm fortress lantern lights
    const lampGlowL = new THREE.PointLight(0xfde68a, 14, 20);
    lampGlowL.position.set(-11.5, 5.4, 3.2);
    const lampGlowR = new THREE.PointLight(0xfde68a, 14, 20);
    lampGlowR.position.set(11.5, 5.4, 3.2);

    // Pre-allocated dynamic FX light (repositioned for muzzle flash & Frost Nova — never created mid-game!)
    const dynamicFxLight = new THREE.PointLight(0x38bdf8, 0, 22);
    dynamicFxLight.position.set(0, 4, 4);
    scene.add(lampGlowL, lampGlowR, dynamicFxLight);

    // 3. BATTLEFIELD TERRAIN, SKY DOME & STONE FORTRESS WALL
    const snowTex = createSnowGroundTexture();
    const stoneTex = createFortressStoneTexture();
    const skyTex = createAuroraSkyTexture();

    const battlefield = new THREE.Mesh(
      new THREE.PlaneGeometry(86, 86),
      new THREE.MeshStandardMaterial({
        map: snowTex,
        roughness: 0.78,
        metalness: 0.05,
      })
    );
    battlefield.rotation.x = -Math.PI / 2;
    battlefield.position.set(0, 0, -18);
    battlefield.receiveShadow = true;
    scene.add(battlefield);

    const skyDome = new THREE.Mesh(
      new THREE.CylinderGeometry(70, 70, 44, 40, 1, true, Math.PI * 0.52, Math.PI * 0.96),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    skyDome.position.set(0, 16, -24);
    scene.add(skyDome);

    // Stone Fortress Wall & Battlement Merlons
    const wallMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.7,
      metalness: 0.15,
    });
    const mainWall = new THREE.Mesh(new THREE.BoxGeometry(30, 3.2, 1.8), wallMat);
    mainWall.position.set(0, 1.6, 7.6);
    mainWall.receiveShadow = true;
    scene.add(mainWall);

    const snowTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      roughness: 0.45,
    });
    const wallSnowCap = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.35, 2.05), snowTrimMat);
    wallSnowCap.position.set(0, 3.28, 7.6);
    scene.add(wallSnowCap);

    // Battlement crenelations along the left & right flanks (clear center line of sight!)
    for (let x = -13; x <= 13; x += 2.6) {
      if (Math.abs(x) < 4.5) continue;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.85), wallMat);
      merlon.position.set(x, 3.8, 7.6);
      scene.add(merlon);
    }

    // Glowing Energy Shield Strip along the Fortress Wall (dims red when damaged)
    const wallShieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    });
    const wallShieldBar = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 0.18), wallShieldMat);
    wallShieldBar.position.set(0, 3.55, 6.65);
    scene.add(wallShieldBar);

    // 4. 3D CANDY-CANE PLASMA BLASTER VIEWMODEL (BOTTOM-RIGHT FOREGROUND)
    const blasterPivot = new THREE.Group();
    blasterPivot.position.set(2.05, 4.15, 10.6);
    scene.add(blasterPivot);

    const blasterBody = new THREE.Group();
    blasterPivot.add(blasterBody);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xf4c66a,
      metalness: 0.85,
      roughness: 0.22,
    });
    const barrelCoreMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.5,
    });
    const plasmaRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.5,
    });

    const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.75, 14), barrelCoreMat);
    receiver.rotation.x = Math.PI / 2;
    receiver.position.z = -0.35;

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 10, 18), brassMat);
    muzzleRing.position.z = -1.25;

    const plasmaCoil = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 10, 18), plasmaRingMat);
    plasmaCoil.position.z = -0.82;

    const muzzleFlash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 })
    );
    muzzleFlash.position.z = -1.55;

    blasterBody.add(receiver, muzzleRing, plasmaCoil, muzzleFlash);

    // 5. SHARED GEOMETRIES & MATERIALS (FAST ZERO-GC POOLING)
    const sharedGeo = {
      bolt: new THREE.SphereGeometry(0.24, 10, 10),
      grenade: new THREE.IcosahedronGeometry(0.45, 1),
      particle: new THREE.BoxGeometry(0.24, 0.24, 0.24),
      ring: new THREE.RingGeometry(0.7, 1.0, 28),
      hpBg: new THREE.PlaneGeometry(2.1, 0.24),
      hpFill: new THREE.PlaneGeometry(2.0, 0.18),
      hitCyl: new THREE.CylinderGeometry(1.15, 1.15, 3.0, 10),
      bossHitCyl: new THREE.CylinderGeometry(2.4, 2.4, 5.4, 10),
      supplyHit: new THREE.SphereGeometry(1.85, 10, 10),
    };

    const sharedMat = {
      boltNormal: new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
      boltOverdrive: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      grenade: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
      particleRed: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      particleSnow: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      particleGold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      hitInvisible: new THREE.MeshBasicMaterial({ visible: false }),
      hpBg: new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
      hpFillRed: new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
      hpFillGold: new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
      iceAura: new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
      enemyRing: new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      }),
    };

    // 6. 3D FALLING BLIZZARD SNOWFLAKES
    const snowCount = 340;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 62;
      snowPos[i * 3 + 1] = Math.random() * 24 + 0.5;
      snowPos[i * 3 + 2] = -42 + Math.random() * 54;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.25,
          transparent: true,
          opacity: 0.82,
        })
      )
    );

    // ==================== RUNTIME STATE & MODEL TEMPLATES ====================
    const templates = {
      snowman: null,
      robot: null,
      teddy: null,
    };
    let modelsReady = false;

    const enemies = [];
    const projectiles = [];
    const grenades = [];
    const shockwaves = [];
    const supplies = [];
    const particles = [];

    let enemyUid = 1;
    let waveConfig = getWaveConfig(gameRef.current.wave);
    let waveSpawned = 0;
    let bossSpawnedInWave = false;
    let spawnTimer = 0.8;
    let supplyTimer = 9.0;
    let fireCooldown = 0;
    let isFiring = false;
    let blasterRecoil = 0;
    let fxLightTimer = 0;
    let shake = 0;
    let hudFrame = 0;
    let hitMarkerTimer = 0;

   const aimNdc = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.8);
    const aimWorldPoint = new THREE.Vector3(0, 1.8, -18);

    const spawnParticles = (pos, mat, count = 14, speed = 0.34) => {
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

    const flashFxLight = (pos, colorHex, intensity, dur = 0.16) => {
      dynamicFxLight.position.copy(pos);
      dynamicFxLight.color.setHex(colorHex);
      dynamicFxLight.intensity = intensity;
      fxLightTimer = dur;
    };

    const setBanner = (msg, tone = "gold", dur = 2.0) => {
      gameRef.current.banner = msg;
      gameRef.current.bannerTone = tone;
      gameRef.current.bannerTimer = dur;
    };

    const syncHud = () => {
      const g = gameRef.current;
      const novaPct = Math.round(
        Math.max(0, 1 - g.novaCooldown / g.novaMaxCooldown) * 100
      );
      setHud({
        score: g.score,
        wave: g.wave,
        wallHp: Math.max(0, Math.round(g.wallHp)),
        waveKills: g.waveKills,
        waveTarget: g.waveTarget,
        combo: g.combo,
        novaReady: g.novaCooldown <= 0.05,
        novaPct,
        overdrive: Math.round(g.overdrive),
        overdriveActive: g.overdriveTimer > 0,
        bossHp: Math.max(0, Math.ceil(g.bossHp)),
        bossMaxHp: g.bossMaxHp,
        banner: g.bannerTimer > 0 ? g.banner : "",
        bannerTone: g.bannerTone,
        over: g.over,
        victory: g.victory,
      });
    };

    // Load all real .glb models in parallel
    Promise.all([
      loadGameModel("/models/snowman.glb", 2.9, 0),
      loadGameModel("/models/gingerbread-robot.glb", 3.35, 0),
      loadGameModel("/models/candy-cane.glb", 1.7, 0),
      loadGameModel("/models/xmas-tree.glb", 6.8, 0),
      loadGameModel("/models/lamp-post.glb", 6.0, 0),
      loadGameModel("/models/gingerbread-house.glb", 6.2, 0),
      loadGameModel("/models/santa-sleigh.glb", 2.8, 0.55),
      loadGameModel("/models/teddy-bear.glb", 1.9, 0),
    ]).then(
      ([
        snowmanModel,
        robotModel,
        candyModel,
        treeModel,
        lampModel,
        houseModel,
        sleighModel,
        teddyModel,
      ]) => {
        if (!isMounted) return;

        templates.snowman = snowmanModel;
        templates.robot = robotModel;
        templates.teddy = teddyModel;

        // Attach real 3D Candy Cane along top of the plasma blaster!
        if (candyModel) {
          const gunCandy = candyModel.clone(true);
          gunCandy.rotation.x = -Math.PI / 2;
          gunCandy.position.set(0, 0.25, -0.35);
          blasterBody.add(gunCandy);
        }

        // Flanking Lamps along Fortress Wall
        if (lampModel) {
          const l1 = lampModel.clone(true);
          l1.position.set(-11.5, 0, 5.2);
          const l2 = lampModel.clone(true);
          l2.position.set(11.5, 0, 5.2);
          scene.add(l1, l2);
        }

        // Defended Gingerbread Cottages on the flanks
        if (houseModel) {
          const h1 = houseModel.clone(true);
          h1.position.set(-18.5, 0, 1.5);
          h1.rotation.y = 0.65;
          const h2 = houseModel.clone(true);
          h2.position.set(18.5, 0, 1.5);
          h2.rotation.y = -0.65;
          scene.add(h1, h2);
        }

        // Santa's Sleigh parked safely by the left fortress tower
        if (sleighModel) {
          sleighModel.position.set(-13.8, 0, 8.8);
          scene.add(sleighModel);
        }

        // Snow-dusted Christmas Trees framing the winter valley
        if (treeModel) {
          [
            [-18, -12],
            [18, -12],
            [-21, -24],
            [21, -24],
            [-15, -36],
            [15, -36],
            [-24, -4],
            [24, -4],
          ].forEach(([tx, tz], i) => {
            const tr = treeModel.clone(true);
            tr.scale.multiplyScalar(0.85 + (i % 3) * 0.18);
            tr.position.set(tx, 0, tz);
            scene.add(tr);
          });
        }

        modelsReady = true;
        setModelsLoading(false);
        syncHud();
      }
    );

    // ==================== ENEMY & SUPPLY SPAWNERS ====================
    const spawnEnemy = (forceBoss = false) => {
      const g = gameRef.current;
      const isBoss = forceBoss;
      const isRobot = isBoss || Math.random() < waveConfig.robotChance;

      const root = new THREE.Group();
      const spawnX = isBoss ? 0 : (Math.random() - 0.5) * 23;
      const spawnZ = isBoss ? -44 : -42 - Math.random() * 8;
      root.position.set(spawnX, 0, spawnZ);

      let mesh = null;
      if (isRobot && templates.robot) {
        mesh = templates.robot.clone(true);
        if (isBoss) mesh.scale.multiplyScalar(1.85);
      } else if (!isRobot && templates.snowman) {
        mesh = templates.snowman.clone(true);
      } else {
        // Fallback just in case a model failed
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(isBoss ? 3.2 : 1.6, isBoss ? 4.8 : 2.6, isBoss ? 3.2 : 1.6),
          new THREE.MeshStandardMaterial({ color: isRobot ? 0xb45309 : 0xe2e8f0 })
        );
        mesh.position.y = isBoss ? 2.4 : 1.3;
      }
      root.add(mesh);

      // Subtle glowing enemy base ring so enemies stand out cleanly against snow
      const baseRing = new THREE.Mesh(sharedGeo.ring, sharedMat.enemyRing);
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.08;
      baseRing.scale.setScalar(isBoss ? 2.5 : 1.15);
      root.add(baseRing);

      // Freeze indicator ring (shown when hit by Frost-Nova!)
      const iceRing = new THREE.Mesh(sharedGeo.ring, sharedMat.iceAura);
      iceRing.rotation.x = -Math.PI / 2;
      iceRing.position.y = 0.14;
      iceRing.scale.setScalar(isBoss ? 2.8 : 1.45);
      iceRing.visible = false;
      root.add(iceRing);

      // Floating World-Space HP Bar for multi-HP enemies
      const hpBg = new THREE.Mesh(sharedGeo.hpBg, sharedMat.hpBg);
      hpBg.position.set(0, isBoss ? 6.6 : 3.7, 0);
      const hpFill = new THREE.Mesh(
        sharedGeo.hpFill,
        isBoss ? sharedMat.hpFillGold : sharedMat.hpFillRed
      );
      hpFill.position.set(0, isBoss ? 6.6 : 3.7, 0.03);
      root.add(hpBg, hpFill);

      // Generous invisible hitbox so aiming feels crisp and rewarding
      const hitMesh = new THREE.Mesh(
        isBoss ? sharedGeo.bossHitCyl : sharedGeo.hitCyl,
        sharedMat.hitInvisible
      );
      hitMesh.position.y = isBoss ? 2.7 : 1.5;
      hitMesh.userData = { enemyId: enemyUid };
      root.add(hitMesh);

      scene.add(root);

      const maxHp = isBoss
        ? Math.round((24 + g.wave * 5) * diffMult)
        : isRobot
        ? Math.round((4 + Math.floor(g.wave * 0.6)) * diffMult)
        : Math.round(2 * diffMult);

      if (isBoss) {
        g.bossHp = maxHp;
        g.bossMaxHp = maxHp;
        playSiegeSfx("boss", settings);
        setBanner("WARNING: MEGA GINGERBREAD TITAN APPROACHING!", "rose", 3.0);
      }

      enemies.push({
        id: enemyUid++,
        root,
        visual: mesh,
        hitMesh,
        hpFill,
        iceRing,
        isBoss,
        isRobot,
        hp: maxHp,
        maxHp,
        speed:
          (isBoss ? 2.35 : isRobot ? 3.55 : 4.9) *
          (1 + (g.wave - 1) * 0.08) *
          diffMult,
        damage: isBoss ? 32 : isRobot ? 16 : 10,
        phase: Math.random() * Math.PI * 2,
        frozenTimer: 0,
        hitFlash: 0,
        baseScaleY: mesh.scale.y,
      });
    };

    const spawnSupplyDrop = () => {
      const root = new THREE.Group();
      const fromLeft = Math.random() < 0.5;
      root.position.set(fromLeft ? -24 : 24, 9.5 + Math.random() * 2.5, -18 - Math.random() * 10);

      // Parachute dome + glowing golden Teddy Care Package
      const chute = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xf4c66a,
          emissive: 0xd97706,
          emissiveIntensity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      chute.position.y = 2.0;
      root.add(chute);

      const payload = templates.teddy
        ? templates.teddy.clone(true)
        : new THREE.Mesh(
            new THREE.BoxGeometry(1.4, 1.4, 1.4),
            new THREE.MeshStandardMaterial({ color: 0xf4c66a, emissive: 0xd97706 })
          );
      payload.position.y = -0.3;
      root.add(payload);

      const hitMesh = new THREE.Mesh(sharedGeo.supplyHit, sharedMat.hitInvisible);
      hitMesh.position.y = 0.6;
      root.add(hitMesh);

      scene.add(root);
      supplies.push({
        root,
        hitMesh,
        vx: (fromLeft ? 1 : -1) * 4.4,
        phase: Math.random() * Math.PI * 2,
      });
    };

    // ==================== COMBAT & DAMAGE ENGINE ====================
    const startNextWave = () => {
      const g = gameRef.current;
      playSiegeSfx("wave", settings);
      if (isStory && g.wave >= storyMaxWave) {
        g.over = true;
        g.victory = true;
        syncHud();
        return;
      }

      g.wave++;
      waveConfig = getWaveConfig(g.wave);
      g.waveKills = 0;
      g.waveTarget = waveConfig.totalEnemies + (waveConfig.hasBoss ? 1 : 0);
      g.wallHp = Math.min(g.maxWallHp, g.wallHp + 15);
      waveSpawned = 0;
      bossSpawnedInWave = false;
      spawnTimer = 1.6;
      setBanner(waveConfig.title, "gold", 2.8);
      syncHud();
    };

    const damageEnemy = (enemy, amount, freezeSec = 0) => {
      const g = gameRef.current;
      enemy.hp -= amount;
      enemy.hitFlash = 0.14;
      if (freezeSec > 0) {
        enemy.frozenTimer = Math.max(enemy.frozenTimer, freezeSec);
        enemy.iceRing.visible = true;
      }

      // Knockback slightly
      enemy.root.position.z -= enemy.isBoss ? 0.12 : 0.48;

      if (enemy.isBoss) {
        g.bossHp = Math.max(0, enemy.hp);
      }

      // Update world-space HP bar
      const pct = Math.max(0.01, enemy.hp / enemy.maxHp);
      enemy.hpFill.scale.x = pct;

      hitMarkerTimer = 0.14;

      if (enemy.hp <= 0) {
        const idx = enemies.indexOf(enemy);
        if (idx !== -1) enemies.splice(idx, 1);

        const burstPos = enemy.root.position.clone().add(new THREE.Vector3(0, 1.8, 0));
        spawnParticles(
          burstPos,
          enemy.isBoss
            ? sharedMat.particleGold
            : enemy.isRobot
            ? sharedMat.particleRed
            : sharedMat.particleSnow,
          enemy.isBoss ? 34 : 16,
          enemy.isBoss ? 0.55 : 0.36
        );
        scene.remove(enemy.root);

        g.kills++;
        g.waveKills++;
        g.combo++;
        g.comboTimer = 3.2;

        const basePts = enemy.isBoss ? 1200 : enemy.isRobot ? 260 : 140;
        g.score += basePts + Math.min(20, g.combo) * 15;
        if (g.overdriveTimer <= 0) {
          g.overdrive = Math.min(100, g.overdrive + (enemy.isBoss ? 50 : enemy.isRobot ? 14 : 9));
        }

        if (enemy.isBoss) {
          g.bossHp = 0;
          g.bossMaxHp = 0;
          shake = 0.55;
          flashFxLight(burstPos, 0xfde047, 26, 0.35);
          setBanner("MEGA GINGERBREAD TITAN SHATTERED! +1,200", "emerald", 2.5);
        }

        playSiegeSfx("kill", settings);

        // Check wave completion
        const totalExpected = waveConfig.totalEnemies + (waveConfig.hasBoss ? 1 : 0);
        if (waveSpawned >= waveConfig.totalEnemies && (!waveConfig.hasBoss || bossSpawnedInWave) && enemies.length === 0 && g.waveKills >= totalExpected) {
          startNextWave();
        }
      } else {
        playSiegeSfx("hit", settings);
      }
    };

    const getAimTargetPoint = () => {
      raycaster.setFromCamera(aimNdc, camera);

      // 1. Check supply drops first
      const supplyHits = raycaster.intersectObjects(
        supplies.map((s) => s.hitMesh),
        false
      );
      if (supplyHits.length > 0) return supplyHits[0].point.clone();

      // 2. Check enemy hitboxes
      const enemyHits = raycaster.intersectObjects(
        enemies.map((e) => e.hitMesh),
        false
      );
      if (enemyHits.length > 0) return enemyHits[0].point.clone();

      // 3. Intersect elevated battlefield plane
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(aimPlane, hit)) {
        hit.z = THREE.MathUtils.clamp(hit.z, -52, 4);
        hit.x = THREE.MathUtils.clamp(hit.x, -26, 26);
        return hit;
      }
      return new THREE.Vector3(0, 1.8, -22);
    };

    const fireBlasterShot = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady) return;

      const target = getAimTargetPoint();
      const muzzlePos = new THREE.Vector3(0, 0.1, -1.55);
      blasterBody.localToWorld(muzzlePos);

      const isOverdrive = g.overdriveTimer > 0;
      const spreadAngles = isOverdrive ? [-0.07, 0, 0.07] : [0];
      const baseDir = new THREE.Vector3().subVectors(target, muzzlePos).normalize();

      spreadAngles.forEach((ang) => {
        const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        const bolt = new THREE.Mesh(
          sharedGeo.bolt,
          isOverdrive ? sharedMat.boltOverdrive : sharedMat.boltNormal
        );
        bolt.position.copy(muzzlePos);
        scene.add(bolt);

        projectiles.push({
          mesh: bolt,
          vel: dir.multiplyScalar(72),
          dmg: isOverdrive ? 1.6 : 1.0,
          life: 1.4,
        });
      });

      blasterRecoil = 1.0;
      muzzleFlash.material.opacity = 0.95;
      muzzleFlash.rotation.z = Math.random() * Math.PI;
      flashFxLight(muzzlePos, isOverdrive ? 0xfde047 : 0x38bdf8, 12, 0.08);
      playSiegeSfx(isOverdrive ? "shootOverdrive" : "shoot", settings);
    };

    const fireFrostNova = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady || g.novaCooldown > 0.05) return;

      g.novaCooldown = g.novaMaxCooldown;
      const target = getAimTargetPoint();
      target.y = 0.6;

      const start = new THREE.Vector3(0, 0.1, -1.5);
      blasterBody.localToWorld(start);
      const mid = new THREE.Vector3().addVectors(start, target).multiplyScalar(0.5);
      mid.y += 7.5;

      const mesh = new THREE.Mesh(sharedGeo.grenade, sharedMat.grenade);
      mesh.position.copy(start);
      scene.add(mesh);

      grenades.push({
        mesh,
        curve: new THREE.QuadraticBezierCurve3(start, mid, target),
        t: 0,
        target,
      });

      blasterRecoil = 1.3;
      playSiegeSfx("shootOverdrive", settings);
      syncHud();
    };

    const triggerOverdrive = () => {
      const g = gameRef.current;
      if (g.over || g.overdrive < 100 || g.overdriveTimer > 0) return;
      g.overdrive = 0;
      g.overdriveTimer = 5.5;
      playSiegeSfx("supply", settings);
      setBanner("TRIPLE-BEAM GOLDEN OVERDRIVE ACTIVE!", "gold", 2.2);
      syncHud();
    };

    actionsRef.current = {
      fireNova: fireFrostNova,
      triggerOverdrive,
    };

    // ==================== INPUT LISTENERS ====================
    const dom = renderer.domElement;

    const updatePointer = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      aimNdc.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
      setReticle((prev) => ({
        ...prev,
        x: ((clientX - rect.left) / rect.width) * 100,
        y: ((clientY - rect.top) / rect.height) * 100,
      }));
    };

    const onPointerMove = (e) => updatePointer(e.clientX, e.clientY);

    const onPointerDown = (e) => {
      updatePointer(e.clientX, e.clientY);
      if (e.button === 2) {
        e.preventDefault();
        fireFrostNova();
      } else if (e.button === 0) {
        isFiring = true;
        if (fireCooldown <= 0) {
          fireBlasterShot();
          fireCooldown = gameRef.current.overdriveTimer > 0 ? 0.11 : 0.16;
        }
      }
    };

    const onPointerUp = (e) => {
      if (e.button === 0) isFiring = false;
    };

    const onContextMenu = (e) => e.preventDefault();

    const onKeyDown = (e) => {
      if (e.repeat) return;
      if (e.code === "Space") {
        e.preventDefault();
        fireFrostNova();
      } else if (e.key === "Shift" || e.key.toLowerCase() === "e") {
        e.preventDefault();
        triggerOverdrive();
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

    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    // ==================== MAIN 60 FPS 3D GAME LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const g = gameRef.current;

      // Timers
      if (g.bannerTimer > 0) g.bannerTimer = Math.max(0, g.bannerTimer - dt);
      if (g.novaCooldown > 0) g.novaCooldown = Math.max(0, g.novaCooldown - dt);
      if (g.overdriveTimer > 0) g.overdriveTimer = Math.max(0, g.overdriveTimer - dt);
      if (g.comboTimer > 0) {
        g.comboTimer -= dt;
        if (g.comboTimer <= 0) g.combo = 0;
      }

      if (hitMarkerTimer > 0) {
        hitMarkerTimer -= dt;
        if (hitMarkerTimer <= 0) setReticle((p) => ({ ...p, hit: false }));
      } else if (hitMarkerTimer > 0) {
        setReticle((p) => ({ ...p, hit: true }));
      }

      // Dynamic FX light fade
      if (fxLightTimer > 0) {
        fxLightTimer -= dt;
        if (fxLightTimer <= 0) dynamicFxLight.intensity = 0;
      }

      // Smooth 3D blaster tracking & recoil
      aimWorldPoint.lerp(getAimTargetPoint(), 0.25);
      blasterPivot.lookAt(aimWorldPoint);
      if (blasterRecoil > 0) {
        blasterRecoil = Math.max(0, blasterRecoil - dt * 8.5);
        blasterBody.position.z = blasterRecoil * 0.34;
        blasterBody.rotation.x = blasterRecoil * 0.14;
      } else {
        blasterBody.position.z = 0;
        blasterBody.rotation.x = 0;
      }
      if (muzzleFlash.material.opacity > 0) {
        muzzleFlash.material.opacity = Math.max(0, muzzleFlash.material.opacity - dt * 14);
      }

      // Plasma coil color reflects Overdrive state
      plasmaRingMat.color.setHex(g.overdriveTimer > 0 ? 0xfde047 : 0x38bdf8);
      plasmaRingMat.emissive.setHex(g.overdriveTimer > 0 ? 0xf59e0b : 0x0284c7);

      // Wall energy bar color reflects Wall HP
      const hpRatio = g.wallHp / g.maxWallHp;
      wallShieldMat.color.setHex(hpRatio > 0.5 ? 0x38bdf8 : hpRatio > 0.25 ? 0xf59e0b : 0xef4444);

      // Subtle camera shake
      if (shake > 0.01 && settings?.screenShake !== false) {
        camera.position.x = (Math.random() - 0.5) * shake;
        camera.position.y = 6.2 + (Math.random() - 0.5) * shake;
        shake *= 0.85;
      } else {
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, aimNdc.x * 0.85, 0.08);
        camera.position.y = 6.2;
      }

     if (modelsReady && !g.over) {
        // Hold-to-fire rapid plasma
        if (fireCooldown > 0) fireCooldown -= dt;
        if (isFiring && fireCooldown <= 0) {
          fireBlasterShot();
          fireCooldown = g.overdriveTimer > 0 ? 0.11 : 0.16;
        }

        // Wave Enemy Spawning
        spawnTimer -= dt;
        if (spawnTimer <= 0 && waveSpawned < waveConfig.totalEnemies) {
          spawnEnemy(false);
          waveSpawned++;
          spawnTimer = waveConfig.spawnInterval / diffMult;
        } else if (
          waveConfig.hasBoss &&
          !bossSpawnedInWave &&
          waveSpawned >= Math.floor(waveConfig.totalEnemies * 0.6)
        ) {
          spawnEnemy(true);
          bossSpawnedInWave = true;
        }

        // Flying Care Package Spawner
        supplyTimer -= dt;
        if (supplyTimer <= 0 && supplies.length < 1) {
          spawnSupplyDrop();
          supplyTimer = 15 + Math.random() * 6;
        }

        // Move Supply Drops
        for (let i = supplies.length - 1; i >= 0; i--) {
          const s = supplies[i];
          s.phase += dt * 3;
          s.root.position.x += s.vx * dt;
          s.root.position.y += Math.sin(s.phase) * 0.025;
          s.root.rotation.y += dt * 1.1;
          if (Math.abs(s.root.position.x) > 28) {
            scene.remove(s.root);
            supplies.splice(i, 1);
          }
        }

        // Advance Enemies Toward Fortress Wall
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          const isFrozen = en.frozenTimer > 0;
          if (isFrozen) {
            en.frozenTimer = Math.max(0, en.frozenTimer - dt);
            if (en.frozenTimer <= 0) en.iceRing.visible = false;
          }

          const spd = en.speed * (isFrozen ? 0.28 : 1.0);
          en.root.position.z += spd * dt;
          en.phase += dt * (isFrozen ? 2.5 : 8.5);

          // Bouncy march waddle & squash hit-flash
          en.visual.position.y = Math.abs(Math.sin(en.phase)) * (en.isBoss ? 0.35 : 0.22);
          en.visual.rotation.z = Math.sin(en.phase) * 0.07;

          if (en.hitFlash > 0) {
            en.hitFlash -= dt;
            en.visual.scale.y = en.baseScaleY * 0.88;
          } else {
            en.visual.scale.y = en.baseScaleY;
          }

          // Breached the North Pole Fortress Wall!
          if (en.root.position.z >= 5.6) {
            scene.remove(en.root);
            enemies.splice(i, 1);

            g.wallHp = Math.max(0, g.wallHp - en.damage);
            g.combo = 0;
            shake = en.isBoss ? 0.7 : 0.42;
            playSiegeSfx("wallHit", settings);
            spawnParticles(
              new THREE.Vector3(en.root.position.x, 2.2, 6.2),
              sharedMat.particleRed,
              18,
              0.42
            );
            setBanner(`FORTRESS HIT! -${en.damage} WALL HP`, "rose", 1.4);

            if (en.isBoss) {
              g.bossHp = 0;
              g.bossMaxHp = 0;
            }

            if (g.wallHp <= 0) {
              g.over = true;
              g.victory = false;
              syncHud();
              break;
            }

            // Still count breached enemies toward finishing the wave so player isn't soft-locked
            g.waveKills++;
            const totalExpected = waveConfig.totalEnemies + (waveConfig.hasBoss ? 1 : 0);
            if (waveSpawned >= waveConfig.totalEnemies && (!waveConfig.hasBoss || bossSpawnedInWave) && enemies.length === 0 && g.waveKills >= totalExpected) {
              startNextWave();
            }
          }
        }

        // Update Plasma Bolts & Check Collisions
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.mesh.position.addScaledVector(p.vel, dt);
          p.life -= dt;

          let hitSomething = false;

          // Check Supply Drop hit
          for (let sIdx = supplies.length - 1; sIdx >= 0; sIdx--) {
            const sup = supplies[sIdx];
            if (p.mesh.position.distanceTo(sup.root.position) < 2.25) {
              spawnParticles(sup.root.position.clone(), sharedMat.particleGold, 22, 0.42);
              scene.remove(sup.root);
              supplies.splice(sIdx, 1);

              g.wallHp = Math.min(g.maxWallHp, g.wallHp + 20);
              g.overdrive = Math.min(100, g.overdrive + 35);
              g.score += 300;
              playSiegeSfx("supply", settings);
              setBanner("CARE PACKAGE! +20 WALL HP & +35% OVERDRIVE", "emerald", 2.0);
              hitSomething = true;
              break;
            }
          }

          // Check Enemy hit
          if (!hitSomething) {
            for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
              const en = enemies[eIdx];
              const centerY = en.isBoss ? 2.6 : 1.55;
              const hitRad = en.isBoss ? 2.75 : 1.55;
              const dx = p.mesh.position.x - en.root.position.x;
              const dy = p.mesh.position.y - centerY;
              const dz = p.mesh.position.z - en.root.position.z;
              if (dx * dx + dy * dy + dz * dz < hitRad * hitRad) {
                spawnParticles(p.mesh.position.clone(), sharedMat.particleCyan, 6, 0.24);
                damageEnemy(en, p.dmg, 0);
                setReticle((r) => ({ ...r, hit: true }));
                hitSomething = true;
                break;
              }
            }
          }

          if (hitSomething || p.life <= 0 || p.mesh.position.y < 0) {
            scene.remove(p.mesh);
            projectiles.splice(i, 1);
          }
        }

        // Update Arcing Frost-Nova Grenades
        for (let i = grenades.length - 1; i >= 0; i--) {
          const gr = grenades[i];
          gr.t = Math.min(1, gr.t + dt * 2.1);
          gr.mesh.position.copy(gr.curve.getPoint(gr.t));
          gr.mesh.rotation.x += 0.2;
          gr.mesh.rotation.y += 0.25;

          if (gr.t >= 1) {
            const blastPos = gr.target.clone();
            scene.remove(gr.mesh);
            grenades.splice(i, 1);

            // Detonate Frost-Nova AOE!
            playSiegeSfx("frostNova", settings);
            shake = 0.36;
            flashFxLight(blastPos.clone().add(new THREE.Vector3(0, 2, 0)), 0x38bdf8, 28, 0.38);
            spawnParticles(blastPos, sharedMat.particleCyan, 28, 0.52);

            const ringMesh = new THREE.Mesh(
              sharedGeo.ring,
              new THREE.MeshBasicMaterial({
                color: 0x67e8f9,
                transparent: true,
                opacity: 0.9,
                side: THREE.DoubleSide,
              })
            );
            ringMesh.rotation.x = -Math.PI / 2;
            ringMesh.position.set(blastPos.x, 0.25, blastPos.z);
            scene.add(ringMesh);
            shockwaves.push({ mesh: ringMesh, scale: 1.0, opacity: 0.9 });

            // Freeze & Damage all enemies within 11.5 units
            for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
              const en = enemies[eIdx];
              const dist = Math.hypot(
                en.root.position.x - blastPos.x,
                en.root.position.z - blastPos.z
              );
              if (dist <= 11.5) {
                damageEnemy(en, 3.5, 4.2);
              }
            }
          }
        }
      }

      // Expand Frost-Nova Shockwave Rings
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.scale += dt * 28;
        sw.opacity -= dt * 2.2;
        sw.mesh.scale.setScalar(sw.scale);
        sw.mesh.material.opacity = Math.max(0, sw.opacity);
        if (sw.opacity <= 0) {
          sw.mesh.material.dispose();
          scene.remove(sw.mesh);
          shockwaves.splice(i, 1);
        }
      }

      // Falling Blizzard Snow
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.085;
        sArr[i * 3] += Math.sin(now * 0.0012 + i) * 0.025;
        if (sArr[i * 3 + 1] < 0.2) sArr[i * 3 + 1] = 24.5;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Pooled Explosion Particles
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
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      Object.values(sharedGeo).forEach((geo) => geo.dispose());
      Object.values(sharedMat).forEach((mat) => mat.dispose());
      snowTex.dispose();
      stoneTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars =
    hud.score >= 6200 ? 3 : hud.score >= 3200 ? 2 : hud.score >= 1000 ? 1 : 1;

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
          {/* Fortress Wall HP */}
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-sky-300" />
            <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#040d21]">
              <div
                className={`h-full transition-all ${
                  hud.wallHp > 50
                    ? "bg-gradient-to-r from-sky-400 to-emerald-400"
                    : hud.wallHp > 25
                    ? "bg-amber-400"
                    : "bg-rose-500"
                }`}
                style={{ width: `${hud.wallHp}%` }}
              />
            </div>
            <span className="font-mono text-[#fff9eb]">{hud.wallHp}%</span>
          </div>

          <span className="flex items-center gap-1.5 text-[#fde68a]">
            <TreePine className="h-4 w-4 text-emerald-300" />
            Wave {hud.wave}
            {isStory ? `/${storyMaxWave}` : ""} • {hud.waveKills}/{hud.waveTarget}
          </span>

          {/* Overdrive Button / Meter */}
          <button
            disabled={hud.overdrive < 100 && !hud.overdriveActive}
            onClick={() => actionsRef.current.triggerOverdrive()}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
              hud.overdriveActive
                ? "border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                : hud.overdrive >= 100
                ? "animate-pulse border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                : "border-white/20 bg-[#040d21] text-sky-200"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {hud.overdriveActive ? (
              <span className="text-[11px] font-black">TRIPLE-BEAM ACTIVE</span>
            ) : hud.overdrive >= 100 ? (
              <span className="text-[11px] font-black">SHIFT: OVERDRIVE!</span>
            ) : (
              <span className="font-mono text-[10px]">OVERDRIVE {hud.overdrive}%</span>
            )}
          </button>
          {hud.combo >= 3 && (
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

      {/* 3D WebGL Fortress Siege Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full cursor-crosshair overflow-hidden rounded-[22px] sm:h-[600px]"
        />

        {/* Custom Crisp 3D Targeting Crosshair */}
        {!modelsLoading && !hud.over && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
            style={{ left: `${reticle.x}%`, top: `${reticle.y}%` }}
          >
            <Crosshair
              className={`h-8 w-8 drop-shadow-[0_0_8px_rgba(56,189,248,0.9)] ${
                reticle.hit ? "scale-125 text-[#fde68a]" : "text-cyan-300/90"
              }`}
            />
          </div>
        )}

        {/* Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Arming North Pole Fortress...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Loading Candy-Cane Plasma Blaster, Snowmen &amp; Gingerbread Bots
            </p>
          </div>
        )}

        {/* Boss Health Bar & Wave / Combat Banner */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-col items-center gap-2">
            {hud.bossMaxHp > 0 && hud.bossHp > 0 && (
              <div className="royal-panel w-full max-w-md rounded-2xl border-rose-400/80 px-4 py-2">
                <div className="mb-1 flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-rose-200">
                  <span className="flex items-center gap-1.5">
                    <Skull className="h-4 w-4 text-rose-400" />
                    MEGA GINGERBREAD TITAN
                  </span>
                  <span className="font-mono text-[#fde68a]">
                    {hud.bossHp} / {hud.bossMaxHp} HP
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#040d21]">
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-300 transition-all"
                    style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {hud.banner && (
              <div
                className={`rounded-full border px-5 py-1.5 text-xs font-black uppercase tracking-[0.16em] shadow-xl backdrop-blur-md ${
                  hud.bannerTone === "rose"
                    ? "border-rose-300/80 bg-rose-950/90 text-rose-100"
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

        {/* Bottom Floating Ability Dock */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3">
            <div className="royal-panel pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold text-sky-100">
              <SnowmanBadgeIcon className="h-4 w-4 text-sky-200" />
              <span>Hold Left-Click to Fire • Shoot Flying Teddy Care Packages!</span>
            </div>

            <button
              disabled={!hud.novaReady}
              onClick={() => actionsRef.current.fireNova()}
              className={`pointer-events-auto flex items-center gap-2 rounded-2xl border-2 px-5 py-2.5 text-xs font-black uppercase tracking-wider shadow-xl transition ${
                hud.novaReady
                  ? "border-cyan-200 bg-cyan-400 text-[#061634] shadow-[0_0_24px_rgba(34,211,238,0.7)] hover:scale-105"
                  : "border-white/20 bg-[#061634]/90 text-sky-200/75"
              }`}
            >
              <Snowflake className="h-4 w-4" />
              {hud.novaReady
                ? "FROST-NOVA GRENADE (SPACE / R-CLICK)"
                : `RECHARGING FROST-NOVA (${hud.novaPct}%)`}
            </button>
          </div>
        )}

        {/* Victory / Defeat Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "North Pole Fortress Saved!" : "Fortress Wall Breached!"}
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
        Aim &amp; hold <span className="text-cyan-300">Left-Click</span> to blast Snowmen &amp; Gingerbread Robots •{" "}
        <span className="text-sky-300">SPACE / Right-Click</span> for Frost-Nova Freeze Blast •{" "}
        <span className="text-[#fde68a]">SHIFT</span> for Triple-Beam Overdrive!
      </p>
    </div>
  );
}