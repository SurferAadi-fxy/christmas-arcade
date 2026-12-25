import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, Clock3, Crosshair, Gift, Heart, Save, Trophy, Zap } from "lucide-react";

const ROOFS = [
  { x: 0, z: 0, w: 15, d: 22, h: 6, c: 0x18365d },
  { x: 4, z: -21, w: 12, d: 17, h: 7, c: 0x183d68 },
  { x: -2, z: -41, w: 13, d: 17, h: 6, c: 0x18365d },
  { x: -5, z: -62, w: 12, d: 17, h: 7, c: 0x173b65 },
  { x: 2, z: -82, w: 13, d: 17, h: 6, c: 0x18365d },
  { x: 0, z: -103, w: 17, d: 21, h: 6, c: 0x1d426d },
];
const ANCHORS = [[2, 13, -11.5], [1, 13.5, -31], [-3.5, 13, -52], [-1.5, 13.5, -72], [1, 13, -92]];

function makeSanta(scene) {
  const santa = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0xb91c2c, roughness: 0.5 });
  const fur = new THREE.MeshStandardMaterial({ color: 0xfff1d2, roughness: 0.72 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf4c66a, metalness: 0.65, roughness: 0.3 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf4caa1, roughness: 0.8 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x261b27, roughness: 0.4 });
  const add = (geo, mat, pos, scale) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    santa.add(mesh);
    return mesh;
  };
  add(new THREE.SphereGeometry(0.62, 18, 16), coat, [0, 1.12, 0], [0.84, 1.2, 0.72]);
  add(new THREE.BoxGeometry(0.96, 0.16, 0.74), gold, [0, 0.84, 0]);
  add(new THREE.BoxGeometry(0.2, 0.2, 0.08), fur, [0, 0.84, 0.4]);
  add(new THREE.SphereGeometry(0.4, 18, 16), skin, [0, 1.98, 0]);
  add(new THREE.SphereGeometry(0.36, 16, 12), fur, [0, 1.7, 0.16], [1, 0.72, 0.8]);
  add(new THREE.CylinderGeometry(0.46, 0.46, 0.13, 18), fur, [0, 2.3, 0]);
  const hat = add(new THREE.ConeGeometry(0.34, 0.7, 16), coat, [0, 2.67, 0]);
  hat.rotation.z = -0.1;
  add(new THREE.SphereGeometry(0.12, 12, 10), fur, [-0.08, 3.02, 0]);
  const armL = add(new THREE.CylinderGeometry(0.14, 0.17, 0.72, 10), coat, [-0.55, 1.18, 0]);
  const armR = armL.clone(); armR.position.x = 0.55; santa.add(armR);
  armL.rotation.z = -0.42; armR.rotation.z = 0.42;
  add(new THREE.SphereGeometry(0.17, 10, 8), fur, [-0.69, 0.9, 0.04]);
  add(new THREE.SphereGeometry(0.17, 10, 8), fur, [0.69, 0.9, 0.04]);
  const legL = add(new THREE.CylinderGeometry(0.16, 0.18, 0.42, 10), boot, [-0.23, 0.28, 0.02]);
  const legR = legL.clone(); legR.position.x = 0.23; santa.add(legR);
  add(new THREE.BoxGeometry(0.52, 0.56, 0.34), new THREE.MeshStandardMaterial({ color: 0x0e7451 }), [0, 1.22, -0.42]);
  add(new THREE.BoxGeometry(0.56, 0.09, 0.37), gold, [0, 1.24, -0.42]);
  santa.userData.legs = [legL, legR];
  santa.userData.arms = [armL, armR];
  scene.add(santa);
  return santa;
}

function makeGift(scene, x, y, z, color) {
  const gift = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.7, 0.8), new THREE.MeshStandardMaterial({
    color, roughness: 0.34, metalness: 0.17, emissive: color, emissiveIntensity: 0.13,
  }));
  const ribbon = new THREE.MeshStandardMaterial({ color: 0xfff1d2, metalness: 0.42, roughness: 0.32 });
  gift.add(box);
  gift.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.84), ribbon));
  gift.add(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.84), ribbon));
  gift.position.set(x, y, z);
  gift.userData.collected = false;
  scene.add(gift);
  return gift;
}

export default function RooftopGrapple3D({
  game, mode, savedRun, settings, onSaveCheckpoint, onFinishRun, onUiSound, onExit,
}) {
  const mountRef = useRef(null);
  const keysRef = useRef(new Set());
  const touchRef = useRef({});
  const soundRef = useRef(onUiSound);
  const initialLevel = mode === "continue" && savedRun ? Math.min(6, Math.max(1, savedRun.level || 1)) : 1;
  const initialScore = mode === "continue" && savedRun ? savedRun.score || 0 : 0;
  const isStory = mode === "story" || (mode === "continue" && savedRun?.mode === "Story");
  const [hud, setHud] = useState({
    score: initialScore, time: 95, gifts: 0, lives: 3, distance: 0,
    level: initialLevel, dashReady: true, over: false, victory: false,
  });

  useEffect(() => { soundRef.current = onUiSound; }, [onUiSound]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const timeLimit = settings?.difficulty === "Cozy" ? 115 : settings?.difficulty === "Hard" ? 78 : 95;
    const level = mode === "continue" && savedRun ? Math.min(6, Math.max(1, savedRun.level || 1)) : 1;
    const startRoof = ROOFS[level - 1];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07152e);
    scene.fog = new THREE.FogExp2(0x07152e, 0.009);
    const camera = new THREE.PerspectiveCamera(58, (mount.clientWidth || 900) / (mount.clientHeight || 560), 0.1, 260);
    camera.position.set(startRoof.x, startRoof.h + 9, startRoof.z + 18);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 900, mount.clientHeight || 560);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9ccfff, 0x0a1530, 1.05));
    const moonLight = new THREE.DirectionalLight(0xd9edff, 2.1);
    moonLight.position.set(-25, 48, 18);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -65; moonLight.shadow.camera.right = 65;
    moonLight.shadow.camera.top = 50; moonLight.shadow.camera.bottom = -135;
    scene.add(moonLight);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 28, 22), new THREE.MeshBasicMaterial({ color: 0xfff2ca }));
    moon.position.set(-36, 48, -112); scene.add(moon);

    const starPositions = new Float32Array(1500);
    for (let i = 0; i < 500; i += 1) {
      starPositions[i * 3] = (Math.random() - 0.5) * 190;
      starPositions[i * 3 + 1] = 18 + Math.random() * 65;
      starPositions[i * 3 + 2] = 36 - Math.random() * 230;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe5f4ff, size: 0.34 })));
    const aurora = new THREE.Mesh(new THREE.PlaneGeometry(170, 22, 28, 3),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
    aurora.position.set(5, 37, -85); aurora.rotation.z = -0.12; scene.add(aurora);

    const snowCount = settings?.snowIntensity === "Blizzard" ? 650 : 320;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i += 1) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 82;
      snowPositions[i * 3 + 1] = Math.random() * 36;
      snowPositions[i * 3 + 2] = 20 - Math.random() * 150;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xe8f5ff, size: 0.22, transparent: true, opacity: 0.82 })));

    const cityMats = [
      new THREE.MeshStandardMaterial({ color: 0x102542, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x132d4d, roughness: 0.78, metalness: 0.16 }),
      new THREE.MeshStandardMaterial({ color: 0x1a3150, roughness: 0.82 }),
    ];
    for (let i = 0; i < 42; i += 1) {
      const x = (i % 2 ? 1 : -1) * (18 + Math.random() * 48);
      const z = 25 - Math.random() * 185;
      const h = 12 + Math.random() * 32;
      const building = new THREE.Mesh(new THREE.BoxGeometry(8 + Math.random() * 8, h, 9 + Math.random() * 12), cityMats[i % 3]);
      building.position.set(x, h / 2 - 5, z); scene.add(building);
      if (i % 2 === 0) {
        const windows = new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xf4c66a : 0x8dc9ff });
        for (let row = 0; row < 3; row += 1) {
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.03), windows);
          pane.position.set(x - 1.3 + (row % 2) * 2.2, 1 + row * 3.2, z + 5.1); scene.add(pane);
        }
      }
    }

    const roofMaterial = new THREE.MeshStandardMaterial({ color: 0xd8eaff, roughness: 0.32, metalness: 0.32, emissive: 0x14375d, emissiveIntensity: 0.23 });
    const roofs = ROOFS.map((roof, index) => {
      const building = new THREE.Mesh(new THREE.BoxGeometry(roof.w, roof.h + 0.8, roof.d),
        new THREE.MeshStandardMaterial({ color: roof.c, roughness: 0.78, metalness: 0.16 }));
      building.position.set(roof.x, (roof.h - 0.8) / 2, roof.z);
      building.castShadow = true; building.receiveShadow = true; scene.add(building);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(roof.w + 0.18, 0.22, roof.d + 0.18), roofMaterial);
      cap.position.set(roof.x, roof.h + 0.11, roof.z); cap.receiveShadow = true; scene.add(cap);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: index === 5 ? 0xf4c66a : 0x5fb9e8,
        emissive: index === 5 ? 0x8a5510 : 0x0e4f80, emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.35,
      });
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, roof.d - 0.4), edgeMat);
        rail.position.set(roof.x + side * (roof.w / 2 - 0.08), roof.h + 0.25, roof.z); scene.add(rail);
      }
      return { ...roof, top: roof.h + 0.22 };
    });

    const anchors = ANCHORS.map((point, index) => {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.1, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf4c66a, emissiveIntensity: 2, metalness: 0.5, roughness: 0.25 }));
      group.add(ring);
      group.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2ca })));
      group.position.set(point[0], point[1], point[2]); scene.add(group);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, point[1] - 4, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x4bd6f1, transparent: true, opacity: 0.16 }));
      beam.position.set(point[0], (point[1] + 4) / 2, point[2]); scene.add(beam);
      return { group, ring, pos: new THREE.Vector3(point[0], point[1], point[2]), used: false, index };
    });

    const gifts = [
      makeGift(scene, -3.1, roofs[0].top + 1.2, -2.5, 0xf4c66a),
      makeGift(scene, 6, roofs[1].top + 1.2, -20, 0xb91c2c),
      makeGift(scene, -5.8, roofs[2].top + 1.2, -40.5, 0x22c55e),
      makeGift(scene, -8.2, roofs[3].top + 1.2, -61, 0x60a5fa),
      makeGift(scene, 4.1, roofs[4].top + 1.2, -81, 0xc084fc),
      makeGift(scene, 2.4, roofs[5].top + 1.3, -103, 0xf97316),
    ];
    const beacon = new THREE.Group();
    beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, 0.45, 12), roofMaterial));
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xf4c66a, transparent: true, opacity: 0.15, side: THREE.DoubleSide });
    const beaconBeam = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4.8, 16, 1, true), beamMat);
    beaconBeam.position.y = 2.7; beacon.add(beaconBeam);
    beacon.position.set(0, roofs[5].top, -109); scene.add(beacon);

    const santa = makeSanta(scene);
    const tetherGeo = new THREE.BufferGeometry();
    tetherGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    const tether = new THREE.Line(tetherGeo, new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.95 }));
    tether.visible = false; scene.add(tether);

    const routeStart = ROOFS[0].z + ROOFS[0].d * 0.28;
    const startZ = startRoof.z + startRoof.d * 0.28;
    const cameraFollow = new THREE.Vector3();
    const run = {
      x: startRoof.x, y: startRoof.h + 0.22, z: startZ, progressStart: Math.max(0, routeStart - startZ),
      vx: 0, vy: 0, vz: 0, grounded: true, time: timeLimit, score: initialScore,
      gifts: 0, lives: 3, checkpoint: level - 1, penalty: 0, bonus: 0,
      dashCooldown: 0, dashTime: 0, grapple: null, grappleTime: 0,
      over: false, victory: false, frame: 0, walkTime: 0,
    };
    const keys = keysRef.current; keys.clear(); touchRef.current = {};
    const inputNow = () => ({
      forward: Number(keys.has("KeyW") || keys.has("ArrowUp") || touchRef.current.forward) -
        Number(keys.has("KeyS") || keys.has("ArrowDown") || touchRef.current.back),
      side: Number(keys.has("KeyD") || keys.has("ArrowRight") || touchRef.current.right) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft") || touchRef.current.left),
    });
    const tryGrapple = () => {
      if (run.over || run.grapple) return;
      const chest = new THREE.Vector3(run.x, run.y + 1.2, run.z);
      let selected = null; let nearest = 14;
      anchors.forEach((anchor) => {
        if (anchor.used) return;
        const distance = chest.distanceTo(anchor.pos);
        if (distance < nearest) { selected = anchor; nearest = distance; }
      });
      if (!selected) return;
      selected.used = true;
      selected.ring.material.color.setHex(0x60a5fa);
      selected.ring.material.emissive.setHex(0x1d4ed8);
      selected.ring.material.emissiveIntensity = 0.8;
      run.grapple = selected; run.grappleTime = 0.72; run.bonus += 100;
      soundRef.current?.("start");
    };
    const tryDash = () => {
      if (run.over || run.dashCooldown > 0) return;
      const input = inputNow();
      const dx = input.side; const dz = input.forward ? -input.forward : -1;
      const len = Math.hypot(dx, dz) || 1;
      run.vx += dx / len * 10.5; run.vz += dz / len * 10.5;
      run.dashTime = 0.26; run.dashCooldown = 2.4;
      soundRef.current?.("click");
    };
    const onKeyDown = (event) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      if (event.repeat) return;
      keys.add(event.code);
      if (event.code === "Space" && run.grounded && !run.over) {
        run.vy = 10.1; run.grounded = false; soundRef.current?.("start");
      }
      if (event.code === "KeyE") tryGrapple();
      if (event.code === "ShiftLeft" || event.code === "ShiftRight") tryDash();
    };
    const onKeyUp = (event) => keys.delete(event.code);
    const onBlur = () => { keys.clear(); touchRef.current = {}; };
    const onResize = () => {
      const w = mount.clientWidth || 900; const h = mount.clientHeight || 560;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    observer?.observe(mount);

    let rafId = 0; let previous = performance.now();
    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.045, Math.max(0.001, (now - previous) / 1000)); previous = now; run.frame += 1;
      if (!run.over) {
        run.time = Math.max(0, run.time - dt);
        run.dashCooldown = Math.max(0, run.dashCooldown - dt);
        run.dashTime = Math.max(0, run.dashTime - dt);
        if (touchRef.current.jump) {
          touchRef.current.jump = false;
          if (run.grounded) { run.vy = 10.1; run.grounded = false; soundRef.current?.("start"); }
        }
        if (touchRef.current.grapple) { touchRef.current.grapple = false; tryGrapple(); }
        if (touchRef.current.dash) { touchRef.current.dash = false; tryDash(); }

        const input = inputNow(); const air = run.grounded ? 1 : 0.58;
        const speed = run.dashTime > 0 ? 13.5 : 8.4;
        run.vx += (input.side * speed - run.vx) * Math.min(1, dt * 7.5 * air);
        run.vz += (-input.forward * speed - run.vz) * Math.min(1, dt * 6.5 * air);
        if (run.grapple) {
          run.grappleTime -= dt;
          const pull = new THREE.Vector3(run.grapple.pos.x - run.x, run.grapple.pos.y - run.y - 1.2, run.grapple.pos.z - run.z);
          const dist = Math.max(0.01, pull.length()); pull.normalize();
          run.vx += pull.x * 26 * dt; run.vy += pull.y * 26 * dt; run.vz += pull.z * 26 * dt;
          if (run.grappleTime <= 0 || dist < 2.1) {
            run.vx += pull.x * 2.2; run.vy += pull.y * 1.2; run.vz += pull.z * 2.2; run.grapple = null;
          }
        }

        const oldY = run.y;
        if (!run.grounded) run.vy -= 23 * dt;
        run.x += run.vx * dt; run.z += run.vz * dt; run.y += run.vy * dt;
        let landing = null;
        if (run.vy <= 0) {
          for (let i = 0; i < roofs.length; i += 1) {
            const roof = roofs[i];
            if (Math.abs(run.x - roof.x) <= roof.w / 2 - 0.35 &&
                Math.abs(run.z - roof.z) <= roof.d / 2 - 0.35 &&
                oldY >= roof.top - 0.32 && run.y <= roof.top) {
              landing = { roof, index: i }; break;
            }
          }
        }
        if (landing) {
          run.y = landing.roof.top; run.vy = 0; run.grounded = true;
          if (landing.index > run.checkpoint) {
            run.checkpoint = landing.index; run.bonus += 180; soundRef.current?.("click");
          }
        } else if (run.grounded) {
          const safe = roofs.some((roof) =>
            Math.abs(run.x - roof.x) <= roof.w / 2 - 0.35 &&
            Math.abs(run.z - roof.z) <= roof.d / 2 - 0.35 && Math.abs(run.y - roof.top) < 0.3
          );
          if (!safe) { run.grounded = false; run.vy = 0; }
        }

        const chest = new THREE.Vector3(run.x, run.y + 1.1, run.z);
        gifts.forEach((gift) => {
          if (!gift.userData.collected && chest.distanceTo(gift.position) < 1.65) {
            gift.userData.collected = true; gift.visible = false; run.gifts += 1; run.bonus += 650;
            soundRef.current?.("start");
          }
          if (!gift.userData.collected) gift.rotation.y += dt * 0.85;
        });
        if (run.y < -7) {
          run.lives -= 1; run.penalty += 300;
          const safeRoof = roofs[run.checkpoint];
          run.x = safeRoof.x; run.y = safeRoof.top; run.z = safeRoof.z + safeRoof.d * 0.28;
          run.vx = 0; run.vy = 0; run.vz = 0; run.grounded = true; run.grapple = null;
          soundRef.current?.("click");
          if (run.lives <= 0) run.over = true;
        }
        const distance = Math.max(0, Math.min(116, routeStart - run.z));
        run.score = Math.max(0, initialScore + Math.floor(Math.max(0, distance - run.progressStart) * 4) + run.bonus - run.penalty);
        if (distance >= 111 && Math.abs(run.x) < 7 && run.grounded) {
          run.over = true; run.victory = true; soundRef.current?.("start");
        }
        if (run.time <= 0) run.over = true;

        const walking = Math.min(1, Math.hypot(run.vx, run.vz) / 8);
        run.walkTime += dt * (3 + walking * 10);
        santa.position.set(run.x, run.y, run.z);
        if (Math.hypot(run.vx, run.vz) > 0.25) santa.rotation.y = Math.atan2(run.vx, -run.vz) + Math.PI;
        santa.userData.legs[0].rotation.x = Math.sin(run.walkTime) * walking * 0.68;
        santa.userData.legs[1].rotation.x = -Math.sin(run.walkTime) * walking * 0.68;
        santa.userData.arms[0].rotation.x = -Math.sin(run.walkTime) * walking * 0.44;
        santa.userData.arms[1].rotation.x = Math.sin(run.walkTime) * walking * 0.44;
        tether.visible = Boolean(run.grapple);
        if (run.grapple) {
          const line = tether.geometry.attributes.position;
          line.setXYZ(0, run.x, run.y + 1.45, run.z);
          line.setXYZ(1, run.grapple.pos.x, run.grapple.pos.y, run.grapple.pos.z);
          line.needsUpdate = true; tether.geometry.computeBoundingSphere();
        }
        anchors.forEach((anchor, i) => {
          if (!anchor.used) {
            anchor.group.rotation.z = Math.sin(now * 0.0016 + i) * 0.12;
            anchor.group.position.y = ANCHORS[i][1] + Math.sin(now * 0.002 + i) * 0.14;
          }
        });
        beacon.rotation.y += dt * 0.55;
        beamMat.opacity = 0.1 + (Math.sin(now * 0.003) + 1) * 0.045;
        const snow = snowGeo.attributes.position.array;
        for (let i = 0; i < snowCount; i += 1) {
          snow[i * 3 + 1] -= dt * (settings?.snowIntensity === "Blizzard" ? 10 : 5.5);
          snow[i * 3] += Math.sin(now * 0.0005 + i) * dt * 0.4;
          if (snow[i * 3 + 1] < -5) {
            snow[i * 3 + 1] = 30; snow[i * 3 + 2] = run.z + 28 - Math.random() * 130;
          }
        }
        snowGeo.attributes.position.needsUpdate = true;
        cameraFollow.set(run.x * 0.52, run.y + 8.4, run.z + 16);
        camera.position.lerp(cameraFollow, Math.min(1, dt * 3.8));
        camera.lookAt(run.x * 0.48, run.y + 1.35, run.z - 8);
        if (run.frame % 6 === 0 || run.over) {
          setHud({
            score: run.score, time: run.time, gifts: run.gifts, lives: run.lives, distance,
            level: run.checkpoint + 1, dashReady: run.dashCooldown <= 0,
            over: run.over, victory: run.victory,
          });
        }
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
      const geometries = new Set(); const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [game.id, mode, savedRun, settings]);

  const earned = hud.victory ? (hud.time > 35 && hud.gifts >= 4 ? 3 : hud.time > 12 || hud.gifts >= 2 ? 2 : 1) : 0;
  const touchProps = (key) => ({
    onPointerDown: (event) => {
      event.preventDefault(); touchRef.current[key] = true;
      if (["jump", "grapple", "dash"].includes(key)) window.setTimeout(() => { touchRef.current[key] = false; }, 80);
    },
    onPointerUp: () => { touchRef.current[key] = false; },
    onPointerLeave: () => { touchRef.current[key] = false; },
    onPointerCancel: () => { touchRef.current[key] = false; },
  });
  const touchButton = (label, key) => (
    <button type="button" aria-label={label} {...touchProps(key)}
      className="ice-glass flex min-h-11 items-center justify-center rounded-xl px-3 text-xs font-black text-[#fff9eb] active:scale-95">
      {label}
    </button>
  );

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 py-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <button onClick={onExit} className="ice-glass flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#fff9eb]">
          <ArrowLeft className="h-4 w-4 text-[#f4c66a]" /> Lobby
        </button>
        <div className="royal-panel flex flex-wrap items-center justify-center gap-4 rounded-2xl px-4 py-2.5 text-xs font-bold">
          <span className={"flex items-center gap-1.5 " + (hud.time < 16 ? "text-rose-300" : "text-sky-100")}>
            <Clock3 className="h-4 w-4 text-[#f4c66a]" /> {Math.ceil(hud.time).toString().padStart(2, "0")}s
          </span>
          <span className="flex items-center gap-1.5 text-[#fde68a]"><Gift className="h-4 w-4" /> {hud.gifts}/6</span>
          <span className="flex items-center gap-1 text-rose-200">
            {[0, 1, 2].slice(0, hud.lives).map((heart) => <Heart key={heart} className="h-4 w-4 fill-rose-400 text-rose-300" />)}
          </span>
          <span className="flex items-center gap-1.5 text-sky-100"><Crosshair className="h-4 w-4 text-[#f4c66a]" /> {Math.floor(hud.distance)}m / 116m</span>
          <span className="font-mono text-sm text-[#fff9eb]">{hud.score.toLocaleString()} PTS</span>
        </div>
        <button onClick={() => onSaveCheckpoint(game.id, { mode: isStory ? "Story" : "Arcade", level: hud.level, score: hud.score })}
          className="ice-glass flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#fde68a]">
          <Save className="h-4 w-4" /> Save &amp; Pause
        </button>
      </div>

      <div className="royal-panel relative overflow-hidden rounded-[28px] p-1.5">
        <div ref={mountRef} className="h-[430px] w-full overflow-hidden rounded-[22px] sm:h-[570px]" />
        <div className="pointer-events-none absolute left-5 top-5 flex flex-col gap-1 rounded-xl border border-white/15 bg-[#061634]/75 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-100 backdrop-blur-md">
          <span className="text-[#fde68a]">Stage 06 • Rooftop Grapple</span>
          <span>{isStory ? "Story Delivery" : "Arcade Run"} • Checkpoint {hud.level}/6</span>
        </div>
        {!hud.over && <div className={"ice-glass absolute bottom-3 right-3 hidden items-center gap-2 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-wider sm:flex " + (hud.dashReady ? "text-[#fde68a]" : "text-sky-200/60")}>
          <Zap className="h-4 w-4" /> Dash {hud.dashReady ? "Ready" : "Recharging"}
        </div>}
        {hud.over && <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040e24]/86 p-6 text-center backdrop-blur-md">
          <Trophy className="mb-3 h-14 w-14 text-[#f4c66a]" />
          <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black text-transparent sm:text-5xl">
            {hud.victory ? "Dawn Delivery Complete!" : hud.lives <= 0 ? "Lost in the Blizzard" : "The Rooftop Route Closed"}
          </h2>
          <p className="mt-2 text-sm font-semibold text-sky-100 sm:text-base">
            {hud.victory ? "The last VIP gift reached its rooftop before sunrise." : "Catch your breath, then take another run at the route."}
          </p>
          <p className="mt-2 font-mono text-sm text-[#fde68a]">{hud.score.toLocaleString()} PTS • {hud.gifts} parcels • {Math.floor(hud.distance)}m</p>
          <button onClick={() => onFinishRun(game, { mode: isStory ? "Story" : "Arcade", score: hud.score, stars: hud.victory ? Math.max(1, earned) : 1 })}
            className="mt-6 rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-7 py-3 text-xs font-black uppercase tracking-[0.16em] text-[#061634] shadow-2xl transition hover:scale-105">
            Claim Score, Stars &amp; Candy Canes
          </button>
        </div>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-xs font-semibold text-sky-100/90">
        <span>Move <b className="text-[#fde68a]">WASD / Arrows</b></span>
        <span>Jump <b className="text-[#fde68a]">Space</b></span>
        <span>Grapple <b className="text-[#fde68a]">E near a gold ring</b></span>
        <span>Dash <b className="text-[#fde68a]">Shift</b></span>
        <span>Collect gifts and reach the final beacon.</span>
      </div>
      {!hud.over && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:hidden">
        {touchButton("Left", "left")}{touchButton("Forward", "forward")}{touchButton("Right", "right")}
        {touchButton("Jump", "jump")}{touchButton("Grapple", "grapple")}{touchButton("Dash", "dash")}{touchButton("Back", "back")}
      </div>}
    </div>
  );
}

