import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const MODEL_URL = new URL("./assets/curry_figurine.glb", import.meta.url).href;

const canvas = document.getElementById("scene-canvas");
const loadingOverlay = document.getElementById("loading-overlay");
const progressBar = document.getElementById("progress-bar");
const loadingStatus = document.getElementById("loading-status");
const toastEl = document.getElementById("toast");

const statVerts = document.getElementById("stat-verts");
const statTris = document.getElementById("stat-tris");
const statSize = document.getElementById("stat-size");

const toggleRotate = document.getElementById("toggle-rotate");
const rotateSpeedInput = document.getElementById("rotate-speed");
const speedValue = document.getElementById("speed-value");
const toggleWireframe = document.getElementById("toggle-wireframe");
const btnScreenshot = document.getElementById("btn-screenshot");

const controlsPanel = document.getElementById("controls-panel");
const mobileToggleBtn = document.getElementById("mobile-controls-toggle");
const mobileCloseBtn = document.getElementById("mobile-controls-close");

let shotBgMode = "current";
let activePreset = "studio";

// Renderer (alpha + preserveDrawingBuffer enabled for transparent/current HD PNG capture)
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();

// Subtle offline procedural environment via RoomEnvironment
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
pmrem.dispose();

// Camera & OrbitControls
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.01, 20);
camera.position.set(0.0, 0.14, 0.50);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.2;
controls.minDistance = 0.18;
controls.maxDistance = 1.4;
controls.maxPolarAngle = Math.PI * 0.505;
controls.target.set(0, 0.095, 0);

// Soft shadow-receiving floor disc
const shadowPlane = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 64),
  new THREE.ShadowMaterial({ opacity: 0.28 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = 0.0002;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);

// Three-point lighting rig
const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x3b4d70, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.1);
keyLight.position.set(0.45, 0.72, 0.55);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 2.5;
const sc = 0.18;
keyLight.shadow.camera.left = -sc;
keyLight.shadow.camera.right = sc;
keyLight.shadow.camera.top = sc;
keyLight.shadow.camera.bottom = -sc;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xd8e6ff, 0.95);
fillLight.position.set(-0.5, 0.35, 0.4);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffe7a8, 1.15);
rimLight.position.set(-0.15, 0.48, -0.58);
scene.add(rimLight);

const spotAccent = new THREE.SpotLight(0xffd35c, 0, 2.2, Math.PI / 5, 0.55, 1.4);
spotAccent.position.set(0, 0.9, 0.18);
scene.add(spotAccent);

// Lighting presets
const LIGHTING_PRESETS = {
  studio: {
    exposure: 1.04,
    envIntensity: 0.72,
    hemi: { sky: 0xffffff, ground: 0x5c6d88, intensity: 0.92 },
    key: { color: 0xfffaf2, intensity: 2.0, pos: [0.45, 0.72, 0.55] },
    fill: { color: 0xdce8ff, intensity: 1.0, pos: [-0.52, 0.35, 0.42] },
    rim: { color: 0xfff2d6, intensity: 1.0, pos: [0.1, 0.46, -0.55] },
    spot: 0.0,
    shadowOpacity: 0.22,
  },
  chase: {
    exposure: 1.12,
    envIntensity: 0.52,
    hemi: { sky: 0x8cb6ff, ground: 0x0a1c3b, intensity: 0.52 },
    key: { color: 0xfff3d4, intensity: 2.6, pos: [0.28, 0.88, 0.46] },
    fill: { color: 0x3b76e8, intensity: 1.15, pos: [-0.58, 0.3, 0.36] },
    rim: { color: 0xffc72c, intensity: 2.2, pos: [-0.25, 0.42, -0.56] },
    spot: 3.4,
    shadowOpacity: 0.46,
  },
  warm: {
    exposure: 1.08,
    envIntensity: 0.62,
    hemi: { sky: 0xffe4be, ground: 0x3e2a1b, intensity: 0.7 },
    key: { color: 0xffcf94, intensity: 2.45, pos: [0.48, 0.64, 0.48] },
    fill: { color: 0xe6d4c0, intensity: 0.78, pos: [-0.46, 0.28, 0.42] },
    rim: { color: 0xffb357, intensity: 1.45, pos: [0.0, 0.42, -0.52] },
    spot: 1.2,
    shadowOpacity: 0.36,
  },
};

function applyLightingPreset(name) {
  const p = LIGHTING_PRESETS[name];
  if (!p) return;
  activePreset = name;
  document.body.dataset.preset = name;

  renderer.toneMappingExposure = p.exposure;
  scene.environmentIntensity = p.envIntensity;

  hemiLight.color.setHex(p.hemi.sky);
  hemiLight.groundColor.setHex(p.hemi.ground);
  hemiLight.intensity = p.hemi.intensity;

  keyLight.color.setHex(p.key.color);
  keyLight.intensity = p.key.intensity;
  keyLight.position.set(...p.key.pos);

  fillLight.color.setHex(p.fill.color);
  fillLight.intensity = p.fill.intensity;
  fillLight.position.set(...p.fill.pos);

  rimLight.color.setHex(p.rim.color);
  rimLight.intensity = p.rim.intensity;
  rimLight.position.set(...p.rim.pos);

  spotAccent.intensity = p.spot;
  shadowPlane.material.opacity = p.shadowOpacity;

  document.querySelectorAll("[data-light]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.light === name);
  });
}

applyLightingPreset("studio");

// Camera preset transitions
let modelCenterY = 0.095;
let cameraDist = 0.50;
let lastModelSize = null;
let animState = null;

function computeCameraDist(size) {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfV = Math.tan(vFov * 0.5);
  const tanHalfH = tanHalfV * aspect;

  if (aspect < 0.85) {
    // Portrait / phone viewports: ensure both height and pedestal width fit comfortably
    const distForHeight = size.y / (2 * tanHalfV * 0.52);
    const maxHoriz = Math.max(size.x, size.z);
    const distForWidth = maxHoriz / (2 * tanHalfH * 0.72);
    return Math.max(distForHeight, distForWidth, size.y * 2.55, size.x * 2.9, 0.44);
  }

  const distForHeight = size.y / (2 * tanHalfV * 0.64);
  return Math.max(distForHeight, size.y * 2.32, size.x * 2.7, 0.42);
}

function getCameraPresets() {
  const d = cameraDist;
  const t = new THREE.Vector3(0, modelCenterY, 0);
  return {
    front: { pos: new THREE.Vector3(0, modelCenterY + d * 0.09, d), target: t },
    back: { pos: new THREE.Vector3(0, modelCenterY + d * 0.09, -d), target: t },
    left: { pos: new THREE.Vector3(-d, modelCenterY + d * 0.09, 0), target: t },
    right: { pos: new THREE.Vector3(d, modelCenterY + d * 0.09, 0), target: t },
    top: { pos: new THREE.Vector3(0, modelCenterY + d * 0.96, d * 0.24), target: t },
    reset: { pos: new THREE.Vector3(d * 0.56, modelCenterY + d * 0.24, d * 0.80), target: t },
  };
}

function goToCameraPreset(key) {
  const preset = getCameraPresets()[key];
  if (!preset) return;
  animState = {
    startPos: camera.position.clone(),
    endPos: preset.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: preset.target.clone(),
    startTime: performance.now(),
    duration: 550,
  };
  document.querySelectorAll("[data-cam]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cam === key);
  });
}

// Track wireframe toggle across all loaded meshes
const loadedMaterials = [];

function setWireframe(enabled) {
  for (const mat of loadedMaterials) {
    mat.wireframe = enabled;
    mat.needsUpdate = true;
  }
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// Mobile controls drawer toggle
function setMobileDrawerOpen(open) {
  if (!controlsPanel || !mobileToggleBtn) return;
  controlsPanel.classList.toggle("open", open);
  mobileToggleBtn.classList.toggle("is-hidden", open);
  mobileToggleBtn.setAttribute("aria-expanded", String(open));
}

if (mobileToggleBtn) {
  mobileToggleBtn.addEventListener("click", () => setMobileDrawerOpen(true));
}
if (mobileCloseBtn) {
  mobileCloseBtn.addEventListener("click", () => setMobileDrawerOpen(false));
}

// Load GLB model
async function fetchFileSizeMB(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    const bytes = Number(res.headers.get("content-length"));
    if (bytes > 0) return (bytes / (1024 * 1024)).toFixed(2);
  } catch {
    // ignore
  }
  return null;
}

const loader = new GLTFLoader();
fetchFileSizeMB(MODEL_URL).then((mb) => {
  if (mb) statSize.textContent = `${mb} MB`;
});

loader.load(
  MODEL_URL,
  (gltf) => {
    const root = gltf.scene;
    let totalVerts = 0;
    let totalTris = 0;

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const geo = obj.geometry;
      if (geo?.attributes?.position) {
        totalVerts += geo.attributes.position.count;
      }
      if (geo?.index) {
        totalTris += geo.index.count / 3;
      } else if (geo?.attributes?.position) {
        totalTris += geo.attributes.position.count / 3;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && !loadedMaterials.includes(m)) {
          loadedMaterials.push(m);
        }
      }
    });

    // Center X/Z and place bottom on Y = 0
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;
    scene.add(root);

    lastModelSize = size;
    modelCenterY = size.y * 0.49;
    cameraDist = computeCameraDist(size);
    controls.minDistance = size.y * 0.85;
    controls.maxDistance = Math.max(size.y * 6.0, cameraDist * 2.2);

    const resetP = getCameraPresets().reset;
    camera.position.copy(resetP.pos);
    controls.target.copy(resetP.target);
    controls.update();

    statVerts.textContent = totalVerts.toLocaleString("en-US");
    statTris.textContent = Math.round(totalTris).toLocaleString("en-US");

    progressBar.style.width = "100%";
    loadingStatus.textContent = "加载完成！";
    setTimeout(() => loadingOverlay.classList.add("hidden"), 250);
  },
  (xhr) => {
    if (xhr.lengthComputable && xhr.total > 0) {
      const pct = Math.min(96, Math.max(8, (xhr.loaded / xhr.total) * 96));
      progressBar.style.width = `${pct.toFixed(1)}%`;
      const loadedMB = (xhr.loaded / (1024 * 1024)).toFixed(1);
      const totalMB = (xhr.total / (1024 * 1024)).toFixed(1);
      loadingStatus.textContent = `正在读取模型 ${loadedMB} / ${totalMB} MB`;
      if (!statSize.textContent || statSize.textContent === "—") {
        statSize.textContent = `${totalMB} MB`;
      }
    } else {
      const loadedMB = (xhr.loaded / (1024 * 1024)).toFixed(1);
      loadingStatus.textContent = `正在读取模型 ${loadedMB} MB…`;
    }
  },
  (err) => {
    console.error("Failed to load GLB:", err);
    loadingStatus.textContent = "模型加载失败，请确认 assets/curry_figurine.glb 存在。";
  }
);

// Wire up UI controls
document.querySelectorAll("[data-light]").forEach((btn) => {
  btn.addEventListener("click", () => applyLightingPreset(btn.dataset.light));
});

document.querySelectorAll("[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => goToCameraPreset(btn.dataset.cam));
});

toggleRotate.addEventListener("change", () => {
  controls.autoRotate = toggleRotate.checked;
});

rotateSpeedInput.addEventListener("input", () => {
  const v = Number(rotateSpeedInput.value);
  controls.autoRotateSpeed = v;
  speedValue.textContent = `${v.toFixed(1)}x`;
});

toggleWireframe.addEventListener("change", () => {
  setWireframe(toggleWireframe.checked);
});

document.querySelectorAll("[data-shot-bg]").forEach((btn) => {
  btn.addEventListener("click", () => {
    shotBgMode = btn.dataset.shotBg;
    document.querySelectorAll("[data-shot-bg]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
  });
});

function captureScreenshot() {
  const w = renderer.domElement.width;
  const h = renderer.domElement.height;
  const prevShadowVis = shadowPlane.visible;

  if (shotBgMode === "transparent") {
    shadowPlane.visible = false;
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL("image/png");
    shadowPlane.visible = prevShadowVis;
    downloadDataUrl(dataUrl, `curry30_figurine_${activePreset}_transparent.png`);
    showToast("已导出透明背景高清 PNG");
    return;
  }

  // Composite CSS backdrop gradient + WebGL canvas onto an offscreen canvas
  renderer.render(scene, camera);
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const ctx = off.getContext("2d");
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.32, w * 0.05, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
  if (activePreset === "studio") {
    grad.addColorStop(0, "#dee8f8");
    grad.addColorStop(0.55, "#9ab2d6");
    grad.addColorStop(1, "#1d428a");
  } else if (activePreset === "chase") {
    grad.addColorStop(0, "#4a4320");
    grad.addColorStop(0.42, "#12306b");
    grad.addColorStop(1, "#001024");
  } else {
    grad.addColorStop(0, "#c89b6e");
    grad.addColorStop(0.55, "#5c4130");
    grad.addColorStop(1, "#1a1414");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(renderer.domElement, 0, 0, w, h);
  downloadDataUrl(off.toDataURL("image/png"), `curry30_figurine_${activePreset}.png`);
  showToast("已导出当前背景高清 PNG");
}

function downloadDataUrl(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

btnScreenshot.addEventListener("click", captureScreenshot);

window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") {
    goToCameraPreset("reset");
  } else if (e.key === "Escape") {
    setMobileDrawerOpen(false);
  }
});

let lastAspectIsPortrait = window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  if (lastModelSize) {
    cameraDist = computeCameraDist(lastModelSize);
    controls.maxDistance = Math.max(lastModelSize.y * 6.0, cameraDist * 2.2);
    const isPortrait = w / Math.max(1, h) < 0.85;
    if (isPortrait !== lastAspectIsPortrait) {
      lastAspectIsPortrait = isPortrait;
      const resetP = getCameraPresets().reset;
      camera.position.copy(resetP.pos);
      controls.target.copy(resetP.target);
      controls.update();
    }
  }
});

// Animation loop
function animate(now) {
  requestAnimationFrame(animate);

  if (animState) {
    const t = Math.min(1, (now - animState.startTime) / animState.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(animState.startPos, animState.endPos, ease);
    controls.target.lerpVectors(animState.startTarget, animState.endTarget, ease);
    if (t >= 1) animState = null;
  }

  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
