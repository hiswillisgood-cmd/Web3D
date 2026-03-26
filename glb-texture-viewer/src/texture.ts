import * as THREE from 'three';
import { scene } from './viewer';

const textureLoader = new THREE.TextureLoader();
let previousTexture: THREE.Texture | null = null;

export async function replacePNG(url: string): Promise<void> {
  const tex = await textureLoader.loadAsync(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // glTF UV 좌표계

  // 이전 텍스처 메모리 해제
  if (previousTexture) {
    previousTexture.dispose();
  }
  previousTexture = tex;

  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      m.map = tex;
      m.needsUpdate = true;
    });
  });
}
