import * as THREE from 'three';
import {
  scene,
  camera,
  renderer,
  controls,
  setControlsEnabled,
  saveSceneState,
  restoreSceneState,
} from './viewer';
import { cloneCurrentModel, getCurrentModel } from './loader';

// === 상태 ===
export type ARStatus = 'supported' | 'unsupported' | 'needs-https';

let arSession: XRSession | null = null;
let hitTestSource: XRHitTestSource | null = null;
let hitTestSourceRequested = false;
let reticle: THREE.Mesh | null = null;
let arModel: THREE.Group | null = null;
let shadowPlane: THREE.Mesh | null = null;
let localReferenceSpace: XRReferenceSpace | null = null;

// 터치 제스처 상태
let touchStartX = 0;
let lastPinchDist = 0;
let isRotating = false;

// === 초기화 ===

export async function initAR(): Promise<ARStatus> {
  if (!navigator.xr) {
    // HTTPS가 아닌 환경에서는 navigator.xr 자체가 없을 수 있음
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
      return 'needs-https';
    }
    return 'unsupported';
  }

  try {
    const supported = await navigator.xr.isSessionSupported('immersive-ar');
    return supported ? 'supported' : 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export function isARActive(): boolean {
  return arSession !== null;
}

// === 세션 시작 ===

export async function startARSession(): Promise<void> {
  if (arSession) return;
  if (!getCurrentModel()) {
    alert('먼저 제품 모델을 로드해주세요.');
    return;
  }

  // 기존 scene 상태 저장
  saveSceneState();

  // AR 오버레이 요소
  const overlay = document.getElementById('ar-overlay')!;
  overlay.style.display = 'flex';

  // XR 세션 요청
  const session = await navigator.xr!.requestSession('immersive-ar', {
    requiredFeatures: ['hit-test'],
    optionalFeatures: ['dom-overlay', 'light-estimation'],
    domOverlay: { root: overlay },
  });

  arSession = session;

  // 렌더러 XR 설정
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local');
  await renderer.xr.setSession(session);

  // scene을 AR용으로 전환 (배경 투명)
  scene.background = null;
  scene.environment = null;

  // OrbitControls 비활성화
  setControlsEnabled(false);

  // 기존 모델 숨기기
  const originalModel = getCurrentModel();
  if (originalModel) originalModel.visible = false;

  // Reticle 생성
  createReticle();

  // 안내 텍스트 표시
  const instructions = document.getElementById('ar-instructions')!;
  instructions.style.display = 'block';
  instructions.style.opacity = '1';

  // reference space 저장
  localReferenceSpace = await session.requestReferenceSpace('local');

  // hit-test 초기화 플래그
  hitTestSourceRequested = false;
  hitTestSource = null;

  // XR 애니메이션 루프 설정
  renderer.setAnimationLoop(onXRFrame);

  // select 이벤트 (화면 탭)
  session.addEventListener('select', onSelect);

  // 터치 제스처 등록
  overlay.addEventListener('touchstart', onTouchStart, { passive: false });
  overlay.addEventListener('touchmove', onTouchMove, { passive: false });
  overlay.addEventListener('touchend', onTouchEnd);

  // 세션 종료 이벤트
  session.addEventListener('end', onSessionEnd);
}

// === 세션 종료 ===

export function stopARSession() {
  if (arSession) {
    arSession.end();
  }
}

function onSessionEnd() {
  // XR 비활성화
  renderer.xr.enabled = false;

  // scene 상태 복원
  restoreSceneState();

  // 기존 모델 다시 표시
  const originalModel = getCurrentModel();
  if (originalModel) originalModel.visible = true;

  // AR 요소 제거
  if (reticle) {
    scene.remove(reticle);
    reticle.geometry.dispose();
    (reticle.material as THREE.Material).dispose();
    reticle = null;
  }

  if (arModel) {
    scene.remove(arModel);
    arModel = null;
  }

  if (shadowPlane) {
    scene.remove(shadowPlane);
    shadowPlane.geometry.dispose();
    (shadowPlane.material as THREE.Material).dispose();
    shadowPlane = null;
  }

  // Controls 복원
  setControlsEnabled(true);

  // UI 복원
  const overlay = document.getElementById('ar-overlay')!;
  overlay.style.display = 'none';

  // 터치 이벤트 제거
  overlay.removeEventListener('touchstart', onTouchStart);
  overlay.removeEventListener('touchmove', onTouchMove);
  overlay.removeEventListener('touchend', onTouchEnd);

  // 일반 애니메이션 루프 복원
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  // 상태 초기화
  arSession = null;
  hitTestSource = null;
  hitTestSourceRequested = false;
  localReferenceSpace = null;
}

// === Reticle ===

function createReticle() {
  const geometry = new THREE.RingGeometry(0.05, 0.07, 32).rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  reticle = new THREE.Mesh(geometry, material);
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);
}

// === XR 프레임 루프 ===

function onXRFrame(_time: number, frame: XRFrame) {
  if (!arSession || !localReferenceSpace) return;

  // Hit-test source 요청 (최초 1회)
  if (!hitTestSourceRequested) {
    hitTestSourceRequested = true;
    arSession.requestReferenceSpace('viewer').then(async (viewerSpace) => {
      const fn = arSession?.requestHitTestSource;
      if (fn && arSession) {
        hitTestSource = await fn.call(arSession, { space: viewerSpace }) ?? null;
      }
    });
  }

  // Hit-test 결과 처리
  if (hitTestSource) {
    const results = frame.getHitTestResults(hitTestSource);
    if (results.length > 0) {
      const hit = results[0];
      const pose = hit.getPose(localReferenceSpace);
      if (pose && reticle) {
        reticle.visible = !arModel; // 모델 배치 후엔 reticle 숨김
        reticle.matrix.fromArray(pose.transform.matrix);
      }
    } else {
      if (reticle) reticle.visible = false;
    }
  }

  renderer.render(scene, camera);
}

// === 모델 배치 ===

function onSelect() {
  if (!reticle || !reticle.visible) return;

  if (!arModel) {
    // 첫 배치: 모델 clone
    arModel = cloneCurrentModel();
    if (!arModel) return;

    // 실물 크기로 스케일링
    fitModelToRealWorldSize(arModel);

    // reticle 위치에 배치
    arModel.position.setFromMatrixPosition(reticle.matrix);
    arModel.quaternion.setFromRotationMatrix(reticle.matrix);

    scene.add(arModel);

    // 바닥 그림자 추가
    createShadowPlane(arModel.position);

    // 안내 텍스트 페이드아웃
    const instructions = document.getElementById('ar-instructions');
    if (instructions) {
      instructions.style.transition = 'opacity 1s';
      instructions.style.opacity = '0';
      setTimeout(() => {
        instructions.style.display = 'none';
      }, 1000);
    }
  } else {
    // 재배치
    arModel.position.setFromMatrixPosition(reticle.matrix);
    if (shadowPlane) {
      shadowPlane.position.copy(arModel.position);
      shadowPlane.position.y += 0.001;
    }
  }
}

// === 실물 크기 보정 ===

function fitModelToRealWorldSize(model: THREE.Group) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const currentHeight = size.y;

  // 기본 텀블러 높이 0.2m (20cm)
  const targetHeight = 0.2;
  const scale = targetHeight / currentHeight;

  model.scale.setScalar(scale);

  // 바닥 정렬 (모델 하단이 배치면에 닿도록)
  box.setFromObject(model);
  const bottomOffset = box.min.y;
  model.position.y -= bottomOffset;
}

// === 바닥 그림자 ===

function createShadowPlane(position: THREE.Vector3) {
  if (shadowPlane) {
    scene.remove(shadowPlane);
    shadowPlane.geometry.dispose();
    (shadowPlane.material as THREE.Material).dispose();
  }

  const geometry = new THREE.CircleGeometry(0.15, 32);
  const material = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
  });
  shadowPlane = new THREE.Mesh(geometry, material);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.copy(position);
  shadowPlane.position.y += 0.001; // z-fighting 방지
  scene.add(shadowPlane);
}

// === 터치 제스처 ===

function onTouchStart(e: TouchEvent) {
  if (!arModel) return;

  if (e.touches.length === 1) {
    isRotating = true;
    touchStartX = e.touches[0].clientX;
      } else if (e.touches.length === 2) {
    isRotating = false;
    lastPinchDist = getPinchDistance(e.touches);
  }
}

function onTouchMove(e: TouchEvent) {
  if (!arModel) return;
  e.preventDefault();

  if (e.touches.length === 1 && isRotating) {
    // 한 손가락 드래그 → Y축 회전
    const deltaX = e.touches[0].clientX - touchStartX;
    arModel.rotation.y += deltaX * 0.01;
    touchStartX = e.touches[0].clientX;
      } else if (e.touches.length === 2) {
    // 두 손가락 핀치 → 크기 조절
    const pinchDist = getPinchDistance(e.touches);
    if (lastPinchDist > 0) {
      const scaleFactor = pinchDist / lastPinchDist;
      const newScale = arModel.scale.x * scaleFactor;
      // 0.5배 ~ 3배 제한
      const clampedScale = Math.max(0.05, Math.min(0.6, newScale));
      arModel.scale.setScalar(clampedScale);
    }
    lastPinchDist = pinchDist;
  }
}

function onTouchEnd(e: TouchEvent) {
  if (e.touches.length === 0) {
    isRotating = false;
  }
  if (e.touches.length < 2) {
    lastPinchDist = 0;
  }
}

function getPinchDistance(touches: TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
}
