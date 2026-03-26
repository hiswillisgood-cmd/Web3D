import * as THREE from 'three';
import { renderer, scene, camera, controls } from './viewer';

export function saveImage() {
  renderer.render(scene, camera); // 최신 프레임 확정
  const canvas = renderer.domElement;
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `render_${Date.now()}.png`;
  a.click();
}

/**
 * 다각도 자동 캡처 (Feature 5)
 * 설정된 각도에서 자동으로 회전하며 PNG를 연속 저장
 */
export async function captureMultiAngle(angleCount: number = 4) {
  const target = controls.target.clone();
  const originalPos = camera.position.clone();
  const offset = originalPos.clone().sub(target);
  const radius = offset.length();
  const elevation = Math.atan2(offset.y - target.y, Math.sqrt(offset.x * offset.x + offset.z * offset.z));

  const angleStep = (Math.PI * 2) / angleCount;
  const labels = ['front', 'right', 'back', 'left', 'front-right', 'back-right', 'back-left', 'front-left'];

  for (let i = 0; i < angleCount; i++) {
    const angle = angleStep * i;
    const x = target.x + radius * Math.cos(elevation) * Math.sin(angle);
    const z = target.z + radius * Math.cos(elevation) * Math.cos(angle);
    const y = target.y + radius * Math.sin(elevation);

    camera.position.set(x, y, z);
    camera.lookAt(target);
    controls.update();
    renderer.render(scene, camera);

    // 잠시 대기 (렌더링 안정)
    await new Promise((r) => setTimeout(r, 100));
    renderer.render(scene, camera);

    const canvas = renderer.domElement;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    const label = labels[i] || `angle_${i}`;
    a.download = `capture_${label}_${Date.now()}.png`;
    a.click();

    // 다운로드 간격
    await new Promise((r) => setTimeout(r, 300));
  }

  // 원래 위치로 복귀
  camera.position.copy(originalPos);
  camera.lookAt(target);
  controls.update();
}
