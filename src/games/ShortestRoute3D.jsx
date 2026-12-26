import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Flame,
  RotateCcw,
  Shield,
  Undo2,
  Compass,
  Navigation,
  TreePine,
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

// ==================== WEB AUDIO FESTIVE SFX ====================
function playRouteSfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq, start, dur, wave = "sine", gainPeak = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(gainPeak * vol, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "launch") {
      tone(523.25, 0, 0.14, "triangle", 0.075);
      tone(783.99, 0.06, 0.2, "triangle", 0.075);
    } else if (type === "deliver") {
      tone(659.25, 0, 0.18, "sine", 0.09);
      tone(987.77, 0.07, 0.26, "sine", 0.09);
      tone(1318.5, 0.14, 0.35, "sine", 0.08);
    } else if (type === "shield") {
      tone(440, 0, 0.22, "triangle", 0.09);
      tone(880, 0.08, 0.32, "sine", 0.09);
    } else if (type === "levelClear") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, i * 0.075, 0.45, "triangle", 0.09)
      );
    } else if (type === "fail") {
      tone(220, 0, 0.2, "sawtooth", 0.075);
      tone(146.83, 0.15, 0.32, "sawtooth", 0.075);
    }
  } catch {
    // Ignore autoplay errors
  }
}

// ==================== PROCEDURAL PBR TEXTURES ====================
function createValleySnowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 48; i++) {
    const x = (i * 131) % 512;
    const y = (i * 97) % 512;
    const r = 34 + (i % 5) * 16;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? "rgba(255,255,255,0.88)" : "rgba(147,197,253,0.4)");
    g.addColorStop(1, "rgba(219,234,254,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 200; i++) {
    ctx.fillRect((i * 83) % 512, (i * 179) % 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuroraDomeTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#020817");
  grad.addColorStop(0.45, "#071a3c");
  grad.addColorStop(0.82, "#113769");
  grad.addColorStop(1, "#1e3a5f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Sweeping Northern Lights
  const aur = ctx.createLinearGradient(0, 60, 1024, 240);
  aur.addColorStop(0, "rgba(52, 211, 153, 0.1)");
  aur.addColorStop(0.28, "rgba(52, 211, 153, 0.36)");
  aur.addColorStop(0.58, "rgba(56, 189, 248, 0.38)");
  aur.addColorStop(0.84, "rgba(167, 139, 250, 0.28)");
  aur.addColorStop(1, "rgba(52, 211, 153, 0.1)");
  ctx.fillStyle = aur;
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.bezierCurveTo(260, 55, 620, 265, 1024, 130);
  ctx.lineTo(1024, 245);
  ctx.bezierCurveTo(640, 355, 290, 170, 0, 275);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 240; i++) {
    const x = (i * 199) % 1024;
    const y = (i * 89) % 340;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + (i % 5) * 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) * 0.65 + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== HANDCRAFTED + PROCEDURAL 3D LEVELS ====================
const STORY_LEVELS = [
  {
    name: "Frostvale Valley",
    fuelBudget: { Cozy: 54, Normal: 46, Hard: 41 },
    nodes: [
      { id: 0, name: "North Pole Hub", x: 0, y: 0.2, z: 12.5 },
      { id: 1, name: "Pinecrest", x: -11.5, y: 0.85, z: 4.5 },
      { id: 2, name: "Frostbridge", x: 11.5, y: 0.8, z: 4.5 },
      { id: 3, name: "Crystal Peak", x: -8.2, y: 1.45, z: -9.5 },
      { id: 4, name: "Starlight Summit", x: 8.5, y: 1.5, z: -9.5 },
    ],
    edges: [
      { a: 0, b: 1, cost: 8, stormy: false },
      { a: 0, b: 2, cost: 9, stormy: false },
      { a: 1, b: 2, cost: 16, stormy: true },
      { a: 1, b: 3, cost: 10, stormy: false },
      { a: 2, b: 4, cost: 9, stormy: false },
      { a: 3, b: 4, cost: 11, stormy: false },
      { a: 0, b: 3, cost: 18, stormy: true },
      { a: 2, b: 3, cost: 15, stormy: false },
    ],
  },
  {
    name: "Twin Glacier Pass",
    fuelBudget: { Cozy: 64, Normal: 56, Hard: 49 },
    nodes: [
      { id: 0, name: "Sleigh Hangar", x: 0, y: 0.2, z: 14 },
      { id: 1, name: "West Lodge", x: -13, y: 0.95, z: 6 },
      { id: 2, name: "River Hamlet", x: 0, y: 0.5, z: 1.5 },
      { id: 3, name: "East Pines", x: 13, y: 0.95, z: 6 },
      { id: 4, name: "Ice Spire", x: -10, y: 1.65, z: -10.5 },
      { id: 5, name: "Aurora Crown", x: 10, y: 1.65, z: -10.5 },
    ],
    edges: [
      { a: 0, b: 1, cost: 9, stormy: false },
      { a: 0, b: 2, cost: 7, stormy: false },
      { a: 0, b: 3, cost: 10, stormy: false },
      { a: 1, b: 2, cost: 8, stormy: false },
      { a: 2, b: 3, cost: 8, stormy: false },
      { a: 1, b: 4, cost: 10, stormy: false },
      { a: 2, b: 4, cost: 16, stormy: true },
      { a: 2, b: 5, cost: 16, stormy: true },
      { a: 3, b: 5, cost: 10, stormy: false },
      { a: 4, b: 5, cost: 11, stormy: false },
    ],
  },
  {
    name: "Blizzard Archipelago",
    fuelBudget: { Cozy: 76, Normal: 66, Hard: 59 },
    nodes: [
      { id: 0, name: "Polar Launch", x: 0, y: 0.2, z: 15 },
      { id: 1, name: "Cedar Ridge", x: -13.5, y: 0.95, z: 7.5 },
      { id: 2, name: "Lantern Hollow", x: 13.5, y: 0.95, z: 7.5 },
      { id: 3, name: "Frozen Lake", x: 0, y: 0.4, z: 2.5 },
      { id: 4, name: "Glacier Point", x: -14, y: 1.5, z: -6.5 },
      { id: 5, name: "Snowfall Abbey", x: 14, y: 1.5, z: -6.5 },
      { id: 6, name: "Summit Castle", x: 0, y: 2.1, z: -14 },
    ],
    edges: [
      { a: 0, b: 1, cost: 10, stormy: false },
      { a: 0, b: 3, cost: 8, stormy: false },
      { a: 0, b: 2, cost: 10, stormy: false },
      { a: 1, b: 3, cost: 9, stormy: false },
      { a: 2, b: 3, cost: 9, stormy: false },
      { a: 1, b: 4, cost: 9, stormy: false },
      { a: 2, b: 5, cost: 9, stormy: false },
      { a: 3, b: 4, cost: 16, stormy: true },
      { a: 3, b: 5, cost: 16, stormy: true },
      { a: 4, b: 6, cost: 10, stormy: false },
      { a: 5, b: 6, cost: 10, stormy: false },
      { a: 3, b: 6, cost: 20, stormy: true },
      { a: 4, b: 5, cost: 22, stormy: true },
    ],
  },
];

function buildProceduralLevel(levelNum) {
  const count = Math.min(7, 5 + (levelNum % 3));
  const names = [
    "Polar Launch",
    "Tinsel Ridge",
    "Mistletoe Bay",
    "Icicle Glen",
    "Holly Spire",
    "Starfall Keep",
    "Aurora Peak",
  ];
  const nodes = [{ id: 0, name: names[0], x: 0, y: 0.2, z: 14 }];
  for (let i = 1; i < count; i++) {
    const angle = Math.PI + ((i - 0.5) / (count - 1)) * Math.PI;
    const rad = 11.5 + (i % 2) * 3.5;
    nodes.push({
      id: i,
      name: names[i % names.length],
      x: Math.cos(angle) * rad,
      y: 0.65 + (i % 3) * 0.5,
      z: Math.sin(angle) * rad + 2,
    });
  }

  const edges = [];
  let optimalFuel = 0;
  for (let i = 0; i < count - 1; i++) {
    const cost = 8 + ((i * 3 + levelNum) % 4);
    optimalFuel += cost;
    edges.push({ a: i, b: i + 1, cost, stormy: false });
  }
  for (let i = 0; i < count - 2; i++) {
    const stormy = (i + levelNum) % 2 === 0;
    edges.push({ a: i, b: i + 2, cost: stormy ? 16 : 12, stormy });
  }
  edges.push({ a: 0, b: count - 1, cost: 18, stormy: true });

  return {
    name: `Arctic Sector ${levelNum}`,
    fuelBudget: {
      Cozy: optimalFuel + 16,
      Normal: optimalFuel + 10,
      Hard: optimalFuel + 4,
    },
    nodes,
    edges,
  };
}

function getLevelData(levelNum) {
  if (levelNum <= STORY_LEVELS.length) return STORY_LEVELS[levelNum - 1];
  return buildProceduralLevel(levelNum);
}

// ==================== 3D SPRITE & PROP HELPERS ====================
function createCostBadgeSprite(cost, stormy, shielded = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 144;
  canvas.height = 68;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 144, 68);
  ctx.fillStyle = stormy
    ? shielded
      ? "rgba(8, 47, 73, 0.96)"
      : "rgba(127, 29, 29, 0.96)"
    : "rgba(6, 22, 52, 0.95)";
  ctx.strokeStyle = stormy ? (shielded ? "#38bdf8" : "#fca5a5") : "#f4c66a";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.roundRect(10, 10, 124, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stormy && !shielded ? "#fecaca" : "#fff9eb";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(stormy ? `🌪 ${cost}` : `⚡ ${cost}`, 72, 35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.9, 1.38, 1);
  return sprite;
}

function createVillageNameSprite(name, visited) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = visited ? "rgba(6, 78, 59, 0.9)" : "rgba(6, 22, 52, 0.88)";
  ctx.strokeStyle = visited ? "#34d399" : "#f4c66a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 40, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = visited ? "#ecfdf5" : "#fff9eb";
  ctx.font = "800 20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(visited ? `✓ ${name}` : name, 128, 29);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(4.5, 1.0, 1);
  return sprite;
}

function buildBlizzardTornado(pos, sharedFunnelMat) {
  const group = new THREE.Group();
  group.position.copy(pos);

  for (let i = 0; i < 4; i++) {
    const rTop = 0.5 + i * 0.44;
    const rBot = 0.22 + i * 0.34;
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.95, 14, 1, true),
      sharedFunnelMat
    );
    ring.position.y = 0.5 + i * 0.92;
    group.add(ring);
  }
  return group;
}

// ==================== MAIN COMPONENT ====================
export default function ShortestRoute3D({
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
  const storyMaxLevel = STORY_LEVELS.length;

  const initialLevel = mode === "continue" && savedRun ? savedRun.level : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;

  const engineRef = useRef({
    levelNum: initialLevel,
    score: initialScore,
    currentNode: 0,
    visited: new Set([0]),
    fuelLeft: 50,
    maxFuel: 50,
    shieldReady: true,
    shieldArmed: false,
    history: [],
    flying: null,
    status: "playing", // playing | levelClear | outOfFuel | victory
    hoveredNode: null,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [hud, setHud] = useState({
    levelNum: initialLevel,
    levelName: getLevelData(initialLevel).name,
    score: initialScore,
    visitedCount: 1,
    totalNodes: getLevelData(initialLevel).nodes.length,
    fuelLeft: 46,
    maxFuel: 46,
    shieldReady: true,
    shieldArmed: false,
    canUndo: false,
    hoverHint: "",
    status: "playing",
  });

  const actionsRef = useRef({
    toggleShield: () => {},
    undo: () => {},
    retryLevel: () => {},
    nextLevel: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    const diffKey = settings?.difficulty || "Normal";

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041026);
    scene.fog = new THREE.FogExp2(0x061938, 0.0088);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 240);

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

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // 2. FIXED LIGHT RIG (ZERO PER-VILLAGE POINT LIGHT BLOAT!)
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.85));

    const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.4);
    moonLight.position.set(24, 40, 20);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.left = -28;
    moonLight.shadow.camera.right = 28;
    moonLight.shadow.camera.top = 28;
    moonLight.shadow.camera.bottom = -28;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    const warmValleyFill = new THREE.DirectionalLight(0xfde68a, 0.45);
    warmValleyFill.position.set(-18, 16, -18);
    scene.add(warmValleyFill);

    // 3. TEXTURED SNOW-GLOBE ISLAND, FROZEN RIVER & AURORA DOME
    const snowTex = createValleySnowTexture();
    const skyTex = createAuroraDomeTexture();

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(110, 32, 20),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    scene.add(skyDome);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(24.5, 20.5, 3.4, 44),
      new THREE.MeshStandardMaterial({
        map: snowTex,
        roughness: 0.78,
        metalness: 0.05,
      })
    );
    island.position.y = -1.72;
    island.receiveShadow = true;
    scene.add(island);

    // Subtle frosted stone rim beneath the snowy island
    const cliffRim = new THREE.Mesh(
      new THREE.CylinderGeometry(24.2, 18.5, 2.2, 40),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 })
    );
    cliffRim.position.y = -3.8;
    scene.add(cliffRim);

    // Shimmering Frozen Ice River winding across the valley
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 5.2),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.72,
      })
    );
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = 0.22;
    river.position.set(0, 0.04, 5.5);
    scene.add(river);

    // Distant Alpine Peaks Ring
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.55 });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = 25.5 + (i % 3) * 3.2;
      const h = 7.2 + (i % 4) * 2.6;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(4.8, h, 6), peakMat);
      mtn.position.set(Math.cos(ang) * dist, h / 2 - 1.6, Math.sin(ang) * dist);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.15, h * 0.44, 6), snowCapMat);
      cap.position.y = h * 0.29;
      mtn.add(cap);
      scene.add(mtn);
    }

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(36, 32, -58);
    scene.add(moon);

    // Falling Snow Particles
    const snowCount = 280;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 58;
      snowPos[i * 3 + 1] = Math.random() * 26 + 1;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 58;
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

    // 4. SHARED GEOMETRIES & MATERIALS (ANTI-LAG POOLING)
    const sharedGeo = {
      hill: new THREE.CylinderGeometry(2.6, 3.35, 1.15, 20),
      ring: new THREE.RingGeometry(2.55, 3.05, 32),
      hitSphere: new THREE.SphereGeometry(3.2, 12, 12),
      starBeacon: new THREE.OctahedronGeometry(0.42, 0),
      particle: new THREE.BoxGeometry(0.22, 0.22, 0.22),
    };

    const sharedMat = {
      hill: new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.72 }),
      hitInvisible: new THREE.MeshBasicMaterial({ visible: false }),
      tornado: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.52,
        roughness: 0.2,
        side: THREE.DoubleSide,
      }),
      particleGold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      particleEmerald: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    };

    // 5. DYNAMIC LEVEL GROUP + HERO 3D SLEIGH & REINDEER RIG
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);

    const sleighRig = new THREE.Group();
    const sleighGlowLight = new THREE.PointLight(0xfde047, 16, 16);
    sleighGlowLight.position.set(0, 1.4, 0);
    sleighRig.add(sleighGlowLight);
    scene.add(sleighRig);

    const templates = {
      house: null,
      tree: null,
      lamp: null,
      snowman: null,
    };
    let modelsReady = false;

    const particles = [];
    const spawnBurst = (pos, mat, count = 16) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sharedGeo.particle, mat);
        m.position.copy(pos);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.34,
            Math.random() * 0.28 + 0.08,
            (Math.random() - 0.5) * 0.34
          ),
          life: 1,
        });
      }
    };

    // LEVEL RUNTIME CONTAINERS
    let activeLevel = getLevelData(engineRef.current.levelNum);
    let nodeMeshes = [];
    let edgeVisuals = [];
    let tornadoes = [];
    let hitSpheres = [];

    const getEdgeBetween = (idA, idB) =>
      activeLevel.edges.find(
        (e) => (e.a === idA && e.b === idB) || (e.a === idB && e.b === idA)
      );

    const effectiveCost = (edge, shieldArmed) =>
      edge.stormy && shieldArmed ? Math.ceil(edge.cost / 2) : edge.cost;

    const syncHud = (hoverHint = "") => {
      const st = engineRef.current;
      setHud({
        levelNum: st.levelNum,
        levelName: activeLevel.name,
        score: st.score,
        visitedCount: st.visited.size,
        totalNodes: activeLevel.nodes.length,
        fuelLeft: st.fuelLeft,
        maxFuel: st.maxFuel,
        shieldReady: st.shieldReady,
        shieldArmed: st.shieldArmed,
        canUndo: st.history.length > 0 && !st.flying && st.status === "playing",
        hoverHint,
        status: st.status,
      });
    };

    const disposeSprite = (sprite) => {
      if (!sprite) return;
      if (sprite.material?.map) sprite.material.map.dispose();
      if (sprite.material) sprite.material.dispose();
    };

    const clearLevelGroup = () => {
      nodeMeshes.forEach((nm) => {
        nm.ringMat.dispose();
        nm.beaconMat.dispose();
        disposeSprite(nm.nameSprite);
      });
      edgeVisuals.forEach((ev) => {
        ev.tubeGeo.dispose();
        ev.tubeMat.dispose();
        disposeSprite(ev.badge);
      });
      levelGroup.clear();
    };

    const buildVillageNodeMesh = (node, isStart) => {
      const group = new THREE.Group();
      group.position.set(node.x, node.y, node.z);

      // Sculpted Snowy Hill Pedestal
      const hill = new THREE.Mesh(sharedGeo.hill, sharedMat.hill);
      hill.position.y = -0.55;
      hill.receiveShadow = true;
      group.add(hill);

      // Real Gingerbread House .glb Model (fallback cabin if missing)
      if (templates.house) {
        const house = templates.house.clone(true);
        // Face generally toward valley center
        house.rotation.y = Math.atan2(-node.x, -node.z + 4);
        group.add(house);
      } else {
        const cabin = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 1.4, 1.7),
          new THREE.MeshStandardMaterial({ color: isStart ? 0x991b1b : 0x7c2d12 })
        );
        cabin.position.y = 0.7;
        group.add(cabin);
      }

      // Flanking Pine Tree & Glowing Lamp Post from .glb templates
      if (templates.tree) {
        const pine = templates.tree.clone(true);
        pine.position.set(-1.65, 0, 0.75);
        group.add(pine);
      }
      if (templates.lamp) {
        const lamp = templates.lamp.clone(true);
        lamp.position.set(1.55, 0, 0.85);
        group.add(lamp);
      }
      if (isStart && templates.snowman) {
        const sm = templates.snowman.clone(true);
        sm.position.set(1.45, 0, -0.95);
        group.add(sm);
      }

      // Floating Glowing Delivery Star Beacon above the chimney
      const beaconMat = new THREE.MeshStandardMaterial({
        color: isStart ? 0x34d399 : 0x38bdf8,
        emissive: isStart ? 0x10b981 : 0x0284c7,
        emissiveIntensity: isStart ? 1.8 : 0.85,
        roughness: 0.2,
      });
      const beacon = new THREE.Mesh(sharedGeo.starBeacon, beaconMat);
      beacon.position.y = 3.55;
      group.add(beacon);

      // Ground Selection Ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: isStart ? 0x34d399 : 0x38bdf8,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(sharedGeo.ring, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);

      // Village Name Plate Sprite
      const nameSprite = createVillageNameSprite(node.name, isStart);
      nameSprite.position.set(0, 4.45, 0);
      group.add(nameSprite);

      // Generous Invisible Click Hitbox
      const hitSphere = new THREE.Mesh(sharedGeo.hitSphere, sharedMat.hitInvisible);
      hitSphere.position.y = 1.4;
      hitSphere.userData = { nodeId: node.id };
      group.add(hitSphere);

      return {
        group,
        hitSphere,
        ring,
        ringMat,
        beacon,
        beaconMat,
        nameSprite,
        lastVisited: isStart,
      };
    };

    const refreshVisualHighlights = () => {
      const st = engineRef.current;

      nodeMeshes.forEach((nm, idx) => {
        const visited = st.visited.has(idx);
        const isCurrent = idx === st.currentNode;
        const edge = getEdgeBetween(st.currentNode, idx);
        const canReach = !!edge && !isCurrent && st.status === "playing";
        const isHover = idx === st.hoveredNode && canReach;

        if (isCurrent) {
          nm.ringMat.color.setHex(0xfde047);
          nm.ringMat.opacity = 1;
        } else if (isHover) {
          nm.ringMat.color.setHex(0xffffff);
          nm.ringMat.opacity = 1;
        } else if (visited) {
          nm.ringMat.color.setHex(0x34d399);
          nm.ringMat.opacity = 0.88;
        } else if (canReach) {
          nm.ringMat.color.setHex(0xf4c66a);
          nm.ringMat.opacity = 0.92;
        } else {
          nm.ringMat.color.setHex(0x38bdf8);
          nm.ringMat.opacity = 0.35;
        }

        nm.beaconMat.color.setHex(visited ? 0xfde047 : canReach ? 0xf4c66a : 0x38bdf8);
        nm.beaconMat.emissive.setHex(visited ? 0xf59e0b : canReach ? 0xd97706 : 0x0284c7);
        nm.beaconMat.emissiveIntensity = visited ? 2.1 : canReach ? 1.2 : 0.45;

        if (nm.lastVisited !== visited) {
          nm.lastVisited = visited;
          nm.group.remove(nm.nameSprite);
          disposeSprite(nm.nameSprite);
          nm.nameSprite = createVillageNameSprite(activeLevel.nodes[idx].name, visited);
          nm.nameSprite.position.set(0, 4.45, 0);
          nm.group.add(nm.nameSprite);
        }
      });

      edgeVisuals.forEach((ev) => {
        const isConnected =
          ev.edge.a === st.currentNode || ev.edge.b === st.currentNode;
        const otherId = ev.edge.a === st.currentNode ? ev.edge.b : ev.edge.a;
        const isHoveredEdge = isConnected && otherId === st.hoveredNode;
        const alreadyTraveled =
          st.visited.has(ev.edge.a) && st.visited.has(ev.edge.b);

        if (isHoveredEdge) {
          ev.tubeMat.color.setHex(0xfff3d1);
          ev.tubeMat.emissive.setHex(0xfde047);
          ev.tubeMat.emissiveIntensity = 1.6;
          ev.tubeMat.opacity = 1;
        } else if (isConnected && st.status === "playing") {
          ev.tubeMat.color.setHex(
            ev.edge.stormy ? (st.shieldArmed ? 0x38bdf8 : 0xf43f5e) : 0xf4c66a
          );
          ev.tubeMat.emissive.setHex(
            ev.edge.stormy ? (st.shieldArmed ? 0x0284c7 : 0xbe123c) : 0xd97706
          );
          ev.tubeMat.emissiveIntensity = 0.95;
          ev.tubeMat.opacity = 0.95;
        } else if (alreadyTraveled) {
          ev.tubeMat.color.setHex(0x34d399);
          ev.tubeMat.emissive.setHex(0x059669);
          ev.tubeMat.emissiveIntensity = 0.6;
          ev.tubeMat.opacity = 0.72;
        } else {
          ev.tubeMat.color.setHex(ev.edge.stormy ? 0x38bdf8 : 0x64748b);
          ev.tubeMat.emissive.setHex(0x0f172a);
          ev.tubeMat.emissiveIntensity = 0.2;
          ev.tubeMat.opacity = 0.35;
        }

        if (ev.edge.stormy && ev.lastShielded !== st.shieldArmed) {
          ev.lastShielded = st.shieldArmed;
          levelGroup.remove(ev.badge);
          disposeSprite(ev.badge);
          const nextCost = effectiveCost(ev.edge, st.shieldArmed);
          ev.badge = createCostBadgeSprite(nextCost, true, st.shieldArmed);
          ev.badge.position.copy(ev.midPos);
          levelGroup.add(ev.badge);
        }
      });
    };

    const loadLevel = (lvlNum) => {
      clearLevelGroup();
      activeLevel = getLevelData(lvlNum);
      nodeMeshes = [];
      edgeVisuals = [];
      tornadoes = [];
      hitSpheres = [];

      const budget = activeLevel.fuelBudget[diffKey] || activeLevel.fuelBudget.Normal;
      const st = engineRef.current;
      st.levelNum = lvlNum;
      st.currentNode = 0;
      st.visited = new Set([0]);
      st.fuelLeft = budget;
      st.maxFuel = budget;
      st.shieldReady = true;
      st.shieldArmed = false;
      st.history = [];
      st.flying = null;
      st.status = "playing";
      st.hoveredNode = null;

      activeLevel.nodes.forEach((node, idx) => {
        const nm = buildVillageNodeMesh(node, idx === 0);
        levelGroup.add(nm.group);
        nodeMeshes.push(nm);
        hitSpheres.push(nm.hitSphere);
      });

      activeLevel.edges.forEach((edge) => {
        const nA = activeLevel.nodes[edge.a];
        const nB = activeLevel.nodes[edge.b];
        const pA = new THREE.Vector3(nA.x, nA.y + 1.9, nA.z);
        const pB = new THREE.Vector3(nB.x, nB.y + 1.9, nB.z);
        const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
        mid.y += edge.stormy ? 4.2 : 3.2;

        const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
        const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.14, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0xf4c66a,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.85,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        levelGroup.add(tube);

        const badgePos = curve.getPoint(0.5).add(new THREE.Vector3(0, 1.0, 0));
        const badge = createCostBadgeSprite(edge.cost, edge.stormy, false);
        badge.position.copy(badgePos);
        levelGroup.add(badge);

        if (edge.stormy) {
          const groundMid = new THREE.Vector3(
            (nA.x + nB.x) / 2,
            0.1,
            (nA.z + nB.z) / 2
          );
          const tornado = buildBlizzardTornado(groundMid, sharedMat.tornado);
          levelGroup.add(tornado);
          tornadoes.push(tornado);
        }

        edgeVisuals.push({
          edge,
          curve,
          tubeGeo,
          tubeMat,
          badge,
          midPos: badgePos,
          lastShielded: false,
        });
      });

      const startNode = activeLevel.nodes[0];
      sleighRig.position.set(startNode.x, startNode.y + 3.8, startNode.z);
      sleighRig.rotation.set(0, Math.PI, 0);

      refreshVisualHighlights();
      syncHud("Click any glowing golden village to launch Santa's sleigh!");
    };

    // Load all real .glb valley models concurrently
    Promise.all([
      loadGameModel("/models/santa-sleigh.glb", 1.55, 0),
      loadGameModel("/models/reindeer.glb", 1.45, 0),
      loadGameModel("/models/gingerbread-house.glb", 2.85, 0),
      loadGameModel("/models/xmas-tree.glb", 2.25, 0),
      loadGameModel("/models/lamp-post.glb", 2.15, 0),
      loadGameModel("/models/snowman.glb", 1.65, 0),
    ]).then(([sleighModel, reindeerModel, houseModel, treeModel, lampModel, snowmanModel]) => {
      if (!isMounted) return;

      // Assemble Sleigh + Reindeer Flight Rig (+Z is forward for Three.js lookAt!)
      if (sleighModel) {
        sleighModel.position.set(0, 0, -0.75);
        sleighRig.add(sleighModel);
      } else {
        const fallbackBody = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 1.9),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4 })
        );
        fallbackBody.position.set(0, 0.3, -0.5);
        sleighRig.add(fallbackBody);
      }

      if (reindeerModel) {
        reindeerModel.position.set(0, 0.1, 1.55);
        sleighRig.add(reindeerModel);

        // Golden harness reins linking reindeer & sleigh
        const reinMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
        const reinGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6);
        [-0.25, 0.25].forEach((rx) => {
          const rein = new THREE.Mesh(reinGeo, reinMat);
          rein.rotation.x = Math.PI / 2;
          rein.position.set(rx, 0.65, 0.45);
          sleighRig.add(rein);
        });
      }

      templates.house = houseModel;
      templates.tree = treeModel;
      templates.lamp = lampModel;
      templates.snowman = snowmanModel;

      // Decorative outer winter pine forest along the island rim
      if (treeModel) {
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + 0.18;
          const rad = 20.5 + (i % 2) * 1.8;
          const rimTree = treeModel.clone(true);
          rimTree.scale.multiplyScalar(1.25 + (i % 3) * 0.22);
          rimTree.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
          scene.add(rimTree);
        }
      }

      modelsReady = true;
      setModelsLoading(false);
      loadLevel(engineRef.current.levelNum);
    });

    // ==================== GAME LOGIC ====================
    const checkAfterArrival = () => {
      const st = engineRef.current;
      if (st.visited.size >= activeLevel.nodes.length) {
        const fuelBonus = st.fuelLeft * 45;
        const shieldBonus = st.shieldReady ? 200 : 0;
        st.score += 750 + fuelBonus + shieldBonus;
        playRouteSfx("levelClear", settings);

        const pos = sleighRig.position.clone();
        spawnBurst(pos, sharedMat.particleGold, 30);
        spawnBurst(pos, sharedMat.particleEmerald, 20);

        st.status = isStory && st.levelNum >= storyMaxLevel ? "victory" : "levelClear";
        refreshVisualHighlights();
        syncHud();
        return;
      }

      const adjEdges = activeLevel.edges.filter(
        (e) => e.a === st.currentNode || e.b === st.currentNode
      );
      const minNeeded = Math.min(
        ...adjEdges.map((e) =>
          e.stormy && st.shieldReady ? Math.ceil(e.cost / 2) : e.cost
        )
      );
      if (st.fuelLeft < minNeeded) {
        st.status = "outOfFuel";
        playRouteSfx("fail", settings);
      }
      refreshVisualHighlights();
      syncHud();
    };

    const tryFlyToNode = (targetId) => {
      const st = engineRef.current;
      if (!modelsReady || st.status !== "playing" || st.flying || targetId === st.currentNode)
        return;

      const edge = getEdgeBetween(st.currentNode, targetId);
      if (!edge) return;

      const usedShield = edge.stormy && st.shieldArmed && st.shieldReady;
      const cost = effectiveCost(edge, usedShield);
      if (cost > st.fuelLeft) {
        playRouteSfx("fail", settings);
        syncHud(`Not enough fuel! Need ${cost} ⚡ (You have ${st.fuelLeft} ⚡)`);
        return;
      }

      st.history.push({
        node: st.currentNode,
        visited: new Set(st.visited),
        fuelLeft: st.fuelLeft,
        shieldReady: st.shieldReady,
        score: st.score,
      });

      st.fuelLeft -= cost;
      if (usedShield) {
        st.shieldReady = false;
        st.shieldArmed = false;
        playRouteSfx("shield", settings);
      } else {
        playRouteSfx("launch", settings);
      }

      const nA = activeLevel.nodes[st.currentNode];
      const nB = activeLevel.nodes[targetId];
      const pA = new THREE.Vector3(nA.x, nA.y + 3.8, nA.z);
      const pB = new THREE.Vector3(nB.x, nB.y + 3.8, nB.z);
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      mid.y += edge.stormy ? 5.6 : 4.5;

      st.flying = {
        curve: new THREE.QuadraticBezierCurve3(pA, mid, pB),
        t: 0,
        targetId,
        usedShield,
      };
      syncHud(`Flying to ${nB.name}...`);
    };

    actionsRef.current = {
      toggleShield: () => {
        const st = engineRef.current;
        if (!modelsReady || !st.shieldReady || st.flying || st.status !== "playing") return;
        st.shieldArmed = !st.shieldArmed;
        playRouteSfx("shield", settings);
        refreshVisualHighlights();
        syncHud(
          st.shieldArmed
            ? "Aurora Shield ARMED — Next blizzard lane costs 50% fuel!"
            : "Aurora Shield stowed."
        );
      },
      undo: () => {
        const st = engineRef.current;
        if (!modelsReady || st.history.length === 0 || st.flying) return;
        const prev = st.history.pop();
        st.currentNode = prev.node;
        st.visited = prev.visited;
        st.fuelLeft = prev.fuelLeft;
        st.shieldReady = prev.shieldReady;
        st.shieldArmed = false;
        st.score = Math.max(0, prev.score - 25);
        st.status = "playing";
        const n = activeLevel.nodes[st.currentNode];
        sleighRig.position.set(n.x, n.y + 3.8, n.z);
        refreshVisualHighlights();
        syncHud("Rewound last hop.");
      },
      retryLevel: () => modelsReady && loadLevel(engineRef.current.levelNum),
      nextLevel: () => modelsReady && loadLevel(engineRef.current.levelNum + 1),
    };

    // ==================== CAMERA ORBIT, ZOOM & RAYCAST ====================
    let orbitYaw = 0;
    let targetYaw = 0;
    let orbitPitch = 0.7;
    let camRadius = 36;
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let dragMoved = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const pickNode = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitSpheres, false);
      return hits.length > 0 ? hits[0].object.userData.nodeId : null;
    };

    const onPointerDown = (e) => {
      isDragging = true;
      dragStart = { x: e.clientX, y: e.clientY };
      dragMoved = 0;
    };

    const onPointerMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        dragMoved += Math.hypot(dx, dy);
        dragStart = { x: e.clientX, y: e.clientY };
        targetYaw -= dx * 0.0075;
        orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.004, 0.42, 1.12);
        return;
      }

      if (!modelsReady) return;
      const hovered = pickNode(e.clientX, e.clientY);
      const st = engineRef.current;
      if (hovered !== st.hoveredNode) {
        st.hoveredNode = hovered;
        refreshVisualHighlights();

        if (hovered !== null && hovered !== st.currentNode) {
          const edge = getEdgeBetween(st.currentNode, hovered);
          const targetName = activeLevel.nodes[hovered].name;
          if (edge) {
            const c = effectiveCost(edge, st.shieldArmed);
            syncHud(
              edge.stormy
                ? `${targetName} • Blizzard Route (${c} ⚡${
                    st.shieldArmed ? " — Shielded!" : " — Use Shield to halve!"
                  })`
                : `${targetName} • Clear Flight (${c} ⚡ Fuel)`
            );
          } else {
            syncHud(`${targetName} • Not directly connected from here`);
          }
        } else {
          syncHud("");
        }
      }
    };

    const onPointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (dragMoved < 8 && modelsReady) {
        const clickedId = pickNode(e.clientX, e.clientY);
        if (clickedId !== null) tryFlyToNode(clickedId);
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      camRadius = THREE.MathUtils.clamp(camRadius + e.deltaY * 0.015, 24, 46);
    };

    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") targetYaw -= 0.28;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") targetYaw += 0.28;
      if (e.code === "Space") {
        e.preventDefault();
        actionsRef.current.toggleShield();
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
    dom.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    // ==================== MAIN 60 FPS 3D LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const st = engineRef.current;

      orbitYaw = THREE.MathUtils.lerp(orbitYaw, targetYaw, 0.1);
      camera.position.set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * camRadius,
        Math.sin(orbitPitch) * camRadius + 3.2,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * camRadius
      );
      camera.lookAt(0, 1.4, 0.5);

      // Spin tornadoes
      tornadoes.forEach((t, i) => {
        t.rotation.y += 0.11;
        t.position.y = 0.1 + Math.sin(now * 0.004 + i) * 0.18;
      });

      // Pulse village rings & rotate floating star beacons
      nodeMeshes.forEach((nm, idx) => {
        const pulse = idx === st.currentNode ? 1 + Math.sin(now * 0.007) * 0.09 : 1;
        nm.ring.scale.setScalar(pulse);
        nm.beacon.rotation.y += 0.03;
        nm.beacon.position.y = 3.55 + Math.sin(now * 0.004 + idx) * 0.16;
      });

      // Animate Sleigh + Reindeer Flight Along Parabolic Arc
      if (modelsReady) {
        if (st.flying) {
          st.flying.t = Math.min(1, st.flying.t + dt * 1.4);
          const pos = st.flying.curve.getPoint(st.flying.t);
          const nextPos = st.flying.curve.getPoint(Math.min(1, st.flying.t + 0.04));
          sleighRig.position.copy(pos);
          sleighRig.lookAt(nextPos);

          if (Math.random() < 0.72) {
            spawnBurst(
              pos,
              st.flying.usedShield ? sharedMat.particleCyan : sharedMat.particleGold,
              1
            );
          }

          if (st.flying.t >= 1) {
            const destId = st.flying.targetId;
            const isNewVillage = !st.visited.has(destId);
            st.currentNode = destId;
            st.visited.add(destId);
            st.flying = null;

            if (isNewVillage) {
              st.score += 250;
              playRouteSfx("deliver", settings);
              spawnBurst(sleighRig.position.clone(), sharedMat.particleGold, 22);
            }
            checkAfterArrival();
          }
        } else {
          const cur = activeLevel.nodes[st.currentNode];
          if (cur) {
            sleighRig.position.y = cur.y + 3.8 + Math.sin(now * 0.0042) * 0.25;
            sleighRig.rotation.y += 0.011;
          }
        }
      }

      // Falling Snow
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.065;
        if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 26;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Stardust Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vel.y -= 0.009;
        p.mesh.position.add(p.vel);
        p.life -= 0.032;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      clearLevelGroup();
      Object.values(sharedGeo).forEach((g) => g.dispose());
      Object.values(sharedMat).forEach((m) => m.dispose());
      snowTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const fuelPct = Math.max(0, Math.round((hud.fuelLeft / Math.max(1, hud.maxFuel)) * 100));
  const earnedStars =
    hud.score >= 4800 ? 3 : hud.score >= 2400 ? 2 : hud.score >= 900 ? 1 : 1;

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
          <span className="flex items-center gap-1.5 text-[#fde68a]">
            <Compass className="h-4 w-4" />
            Lv {hud.levelNum}
            {isStory ? `/${storyMaxLevel}` : ""} • {hud.levelName}
          </span>

          <span className="flex items-center gap-1 text-emerald-300">
            <TreePine className="h-4 w-4" />
            {hud.visitedCount}/{hud.totalNodes} Villages
          </span>

          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#f4c66a]" />
            <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#040d21]">
              <div
                className={`h-full transition-all ${
                  fuelPct > 45
                    ? "bg-gradient-to-r from-[#f4c66a] to-[#fde68a]"
                    : fuelPct > 20
                    ? "bg-amber-400"
                    : "bg-rose-500"
                }`}
                style={{ width: `${fuelPct}%` }}
              />
            </div>
            <span className="font-mono text-[#fff9eb]">{hud.fuelLeft}⚡</span>
          </div>

          <span className="font-retro text-sm font-bold text-[#fff9eb]">
            {hud.score.toLocaleString()} PTS
          </span>
        </div>

        <button
          onClick={() =>
            onSaveCheckpoint(game.id, {
              mode: isStory ? "Story" : "Arcade",
              level: hud.levelNum,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D WebGL Diorama Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full cursor-grab overflow-hidden rounded-[22px] active:cursor-grabbing sm:h-[600px]"
        />

        {/* Smooth 3D Model Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Charting 3D Winter Valley...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Harnessing Reindeer, Sleigh &amp; Gingerbread Villages
            </p>
          </div>
        )}

        {/* Bottom Floating Tactical Action Bar */}
        {!modelsLoading && hud.status === "playing" && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <div className="royal-panel pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-sky-100">
              <SnowmanBadgeIcon className="h-4 w-4 text-sky-200" />
              <span>
                {hud.hoverHint ||
                  "Click a glowing village to fly • Drag to orbit • Scroll to zoom"}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                disabled={!hud.shieldReady}
                onClick={() => actionsRef.current.toggleShield()}
                className={`flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  hud.shieldArmed
                    ? "border-cyan-200 bg-cyan-400 text-[#041026] shadow-[0_0_20px_rgba(34,211,238,0.75)]"
                    : "border-[#f4c66a]/80 bg-[#061634]/95 text-[#fde68a] hover:border-[#fde68a]"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                {hud.shieldArmed
                  ? "Shield ARMED"
                  : hud.shieldReady
                  ? "Aurora Shield (50% Storm)"
                  : "Shield Used"}
              </button>

              <button
                disabled={!hud.canUndo}
                onClick={() => actionsRef.current.undo()}
                className="ice-glass flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-[#fff9eb] disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5 text-[#f4c66a]" /> Undo
              </button>

              <button
                onClick={() => actionsRef.current.retryLevel()}
                className="ice-glass flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-[#fff9eb]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#f4c66a]" /> Reset
              </button>
            </div>
          </div>
        )}

        {/* Level Clear Overlay */}
        {hud.status === "levelClear" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/82 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent">
              {hud.levelName} Lit Up!
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Fuel Saved Bonus: +{hud.fuelLeft * 45} PTS • Total:{" "}
              <span className="font-retro text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>
            </p>
            <button
              onClick={() => actionsRef.current.nextLevel()}
              className="mt-6 rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-8 py-3 text-xs font-black uppercase tracking-[0.2em] text-[#061634] shadow-2xl transition hover:scale-105"
            >
              Fly to Sector {hud.levelNum + 1}
            </button>
          </div>
        )}

        {/* Out of Fuel Overlay */}
        {hud.status === "outOfFuel" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/85 p-6 text-center backdrop-blur-md">
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent">
              Stardust Fuel Empty!
            </h2>
            <p className="mt-2 max-w-md text-sm font-medium text-sky-100">
              You visited {hud.visitedCount} of {hud.totalNodes} villages. Try a
              shorter loop or save your Aurora Shield for a storm corridor!
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => actionsRef.current.undo()}
                className="ice-glass rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#fff9eb]"
              >
                Undo Last Hop
              </button>
              <button
                onClick={() => actionsRef.current.retryLevel()}
                className="rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-7 py-3 text-xs font-black uppercase tracking-wider text-[#061634]"
              >
                Retry Sector
              </button>
              {hud.score > 0 && (
                <button
                  onClick={() =>
                    onFinishRun(game, {
                      mode: isStory ? "Story" : "Arcade",
                      score: hud.score,
                      stars: earnedStars,
                    })
                  }
                  className="ice-glass rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#fde68a]"
                >
                  Bank Score &amp; Exit
                </button>
              )}
            </div>
          </div>
        )}

        {/* Story Victory Overlay */}
        {hud.status === "victory" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/85 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              Arctic Sky Mastered!
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              All 3 Winter Sectors Delivered • Final Score:{" "}
              <span className="font-retro text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>
            </p>
            <button
              onClick={() =>
                onFinishRun(game, {
                  mode: "Story",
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
        Click glowing Gingerbread Villages to chart Santa&apos;s shortest route • Drag sky (or{" "}
        <span className="text-[#fde68a]">← / →</span>) to orbit • Scroll to zoom •{" "}
        <span className="text-sky-300">SPACE</span> arms Aurora Shield!
      </p>
    </div>
  );
}