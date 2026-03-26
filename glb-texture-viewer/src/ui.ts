import { loadGLB } from './loader';
import { replacePNG } from './texture';
import { saveImage, captureMultiAngle } from './exporter';
import { resetView, setBackgroundColor, toggleEnv, isEnvEnabled } from './viewer';
import { products, type Product } from './data';
import { initAR, startARSession, stopARSession } from './ar';

function hidePlaceholder() {
  const ph = document.getElementById('placeholder');
  if (ph) ph.style.display = 'none';
}

function setActiveProduct(id: string) {
  document.querySelectorAll('.product-item').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-id') === id);
  });
}

function renderProductList() {
  const list = document.getElementById('product-list')!;
  list.innerHTML = '';

  products.forEach((product: Product) => {
    const item = document.createElement('div');
    item.className = 'product-item';
    item.setAttribute('data-id', product.id);

    // Feature 2: 텍스처 썸네일 + Feature 3: 다중 텍스처 드롭다운
    const hasTextures = product.textures.length > 0;
    const firstTex = hasTextures ? product.textures[0] : null;

    let textureOptions = '';
    if (product.textures.length > 1) {
      textureOptions = product.textures
        .map((t, i) => `<option value="${i}">${t.name}</option>`)
        .join('');
    }

    item.innerHTML = `
      <div class="product-header">
        ${firstTex ? `<img class="tex-thumb" src="${firstTex.url}" alt="${product.name}" />` : ''}
        <span class="product-name">${product.name}</span>
        <div class="product-actions">
          <button class="btn-small btn-load" title="모델 로드">Load</button>
          <button class="btn-small btn-tex" title="텍스처 적용">Texture</button>
        </div>
      </div>
      ${product.textures.length > 1 ? `
        <select class="tex-select">${textureOptions}</select>
      ` : ''}
    `;

    const texSelect = item.querySelector('.tex-select') as HTMLSelectElement | null;

    // 모델 로드
    item.querySelector('.btn-load')!.addEventListener('click', () => {
      loadGLB(product.glb).then(() => {
        hidePlaceholder();
        setActiveProduct(product.id);
      });
    });

    // 텍스처 적용
    item.querySelector('.btn-tex')!.addEventListener('click', () => {
      if (!hasTextures) return;
      const idx = texSelect ? parseInt(texSelect.value) : 0;
      replacePNG(product.textures[idx].url);
    });

    // 더블클릭으로 모델+텍스처 한번에
    item.addEventListener('dblclick', () => {
      loadGLB(product.glb).then(() => {
        hidePlaceholder();
        setActiveProduct(product.id);
        if (hasTextures) {
          const idx = texSelect ? parseInt(texSelect.value) : 0;
          replacePNG(product.textures[idx].url);
        }
      });
    });

    list.appendChild(item);
  });
}

export function initUI() {
  // 제품 리스트 렌더링
  renderProductList();

  // GLB 파일 선택 (커스텀)
  const glbBtn = document.getElementById('btn-load-glb') as HTMLButtonElement;
  const glbInput = document.getElementById('input-glb') as HTMLInputElement;
  glbBtn.addEventListener('click', () => glbInput.click());
  glbInput.addEventListener('change', () => {
    const file = glbInput.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    loadGLB(url).then(hidePlaceholder);
  });

  // PNG 파일 선택 (커스텀)
  const pngBtn = document.getElementById('btn-load-png') as HTMLButtonElement;
  const pngInput = document.getElementById('input-png') as HTMLInputElement;
  pngBtn.addEventListener('click', () => pngInput.click());
  pngInput.addEventListener('change', () => {
    const file = pngInput.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    replacePNG(url);
  });

  // 이미지 저장
  const saveBtn = document.getElementById('btn-save') as HTMLButtonElement;
  saveBtn.addEventListener('click', saveImage);

  // 다각도 캡처 (Feature 5)
  const captureBtn = document.getElementById('btn-capture') as HTMLButtonElement;
  const captureSelect = document.getElementById('capture-count') as HTMLSelectElement;
  captureBtn.addEventListener('click', () => {
    const count = parseInt(captureSelect.value);
    captureBtn.disabled = true;
    captureBtn.textContent = '캡처 중...';
    captureMultiAngle(count).then(() => {
      captureBtn.disabled = false;
      captureBtn.textContent = '다각도 캡처';
    });
  });

  // 뷰 리셋
  const resetBtn = document.getElementById('btn-reset') as HTMLButtonElement;
  resetBtn.addEventListener('click', resetView);

  // HDRI 환경맵 토글 (Feature 4)
  const envToggle = document.getElementById('env-toggle') as HTMLInputElement;
  envToggle.checked = isEnvEnabled();
  envToggle.addEventListener('change', () => {
    toggleEnv(envToggle.checked);
  });

  // 배경색 피커
  const bgPicker = document.getElementById('bg-color') as HTMLInputElement;
  bgPicker.addEventListener('input', () => {
    setBackgroundColor(bgPicker.value);
  });

  // 드래그 & 드롭
  const canvas = document.getElementById('viewer-canvas') as HTMLCanvasElement;
  const dropOverlay = document.getElementById('drop-overlay') as HTMLDivElement;

  canvas.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropOverlay.classList.add('active');
  });

  canvas.addEventListener('dragleave', () => {
    dropOverlay.classList.remove('active');
  });

  canvas.addEventListener('drop', (e) => {
    e.preventDefault();
    dropOverlay.classList.remove('active');
    const file = e.dataTransfer?.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.name.toLowerCase().endsWith('.glb')) {
      loadGLB(url).then(hidePlaceholder);
    } else if (file.name.toLowerCase().endsWith('.png')) {
      replacePNG(url);
    }
  });

  // === AR 초기화 ===
  initARUI();
}

async function initARUI() {
  const arBtn = document.getElementById('btn-ar') as HTMLButtonElement;
  const arExitBtn = document.getElementById('ar-exit-btn') as HTMLButtonElement;

  const status = await initAR();

  if (status === 'supported') {
    arBtn.style.display = 'flex';
    arBtn.addEventListener('click', () => {
      startARSession();
    });
  } else if (status === 'needs-https') {
    // HTTPS 필요 안내 (개발 환경)
    arBtn.style.display = 'flex';
    arBtn.disabled = true;
    arBtn.title = 'AR은 HTTPS 환경에서만 사용 가능합니다';
    arBtn.textContent = '🔒 AR (HTTPS 필요)';
  }
  // 'unsupported'면 버튼 숨김 유지

  arExitBtn.addEventListener('click', () => {
    stopARSession();
  });
}
