import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, Save, Trophy, Shield, Flame, Sparkles } from "lucide-react";

function playSiegeSfx(type, settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "laser") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
      gain.gain.setValueAtTime(0.06 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "boom") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
      gain.gain.setValueAtTime(0.16 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (type === "hit") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.06);
      gain.gain.setValueAtTime(0.06 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "damage") {
      osc.type = "square";
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.linearRampToValueAtTime(65, now + 0.22);
      gain.gain.setValueAtTime(0.11 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {
    // Ignore audio errors
  }
}

function buildEnemyMesh(kind) {
  const group = new THREE.Group();

  if (kind === "snowman" || kind === "boss") {
    const scale = kind === "boss" ? 1.85 : 1.0;
    const snowMat = new THREE.MeshStandardMaterial({
      color: kind === "boss" ? 0xbae6fd : 0xf1f5f9,
      roughness: 0.45,
      metalness: 0.1,
    });
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 16), snowMat);
    base.position.y = 0.95;
    base.castShadow = true;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16), snowMat);
    torso.position.y = 2.15;
    torso.castShadow = true;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), snowMat);
    head.position.y = 3.1;
    head.castShadow = true;

    // Top Hat
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 16), hatMat);
    brim.position.y = 3.55;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.62, 16), hatMat);
    crown.position.y = 3.9;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.455, 0.455, 0.13, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d })
    );
    ribbon.position.y = 3.66;

    // Glowing Crimson Eyes
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xff1133,
      emissiveIntensity: 2.2,
    });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    eyeL.position.set(-0.17, 3.18, 0.44);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.17;

    // Carrot Nose
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.04, 0.62);

    // Jagged Ice Arms
    const armMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      roughness: 0.2,
      metalness: 0.5,
    });
    const armL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 6), armMat);
    armL.position.set(-0.95, 2.35, 0.2);
    armL.rotation.z = 1.1;
    const armR = armL.clone();
    armR.position.x = 0.95;
    armR.rotation.z = -1.1;

    group.add(base, torso, head, brim, crown, ribbon, eyeL, eyeR, nose, armL, armR);
    group.scale.setScalar(scale);
  } else {
    // Armored Gingerbread Golem
    const cookieMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.7,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.75), cookieMat);
    body.position.y = 1.5;
    body.castShadow = true;

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.65, 16), cookieMat);
    head.rotation.x = Math.PI / 2;
    head.position.y = 2.95;
    head.castShadow = true;

    const icingMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
    });
    const eyeL = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.5 })
    );
    eyeL.position.set(-0.22, 3.04, 0.36);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.22;

    const btn1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b })
    );
    btn1.position.set(0, 1.9, 0.42);
    const btn2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x166534 })
    );
    btn2.position.set(0, 1.35, 0.42);

    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.55), cookieMat);
    shoulderL.position.set(-1.1, 1.7, 0.15);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 1.1;

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.8), icingMat);
    trim.position.y = 2.35;

    group.add(body, head, eyeL, eyeR, btn1, btn2, shoulderL, shoulderR, trim);
  }

  return group;
}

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
  const storyWaveGoal = 3;

  const gameRef = useRef({
    score: mode === "continue" && savedRun ? savedRun.score : 0,
    wave: mode === "continue" && savedRun ? savedRun.level : 1,
    gateHp: 100,
    combo: 0,
    killsInWave: 0,
    grenadeCd: 0,
    over: false,
    victory: false,
    firing: false,
  });

  const [hud, setHud] = useState({
    score: gameRef.current.score,
    wave: gameRef.current.wave,
    gateHp: 100,
    combo: 0,
    grenadeReady: true,
    over: false,
    victory: false,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";

    const diffMult =
      settings.difficulty === "Hard" ? 1.3 : settings.difficulty === "Cozy" ? 0.78 : 1;

    // 1. THREE.JS SCENE, CAMERA & RENDERER
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x051026);
    scene.fog = new THREE.FogExp2(0x071836, 0.0155);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 180);
    camera.position.set(0, 5.8, 17);
    camera.lookAt(0, 2.2, -16);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    // 2. LIGHTING (Moonlight + Aurora + Warm Gate Torches)
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.75);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    moonLight.position.set(18, 34, -12);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.left = -28;
    moonLight.shadow.camera.right = 28;
    moonLight.shadow.camera.top = 28;
    moonLight.shadow.camera.bottom = -28;
    scene.add(moonLight);

    const torchL = new THREE.PointLight(0xffb703, 22, 26);
    torchL.position.set(-9, 5.5, 11);
    const torchR = new THREE.PointLight(0xffb703, 22, 26);
    torchR.position.set(9, 5.5, 11);
    scene.add(torchL, torchR);

    const muzzleLight = new THREE.PointLight(0xfde047, 0, 14);
    scene.add(muzzleLight);

    // 3. 3D WINTER FORTRESS ENVIRONMENT
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85, metalness: 0.05 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Glowing Winter Moon & Starfield
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(24, 30, -80);
    scene.add(moon);

    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 180;
      starPositions[i * 3 + 1] = Math.random() * 55 + 10;
      starPositions[i * 3 + 2] = -35 - Math.random() * 90;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 })));

    // Glowing Aurora Ribbons
    const aurora = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 18, 24, 2),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    aurora.position.set(-8, 24, -68);
    aurora.rotation.z = -0.14;
    scene.add(aurora);

    // Fortress Battlement Wall right in front of the player
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 2.2, 1.8), stoneMat);
    wall.position.set(0, 1.1, 11.5);
    wall.receiveShadow = true;
    scene.add(wall);

    // Side Pine Trees & Glowing Ice Crystals framing the arena
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.8 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      metalness: 0.35,
    });

    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + Math.random() * 14);
      const z = 4 - i * 4.2;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 8), trunkMat);
      trunk.position.y = 1.1;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 8), leafMat);
      c1.position.y = 3.8;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.4, 8), leafMat);
      c2.position.y = 6.0;
      tree.add(trunk, c1, c2);
      tree.position.set(x, 0, z);
      scene.add(tree);

      if (i % 3 === 0) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), crystalMat);
        crystal.position.set(side * (13.5 + Math.random() * 3), 1.0, z + 1);
        crystal.scale.set(0.7, 1.7, 0.7);
        scene.add(crystal);
      }
    }

    // 4. FIRST-PERSON 3D CANDY-CANE PLASMA BLASTER (Attached to Camera)
    const blaster = new THREE.Group();
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 1.9, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.4 })
    );
    barrel.rotation.x = Math.PI / 2;
    const stripe1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.04, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe2e8f0, emissiveIntensity: 0.25 })
    );
    stripe1.position.z = -0.3;
    const stripe2 = stripe1.clone();
    stripe2.position.z = -0.7;
    const emitter = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.045, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xf4c66a, emissive: 0xfbbf24, emissiveIntensity: 1.4 })
    );
    emitter.position.z = -0.98;
    blaster.add(barrel, stripe1, stripe2, emitter);
    blaster.position.set(1.25, -0.95, -2.2);
    camera.add(blaster);
    scene.add(camera);

    // 5. 3D TARGETING RETICLE ON BATTLEFIELD
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.set(0, 0.08, -12);
    scene.add(reticle);

    // 6. FALLING 3D SNOWFLAKES
    const snowCount = 320;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 56;
      snowPos[i * 3 + 1] = Math.random() * 26;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 70 - 15;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.85 })
    );
    scene.add(snowPoints);

    // RUNTIME ENTITIES
    const enemies = [];
    const bolts = [];
    const grenades = [];
    const particles = [];
    const shockwaves = [];

    const aimPoint = new THREE.Vector3(0, 1.5, -14);
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2(0, 0);
    const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5);

    let lastShot = 0;
    let lastSpawn = 0;
    let recoil = 0;
    let shake = 0;

    const syncHud = () => {
      const g = gameRef.current;
      setHud({
        score: g.score,
        wave: g.wave,
        gateHp: g.gateHp,
        combo: g.combo,
        grenadeReady: g.grenadeCd <= 0,
        over: g.over,
        victory: g.victory,
      });
    };

    const spawnBurst = (pos, colorHex, count = 18) => {
      const pMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const pGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(pGeo, pMat);
        mesh.position.copy(pos);
        scene.add(mesh);
        particles.push({
          mesh,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.45,
            Math.random() * 0.35 + 0.08,
            (Math.random() - 0.5) * 0.45
          ),
          life: 1,
        });
      }
    };

    const spawnEnemy = () => {
      const g = gameRef.current;
      const isBossWave = g.wave >= 3 && g.killsInWave === 0 && !enemies.some((e) => e.kind === "boss");
      const kind = isBossWave
        ? "boss"
        : Math.random() < Math.min(0.45, 0.18 + g.wave * 0.07)
        ? "golem"
        : "snowman";

      const mesh = buildEnemyMesh(kind);
      const laneX = (Math.random() - 0.5) * 22;
      mesh.position.set(laneX, 0, -48 - Math.random() * 10);
      scene.add(mesh);

      const hp = kind === "boss" ? 14 : kind === "golem" ? 4 : 2;
      const speed =
        (kind === "boss" ? 0.055 : kind === "golem" ? 0.085 : 0.115) *
        (1 + (g.wave - 1) * 0.12) *
        diffMult;

      enemies.push({
        kind,
        mesh,
        hp,
        radius: kind === "boss" ? 2.4 : 1.35,
        speed,
        phase: Math.random() * Math.PI * 2,
      });
    };

    const fireBolt = (now) => {
      if (gameRef.current.over || now - lastShot < 145) return;
      lastShot = now;
      recoil = 0.28;
      muzzleLight.intensity = 18;
      playSiegeSfx("laser", settings);

      const startPos = new THREE.Vector3(1.15, 4.7, 14.5);
      const dir = new THREE.Vector3().subVectors(aimPoint, startPos).normalize();
      const boltMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.12, 0.85, 6, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      boltMesh.position.copy(startPos);
      boltMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      scene.add(boltMesh);
      bolts.push({ mesh: boltMesh, vel: dir.multiplyScalar(1.55), life: 60 });
    };

    const launchGrenade = () => {
      const g = gameRef.current;
      if (g.over || g.grenadeCd > 0) return;
      g.grenadeCd = 5.0;
      syncHud();
      playSiegeSfx("laser", settings);

      const startPos = new THREE.Vector3(0.8, 4.9, 14.2);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 2.2,
        })
      );
      mesh.position.copy(startPos);
      scene.add(mesh);

      const target = aimPoint.clone();
      const flightFrames = 32;
      const vx = (target.x - startPos.x) / flightFrames;
      const vz = (target.z - startPos.z) / flightFrames;
      const vy = (0.5 * 0.03 * flightFrames * flightFrames - startPos.y) / flightFrames;
      grenades.push({ mesh, vel: new THREE.Vector3(vx, vy, vz) });
    };

    // INPUT HANDLERS
    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(aimPlane, hit)) {
        aimPoint.x = THREE.MathUtils.clamp(hit.x, -16, 16);
        aimPoint.z = THREE.MathUtils.clamp(hit.z, -48, 4);
        aimPoint.y = 1.8;
        reticle.position.set(aimPoint.x, 0.1, aimPoint.z);
      }
    };

    const onMouseDown = (e) => {
      if (e.button === 2) {
        launchGrenade();
      } else {
        gameRef.current.firing = true;
        fireBolt(performance.now());
      }
    };

    const onMouseUp = () => {
      gameRef.current.firing = false;
    };

    const onContextMenu = (e) => e.preventDefault();

    const onKeyDown = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        launchGrenade();
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    dom.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    // 7. MAIN 60 FPS 3D GAME LOOP
    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const g = gameRef.current;

      // Cooldown tick
      if (g.grenadeCd > 0) {
        const wasPositive = g.grenadeCd > 0;
        g.grenadeCd = Math.max(0, g.grenadeCd - dt);
        if (wasPositive && g.grenadeCd === 0) syncHud();
      }

     // Auto-fire while mouse held
      if (g.firing && !g.over) fireBolt(now);

      // Spawn enemies
      const spawnInterval = Math.max(650, 1750 - g.wave * 190) / diffMult;
      if (!g.over && now - lastSpawn > spawnInterval && enemies.length < 14) {
        lastSpawn = now;
        spawnEnemy();
      }

      // Blaster aim sway & recoil recovery
      blaster.rotation.y = THREE.MathUtils.lerp(blaster.rotation.y, -mouseNdc.x * 0.35, 0.16);
      blaster.rotation.x = THREE.MathUtils.lerp(blaster.rotation.x, mouseNdc.y * 0.25 + recoil * 0.4, 0.16);
      blaster.position.z = THREE.MathUtils.lerp(blaster.position.z, -2.2 + recoil, 0.25);
      recoil *= 0.8;
      muzzleLight.intensity *= 0.72;
      muzzleLight.position.set(1.2, 4.9, 14.5);

      // Camera shake & flickering gate torches
      torchL.intensity = 20 + Math.sin(now * 0.012) * 3;
      torchR.intensity = 20 + Math.cos(now * 0.015) * 3;
      if (shake > 0.01 && settings.screenShake) {
        camera.position.x = (Math.random() - 0.5) * shake;
        camera.position.y = 5.8 + (Math.random() - 0.5) * shake;
        shake *= 0.85;
      } else {
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, mouseNdc.x * 1.1, 0.05);
        camera.position.y = 5.8;
      }

      // Snowfall motion
      const posArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        posArr[i * 3 + 1] -= 0.09;
        if (posArr[i * 3 + 1] < 0) posArr[i * 3 + 1] = 26;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Reticle spin
      reticle.rotation.z += 0.05;

      // Update Bolts & Check Hits
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.mesh.position.add(b.vel);
        b.life--;
        let hit = false;

        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          const center = e.mesh.position.clone().add(new THREE.Vector3(0, e.kind === "boss" ? 3.2 : 1.8, 0));
          if (b.mesh.position.distanceTo(center) < e.radius + 0.55) {
            hit = true;
            e.hp--;
            spawnBurst(b.mesh.position, 0xfde047, 7);
            playSiegeSfx("hit", settings);

            if (e.hp <= 0) {
              const pts = (e.kind === "boss" ? 1200 : e.kind === "golem" ? 320 : 160) + g.combo * 25;
              g.score += pts;
              g.combo++;
              g.killsInWave++;
              spawnBurst(center, e.kind === "golem" ? 0xf59e0b : 0x7dd3fc, e.kind === "boss" ? 38 : 20);
              playSiegeSfx("boom", settings);
              shake = e.kind === "boss" ? 0.55 : 0.2;
              scene.remove(e.mesh);
              enemies.splice(j, 1);

              // Wave progression
              const waveNeed = 7 + g.wave * 3;
              if (g.killsInWave >= waveNeed) {
                g.killsInWave = 0;
                if (isStory && g.wave >= storyWaveGoal) {
                  g.over = true;
                  g.victory = true;
                } else {
                  g.wave++;
                }
              }
              syncHud();
            }
            break;
          }
        }

        if (hit || b.life <= 0) {
          scene.remove(b.mesh);
          bolts.splice(i, 1);
        }
      }

      // Update Ornament Frost-Nova Grenades
      for (let i = grenades.length - 1; i >= 0; i--) {
        const gr = grenades[i];
        gr.vel.y -= 0.03;
        gr.mesh.position.add(gr.vel);
        if (gr.mesh.position.y <= 0.45) {
          const blastPos = gr.mesh.position.clone();
          scene.remove(gr.mesh);
          grenades.splice(i, 1);
          playSiegeSfx("boom", settings);
          shake = 0.65;
          spawnBurst(blastPos, 0x38bdf8, 34);

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.5, 1.3, 32),
            new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(blastPos.x, 0.2, blastPos.z);
          scene.add(ring);
          shockwaves.push({ mesh: ring, scale: 1, life: 1 });

          // AoE Damage to all nearby enemies
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (e.mesh.position.distanceTo(blastPos) < 10.5) {
              e.hp -= 5;
              if (e.hp <= 0) {
                g.score += 240 + g.combo * 20;
                g.combo++;
                g.killsInWave++;
                spawnBurst(e.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xbae6fd, 16);
                scene.remove(e.mesh);
                enemies.splice(j, 1);
              }
            }
          }
          syncHud();
        }
      }

      // Move Enemies Toward Fortress Wall
      if (!g.over) {
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.phase += 0.14;
          e.mesh.position.z += e.speed;
          e.mesh.position.y = Math.abs(Math.sin(e.phase)) * 0.35;
          e.mesh.rotation.z = Math.sin(e.phase) * 0.08;

          if (e.mesh.position.z >= 9.5) {
            const dmg = e.kind === "boss" ? 30 : e.kind === "golem" ? 16 : 10;
            g.gateHp = Math.max(0, g.gateHp - dmg);
            g.combo = 0;
            shake = 0.5;
            playSiegeSfx("damage", settings);
            spawnBurst(e.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xef4444, 18);
            scene.remove(e.mesh);
            enemies.splice(i, 1);
            if (g.gateHp <= 0) {
              g.over = true;
              g.victory = false;
            }
            syncHud();
          }
        }
      }

      // Update Particles & Shockwaves
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vel.y -= 0.015;
        p.mesh.position.add(p.vel);
        p.mesh.rotation.x += 0.14;
        p.mesh.rotation.y += 0.12;
        p.life -= 0.032;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        }
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.scale += 0.65;
        s.life -= 0.045;
        s.mesh.scale.setScalar(s.scale);
        s.mesh.material.opacity = Math.max(0, s.life);
        if (s.life <= 0) {
          scene.remove(s.mesh);
          shockwaves.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      dom.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [isStory, settings]);

  const earnedStars = hud.score >= 5500 ? 3 : hud.score >= 2800 ? 2 : hud.score >= 900 ? 1 : 0;

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 py-5">
      {/* Top Royal Sapphire HUD */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="ice-glass flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#fff9eb]"
        >
          <ArrowLeft className="h-4 w-4 text-[#f4c66a]" /> Lobby
        </button>

        <div className="royal-panel flex flex-wrap items-center gap-4 rounded-2xl px-5 py-2.5 text-xs font-bold">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-sky-300" />
            <div className="h-2.5 w-28 overflow-hidden rounded-full bg-[#040d21]">
              <div
                className={`h-full transition-all ${
                  hud.gateHp > 50 ? "bg-emerald-400" : hud.gateHp > 25 ? "bg-amber-400" : "bg-rose-500"
                }`}
                style={{ width: `${hud.gateHp}%` }}
              />
            </div>
            <span className="text-[#fff9eb]">{hud.gateHp}%</span>
          </div>

          <span className="text-[#fde68a]">
            Wave {hud.wave}{isStory ? `/${storyWaveGoal}` : ""}
          </span>
          <span className="font-mono text-sm text-[#fff9eb]">
            {hud.score.toLocaleString()} PTS
          </span>

          {hud.combo >= 2 && (
            <span className="flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[#fde68a]">
              <Flame className="h-3.5 w-3.5" /> {hud.combo}x
            </span>
          )}

          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
              hud.grenadeReady
                ? "bg-sky-400/25 text-sky-200"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {hud.grenadeReady ? "NOVA READY (SPACE)" : "RECHARGING..."}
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
          <Save className="h-4 w-4" /> Save & Pause
        </button>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[520px] w-full cursor-crosshair overflow-hidden rounded-[22px] sm:h-[580px]"
        />

        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/85 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "Fortress Defended!" : "The Gates Fell!"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Final Score:{" "}
              <span className="font-mono text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>{" "}
              • Reached Wave {hud.wave}
            </p>
            <button
              onClick={() =>
                onFinishRun(game, {
                  mode: isStory ? "Story" : "Arcade",
                  score: hud.score,
                  stars: Math.max(1, earnedStars),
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
        Move Mouse to aim • Hold <span className="text-[#fde68a]">Left-Click</span> to fire Candy-Cane Blaster • Press <span className="text-sky-300">SPACE or Right-Click</span> for Frost-Nova Grenade!
      </p>
    </div>
  );
} 