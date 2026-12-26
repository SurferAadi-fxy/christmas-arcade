import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowLeft,
  Save,
  Trophy,
  Gift,
  Flame,
  Zap,
  Compass,
  Loader2,
  Wind,
} from "lucide-react";
import { loadGameModel } from "../utils/modelLoader";

// ==================== CUSTOM SPIDER-WEB ICON ====================
function WebBadgeIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

// ==================== WEB AUDIO SPIDER-SWING SFX ====================
function playSwingSfx(type, settings) {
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
      gain.gain.linearRampToValueAtTime(peak * vol, now + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === "thwip") {
      tone(1450, 320, 0, 0.08, "sawtooth", 0.075);
      tone(680, 1280, 0.02, 0.09, "triangle", 0.08);
    } else if (type === "jump") {
      tone(240, 560, 0, 0.14, "sine", 0.075);
    } else if (type === "release") {
      tone(440, 820, 0, 0.14, "sine", 0.075);
    } else if (type === "zip") {
      tone(1500, 420, 0, 0.08, "sawtooth", 0.08);
      tone(320, 1320, 0.03, 0.24, "triangle", 0.09);
    } else if (type === "gift") {
      tone(659.25, 987.77, 0, 0.1, "sine", 0.085);
      tone(987.77, 1318.5, 0.05, 0.16, "triangle", 0.085);
    } else if (type === "victory") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, f, i * 0.075, 0.44, "triangle", 0.095)
      );
    }
  } catch {
    // Ignore autoplay errors
  }
}

// ==================== PROCEDURAL PBR TEXTURES ====================
function createCityGridGroundTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Dark winter asphalt base
  ctx.fillStyle = "#111b2e";
  ctx.fillRect(0, 0, 512, 512);

  // Snowy city block sidewalks
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(58, 58, 396, 396);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(72, 72, 368, 368);

  // Yellow road centerlines along edges
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 22, 512, 4);
  ctx.fillRect(0, 486, 512, 4);
  ctx.fillRect(22, 0, 4, 512);
  ctx.fillRect(486, 0, 4, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDomeTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#020510");
  grad.addColorStop(0.4, "#061636");
  grad.addColorStop(0.75, "#103266");
  grad.addColorStop(1, "#1e3a5f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Aurora ribbons
  const aur = ctx.createLinearGradient(60, 40, 960, 240);
  aur.addColorStop(0, "rgba(52, 211, 153, 0)");
  aur.addColorStop(0.3, "rgba(52, 211, 153, 0.36)");
  aur.addColorStop(0.62, "rgba(56, 189, 248, 0.38)");
  aur.addColorStop(0.88, "rgba(192, 132, 252, 0.25)");
  aur.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = aur;
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.bezierCurveTo(280, 50, 620, 255, 1024, 100);
  ctx.lineTo(1024, 225);
  ctx.bezierCurveTo(640, 340, 290, 165, 0, 275);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 220; i++) {
    const x = (i * 211) % 1024;
    const y = (i * 89) % 330;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + (i % 5) * 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) * 0.6 + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fit any building .glb cleanly into an exact solid AABB footprint so visuals === collisions!
function fitModelToFootprint(masterModel, targetW, targetH, targetD) {
  const clone = masterModel.clone(true);
  clone.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = false;
      child.receiveShadow = true;
    }
  });

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);

  const sx = targetW / Math.max(size.x, 0.01);
  const sy = targetH / Math.max(size.y, 0.01);
  const sz = targetD / Math.max(size.z, 0.01);
  clone.scale.set(sx, sy, sz);

  const scaledBox = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= scaledBox.min.y;

  const wrapper = new THREE.Group();
  wrapper.add(clone);
  return wrapper;
}

// ==================== CLEAN 3x4 PLAYABLE SNOWY CITY BLOCKS ====================
// Wide 22-unit snowy avenues between every building = ZERO clipping, awesome web-swinging!
const CITY_LAYOUT = [
  // Row 0 (Start Plaza South)
  { x: -36, z: 36, w: 16, d: 16, h: 16, type: "building1" },
  { x: 0, z: 36, w: 18, d: 18, h: 14, type: "building2", isStart: true },
  { x: 36, z: 36, w: 16, d: 16, h: 20, type: "building1" },

  // Row 1 (Midtown South)
  { x: -36, z: 0, w: 18, d: 18, h: 26, type: "cityTower" },
  { x: 0, z: 0, w: 15, d: 15, h: 11, type: "snowHouse1" },
  { x: 36, z: 0, w: 16, d: 16, h: 28, type: "clockTower" },

  // Row 2 (Midtown North)
  { x: -36, z: -36, w: 16, d: 16, h: 22, type: "building2" },
  { x: 0, z: -36, w: 18, d: 18, h: 30, type: "cityTower" },
  { x: 36, z: -36, w: 15, d: 15, h: 12, type: "snowHouse2" },

  // Row 3 (North Skyline)
  { x: -36, z: -72, w: 16, d: 16, h: 26, type: "clockTower" },
  { x: 0, z: -72, w: 18, d: 18, h: 20, type: "building1" },
  { x: 36, z: -72, w: 18, d: 18, h: 28, type: "building2" },
];

const STORY_GIFT_GOAL = 10;
const GRAVITY = 30;
const UP_VEC = new THREE.Vector3(0, 1, 0);

// ==================== MAIN COMPONENT ====================
export default function RooftopGrapple3D({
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

  const initialScore = mode === "continue" && savedRun ? savedRun.score : 0;

  const gameRef = useRef({
    score: initialScore,
    giftsCollected: 0,
    combo: 0,
    comboTimer: 0,
    isSwinging: false,
    grounded: true,
    hasZipTarget: false,
    banner: "Walk with WASD • Hold Left-Click to Web-Swing • Right-Click to Web-Zip!",
    bannerTone: "gold",
    bannerTimer: 4.0,
    over: false,
    victory: false,
  });

  const [modelsLoading, setModelsLoading] = useState(true);
  const [hud, setHud] = useState({
    score: initialScore,
    giftsCollected: 0,
    combo: 0,
    isSwinging: false,
    grounded: true,
    hasZipTarget: false,
    banner: "Walk with WASD • Hold Left-Click to Web-Swing • Right-Click to Web-Zip!",
    bannerTone: "gold",
    over: false,
    victory: false,
  });

  const inputRef = useRef({
    w: false,
    a: false,
    s: false,
    d: false,
    q: false,
    e: false,
  });

  const actionsRef = useRef({
    startSwing: () => {},
    releaseSwing: () => {},
    webZip: () => {},
    jump: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";
    let isMounted = true;

    // 1. THREE.JS SCENE, CAMERA, PBR ENVIRONMENT & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030c1f);
    scene.fog = new THREE.FogExp2(0x061634, 0.0042);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.68;

    // 2. FIXED LIGHT RIG
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.95));

    const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    moonLight.position.set(40, 75, 45);
    scene.add(moonLight);

    const warmCityBounce = new THREE.DirectionalLight(0xfde68a, 0.55);
    warmCityBounce.position.set(-40, 30, -40);
    scene.add(warmCityBounce);

    const heroLight = new THREE.PointLight(0xfff1d6, 12, 22);

    // 3. SKY DOME & SNOWY CITY STREETS GROUND
    const groundTex = createCityGridGroundTexture();
    const skyTex = createSkyDomeTexture();

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(260, 32, 20),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    scene.add(skyDome);

    const cityGround = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.55,
        metalness: 0.15,
      })
    );
    cityGround.rotation.x = -Math.PI / 2;
    scene.add(cityGround);

    // 4. PLAYABLE SPIDER-MAN RIG
    const playerRig = new THREE.Group();
    heroLight.position.set(0, 2.5, 0);
    playerRig.add(heroLight);
    scene.add(playerRig);

    const spideyVisual = new THREE.Group();
    playerRig.add(spideyVisual);

    // 5. SANTA'S SLEIGH CIRCLING HIGH OVER THE CITY!
    const santaSkyRig = new THREE.Group();
    scene.add(santaSkyRig);

    // 6. SHARED GEOMETRIES & MATERIALS
    const sharedGeo = {
      webCyl: new THREE.CylinderGeometry(0.065, 0.065, 1, 6),
      anchorOrb: new THREE.SphereGeometry(0.55, 10, 10),
      zipRing: new THREE.RingGeometry(1.4, 1.9, 28),
      giftRing: new THREE.TorusGeometry(1.75, 0.12, 10, 24),
      particle: new THREE.BoxGeometry(0.24, 0.24, 0.24),
    };

    const sharedMat = {
      webLine: new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      anchorOrb: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      zipReticle: new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      }),
      snowRoofPad: new THREE.MeshStandardMaterial({
        color: 0xe8f4ff,
        roughness: 0.5,
      }),
      giftRing: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleGold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      particleWhite: new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      particleCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    };

    const webBeam = new THREE.Mesh(sharedGeo.webCyl, sharedMat.webLine);
    webBeam.visible = false;
    const anchorMarker = new THREE.Mesh(sharedGeo.anchorOrb, sharedMat.anchorOrb);
    anchorMarker.visible = false;
    const zipReticle = new THREE.Mesh(sharedGeo.zipRing, sharedMat.zipReticle);
    zipReticle.rotation.x = -Math.PI / 2;
    zipReticle.visible = false;
    scene.add(webBeam, anchorMarker, zipReticle);

    // 7. FALLING 3D SNOWFLAKES
    const snowCount = 300;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 140;
      snowPos[i * 3 + 1] = Math.random() * 52 + 1;
      snowPos[i * 3 + 2] = -95 + Math.random() * 165;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.28,
          transparent: true,
          opacity: 0.84,
        })
      )
    );

    // ==================== WORLD DATA & PHYSICS STATE ====================
    const colliders = []; // Exact solid AABB for every playable building!
    const roofPerches = []; // Zip-to rooftop landing points
    const giftPickups = [];
    const trafficCars = [];
    const particles = [];

    // Start Spider-Man standing cleanly on top of the South-Center Building!
    const startBldg = CITY_LAYOUT.find((b) => b.isStart) || CITY_LAYOUT[1];
    let px = startBldg.x;
    let py = startBldg.h + 0.1;
    let pz = startBldg.z;
    let vx = 0;
    let vy = 0;
    let vz = 0;
    let grounded = true;
    let facingYaw = Math.PI; // Facing North (-Z) toward the city skyline

    // Third-person orbit camera angles
    let camYaw = 0; // 0 = looking toward -Z
    let camPitch = 0.28;
    let isOrbitDragging = false;
    let lastDrag = { x: 0, y: 0 };

    // Web-Swing & Web-Zip State
    let activeAnchor = null; // { x, y, z }
    let ropeLen = 18;
    let zipTarget = null; // { x, y, z }
    let zipTimer = 0;
    let currentBestPerch = null;
    let airFlip = 0;
    let modelsReady = false;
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

    const setBanner = (msg, tone = "gold", dur = 2.0) => {
      gameRef.current.banner = msg;
      gameRef.current.bannerTone = tone;
      gameRef.current.bannerTimer = dur;
    };

    const syncHud = () => {
      const g = gameRef.current;
      setHud({
        score: Math.round(g.score),
        giftsCollected: g.giftsCollected,
        combo: g.combo,
        isSwinging: g.isSwinging,
        grounded: g.grounded,
        hasZipTarget: g.hasZipTarget,
        banner: g.bannerTimer > 0 ? g.banner : "",
        bannerTone: g.bannerTone,
        over: g.over,
        victory: g.victory,
      });
    };

    const placeWebLine = (pStart, pEnd) => {
      const diff = new THREE.Vector3().subVectors(pEnd, pStart);
      const len = Math.max(0.05, diff.length());
      webBeam.visible = true;
      webBeam.position.copy(pStart).addScaledVector(diff, 0.5);
      webBeam.scale.set(1, len, 1);
      webBeam.quaternion.setFromUnitVectors(UP_VEC, diff.normalize());
    };

    // ==================== LOAD ALL REAL .GLB MODELS ====================
    Promise.all([
      loadGameModel("/models/spiderman.glb", 2.2, 0),
      loadGameModel("/models/building-1.glb", 20, 0),
      loadGameModel("/models/building-2.glb", 20, 0),
      loadGameModel("/models/city-tower.glb", 26, 0),
      loadGameModel("/models/clock-tower.glb", 26, 0),
      loadGameModel("/models/snow-house.glb", 10, 0),
      loadGameModel("/models/snow-house-2.glb", 10, 0),
      loadGameModel("/models/city-pack-1.glb", 42, 0),
      loadGameModel("/models/city-pack-2.glb", 42, 0),
      loadGameModel("/models/billboard-1.glb", 4.5, 0),
      loadGameModel("/models/billboard-2.glb", 4.2, 0),
      loadGameModel("/models/ac.glb", 2.0, 0),
      loadGameModel("/models/car-1.glb", 1.7, 0),
      loadGameModel("/models/car-2.glb", 1.7, 0),
      loadGameModel("/models/car-3.glb", 1.7, 0),
      loadGameModel("/models/car-4.glb", 1.7, 0),
      loadGameModel("/models/xmas-tree.glb", 6.5, 0),
      loadGameModel("/models/lamp-post.glb", 5.5, 0),
      loadGameModel("/models/gift-box.glb", 1.65, 0),
      loadGameModel("/models/santa-sleigh.glb", 3.2, Math.PI),
      loadGameModel("/models/reindeer.glb", 2.8, Math.PI),
    ]).then(
      ([
        spidermanModel,
        b1,
        b2,
        cityTower,
        clockTower,
        snowH1,
        snowH2,
        cp1,
        cp2,
        bb1,
        bb2,
        acModel,
        c1,
        c2,
        c3,
        c4,
        treeModel,
        lampModel,
        giftModel,
        sleighModel,
        reindeerModel,
      ]) => {
        if (!isMounted) return;

        // Playable Spider-Man
        if (spidermanModel) {
          spideyVisual.add(spidermanModel);
        } else {
          const fb = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.5, 1.2, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0xdc2626 })
          );
          fb.position.y = 1.1;
          spideyVisual.add(fb);
        }

        // Santa's Sleigh circling overhead
        if (sleighModel) {
          sleighModel.position.set(0, 0, 1.5);
          santaSkyRig.add(sleighModel);
        }
        if (reindeerModel) {
          reindeerModel.position.set(0, 0.1, -3.5);
          santaSkyRig.add(reindeerModel);
        }

        const modelMap = {
          building1: b1,
          building2: b2,
          cityTower: cityTower || b1,
          clockTower: clockTower || b2,
          snowHouse1: snowH1 || b1,
          snowHouse2: snowH2 || b2,
        };
        const billboards = [bb1, bb2].filter(Boolean);
        const cars = [c1, c2, c3, c4].filter(Boolean);

        // Build Every Solid Playable Building Fitted EXACTLY to Its Collision Box!
        CITY_LAYOUT.forEach((b, idx) => {
          const src = modelMap[b.type];
          if (src) {
            const fitted = fitModelToFootprint(src, b.w, b.h, b.d);
            fitted.position.set(b.x, 0, b.z);
            scene.add(fitted);
          } else {
            const fb = new THREE.Mesh(
              new THREE.BoxGeometry(b.w, b.h, b.d),
              new THREE.MeshStandardMaterial({ color: 0x1e293b })
            );
            fb.position.set(b.x, b.h / 2, b.z);
            scene.add(fb);
          }

          // Clean flat snow roof landing pad right at exact topY so Spider-Man stands crisp!
          const roofPad = new THREE.Mesh(
            new THREE.BoxGeometry(b.w + 0.4, 0.35, b.d + 0.4),
            sharedMat.snowRoofPad
          );
          roofPad.position.set(b.x, b.h - 0.15, b.z);
          scene.add(roofPad);

         // Decorative rooftop AC unit or glowing billboard on corners
          if (acModel && idx % 2 === 0 && !b.isStart) {
            const ac = acModel.clone(true);
            ac.position.set(b.x - b.w * 0.3, b.h, b.z - b.d * 0.3);
            scene.add(ac);
          }
          if (billboards.length > 0 && idx % 3 === 1) {
            const bb = billboards[idx % billboards.length].clone(true);
            bb.position.set(b.x, b.h, b.z + b.d * 0.42);
            scene.add(bb);
          }
          if (treeModel && idx % 2 === 1) {
            const tr = treeModel.clone(true);
            tr.position.set(b.x + b.w * 0.5 + 3.2, 0, b.z + b.d * 0.5 + 2.5);
            scene.add(tr);
          }
          if (lampModel) {
            const lm = lampModel.clone(true);
            lm.position.set(b.x - b.w * 0.5 - 2.4, 0, b.z + b.d * 0.5 + 2.4);
            scene.add(lm);
          }

          // Register Solid Building Collider & Rooftop Web-Zip Perch
          colliders.push({
            minX: b.x - b.w / 2,
            maxX: b.x + b.w / 2,
            minZ: b.z - b.d / 2,
            maxZ: b.z + b.d / 2,
            topY: b.h,
            x: b.x,
            z: b.z,
          });

          roofPerches.push({ x: b.x, y: b.h + 0.25, z: b.z });

          // Place a Glowing Collectible Gift Box on every rooftop except the starting roof!
          if (!b.isStart) {
            const gGroup = new THREE.Group();
            gGroup.position.set(b.x, b.h + 1.8, b.z);
            gGroup.add(new THREE.Mesh(sharedGeo.giftRing, sharedMat.giftRing));
            if (giftModel) {
              const gMesh = giftModel.clone(true);
              gMesh.position.y = -0.8;
              gGroup.add(gMesh);
            }
            scene.add(gGroup);
            giftPickups.push({
              group: gGroup,
              x: b.x,
              y: b.h + 1.8,
              z: b.z,
              collected: false,
              phase: idx * 0.7,
            });
          }
        });

        // Place city-pack-1 & city-pack-2 FAR AWAY on the outer skyline ring (NEVER clips!)
        const distantPacks = [cp1, cp2].filter(Boolean);
        if (distantPacks.length > 0) {
          [
            [-125, -18, Math.PI / 2],
            [125, -18, -Math.PI / 2],
            [0, -145, 0],
            [0, 115, Math.PI],
          ].forEach(([dx, dz, rotY], i) => {
            const pack = distantPacks[i % distantPacks.length].clone(true);
            pack.position.set(dx, 0, dz);
            pack.rotation.y = rotY;
            scene.add(pack);
          });
        }

        // Spawn Cars Cruising Cleanly Along the Open Snowy Avenues (x = -18 and x = +18)
        if (cars.length > 0) {
          [-18, 18].forEach((roadX, rIdx) => {
            const dir = rIdx === 0 ? 1 : -1;
            for (let i = 0; i < 4; i++) {
              const car = cars[(rIdx * 4 + i) % cars.length].clone(true);
              if (dir === -1) car.rotation.y = Math.PI;
              car.position.set(roadX, 0.05, -85 + i * 42);
              scene.add(car);
              trafficCars.push({ mesh: car, dir, speed: 14 + (i % 3) * 3 });
            }
          });
        }

        playerRig.position.set(px, py, pz);
        modelsReady = true;
        setModelsLoading(false);
        syncHud();
      }
    );

    // ==================== SPIDER-MAN ACTIONS (ON-DEMAND ONLY!) ====================
    const getCameraForwardXZ = () =>
      new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();

    const findBestSwingAnchor = () => {
      const fwd = getCameraForwardXZ();
      let best = null;
      let bestScore = Infinity;

      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const ax = c.x;
        const ay = Math.max(c.topY + 6, py + 10);
        const az = c.z;
        const toA = new THREE.Vector3(ax - px, 0, az - pz);
        const horizDist = toA.length();
        if (horizDist < 7 || horizDist > 58) continue;

        const dot = toA.normalize().dot(fwd);
        if (dot < 0.25) continue; // Must be generally in front of camera!

        const score = horizDist - dot * 24;
        if (score < bestScore) {
          bestScore = score;
          best = { x: ax, y: ay, z: az };
        }
      }

      // Fallback sky-anchor ahead if near the edge of the city
      if (!best) {
        best = {
          x: px + fwd.x * 22,
          y: Math.max(py + 14, 24),
          z: pz + fwd.z * 22,
        };
      }
      return best;
    };

    const findBestZipPerch = () => {
      const fwd = getCameraForwardXZ();
      let best = null;
      let bestScore = Infinity;

      for (let i = 0; i < roofPerches.length; i++) {
        const p = roofPerches[i];
        const dx = p.x - px;
        const dy = p.y - py;
        const dz = p.z - pz;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 10 || dist > 62) continue;

        const dirXZ = new THREE.Vector3(dx, 0, dz).normalize();
        const dot = dirXZ.dot(fwd);
        if (dot < 0.55) continue;

        const score = dist - dot * 25;
        if (score < bestScore) {
          bestScore = score;
          best = p;
        }
      }
      return best;
    };

    const jump = () => {
      if (gameRef.current.over || !modelsReady) return;
      if (grounded) {
        grounded = false;
        vy = 16.5;
        playSwingSfx("jump", settings);
        spawnBurst(new THREE.Vector3(px, py + 0.2, pz), sharedMat.particleWhite, 8, 0.24);
      } else if (!activeAnchor) {
        startSwing();
      }
    };

    const startSwing = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady || activeAnchor) return;

      const anchor = findBestSwingAnchor();
      activeAnchor = anchor;
      zipTarget = null;
      g.isSwinging = true;

      // If starting a swing from a rooftop, give a crisp upward leap off the roof!
      if (grounded) {
        grounded = false;
        py += 0.6;
        vy = Math.max(vy, 11.5);
        const fwd = getCameraForwardXZ();
        vx += fwd.x * 12;
        vz += fwd.z * 12;
      }

      const dist = Math.hypot(px - anchor.x, py - anchor.y, pz - anchor.z);
      ropeLen = THREE.MathUtils.clamp(dist, 9, 28);

      anchorMarker.position.set(anchor.x, anchor.y, anchor.z);
      anchorMarker.visible = true;
      playSwingSfx("thwip", settings);
      spawnBurst(new THREE.Vector3(anchor.x, anchor.y, anchor.z), sharedMat.particleWhite, 10, 0.3);
      syncHud();
    };

    const releaseSwing = () => {
      const g = gameRef.current;
      if (!activeAnchor) return;
      activeAnchor = null;
      g.isSwinging = false;
      webBeam.visible = false;
      anchorMarker.visible = false;

      // Boost slightly forward & up on release for that Spider-Man vault feel!
      const fwd = getCameraForwardXZ();
      vx += fwd.x * 6.5;
      vz += fwd.z * 6.5;
      vy = Math.max(vy + 4.5, 9.5);
      airFlip = Math.PI * 2;
      playSwingSfx("release", settings);
      syncHud();
    };

    const triggerWebZip = () => {
      const g = gameRef.current;
      if (g.over || !modelsReady) return;
      const target = findBestZipPerch();
      if (!target) {
        setBanner("Look toward a rooftop ahead to Web-Zip!", "cyan", 1.2);
        return;
      }

      if (activeAnchor) releaseSwing();
      grounded = false;
      zipTarget = target;
      zipTimer = 0.55;
      playSwingSfx("zip", settings);
      spawnBurst(new THREE.Vector3(px, py + 1.2, pz), sharedMat.particleCyan, 16, 0.36);
      setBanner("WEB-ZIP TO ROOFTOP!", "cyan", 1.0);
    };

    actionsRef.current = {
      startSwing,
      releaseSwing,
      webZip: triggerWebZip,
      jump,
    };

    // ==================== INPUT LISTENERS ====================
    const dom = renderer.domElement;

    const onPointerDown = (e) => {
      if (e.button === 2) {
        e.preventDefault();
        triggerWebZip();
      } else if (e.button === 0) {
        isOrbitDragging = true;
        lastDrag = { x: e.clientX, y: e.clientY };
        startSwing();
      }
    };

    const onPointerMove = (e) => {
      if (!isOrbitDragging) return;
      const dx = e.clientX - lastDrag.x;
      const dy = e.clientY - lastDrag.y;
      lastDrag = { x: e.clientX, y: e.clientY };
      camYaw -= dx * 0.0065;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.08, 0.72);
    };

    const onPointerUp = (e) => {
      if (e.button === 0) {
        isOrbitDragging = false;
        releaseSwing();
      }
    };

    const onContextMenu = (e) => e.preventDefault();

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") inputRef.current.w = true;
      if (k === "s" || e.key === "ArrowDown") inputRef.current.s = true;
      if (k === "a" || e.key === "ArrowLeft") inputRef.current.a = true;
      if (k === "d" || e.key === "ArrowRight") inputRef.current.d = true;
      if (k === "q") inputRef.current.q = true;
      if (k === "e") inputRef.current.e = true;

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        jump();
      }
      if (k === "f" && !e.repeat) {
        startSwing();
      }
      if (e.key === "Shift" && !e.repeat) {
        e.preventDefault();
        triggerWebZip();
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") inputRef.current.w = false;
      if (k === "s" || e.key === "ArrowDown") inputRef.current.s = false;
      if (k === "a" || e.key === "ArrowLeft") inputRef.current.a = false;
      if (k === "d" || e.key === "ArrowRight") inputRef.current.d = false;
      if (k === "q") inputRef.current.q = false;
      if (k === "e") inputRef.current.e = false;

      if (e.code === "Space" || k === "f") {
        releaseSwing();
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

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // ==================== MAIN 60 FPS SANDBOX PHYSICS & RENDER LOOP ====================
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const g = gameRef.current;

      if (g.bannerTimer > 0) g.bannerTimer = Math.max(0, g.bannerTimer - dt);
      if (g.comboTimer > 0) {
        g.comboTimer -= dt;
        if (g.comboTimer <= 0) g.combo = 0;
      }

      // Keyboard camera rotation (Q / E)
      if (inputRef.current.q) camYaw += dt * 2.1;
      if (inputRef.current.e) camYaw -= dt * 2.1;

      if (modelsReady && !g.over) {
        // Compute player movement direction relative to camera facing!
        const fwd = getCameraForwardXZ();
        const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();
        const moveX = (inputRef.current.d ? 1 : 0) - (inputRef.current.a ? 1 : 0);
        const moveZ = (inputRef.current.w ? 1 : 0) - (inputRef.current.s ? 1 : 0);

        const moveDir = new THREE.Vector3()
          .addScaledVector(fwd, moveZ)
          .addScaledVector(right, moveX);
        const hasMoveInput = moveDir.lengthSq() > 0.01;
        if (hasMoveInput) moveDir.normalize();

        const prevY = py;

        if (zipTarget) {
          // Fast Web-Zip straight to the targeted rooftop perch!
          zipTimer -= dt;
          const toT = new THREE.Vector3(zipTarget.x - px, zipTarget.y - py, zipTarget.z - pz);
          const dist = toT.length();
          if (dist < 1.8 || zipTimer <= 0) {
            px = zipTarget.x;
            py = zipTarget.y + 0.1;
            pz = zipTarget.z;
            vx = 0;
            vy = 4;
            vz = 0;
            zipTarget = null;
            webBeam.visible = false;
            spawnBurst(new THREE.Vector3(px, py, pz), sharedMat.particleCyan, 12, 0.3);
          } else {
            toT.normalize();
            const zipSpd = 62;
            px += toT.x * zipSpd * dt;
            py += toT.y * zipSpd * dt;
            pz += toT.z * zipSpd * dt;
            facingYaw = Math.atan2(toT.x, toT.z);
            placeWebLine(
              new THREE.Vector3(px, py + 1.4, pz),
              new THREE.Vector3(zipTarget.x, zipTarget.y, zipTarget.z)
            );
          }
        } else if (activeAnchor) {
          // Real 3D Pendulum Web-Swing!
          vy -= GRAVITY * dt;
          if (hasMoveInput) {
            vx += moveDir.x * 26 * dt;
            vz += moveDir.z * 26 * dt;
          } else {
            // Gentle forward swing pump along camera direction
            vx += fwd.x * 16 * dt;
            vz += fwd.z * 16 * dt;
          }

          px += vx * dt;
          py += vy * dt;
          pz += vz * dt;

          const dx = px - activeAnchor.x;
          const dy = py - activeAnchor.y;
          const dz = pz - activeAnchor.z;
          const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
          if (dist > ropeLen) {
            const rx = dx / dist;
            const ry = dy / dist;
            const rz = dz / dist;
            px = activeAnchor.x + rx * ropeLen;
            py = activeAnchor.y + ry * ropeLen;
            pz = activeAnchor.z + rz * ropeLen;

            const radVel = vx * rx + vy * ry + vz * rz;
            if (radVel > 0) {
              vx -= radVel * rx;
              vy -= radVel * ry;
              vz -= radVel * rz;
            }
          }

          if (Math.hypot(vx, vz) > 1) {
            facingYaw = Math.atan2(vx, vz);
          }
          placeWebLine(
            new THREE.Vector3(px, py + 1.65, pz),
            new THREE.Vector3(activeAnchor.x, activeAnchor.y, activeAnchor.z)
          );
        } else {
          // Standard Walking / Running on Rooftops OR Free-Fall
          if (grounded) {
            const walkSpeed = 13.5;
            if (hasMoveInput) {
              vx = THREE.MathUtils.lerp(vx, moveDir.x * walkSpeed, 0.25);
              vz = THREE.MathUtils.lerp(vz, moveDir.z * walkSpeed, 0.25);
              facingYaw = Math.atan2(vx, vz);
            } else {
              // Stops cleanly when you let go of WASD!
              vx = THREE.MathUtils.lerp(vx, 0, 0.28);
              vz = THREE.MathUtils.lerp(vz, 0, 0.28);
            }
            vy = 0;
          } else {
            vy -= GRAVITY * dt;
            if (hasMoveInput) {
              vx += moveDir.x * 18 * dt;
              vz += moveDir.z * 18 * dt;
              facingYaw = Math.atan2(vx, vz);
            }
            // Air drag so speed stays controllable
            vx *= 1 - 0.35 * dt;
            vz *= 1 - 0.35 * dt;
          }

          px += vx * dt;
          py += vy * dt;
          pz += vz * dt;
        }

        // ==================== SOLID BUILDING & ROOFTOP COLLISIONS ====================
        const playerRadius = 0.85;
        let landedOnSurface = false;

        // Ground street floor (y = 0)
        if (py <= 0.05) {
          py = 0.05;
          vy = 0;
          landedOnSurface = true;
        }

        // Solid AABB collision against EVERY playable building (ZERO clipping!)
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          const insideX = px > c.minX - playerRadius && px < c.maxX + playerRadius;
          const insideZ = pz > c.minZ - playerRadius && pz < c.maxZ + playerRadius;

          if (insideX && insideZ) {
            // Landing on top of the rooftop
            if (prevY >= c.topY - 0.65 && py <= c.topY + 0.15 && vy <= 0) {
              py = c.topY;
              vy = 0;
              landedOnSurface = true;
            } else if (py < c.topY - 0.35) {
              // Push Spider-Man cleanly OUT of the building wall (never goes through!)
              const penLeft = Math.abs(px - (c.minX - playerRadius));
              const penRight = Math.abs(c.maxX + playerRadius - px);
              const penFront = Math.abs(c.maxZ + playerRadius - pz);
              const penBack = Math.abs(pz - (c.minZ - playerRadius));
              const minPen = Math.min(penLeft, penRight, penFront, penBack);

              if (minPen === penLeft) {
                px = c.minX - playerRadius;
                if (vx > 0) vx = 0;
              } else if (minPen === penRight) {
                px = c.maxX + playerRadius;
                if (vx < 0) vx = 0;
              } else if (minPen === penFront) {
                pz = c.maxZ + playerRadius;
                if (vz < 0) vz = 0;
              } else {
                pz = c.minZ - playerRadius;
                if (vz > 0) vz = 0;
              }
            }
          }
        }

        grounded = landedOnSurface;
        g.grounded = grounded;

        // Keep Spider-Man inside the playable downtown district bounds
        px = THREE.MathUtils.clamp(px, -68, 68);
        pz = THREE.MathUtils.clamp(pz, -98, 68);

        // Update Spider-Man Position, Facing Rotation & Walk/Flip Animation
        playerRig.position.set(px, py, pz);
        spideyVisual.rotation.y = facingYaw;
        const horizSpd = Math.hypot(vx, vz);

        if (airFlip > 0.05) {
          const step = Math.min(airFlip, dt * 13);
          airFlip -= step;
          spideyVisual.rotation.x = airFlip;
        } else if (grounded && horizSpd > 0.8) {
          spideyVisual.position.y = Math.abs(Math.sin(now * 0.016)) * 0.18;
          spideyVisual.rotation.x = 0.14;
        } else {
          spideyVisual.position.y = 0;
          spideyVisual.rotation.x = activeAnchor ? 0.28 : 0;
        }

        // Highlight Nearest Rooftop Web-Zip Target
        currentBestPerch = findBestZipPerch();
        g.hasZipTarget = !!currentBestPerch;
        if (currentBestPerch && !zipTarget) {
          zipReticle.visible = true;
          zipReticle.position.set(currentBestPerch.x, currentBestPerch.y + 0.15, currentBestPerch.z);
          zipReticle.scale.setScalar(1 + Math.sin(now * 0.01) * 0.14);
        } else {
          zipReticle.visible = false;
        }

        // Check Collectible Rooftop Gifts!
        for (let i = 0; i < giftPickups.length; i++) {
          const gp = giftPickups[i];
          if (gp.collected) continue;
          gp.phase += dt * 3.2;
          gp.group.rotation.y += dt * 1.8;
          gp.group.position.y = gp.y + Math.sin(gp.phase) * 0.35;

          const dist = Math.hypot(gp.x - px, gp.y - (py + 1.1), gp.z - pz);
          if (dist < 2.8) {
            gp.collected = true;
            gp.group.visible = false;
            g.giftsCollected++;
            g.combo++;
            g.comboTimer = 8.0;
            const pts = 350 + g.combo * 50;
            g.score += pts;
            playSwingSfx("gift", settings);
            spawnBurst(new THREE.Vector3(gp.x, gp.y, gp.z), sharedMat.particleGold, 22, 0.45);
            setBanner(
              `ROOFTOP GIFT DELIVERED! (${g.giftsCollected}/${STORY_GIFT_GOAL}) +${pts}`,
              "emerald",
              1.6
            );

            if (g.giftsCollected >= STORY_GIFT_GOAL) {
              if (isStory) {
                g.over = true;
                g.victory = true;
                g.score += 1500;
                playSwingSfx("victory", settings);
                syncHud();
              } else {
                // Respawn all rooftop gifts for endless Arcade scoring!
                g.giftsCollected = 0;
                giftPickups.forEach((item) => {
                  item.collected = false;
                  item.group.visible = true;
                });
                setBanner("ALL ROOFTOPS CLEARED! NEW GIFTS DROPPED! +1,000", "gold", 2.4);
                g.score += 1000;
              }
            }
          }
        }
      }

      // Circle Santa's Sleigh High Over the City
      const sleighAng = now * 0.00035;
      santaSkyRig.position.set(
        Math.cos(sleighAng) * 58,
        46 + Math.sin(now * 0.002) * 2.5,
        -18 + Math.sin(sleighAng) * 58
      );
      santaSkyRig.rotation.y = -sleighAng;

      // Move Traffic Cars Along the Clear Snowy Avenues
      for (let i = 0; i < trafficCars.length; i++) {
        const tc = trafficCars[i];
        tc.mesh.position.z += tc.dir * tc.speed * dt;
        if (tc.mesh.position.z > 82) tc.mesh.position.z = -95;
        if (tc.mesh.position.z < -98) tc.mesh.position.z = 80;
      }

      // Smooth Third-Person Orbit Follow Camera
      const camDist = activeAnchor ? 14.5 : 11.5;
      const targetCamX = px + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
      const targetCamY = py + 3.2 + Math.sin(camPitch) * camDist;
      const targetCamZ = pz + Math.cos(camYaw) * Math.cos(camPitch) * camDist;

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.14);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, Math.max(2.0, targetCamY), 0.14);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.14);
      camera.lookAt(px, py + 2.0, pz);

      // Falling Snow
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.09;
        if (sArr[i * 3 + 1] < 0.5) sArr[i * 3 + 1] = 52;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Burst Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.vel.y -= 0.015;
        pt.mesh.position.add(pt.vel);
        pt.life -= 0.036;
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
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      Object.values(sharedGeo).forEach((geo) => geo.dispose());
      Object.values(sharedMat).forEach((mat) => mat.dispose());
      groundTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars =
    hud.score >= 5000 ? 3 : hud.score >= 2800 ? 2 : hud.score >= 1000 ? 1 : 1;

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
          <span className="flex items-center gap-1.5 text-emerald-300">
            <Gift className="h-4 w-4" />
            Gifts: {hud.giftsCollected} / {STORY_GIFT_GOAL}
          </span>

          <span className="flex items-center gap-1.5 text-sky-200">
            <Compass className="h-4 w-4 text-[#f4c66a]" />
            {hud.isSwinging ? "Swinging" : hud.grounded ? "On Rooftop" : "Airborne"}
          </span>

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
              level: 1,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D WebGL Open-City Rooftop Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[540px] w-full cursor-grab select-none overflow-hidden rounded-[22px] active:cursor-grabbing sm:h-[600px]"
        />

        {/* Loading Overlay */}
        {modelsLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040e24]/86 backdrop-blur-md">
            <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#f4c66a]" />
            <p className="font-christmas text-xl font-black text-[#fff9eb]">
              Loading Snowy Downtown Rooftops...
            </p>
            <p className="mt-1 text-xs font-semibold text-sky-200">
              Placing Solid Skyscrapers, Spider-Man &amp; Rooftop Gifts
            </p>
          </div>
        )}

        {/* Top Status Banner */}
        {!modelsLoading && !hud.over && hud.banner && (
          <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
            <div
              className={`rounded-full border px-5 py-1.5 text-xs font-black uppercase tracking-[0.14em] shadow-xl backdrop-blur-md ${
                hud.bannerTone === "cyan"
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

        {/* Bottom On-Screen Action Controls */}
        {!modelsLoading && !hud.over && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <div className="royal-panel hidden items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold text-sky-100 md:flex">
              <WebBadgeIcon className="h-4 w-4 text-rose-400" />
              <span>WASD: Walk • Q/E or Drag: Rotate Camera • SPACE: Jump</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onPointerDown={(e) => {
                  e.stopPropagation();
                  actionsRef.current.startSwing();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  actionsRef.current.releaseSwing();
                }}
                onPointerLeave={() => actionsRef.current.releaseSwing()}
                className={`flex items-center gap-2 rounded-2xl border-2 px-5 py-3 text-xs font-black uppercase tracking-wider shadow-xl transition active:scale-95 ${
                  hud.isSwinging
                    ? "border-[#fde68a] bg-[#f4c66a] text-[#061634]"
                    : "border-rose-400/90 bg-rose-600/90 text-[#fff9eb]"
                }`}
              >
                <WebBadgeIcon className="h-4 w-4" />
                {hud.isSwinging ? "RELEASE WEB!" : "HOLD: WEB-SWING (L-CLICK / F)"}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  actionsRef.current.webZip();
                }}
                className={`flex items-center gap-1.5 rounded-2xl border-2 px-4 py-3 text-xs font-black uppercase tracking-wider transition ${
                  hud.hasZipTarget
                    ? "border-cyan-200 bg-cyan-400 text-[#061634] shadow-[0_0_22px_rgba(34,211,238,0.75)]"
                    : "border-white/20 bg-[#061634]/85 text-sky-200/70"
                }`}
              >
                <Wind className="h-4 w-4" /> Web-Zip (R-Click / Shift)
              </button>
            </div>
          </div>
        )}

        {/* Victory Overlay */}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              City Rooftops Delivered!
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              All {STORY_GIFT_GOAL} Rooftop Gifts Collected • Final Score:{" "}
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
        <span className="text-[#fde68a]">WASD / Arrows</span> to Walk on Rooftops •{" "}
        <span className="text-sky-300">Q / E</span> (or Drag) to Look Around •{" "}
        <span className="text-rose-300">Hold Left-Click / F</span> to Web-Swing •{" "}
        <span className="text-cyan-300">Right-Click / SHIFT</span> to Web-Zip to the highlighted roof!
      </p>
    </div>
  );
}