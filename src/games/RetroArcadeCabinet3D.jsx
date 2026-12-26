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
  Monitor,
  Orbit,
  Maximize2,
  Palette,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Loader2,
  Skull,
} from "lucide-react";
import { loadGameModel } from "../utils/modelLoader";

// ==================== 8-BIT CHIPTUNE WEB AUDIO SFX ====================
function playAsciiSfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (fStart, fEnd, start, dur, wave = "square", peak = 0.06) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(fStart, now + start);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(45, fEnd), now + start + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(peak * vol, now + start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "shoot") {
      tone(1080, 340, 0, 0.065, "square", 0.045);
    } else if (type === "shootOd") {
      tone(1320, 420, 0, 0.075, "square", 0.05);
      tone(660, 990, 0.01, 0.06, "triangle", 0.045);
    } else if (type === "hit") {
      tone(440, 660, 0, 0.06, "square", 0.055);
    } else if (type === "kill") {
      tone(580, 980, 0, 0.08, "square", 0.06);
      tone(240, 95, 0.03, 0.11, "sawtooth", 0.055);
    } else if (type === "gift") {
      tone(659.25, 659.25, 0, 0.07, "square", 0.055);
      tone(987.77, 987.77, 0.05, 0.09, "square", 0.055);
      tone(1318.5, 1318.5, 0.1, 0.14, "triangle", 0.065);
    } else if (type === "hurt") {
      tone(200, 58, 0, 0.22, "sawtooth", 0.085);
      tone(135, 48, 0.05, 0.24, "square", 0.055);
    } else if (type === "overdrive") {
      [440, 659.25, 880, 1318.5].forEach((f, i) =>
        tone(f, f * 1.12, i * 0.045, 0.14, "square", 0.055)
      );
    } else if (type === "bossWarn") {
      tone(180, 110, 0, 0.26, "sawtooth", 0.08);
      tone(180, 90, 0.22, 0.34, "sawtooth", 0.085);
    } else if (type === "clear") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, f, i * 0.065, 0.28, "square", 0.06)
      );
    }
  } catch {
    // Ignore autoplay errors
  }
}

// ==================== PROCEDURAL ARCADE ROOM TEXTURES ====================
function createArcadeCarpetTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Classic deep midnight arcade carpet
  ctx.fillStyle = "#060e24";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle neon synth grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Retro 80s confetti stars & zigzag accents
  const colors = ["#f4c66a", "#34d399", "#38bdf8", "#f43f5e"];
  for (let i = 0; i < 42; i++) {
    const x = (i * 137) % 512;
    const y = (i * 89) % 512;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 6, 6);
    if (i % 3 === 0) {
      ctx.fillRect(x + 8, y + 6, 6, 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeonMarqueeTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#040b1d";
  ctx.fillRect(0, 0, 1024, 256);

  // Outer neon frame
  ctx.strokeStyle = "#f4c66a";
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 988, 220);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 960, 192);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#34d399";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#6ee7b7";
  ctx.font = '900 58px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("NORTH POLE ASCII ARCADE", 512, 104);

  ctx.shadowColor = "#f4c66a";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#fde68a";
  ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("[ STAGE 07 // INSERT CANDY CANE TO PLAY ]", 512, 174);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBackWallTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#051028");
  grad.addColorStop(1, "#0b1c3d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical wood/acoustic arcade paneling
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 12, 512);
  }

  // Horizontal neon accent trim strip
  ctx.fillStyle = "#1e3a5f";
  ctx.fillRect(0, 320, 512, 18);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(0, 326, 512, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== ASCII TERMINAL THEMES & CONSTANTS ====================
const ASCII_COLS = 48;
const ASCII_ROWS = 26;

const PHOSPHOR_THEMES = [
  {
    id: "emerald",
    name: "Matrix Green",
    bg: "#02120c",
    border: "#34d399",
    player: "#6ee7b7",
    laser: "#38bdf8",
    snow: "rgba(167, 243, 208, 0.34)",
    glowHex: 0x34d399,
  },
  {
    id: "cyan",
    name: "Arctic Cyan",
    bg: "#03101e",
    border: "#38bdf8",
    player: "#7dd3fc",
    laser: "#e0f2fe",
    snow: "rgba(186, 230, 253, 0.36)",
    glowHex: 0x38bdf8,
  },
  {
    id: "amber",
    name: "Retro Amber",
    bg: "#160d02",
    border: "#f59e0b",
    player: "#fde68a",
    laser: "#fb923c",
    snow: "rgba(253, 230, 138, 0.32)",
    glowHex: 0xf59e0b,
  },
];

const BOSS_ART = [
  "  /\\__==__/\\  ",
  " ( [X]  [X] ) ",
  "  \\==####==/  ",
];

// ==================== MAIN COMPONENT ====================
export default function RetroArcadeCabinet3D({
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
  const storyGoalStage = 3;

  const initialStage = mode === "continue" && savedRun ? savedRun.level : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;

  const stateRef = useRef({
    stage: initialStage,
    score: initialScore,
    hearts: 3,
    combo: 0,
    overdrive: 30,
    overdriveTimer: 0,
    killsInStage: 0,
    stageTarget: 10 + initialStage * 4,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 0,
    invuln: 0,
    statusMsg: `STAGE ${initialStage} // BLAST SNOWMEN & BOTS!`,
    statusTimer: 2.6,
    over: false,
    victory: false,
    cameraMode: "cabinet", // "cabinet" | "crt" | "orbit"
    themeIndex: 0,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [cameraMode, setCameraMode] = useState("cabinet");
  const [themeIdx, setThemeIdx] = useState(0);
  const [hud, setHud] = useState({
    stage: initialStage,
    score: initialScore,
    hearts: 3,
    combo: 0,
    overdrive: 30,
    overdriveActive: false,
    killsInStage: 0,
    stageTarget: 10 + initialStage * 4,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 0,
    over: false,
    victory: false,
  });

  const inputRef = useRef({ left: false, right: false, fire: false });
  const actionsRef = useRef({
    cycleCamera: () => {},
    cycleTheme: () => {},
    triggerOverdrive: () => {},
    fireOnce: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffMult =
      settings?.difficulty === "Hard"
        ? 1.22
        : settings?.difficulty === "Cozy"
        ? 0.8
        : 1.0;

    // 1. THREE.JS SCENE, CAMERA & PBR RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030816);
    scene.fog = new THREE.FogExp2(0x040b1d, 0.028);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 2.38, 3.85);
    camera.lookAt(0, 2.15, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.62;

    // 2. FIXED LIGHT RIG (ZERO LIGHTS SPAWNED MID-GAME)
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.78));

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.15);
    keyLight.position.set(5, 9, 8);
    scene.add(keyLight);

    const crtGlow = new THREE.PointLight(0x34d399, 11, 9);
    crtGlow.position.set(0, 2.35, 1.3);
    scene.add(crtGlow);

    const marqueeGlow = new THREE.PointLight(0xfde68a, 8, 12);
    marqueeGlow.position.set(0, 5.2, -1.6);
    scene.add(marqueeGlow);

    // 3. FESTIVE 3D ARCADE LOUNGE (CARPET, BACK WALL, NEON SIGN, PRIZE SHELF)
    const carpetTex = createArcadeCarpetTexture();
    const marqueeTex = createNeonMarqueeTexture();
    const wallTex = createBackWallTexture();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({
        map: carpetTex,
        roughness: 0.78,
        metalness: 0.1,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 10),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72 })
    );
    backWall.position.set(0, 5, -3.6);
    scene.add(backWall);

    const neonSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.6),
      new THREE.MeshBasicMaterial({ map: marqueeTex })
    );
    neonSign.position.set(0, 5.15, -3.52);
    scene.add(neonSign);

    const podiumRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.98, 40),
      new THREE.MeshBasicMaterial({
        color: 0xf4c66a,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    podiumRing.rotation.x = -Math.PI / 2;
    podiumRing.position.y = 0.02;
    scene.add(podiumRing);

    // Prize Display Pedestal on Right Side
    const prizeCounter = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.15, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x162544, roughness: 0.45, metalness: 0.3 })
    );
    prizeCounter.position.set(3.25, 0.575, -1.7);
    scene.add(prizeCounter);

    // Ambient Magical Snowdrifts Floating Gently Around the Arcade Room
    const snowCount = 140;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 16;
      snowPos[i * 3 + 1] = Math.random() * 8 + 0.5;
      snowPos[i * 3 + 2] = -3.2 + Math.random() * 10;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const roomSnow = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({
        color: 0xe0f2fe,
        size: 0.08,
        transparent: true,
        opacity: 0.55,
      })
    );
    scene.add(roomSnow);

    // 4. LIVE RETRO ASCII CRT SCREEN CANVAS TEXTURE + BEZEL FRAME
    const crtCanvas = document.createElement("canvas");
    crtCanvas.width = 768;
    crtCanvas.height = 576;
    const crtCtx = crtCanvas.getContext("2d");
    const crtTex = new THREE.CanvasTexture(crtCanvas);
    crtTex.colorSpace = THREE.SRGBColorSpace;

    const crtGroup = new THREE.Group();
    crtGroup.position.set(0, 2.22, 0.62);
    crtGroup.rotation.x = -0.12;
    scene.add(crtGroup);

    const crtBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.38, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x0b1222,
        roughness: 0.35,
        metalness: 0.6,
      })
    );
    crtBezel.position.z = -0.05;
    crtGroup.add(crtBezel);

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 1.24),
      new THREE.MeshBasicMaterial({ map: crtTex })
    );
    crtGroup.add(crtScreen);

    // 5. HERO CABINET GROUP (`arcade-cabinet.glb`) & FESTIVE ARCADE PROPS
    const cabinetGroup = new THREE.Group();
    scene.add(cabinetGroup);

    const propsGroup = new THREE.Group();
    scene.add(propsGroup);

    let modelsReady = false;

   Promise.all([
      loadGameModel("/models/arcade-cabinet.glb", 3.45, Math.PI),
      loadGameModel("/models/xmas-tree.glb", 4.3, 0),
      loadGameModel("/models/lamp-post.glb", 3.9, 0),
      loadGameModel("/models/snowman.glb", 2.1, 0),
      loadGameModel("/models/gift-box.glb", 0.78, 0),
      loadGameModel("/models/teddy-bear.glb", 0.85, Math.PI),
      loadGameModel("/models/toy-train.glb", 0.85, 0),
    ]).then(([cabModel, treeModel, lampModel, snowmanModel, giftModel, teddyModel, trainModel]) => {
      if (!isMounted) return;

      if (cabModel) {
        cabinetGroup.add(cabModel);

        // Auto-measure the cabinet so the ASCII CRT screen sits cleanly on the FRONT face
        const cabBox = new THREE.Box3().setFromObject(cabModel);
        const cabSize = new THREE.Vector3();
        const cabCenter = new THREE.Vector3();
        cabBox.getSize(cabSize);
        cabBox.getCenter(cabCenter);

        const screenW = THREE.MathUtils.clamp(cabSize.x * 0.78, 1.05, 1.55);
        crtGroup.scale.setScalar(screenW / 1.66);
        crtGroup.position.set(
          cabCenter.x,
          cabBox.min.y + cabSize.y * 0.63,
          cabBox.max.z + 0.04
        );
      } 
    else {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 3.6, 1.45),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45 })
        );
        body.position.y = 1.8;
        cabinetGroup.add(body);
      }

      if (treeModel) {
        const tL = treeModel.clone(true);
        tL.position.set(-3.3, 0, -2.0);
        const tR = treeModel.clone(true);
        tR.position.set(5.4, 0, -2.2);
        propsGroup.add(tL, tR);
      }

      if (lampModel) {
        const lL = lampModel.clone(true);
        lL.position.set(-4.6, 0, 0.8);
        const lR = lampModel.clone(true);
        lR.position.set(4.8, 0, 0.8);
        propsGroup.add(lL, lR);
      }

      if (snowmanModel) {
        snowmanModel.position.set(-2.35, 0, -0.4);
        snowmanModel.rotation.y = 0.45;
        propsGroup.add(snowmanModel);
      }

      if (giftModel) {
        [
          [-1.65, 0, 0.95],
          [1.65, 0, 1.05],
          [2.45, 1.15, -1.7],
        ].forEach(([gx, gy, gz], i) => {
          const gm = giftModel.clone(true);
          gm.position.set(gx, gy, gz);
          gm.rotation.y = i * 0.6;
          propsGroup.add(gm);
        });
      }

      if (teddyModel) {
        teddyModel.position.set(3.25, 1.15, -1.7);
        teddyModel.rotation.y = -0.35;
        propsGroup.add(teddyModel);
      }

      if (trainModel) {
        trainModel.position.set(4.05, 1.15, -1.7);
        trainModel.rotation.y = -0.5;
        propsGroup.add(trainModel);
      }

      modelsReady = true;
      setModelsLoading(false);
    });

    // ==================== RETRO ASCII GAME ENGINE ====================
    const snowGlyphs = Array.from({ length: 40 }, () => ({
      col: Math.floor(Math.random() * ASCII_COLS),
      row: 2 + Math.random() * (ASCII_ROWS - 4),
      spd: 2.0 + Math.random() * 4.5,
      ch: Math.random() < 0.65 ? "." : "*",
    }));

    const ascii = {
      shipCol: Math.floor(ASCII_COLS / 2),
      fireCd: 0,
      spawnCd: 0.7,
      bolts: [], // { col, row, od }
      enemyShots: [], // { col, row, vy }
      entities: [], // { col, row, vy, vx, hp, kind: "snowman" | "bot" | "gift" | "coal" }
      bursts: [], // { col, row, life, color, text }
      boss: null, // { col, row, vx, hp, maxHp, fireCd, hitFlash }
      hudFrame: 0,
    };

    const setStatus = (msg, dur = 2.0) => {
      stateRef.current.statusMsg = msg;
      stateRef.current.statusTimer = dur;
    };

    const spawnBoss = () => {
      const s = stateRef.current;
      const maxHp = Math.round((22 + s.stage * 6) * diffMult);
      ascii.boss = {
        col: ASCII_COLS / 2,
        row: 5.5,
        vx: (7.5 + s.stage * 1.1) * diffMult,
        hp: maxHp,
        maxHp,
        fireCd: 1.1,
        hitFlash: 0,
      };
      s.bossActive = true;
      s.bossHp = maxHp;
      s.bossMaxHp = maxHp;
      playAsciiSfx("bossWarn", settings);
      setStatus("!! WARNING: ASCII FROST TITAN DETECTED !!", 2.8);
    };

    const advanceStage = () => {
      const s = stateRef.current;
      playAsciiSfx("clear", settings);
      if (isStory && s.stage >= storyGoalStage) {
        s.over = true;
        s.victory = true;
        s.score += 1200 + s.hearts * 300;
        return;
      }
      s.stage++;
      s.killsInStage = 0;
      s.stageTarget = 10 + s.stage * 4;
      s.score += 500;
      s.bossActive = false;
      s.bossHp = 0;
      s.bossMaxHp = 0;
      ascii.boss = null;
      ascii.enemyShots.length = 0;
      setStatus(`STAGE ${s.stage} CLEARED! INCOMING WAVE ${s.stage}!`, 2.4);
    };

    const spawnBolt = () => {
      const s = stateRef.current;
      if (s.over || !modelsReady) return;
      const activeOd = s.overdriveTimer > 0;
      const cols = activeOd
        ? [ascii.shipCol - 2.5, ascii.shipCol, ascii.shipCol + 2.5]
        : [ascii.shipCol];
      cols.forEach((c) => {
        if (c >= 2 && c <= ASCII_COLS - 3) {
          ascii.bolts.push({ col: c, row: ASCII_ROWS - 4.2, od: activeOd });
        }
      });
      playAsciiSfx(activeOd ? "shootOd" : "shoot", settings);
    };

    const triggerOverdrive = () => {
      const s = stateRef.current;
      if (s.over || !modelsReady || s.overdrive < 100 || s.overdriveTimer > 0) return;
      s.overdrive = 0;
      s.overdriveTimer = 5.2;
      playAsciiSfx("overdrive", settings);
      setStatus(">>> TRIPLE-BEAM GOLDEN OVERDRIVE ONLINE! <<<", 2.2);
    };

    const cycleCamera = () => {
      const s = stateRef.current;
      const order = ["cabinet", "crt", "orbit"];
      s.cameraMode = order[(order.indexOf(s.cameraMode) + 1) % order.length];
      setCameraMode(s.cameraMode);
    };

    const cycleTheme = () => {
      const s = stateRef.current;
      s.themeIndex = (s.themeIndex + 1) % PHOSPHOR_THEMES.length;
      setThemeIdx(s.themeIndex);
      setStatus(`PHOSPHOR: ${PHOSPHOR_THEMES[s.themeIndex].name.toUpperCase()}`, 1.4);
    };

    actionsRef.current = {
      cycleCamera,
      cycleTheme,
      triggerOverdrive,
      fireOnce: spawnBolt,
    };

    // ==================== INPUT HANDLERS ====================
    let orbitYaw = 0.25;
    let targetYaw = 0.25;
    let isDragging = false;
    let dragX = 0;

    const dom = renderer.domElement;

    const onPointerDown = (e) => {
      if (stateRef.current.cameraMode === "orbit") {
        isDragging = true;
        dragX = e.clientX;
      } else if (e.button === 0) {
        inputRef.current.fire = true;
        if (ascii.fireCd <= 0) {
          spawnBolt();
          ascii.fireCd = stateRef.current.overdriveTimer > 0 ? 0.12 : 0.19;
        }
      }
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragX;
      dragX = e.clientX;
      targetYaw -= dx * 0.008;
    };

    const onPointerUp = (e) => {
      isDragging = false;
      if (e.button === 0) inputRef.current.fire = false;
    };

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || k === "d") inputRef.current.right = true;
      if (e.code === "Space") {
        e.preventDefault();
        inputRef.current.fire = true;
      }
      if ((e.key === "Shift" || k === "e") && !e.repeat) {
        triggerOverdrive();
      }
      if (k === "c" && !e.repeat) cycleCamera();
      if (k === "p" && !e.repeat) cycleTheme();
      if (k === "r" && !e.repeat) {
        cabinetGroup.rotation.y += Math.PI / 2;
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "a") inputRef.current.left = false;
      if (e.key === "ArrowRight" || k === "d") inputRef.current.right = false;
      if (e.code === "Space") inputRef.current.fire = false;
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
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    const syncHud = () => {
      const s = stateRef.current;
      setHud({
        stage: s.stage,
        score: s.score,
        hearts: s.hearts,
        combo: s.combo,
        overdrive: Math.round(s.overdrive),
        overdriveActive: s.overdriveTimer > 0,
        killsInStage: s.killsInStage,
        stageTarget: s.stageTarget,
        bossActive: s.bossActive,
        bossHp: Math.max(0, Math.ceil(s.bossHp)),
        bossMaxHp: s.bossMaxHp,
        over: s.over,
        victory: s.victory,
      });
    };

    // ==================== ASCII CRT TERMINAL FRAME ====================
    const hurtPlayer = () => {
      const s = stateRef.current;
      if (s.invuln > 0) return;
      playAsciiSfx("hurt", settings);
      s.hearts--;
      s.combo = 0;
      s.invuln = 1.35;
      setStatus("HULL HIT! -1 HEART", 1.3);
      if (s.hearts <= 0) {
        s.over = true;
        s.victory = false;
      }
    };

    const drawAsciiCrt = (now, dt) => {
      const s = stateRef.current;
      const theme = PHOSPHOR_THEMES[s.themeIndex];
      const activeOd = s.overdriveTimer > 0;

      // Clear CRT screen
      crtCtx.fillStyle = theme.bg;
      crtCtx.fillRect(0, 0, crtCanvas.width, crtCanvas.height);

      const cellW = crtCanvas.width / ASCII_COLS;
      const cellH = crtCanvas.height / ASCII_ROWS;
      const glyphPx = Math.floor(cellH * 0.88);
      crtCtx.font = `700 ${glyphPx}px "JetBrains Mono", "Fira Code", ui-monospace, monospace`;
      crtCtx.textAlign = "center";
      crtCtx.textBaseline = "middle";

      // 1. Falling ASCII Snow Background
      crtCtx.fillStyle = theme.snow;
      for (let i = 0; i < snowGlyphs.length; i++) {
        const sg = snowGlyphs[i];
        sg.row += sg.spd * dt;
        if (sg.row >= ASCII_ROWS - 1.5) {
          sg.row = 2.2;
          sg.col = 1 + Math.floor(Math.random() * (ASCII_COLS - 2));
        }
        crtCtx.fillText(sg.ch, (sg.col + 0.5) * cellW, (sg.row + 0.5) * cellH);
      }

      // 2. Crisp Terminal Box Border
      crtCtx.fillStyle = activeOd ? "#fde047" : theme.border;
      for (let c = 0; c < ASCII_COLS; c++) {
        const ch = c === 0 || c === ASCII_COLS - 1 ? "+" : "=";
        crtCtx.fillText(ch, (c + 0.5) * cellW, 0.55 * cellH);
        crtCtx.fillText(ch, (c + 0.5) * cellW, (ASCII_ROWS - 0.55) * cellH);
      }
      for (let r = 1; r < ASCII_ROWS - 1; r++) {
        crtCtx.fillText("|", 0.55 * cellW, (r + 0.5) * cellH);
        crtCtx.fillText("|", (ASCII_COLS - 0.55) * cellW, (r + 0.5) * cellH);
      }

      // 3. In-Screen ASCII Telemetry Header
      crtCtx.font = `700 15px "JetBrains Mono", ui-monospace, monospace`;
      crtCtx.textAlign = "left";
      crtCtx.fillStyle = "#fde68a";
      crtCtx.fillText(
        `STG:${s.stage}  HP:${"<3 ".repeat(Math.max(0, s.hearts)).trim() || "0"}  SCORE:${String(s.score).padStart(6, "0")}  OD:${Math.round(s.overdrive)}%`,
        22,
        cellH * 1.55
      );
      crtCtx.font = `700 ${glyphPx}px "JetBrains Mono", ui-monospace, monospace`;
      crtCtx.textAlign = "center";

      // 4. Simulation Step
      if (modelsReady && !s.over) {
        if (s.overdriveTimer > 0) s.overdriveTimer = Math.max(0, s.overdriveTimer - dt);
        if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
        if (s.statusTimer > 0) s.statusTimer = Math.max(0, s.statusTimer - dt);

        const dir = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        ascii.shipCol = THREE.MathUtils.clamp(ascii.shipCol + dir * 25 * dt, 4, ASCII_COLS - 5);

        if (ascii.fireCd > 0) ascii.fireCd -= dt;
        if (inputRef.current.fire && ascii.fireCd <= 0) {
          spawnBolt();
          ascii.fireCd = activeOd ? 0.12 : 0.19;
        }

        // Spawn wave targets (fewer adds while Boss is active)
        ascii.spawnCd -= dt;
        if (ascii.spawnCd <= 0) {
          const roll = Math.random();
          const kind = ascii.boss
            ? roll < 0.45
              ? "gift"
              : "coal"
            : roll < 0.2
            ? "gift"
            : roll < 0.36
            ? "coal"
            : roll < 0.65
            ? "bot"
            : "snowman";

          ascii.entities.push({
            col: 4 + Math.random() * (ASCII_COLS - 8),
            row: 2.6,
            vy: (4.6 + s.stage * 1.05 + Math.random() * 2.0) * diffMult,
            vx: kind === "snowman" ? (Math.random() < 0.5 ? -2.2 : 2.2) : 0,
            hp: kind === "bot" ? 2 : 1,
            kind,
          });
          ascii.spawnCd = ascii.boss
            ? 1.55
            : Math.max(0.3, (0.76 - s.stage * 0.08) / diffMult);
        }

        // Update Player Bolts
        for (let i = ascii.bolts.length - 1; i >= 0; i--) {
          const b = ascii.bolts[i];
          b.row -= (b.od ? 38 : 31) * dt;
          if (b.row < 2.1) ascii.bolts.splice(i, 1);
        }

        // Update Boss (Stage 3, 6, 9...)
        if (ascii.boss) {
          const boss = ascii.boss;
          if (boss.hitFlash > 0) boss.hitFlash -= dt;
          boss.col += boss.vx * dt;
          if (boss.col < 9) {
            boss.col = 9;
            boss.vx = Math.abs(boss.vx);
          } else if (boss.col > ASCII_COLS - 10) {
            boss.col = ASCII_COLS - 10;
            boss.vx = -Math.abs(boss.vx);
          }

          boss.fireCd -= dt;
          if (boss.fireCd <= 0) {
            boss.fireCd = Math.max(0.55, 1.15 / diffMult);
            [-4, 0, 4].forEach((offset) => {
              ascii.enemyShots.push({
                col: boss.col + offset,
                row: boss.row + 2,
                vy: (10.5 + s.stage * 0.8) * diffMult,
              });
            });
          }

          // Check bolts hitting Boss
          for (let j = ascii.bolts.length - 1; j >= 0; j--) {
            const b = ascii.bolts[j];
            if (Math.abs(b.col - boss.col) < 6.4 && Math.abs(b.row - boss.row) < 1.9) {
              ascii.bolts.splice(j, 1);
              boss.hp -= b.od ? 1.5 : 1;
              boss.hitFlash = 0.09;
              s.bossHp = Math.max(0, boss.hp);
              s.score += 45;
              playAsciiSfx("hit", settings);
              ascii.bursts.push({
                col: b.col,
                row: b.row,
                life: 0.3,
                color: "#fde047",
                text: "*+*",
              });

              if (boss.hp <= 0) {
                s.score += 1000;
                ascii.bursts.push({
                  col: boss.col,
                  row: boss.row,
                  life: 0.85,
                  color: "#fde047",
                  text: "### BOOM ###",
                });
                advanceStage();
                break;
              }
            }
          }
        }

        // Update Boss Icicle Volleys
        for (let i = ascii.enemyShots.length - 1; i >= 0; i--) {
          const es = ascii.enemyShots[i];
          es.row += es.vy * dt;
          if (
            es.row >= ASCII_ROWS - 3.6 &&
            es.row <= ASCII_ROWS - 1.6 &&
            Math.abs(es.col - ascii.shipCol) < 2.6
          ) {
            hurtPlayer();
            ascii.enemyShots.splice(i, 1);
            continue;
          }
          if (es.row > ASCII_ROWS - 1.2) ascii.enemyShots.splice(i, 1);
        }

        // Update Falling Entities
        for (let i = ascii.entities.length - 1; i >= 0; i--) {
          const ent = ascii.entities[i];
          ent.row += ent.vy * dt;
          ent.col += ent.vx * dt;
          if (ent.col < 3.5 || ent.col > ASCII_COLS - 4.5) ent.vx *= -1;

          // Check bolt hits
          let destroyed = false;
          for (let j = ascii.bolts.length - 1; j >= 0; j--) {
            const b = ascii.bolts[j];
            if (Math.abs(b.col - ent.col) < 2.2 && Math.abs(b.row - ent.row) < 1.35) {
              ascii.bolts.splice(j, 1);
              if (ent.kind === "coal") {
                playAsciiSfx("hurt", settings);
                s.combo = 0;
                ascii.bursts.push({
                  col: ent.col,
                  row: ent.row,
                  life: 0.4,
                  color: "#94a3b8",
                  text: "x@x",
                });
                destroyed = true;
              } else {
                ent.hp -= b.od ? 2 : 1;
                if (ent.hp <= 0) {
                  const isGift = ent.kind === "gift";
                  playAsciiSfx(isGift ? "gift" : "kill", settings);
                  s.combo++;
                  const pts = (isGift ? 260 : ent.kind === "bot" ? 180 : 120) + Math.min(12, s.combo) * 15;
                  s.score += pts;
                  if (!activeOd) {
                    s.overdrive = Math.min(100, s.overdrive + (isGift ? 25 : ent.kind === "bot" ? 14 : 10));
                  }
                  ascii.bursts.push({
                    col: ent.col,
                    row: ent.row,
                    life: 0.45,
                    color: isGift ? "#fde047" : "#34d399",
                    text: isGift ? "+GIFT+" : "*#*",
                  });

                  if (!isGift && !ascii.boss) {
                    s.killsInStage++;
                    if (s.killsInStage >= s.stageTarget) {
                      if (s.stage % 3 === 0) {
                        spawnBoss();
                      } else {
                        advanceStage();
                      }
                    }
                  }
                  destroyed = true;
                } else {
                  playAsciiSfx("hit", settings);
                }
              }
              break;
            }
          }

          if (destroyed) {
            ascii.entities.splice(i, 1);
            continue;
          }

          // Check player ship collision
          if (
            ent.row >= ASCII_ROWS - 3.6 &&
            ent.row <= ASCII_ROWS - 1.5 &&
            Math.abs(ent.col - ascii.shipCol) < 3.0
          ) {
            if (ent.kind === "gift") {
              playAsciiSfx("gift", settings);
              s.score += 320;
              if (!activeOd) s.overdrive = Math.min(100, s.overdrive + 28);
              ascii.bursts.push({
                col: ent.col,
                row: ent.row,
                life: 0.45,
                color: "#fde047",
                text: "+320",
              });
            } else {
              hurtPlayer();
            }
            ascii.entities.splice(i, 1);
            continue;
          }

          if (ent.row > ASCII_ROWS - 1.2) {
            ascii.entities.splice(i, 1);
          }
        }
      }

      // 5. Render ASCII Boss (if active)
      if (ascii.boss) {
        const b = ascii.boss;
        const hpRatio = Math.max(0, b.hp / b.maxHp);
        const bars = Math.round(hpRatio * 14);
        crtCtx.fillStyle = "#fda4af";
        crtCtx.fillText(
          `BOSS [${"=".repeat(bars)}${"-".repeat(14 - bars)}]`,
          (ASCII_COLS / 2) * cellW,
          cellH * 2.85
        );

        crtCtx.fillStyle = b.hitFlash > 0 ? "#ffffff" : "#fb7185";
        BOSS_ART.forEach((line, idx) => {
          crtCtx.fillText(line, (b.col + 0.5) * cellW, (b.row - 1 + idx + 0.5) * cellH);
        });
      }

      // 6. Render Entities, Enemy Shots, Bolts & Bursts
      for (let i = 0; i < ascii.entities.length; i++) {
        const ent = ascii.entities[i];
        let glyph = "(o_o)";
        let color = "#e2e8f0";
        if (ent.kind === "bot") {
          glyph = ent.hp > 1 ? "[#W#]" : "[!w!]";
          color = ent.hp > 1 ? "#fb7185" : "#fb923c";
        } else if (ent.kind === "gift") {
          glyph = "[+*+]";
          color = "#fde047";
        } else if (ent.kind === "coal") {
          glyph = "((@))";
          color = "#94a3b8";
        }
        crtCtx.fillStyle = color;
        crtCtx.fillText(glyph, (ent.col + 0.5) * cellW, (ent.row + 0.5) * cellH);
      }

      crtCtx.fillStyle = "#38bdf8";
      for (let i = 0; i < ascii.enemyShots.length; i++) {
        const es = ascii.enemyShots[i];
        crtCtx.fillText("v", (es.col + 0.5) * cellW, (es.row + 0.5) * cellH);
      }

      for (let i = 0; i < ascii.bolts.length; i++) {
        const b = ascii.bolts[i];
        crtCtx.fillStyle = b.od ? "#fde047" : theme.laser;
        crtCtx.fillText(b.od ? "!" : "|", (b.col + 0.5) * cellW, (b.row + 0.5) * cellH);
      }

      for (let i = ascii.bursts.length - 1; i >= 0; i--) {
        const br = ascii.bursts[i];
        br.life -= dt * 1.45;
        crtCtx.fillStyle = br.color;
        crtCtx.fillText(br.text, (br.col + 0.5) * cellW, (br.row + 0.5) * cellH);
        if (br.life <= 0) ascii.bursts.splice(i, 1);
      }

      // 7. Render Player ASCII Sleigh Fighter
      const blink = s.invuln > 0 && Math.floor(now / 70) % 2 === 0;
      if (!blink) {
        crtCtx.fillStyle = activeOd ? "#fde047" : theme.player;
        crtCtx.fillText(
          activeOd ? "<=^!^=>" : "_/^\\__",
          (ascii.shipCol + 0.5) * cellW,
          (ASCII_ROWS - 2.4) * cellH
        );
      }

      // 8. Center ASCII Status Ticker
      if (s.statusTimer > 0 && s.statusMsg) {
        crtCtx.fillStyle = "rgba(2, 6, 23, 0.78)";
        crtCtx.fillRect(40, crtCanvas.height * 0.44, crtCanvas.width - 80, 34);
        crtCtx.fillStyle = "#fde68a";
        crtCtx.font = `700 16px "JetBrains Mono", ui-monospace, monospace`;
        crtCtx.fillText(s.statusMsg, crtCanvas.width / 2, crtCanvas.height * 0.44 + 18);
      }

      // 9. Authentic CRT Scanlines & Subtle Vignette
      crtCtx.fillStyle = "rgba(0, 0, 0, 0.24)";
      for (let y = 0; y < crtCanvas.height; y += 4) {
        crtCtx.fillRect(0, y, crtCanvas.width, 1.5);
      }

      crtTex.needsUpdate = true;
    };

    // ==================== MAIN 60 FPS RENDER LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      drawAsciiCrt(now, dt);

      const s = stateRef.current;
      const activeTheme = PHOSPHOR_THEMES[s.themeIndex];
      crtGlow.color.setHex(s.overdriveTimer > 0 ? 0xfde047 : activeTheme.glowHex);

      // Gentle falling snow outside/around lounge
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.014;
        if (sArr[i * 3 + 1] < 0.2) sArr[i * 3 + 1] = 8.2;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Smooth Camera Transitions (Cabinet / Full CRT / Orbit)
      orbitYaw = THREE.MathUtils.lerp(orbitYaw, targetYaw, 0.12);
      if (s.cameraMode === "orbit") {
        const radius = 5.6;
        camera.position.lerp(
          new THREE.Vector3(Math.sin(orbitYaw) * radius, 2.65, Math.cos(orbitYaw) * radius),
          0.1
        );
        camera.lookAt(0, 2.0, -0.3);
      } else if (s.cameraMode === "crt") {
        camera.position.lerp(new THREE.Vector3(0, 2.43, 2.34), 0.14);
        camera.lookAt(0, 2.22, 0.62);
      } else {
        camera.position.lerp(new THREE.Vector3(0, 2.38, 3.85), 0.12);
        camera.lookAt(0, 2.15, 0.2);
      }

      ascii.hudFrame++;
      if (ascii.hudFrame % 6 === 0 && modelsReady) syncHud();

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      crtTex.dispose();
      carpetTex.dispose();
      marqueeTex.dispose();
      wallTex.dispose();
      snowGeo.dispose();
      roomSnow.material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      backWall.geometry.dispose();
      backWall.material.dispose();
      neonSign.geometry.dispose();
      neonSign.material.dispose();
      podiumRing.geometry.dispose();
      podiumRing.material.dispose();
      prizeCounter.geometry.dispose();
      prizeCounter.material.dispose();
      crtBezel.geometry.dispose();
      crtBezel.material.dispose();
      crtScreen.geometry.dispose();
      crtScreen.material.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars =
    hud.score >= 5500 ? 3 : hud.score >= 2800 ? 2 : hud.score >= 900 ? 1 : 1;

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
                  n <= hud.hearts ? "fill-rose-500 text-rose-400" : "text-slate-700"
                }`}
              />
            ))}
          </div>

          <span className="text-[#fde68a]">
            Wave {hud.stage}
            {isStory ? `/${storyGoalStage}` : ""} •{" "}
            {hud.bossActive ? "BOSS FIGHT" : `${hud.killsInStage}/${hud.stageTarget}`}
          </span>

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
            {hud.overdriveActive
              ? "TRIPLE BEAM!"
              : hud.overdrive >= 100
              ? "SHIFT: OVERDRIVE!"
              : `OVERDRIVE ${hud.overdrive}%`}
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
              level: hud.stage,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D Retro Arcade Cabinet Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className={`h-[540px] w-full select-none overflow-hidden rounded-[22px] sm:h-[600px] ${
            cameraMode === "orbit" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
          }`}
        />

        {/* Boss HP Overlay Bar */}
        {!modelsLoading && !hud.over && hud.bossActive && hud.bossMaxHp > 0 && (
          <div className="pointer-events-none absolute inset-x-4 top-3.5 flex justify-center">
            <div className="royal-panel w-full max-w-md rounded-2xl border-rose-400/80 px-4 py-2">
              <div className="mb-1 flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-rose-200">
                <span className="flex items-center gap-1.5">
                  <Skull className="h-4 w-4 text-rose-400" />
                  ASCII FROST TITAN
                </span>
                <span className="font-mono text-[#fde68a]">
                  {hud.bossHp} / {hud.bossMaxHp} HP
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#040d21]">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all"
                  style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Booting Retro ASCII Cabinet...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Loading arcade-cabinet.glb, Prize Shelf &amp; CRT Phosphor Terminal
            </p>
          </div>
        )}

        {/* Bottom Arcade Deck Controls */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onPointerDown={() => (inputRef.current.left = true)}
                onPointerUp={() => (inputRef.current.left = false)}
                onPointerLeave={() => (inputRef.current.left = false)}
                className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#fff9eb] active:scale-95"
                aria-label="Steer Left"
              >
                <ChevronLeft className="h-6 w-6 text-[#f4c66a]" />
              </button>
              <button
                onPointerDown={() => (inputRef.current.right = true)}
                onPointerUp={() => (inputRef.current.right = false)}
                onPointerLeave={() => (inputRef.current.right = false)}
                className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#fff9eb] active:scale-95"
                aria-label="Steer Right"
              >
                <ChevronRight className="h-6 w-6 text-[#f4c66a]" />
              </button>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                onClick={() => actionsRef.current.fireOnce()}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#061634] active:scale-95"
              >
                <Crosshair className="h-4 w-4" /> Fire
              </button>

              <button
                onClick={() => actionsRef.current.cycleTheme()}
                className="ice-glass flex items-center gap-1.5 rounded-2xl px-3.5 py-3 text-xs font-extrabold text-[#fff9eb]"
              >
                <Palette className="h-4 w-4 text-emerald-300" />
                {PHOSPHOR_THEMES[themeIdx].name} (P)
              </button>

              <button
                onClick={() => actionsRef.current.cycleCamera()}
                className="ice-glass flex items-center gap-1.5 rounded-2xl px-3.5 py-3 text-xs font-extrabold text-[#fff9eb]"
              >
                {cameraMode === "cabinet" ? (
                  <>
                    <Maximize2 className="h-4 w-4 text-cyan-300" /> Full CRT (C)
                  </>
                ) : cameraMode === "crt" ? (
                  <>
                    <Orbit className="h-4 w-4 text-[#f4c66a]" /> Orbit Room (C)
                  </>
                ) : (
                  <>
                    <Monitor className="h-4 w-4 text-emerald-300" /> Cabinet View (C)
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Victory / Game Over Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "ASCII Arcade Champion!" : "GAME OVER // INSERT COIN"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Reached Wave {hud.stage} • Final Score:{" "}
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
        Steer <span className="font-mono text-emerald-300">_/^\__</span> with{" "}
        <span className="text-[#fde68a]">A / D</span> or{" "}
        <span className="text-[#fde68a]">← / →</span> •{" "}
        <span className="text-cyan-300">SPACE / Left-Click</span> to fire •{" "}
        <span className="text-amber-300">SHIFT</span> Overdrive •{" "}
        <span className="text-sky-300">C</span> Camera •{" "}
        <span className="text-emerald-300">P</span> Phosphor Color
      </p>
    </div>
  );
}