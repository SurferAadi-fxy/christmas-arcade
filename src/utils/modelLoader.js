import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
loader.setDRACOLoader(dracoLoader);

const promiseCache = new Map();

async function fetchAndNormalize(path, targetHeight, rotateY) {
  try {
    const res = await fetch(path, { method: "HEAD" });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || contentType.includes("text/html")) {
      return null;
    }

    const gltf = await loader.loadAsync(path);
    const root = gltf.scene;

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);

    const scale = targetHeight / Math.max(size.y, 0.001);
    root.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(root);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    root.position.x -= scaledCenter.x;
    root.position.z -= scaledCenter.z;
    root.position.y -= scaledBox.min.y;

    root.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const wrapper = new THREE.Group();
    wrapper.add(root);
    if (rotateY) wrapper.rotation.y = rotateY;
    return wrapper;
  } catch (err) {
    console.warn(`Could not load 3D model ${path}:`, err);
    return null;
  }
}

export async function loadGameModel(path, targetHeight = 2.5, rotateY = 0) {
  const key = `${path}|${targetHeight}|${rotateY}`;
  if (!promiseCache.has(key)) {
    promiseCache.set(key, fetchAndNormalize(path, targetHeight, rotateY));
  }
  const master = await promiseCache.get(key);
  return master ? master.clone(true) : null;
}