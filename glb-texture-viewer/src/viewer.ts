import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export let scene: THREE.Scene;
export let camera: THREE.PerspectiveCamera;
export let renderer: THREE.WebGLRenderer;
export let controls: OrbitControls;

let envEnabled = true;

// AR용 scene 상태 저장/복원
interface SceneState {
  background: THREE.Color | THREE.Texture | THREE.CubeTexture | null;
  environment: THREE.Texture | null;
}

let savedSceneState: SceneState | null = null;

export function initViewer(canvas: HTMLCanvasElement) {
  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);

  // Camera
  const container = canvas.parentElement!;
  camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.01,
    1000
  );
  camera.position.set(0, 1, 3);

  // Renderer (XR 호환)
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true, // PNG 저장 필수
    alpha: true, // AR 카메라 배경 투과용
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(container.clientWidth, container.clientHeight);

  // HDRI 환경맵 (Feature 4)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTexture = pmremGenerator.fromScene(roomEnv).texture;
  scene.environment = envTexture;
  roomEnv.dispose();

  // Lighting (환경맵 보조)
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
  directionalLight.position.set(2, 4, 3);
  scene.add(directionalLight);

  // Controls
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enablePan = true;
  controls.autoRotate = false;

  // Resize
  window.addEventListener('resize', onResize);

  // XR 호환 애니메이션 루프 (setAnimationLoop 사용)
  renderer.setAnimationLoop(animate);
}

function onResize() {
  const container = renderer.domElement.parentElement!;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

function animate() {
  controls.update();
  renderer.render(scene, camera);
}

export function setBackgroundColor(color: string) {
  scene.background = new THREE.Color(color);
}

export function resetView() {
  controls.reset();
}

export function isEnvEnabled() {
  return envEnabled;
}

export function toggleEnv(enabled: boolean) {
  envEnabled = enabled;
  if (enabled) {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv).texture;
    roomEnv.dispose();
  } else {
    scene.environment = null;
  }
}

// === AR 지원 함수 ===

export function setControlsEnabled(enabled: boolean) {
  controls.enabled = enabled;
}

export function saveSceneState(): SceneState {
  savedSceneState = {
    background: scene.background as SceneState['background'],
    environment: scene.environment,
  };
  return savedSceneState;
}

export function restoreSceneState() {
  if (savedSceneState) {
    scene.background = savedSceneState.background;
    scene.environment = savedSceneState.environment;
    savedSceneState = null;
  }
}
