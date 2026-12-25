import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, Save, Trophy, Gauge, Zap, Shield } from "lucide-react";

function playDriftSfx(type, settings) {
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

    if (type === "gift") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.09 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "boost") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.35);
      gain.gain.setValueAtTime(0.08 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === "crash") {
      osc.type = "square";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);
      gain.gain.setValueAtTime(0.14 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  } catch {
    // Ignore audio errors
  }
}

function buildTurboSleigh() {
  const group = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.25,
    metalness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c66a,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.85,
  });

  // Main Sculpted Sleigh Hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 3.2), redMat);
  hull.position.y = 0.65;
  hull.castShadow = true;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.3, 4), redMat);
  nose.rotation.x = -Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  nose.position.set(0, 0.65, -2.15);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 3.3), goldMat);
  trim.position.y = 1.02;

  // Twin Golden Runners
  const runnerGeo = new THREE.BoxGeometry(0.14, 0.16, 3.9);
  const runnerL = new THREE.Mesh(runnerGeo, goldMat);
  runnerL.position.set(-0.92, 0.14, -0.1);
  const runnerR = runnerL.clone();
  runnerR.position.x = 0.92;

  // Pile of Colorful Presents in Back
  const colors = [0x38bdf8, 0x22c55e, 0xfbbf24, 0xec4899];
  colors.forEach((c, idx) => {
    const gift = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.58, 0.58),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })
    );
    gift.position.set((idx % 2 === 0 ? -0.35 : 0.35), 1.25 + Math.floor(idx / 2) * 0.42, 0.65 - (idx % 2) * 0.35);
    gift.rotation.y = idx * 0.4;
    group.add(gift);
  });

  // Santa Silhouette Helmet / Hat in Driver Seat
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 10), redMat);
  hat.position.set(0, 1.68, -0.45);
  hat.rotation.x = 0.25;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  pom.position.set(0, 1.98, -0.34);

  // Twin Turbo Thrusters + Animated Flame Cones
  const thrusterGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.65, 12);
  const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
  const tL = new THREE.Mesh(thrusterGeo, thrusterMat);
  tL.rotation.x = Math.PI / 2;
  tL.position.set(-0.56, 0.62, 1.72);
  const tR = tL.clone();
  tR.position.x = 0.56;

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
  const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.4, 10), flameMat);
  flameL.rotation.x = Math.PI / 2;
  flameL.position.set(-0.56, 0.62, 2.55);
  const flameR = flameL.clone();
  flameR.position.x = 0.56;

  group.add(hull, nose, trim, runnerL, runnerR, hat, pom, tL, tR, flameL, flameR);
  return { group, flameL, flameR, flameMat };
}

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
  const storyDistanceGoal = 2400;

  const stateRef = useRef({
    score: mode === "continue" && savedRun ? savedRun.score : 0,
    distance: mode === "continue" && savedRun ? (savedRun.level - 1) * 600 : 0,
    shields: 3,
    nitro: 0,
    turboTimer: 0,
    speed: 1.0,
    over: false,
    victory: false,
  });

  const [hud, setHud] = useState({
    score: stateRef.current.score,
    distance: stateRef.current.distance,
    shields: 3,
    nitro: 0,
    speedKmh: 140,
    turbo: false,
    over: false,
    victory: false,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = "";

    const diffMult =
      settings.difficulty === "Hard" ? 1.25 : settings.difficulty === "Cozy" ? 0.8 : 1;

    // 1. THREE.JS SCENE & CAMERA
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04122b);
    scene.fog = new THREE.FogExp2(0x061b3e, 0.014);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 220);
    camera.position.set(0, 4.6, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. LIGHTING
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85));
    const dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    dirLight.position.set(14, 28, 12);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const sleighGlow = new THREE.PointLight(0x38bdf8, 16, 18);
    scene.add(sleighGlow);

    // 3. FROZEN ALPINE HIGHWAY & NEON ICE GUARDRAILS
    const roadWidth = 17;
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(roadWidth, 240),
      new THREE.MeshStandardMaterial({
        color: 0x0c2d57,
        roughness: 0.18,
        metalness: 0.45,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -95;
    road.receiveShadow = true;
    scene.add(road);

    // Outer Snow Banks
    const bankGeo = new THREE.PlaneGeometry(75, 240);
    const bankMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.85 });
    const bankL = new THREE.Mesh(bankGeo, bankMat);
    bankL.rotation.x = -Math.PI / 2;
    bankL.position.set(-(roadWidth / 2 + 37.5), -0.05, -95);
    const bankR = bankL.clone();
    bankR.position.x = roadWidth / 2 + 37.5;
    scene.add(bankL, bankR);

    // Glowing Cyan Ice Guardrails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.5,
    });
    const railGeo = new THREE.BoxGeometry(0.35, 0.65, 240);
    const railL = new THREE.Mesh(railGeo, railMat);
    railL.position.set(-roadWidth / 2 - 0.2, 0.35, -95);
    const railR = railL.clone();
    railR.position.x = roadWidth / 2 + 0.2;
    scene.add(railL, railR);

    // Scrolling Gold Center Lane Dashes
    const dashes = [];
    const dashGeo = new THREE.BoxGeometry(0.28, 0.04, 4.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf4c66a });
    for (let i = 0; i < 18; i++) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.position.set(0, 0.03, 10 - i * 11);
      scene.add(d);
      dashes.push(d);
    }

    // Moon & Starry Sky
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(7, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(22, 34, -140);
    scene.add(moon);

    // Roadside Scrolling Snow Pine Trees
    const trees = [];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.8 });
    for (let i = 0; i < 34; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 2, 7), trunkMat);
      trunk.position.y = 1;
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.6, 7), pineMat);
      cone1.position.y = 3.8;
      const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.6, 7), pineMat);
      cone2.position.y = 6.2;
      t.add(trunk, cone1, cone2);
      t.position.set(side * (roadWidth / 2 + 3.2 + Math.random() * 14), 0, 12 - i * 6.5);
      scene.add(t);
      trees.push(t);
    }

    // 4. PLAYER 3D TURBO SLEIGH
    const { group: sleigh, flameL, flameR, flameMat } = buildTurboSleigh();
    sleigh.position.set(0, 0.1, 2.5);
    scene.add(sleigh);

    // 5. WARP-SPEED 3D SNOWFLAKES
    const snowCount = 300;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 44;
      snowPos[i * 3 + 1] = Math.random() * 18 + 0.5;
      snowPos[i * 3 + 2] = -Math.random() * 130 + 15;
    }
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    scene.add(
      new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.85 })
      )
    );

    // TRACK ENTITIES
    const obstacles = [];
    const gifts = [];
    const pads = [];
    const sparks = [];

    const keys = { left: false, right: false, drift: false };
    let sleighX = 0;
    let sleighVx = 0;
    let invuln = 0;
    let shake = 0;
    let spawnClock = 0;
    let hudTick = 0;

    const spawnSparks = (pos, colorHex, count = 4) => {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const geo = new THREE.BoxGeometry(0.14, 0.14, 0.35);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        scene.add(m);
        sparks.push({
          mesh: m,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, Math.random() * 0.16, 0.45 + Math.random() * 0.25),
          life: 1,
        });
      }
    };

    const spawnRow = () => {
      const lanes = [-5.4, -1.8, 1.8, 5.4];
      const z = -125;

      // Spawn 1-2 Jagged Ice Boulders or Rogue Snowmen
      const obsLane = lanes[Math.floor(Math.random() * lanes.length)];
      const isBoulder = Math.random() < 0.65;
      const obsMesh = isBoulder
        ? new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.45, 0),
            new THREE.MeshStandardMaterial({
              color: 0x7dd3fc,
              emissive: 0x0369a1,
              emissiveIntensity: 0.4,
              roughness: 0.2,
              metalness: 0.35,
            })
          )
        : new THREE.Mesh(
            new THREE.ConeGeometry(1.15, 2.8, 8),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x881337, roughness: 0.35 })
          );
      obsMesh.position.set(obsLane, 1.25, z);
      obsMesh.castShadow = true;
      scene.add(obsMesh);
      obstacles.push({ mesh: obsMesh });

      // Spawn Golden Gift Crate in another lane
      const freeLanes = lanes.filter((l) => l !== obsLane);
      const giftLane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
      const giftMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.15, 1.15),
        new THREE.MeshStandardMaterial({
          color: 0xf4c66a,
          emissive: 0xd97706,
          emissiveIntensity: 0.9,
          metalness: 0.7,
          roughness: 0.2,
        })
      );
      giftMesh.position.set(giftLane, 1.1, z - 6);
      scene.add(giftMesh);
      gifts.push({ mesh: giftMesh });

      // Occasional Cyan Boost Pad
      if (Math.random() < 0.28) {
        const padLane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        const padMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 5.2),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 })
        );
        padMesh.rotation.x = -Math.PI / 2;
        padMesh.position.set(padLane, 0.06, z - 16);
        scene.add(padMesh);
        pads.push({ mesh: padMesh });
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
      if (e.code === "Space" || e.key === "Shift") {
        e.preventDefault();
        keys.drift = true;
      }
    };

    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
      if (e.code === "Space" || e.key === "Shift") {
        // Release charged Drift -> Hyper-Turbo Boost!
        const st = stateRef.current;
        if (keys.drift && st.nitro >= 45 && !st.over) {
          st.turboTimer = 2.4;
          st.nitro = 0;
          st.score += 350;
          playDriftSfx("boost", settings);
        }
        keys.drift = false;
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

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // 6. MAIN 60 FPS 3D RACING LOOP
    let rafId;
    let prev = performance.now();

    const loop = (now) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const st = stateRef.current;

      if (!st.over) {
        if (st.turboTimer > 0) st.turboTimer = Math.max(0, st.turboTimer - dt);
        if (invuln > 0) invuln = Math.max(0, invuln - dt);

        const isTurbo = st.turboTimer > 0;
        const baseSpeed = (1.15 + Math.min(1.0, st.distance / 3200)) * diffMult;
        st.speed = isTurbo ? baseSpeed * 1.62 : baseSpeed;

        st.distance += st.speed * 1.15;
        st.score += Math.round(st.speed * (isTurbo ? 4 : 2));

        if (isStory && st.distance >= storyDistanceGoal) {
          st.over = true;
          st.victory = true;
        }

        // Steering + Power-Drift Physics
        const steerDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        const drifting = keys.drift && steerDir !== 0;
        const accel = drifting ? 0.042 : 0.028;
        sleighVx += steerDir * accel;
        sleighVx *= drifting ? 0.91 : 0.84;
        sleighX = THREE.MathUtils.clamp(sleighX + sleighVx, -6.9, 6.9);

        sleigh.position.x = sleighX;
        const targetYaw = drifting ? -steerDir * 0.42 : -sleighVx * 0.6;
        const targetRoll = -sleighVx * 0.55;
        sleigh.rotation.y = THREE.MathUtils.lerp(sleigh.rotation.y, targetYaw, 0.16);
        sleigh.rotation.z = THREE.MathUtils.lerp(sleigh.rotation.z, targetRoll, 0.16);

        // Drift sparks & Nitro Charge
        if (drifting) {
          st.nitro = Math.min(100, st.nitro + dt * 48);
          st.score += 6;
          spawnSparks(new THREE.Vector3(sleighX - 0.8, 0.2, 3.3), 0x67e8f9, 2);
          spawnSparks(new THREE.Vector3(sleighX + 0.8, 0.2, 3.3), 0xfde047, 1);
        }

        // Dynamic Jet Flames & Turbo Camera FOV Warp
        const flameScale = isTurbo ? 2.1 + Math.sin(now * 0.06) * 0.35 : 0.95 + Math.sin(now * 0.04) * 0.2;
        flameL.scale.set(1, flameScale, 1);
        flameR.scale.set(1, flameScale, 1);
        flameMat.color.setHex(isTurbo ? 0x22d3ee : 0xf97316);
        sleighGlow.position.set(sleighX, 1.5, 4.2);
        sleighGlow.color.setHex(isTurbo ? 0x22d3ee : 0xf59e0b);

        const targetFov = isTurbo ? 78 : drifting ? 68 : 63;
        if (Math.abs(camera.fov - targetFov) > 0.2) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.12);
          camera.updateProjectionMatrix();
        }

        camera.position.x = THREE.MathUtils.lerp(camera.position.x, sleighX * 0.52, 0.1);
        if (shake > 0.01 && settings.screenShake) {
          camera.position.y = 4.6 + (Math.random() - 0.5) * shake;
          shake *= 0.85;
        } else {
          camera.position.y = 4.6;
        }
        camera.lookAt(sleighX * 0.35, 1.4, -22);

        // Scroll Lane Dashes, Pine Trees & Snow
        dashes.forEach((d) => {
          d.position.z += st.speed;
          if (d.position.z > 14) d.position.z -= 198;
        });

        trees.forEach((t) => {
          t.position.z += st.speed;
          if (t.position.z > 16) t.position.z -= 221;
        });

        const sArr = snowGeo.attributes.position.array;
        for (let i = 0; i < snowCount; i++) {
          sArr[i * 3 + 2] += st.speed * 1.4;
          if (sArr[i * 3 + 2] > 16) sArr[i * 3 + 2] = -115;
        }
        snowGeo.attributes.position.needsUpdate = true;

        // Spawn Highway Rows
        spawnClock += st.speed;
        if (spawnClock > 24) {
          spawnClock = 0;
          spawnRow();
        }

        // Update Obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.mesh.position.z += st.speed;
          o.mesh.rotation.y += 0.02;

          if (
            invuln <= 0 &&
            Math.abs(o.mesh.position.z - sleigh.position.z) < 2.2 &&
            Math.abs(o.mesh.position.x - sleighX) < 1.85
          ) {
            if (isTurbo) {
              // Smash straight through obstacle during Hyper-Turbo!
              st.score += 400;
              shake = 0.35;
              spawnSparks(o.mesh.position, 0x38bdf8, 16);
              playDriftSfx("boost", settings);
            } else {
              st.shields--;
              invuln = 1.4;
              shake = 0.65;
              spawnSparks(sleigh.position, 0xef4444, 18);
              playDriftSfx("crash", settings);
              if (st.shields <= 0) {
                st.over = true;
                st.victory = false;
              }
            }
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
            continue;
          }

          if (o.mesh.position.z > 16) {
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
          }
        }

        // Update Golden Gift Crates
        for (let i = gifts.length - 1; i >= 0; i--) {
          const gf = gifts[i];
          gf.mesh.position.z += st.speed;
          gf.mesh.rotation.y += 0.06;
          gf.mesh.rotation.x += 0.03;

          if (
            Math.abs(gf.mesh.position.z - sleigh.position.z) < 2.3 &&
            Math.abs(gf.mesh.position.x - sleighX) < 2.0
          ) {
            st.score += isTurbo ? 500 : 250;
            st.nitro = Math.min(100, st.nitro + 22);
            spawnSparks(gf.mesh.position, 0xfde047, 14);
            playDriftSfx("gift", settings);
            scene.remove(gf.mesh);
            gifts.splice(i, 1);
            continue;
          }
          if (gf.mesh.position.z > 16) {
            scene.remove(gf.mesh);
            gifts.splice(i, 1);
          }
        }

        // Update Cyan Boost Pads
        for (let i = pads.length - 1; i >= 0; i--) {
          const pd = pads[i];
          pd.mesh.position.z += st.speed;
          if (
            Math.abs(pd.mesh.position.z - sleigh.position.z) < 3.0 &&
            Math.abs(pd.mesh.position.x - sleighX) < 2.1
          ) {
            st.turboTimer = Math.max(st.turboTimer, 1.8);
            st.score += 300;
            playDriftSfx("boost", settings);
            scene.remove(pd.mesh);
            pads.splice(i, 1);
            continue;
          }
          if (pd.mesh.position.z > 16) {
            scene.remove(pd.mesh);
            pads.splice(i, 1);
          }
        }

        // Invulnerability blink
        sleigh.visible = invuln <= 0 || Math.floor(now / 80) % 2 === 0;
      }

      // Sparks update
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.mesh.position.add(sp.vel);
        sp.life -= 0.05;
        sp.mesh.scale.setScalar(Math.max(0.01, sp.life));
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          sparks.splice(i, 1);
        }
      }

      // Sync React HUD at ~12 Hz (butter smooth 60 FPS WebGL)
      hudTick++;
      if (hudTick % 5 === 0 || st.over) {
        setHud({
          score: st.score,
          distance: Math.round(st.distance),
          shields: st.shields,
          nitro: Math.round(st.nitro),
          speedKmh: Math.round(st.speed * 135),
          turbo: st.turboTimer > 0,
          over: st.over,
          victory: st.victory,
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isStory, settings]);

  const earnedStars = hud.score >= 7500 ? 3 : hud.score >= 4000 ? 2 : hud.score >= 1200 ? 1 : 0;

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
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((n) => (
              <Shield
                key={n}
                className={`h-4 w-4 ${
                  n <= hud.shields ? "fill-sky-400 text-sky-300" : "text-slate-700"
                }`}
              />
            ))}
          </div>

          <span className="flex items-center gap-1.5 text-sky-200">
            <Gauge className="h-4 w-4 text-[#f4c66a]" />
            {hud.speedKmh} KM/H
          </span>

          <div className="flex items-center gap-2">
            <Zap className={`h-4 w-4 ${hud.turbo ? "text-cyan-300" : "text-[#f4c66a]"}`} />
            <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#040d21]">
              <div
                className={`h-full transition-all ${
                  hud.turbo ? "bg-cyan-300" : hud.nitro >= 45 ? "bg-[#f4c66a]" : "bg-sky-500"
                }`}
                style={{ width: `${hud.turbo ? 100 : hud.nitro}%` }}
              />
            </div>
          </div>

          <span className="text-[#fde68a]">
            {hud.distance}m{isStory ? ` / ${storyDistanceGoal}m` : ""}
          </span>

          <span className="font-mono text-sm text-[#fff9eb]">
            {hud.score.toLocaleString()} PTS
          </span>
        </div>

        <button
          onClick={() =>
            onSaveCheckpoint(game.id, {
              mode: isStory ? "Story" : "Arcade",
              level: Math.floor(hud.distance / 600) + 1,
              score: hud.score,
            })
          }
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]"
        >
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div
          ref={mountRef}
          className="h-[520px] w-full overflow-hidden rounded-[22px] sm:h-[580px]"
        />

        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/85 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">
              {hud.victory ? "Expressway Conquered!" : "Sleigh Crashed!"}
            </h2>
            <p className="mt-2 text-base font-semibold text-sky-100">
              Score:{" "}
              <span className="font-mono text-[#fde68a]">
                {hud.score.toLocaleString()}
              </span>{" "}
              • Distance: {hud.distance}m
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
        Steer with <span className="text-[#fde68a]">A / D</span> or <span className="text-[#fde68a]">← / →</span> • Hold <span className="text-sky-300">SPACE or SHIFT</span> while turning to Power-Drift &amp; charge Hyper-Turbo!
      </p>
    </div>
  );
}