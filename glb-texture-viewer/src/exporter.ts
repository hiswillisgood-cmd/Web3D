import { renderer, scene, camera } from './viewer';

export function saveImage() {
  renderer.render(scene, camera); // 최신 프레임 확정
  const canvas = renderer.domElement;
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `render_${Date.now()}.png`;
  a.click();
}
