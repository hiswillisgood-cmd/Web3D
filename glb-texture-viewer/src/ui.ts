import { loadGLB } from './loader';
import { replacePNG } from './texture';
import { saveImage } from './exporter';
import { resetView, setBackgroundColor } from './viewer';
import { products, type Product } from './data';

let activeProductId: string | null = null;
void activeProductId; // used in setActiveProduct

function hidePlaceholder() {
  const ph = document.getElementById('placeholder');
  if (ph) ph.style.display = 'none';
}

function setActiveProduct(id: string) {
  activeProductId = id;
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

    item.innerHTML = `
      <div class="product-info">
        <span class="product-name">${product.name}</span>
        <div class="product-actions">
          <button class="btn-small btn-load" title="모델 로드">Load</button>
          <button class="btn-small btn-tex" title="텍스처 적용">Texture</button>
        </div>
      </div>
    `;

    // 모델 로드
    item.querySelector('.btn-load')!.addEventListener('click', () => {
      loadGLB(product.glb).then(() => {
        hidePlaceholder();
        setActiveProduct(product.id);
      });
    });

    // 텍스처 적용
    item.querySelector('.btn-tex')!.addEventListener('click', () => {
      if (product.textures.length > 0) {
        replacePNG(product.textures[0]);
      }
    });

    // 더블클릭으로 모델+텍스처 한번에
    item.addEventListener('dblclick', () => {
      loadGLB(product.glb).then(() => {
        hidePlaceholder();
        setActiveProduct(product.id);
        if (product.textures.length > 0) {
          replacePNG(product.textures[0]);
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

  // 뷰 리셋
  const resetBtn = document.getElementById('btn-reset') as HTMLButtonElement;
  resetBtn.addEventListener('click', resetView);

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
}
