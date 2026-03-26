import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { scene, camera, controls } from './viewer';

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
dracoLoader.setDecoderConfig({ type: 'js' });

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
let currentModel: THREE.Group | null = null;

export function loadGLB(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        // 기존 모델 제거
        if (currentModel) {
          scene.remove(currentModel);
          currentModel.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry.dispose();
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                m.map?.dispose();
                m.dispose();
              });
            }
          });
        }

        currentModel = gltf.scene;
        scene.add(currentModel);
        fitCameraToObject(currentModel);
        resolve(currentModel);
      },
      undefined,
      (error) => reject(error)
    );
  });
}

function fitCameraToObject(object: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(object);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const fov = camera.fov * (Math.PI / 180);
  let cameraDistance = maxDim / (2 * Math.tan(fov / 2));
  cameraDistance *= 1.5; // 여유 공간

  controls.target.copy(center);
  camera.position.copy(center);
  camera.position.z += cameraDistance;

  // near / far 자동 조정
  camera.near = cameraDistance / 100;
  camera.far = cameraDistance * 100;
  camera.updateProjectionMatrix();

  // OrbitControls 줌 제한
  controls.minDistance = maxDim * 0.5;
  controls.maxDistance = maxDim * 10;
  controls.update();

  // 현재 상태를 저장 → resetView() 시 이 위치로 복귀
  controls.saveState();
}

export function getCurrentModel(): THREE.Group | null {
  return currentModel;
}

export function cloneCurrentModel(): THREE.Group | null {
  if (!currentModel) return null;
  return currentModel.clone(true);
}
