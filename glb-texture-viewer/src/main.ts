import { initViewer } from './viewer';
import { initUI } from './ui';
import { fetchProducts, setProducts } from './data';
import './style.css';

async function main() {
  const canvas = document.getElementById('viewer-canvas') as HTMLCanvasElement;
  initViewer(canvas);

  // DB에서 제품 데이터 로드 (실패 시 폴백)
  const products = await fetchProducts();
  setProducts(products);

  initUI();
}

main();

