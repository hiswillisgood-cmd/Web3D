export interface Product {
  id: string;
  name: string;
  glb: string;
  textures: { name: string; url: string }[];
  /** AR 모드에서 실물 높이 (미터). 기본값 0.2m */
  realWorldHeight?: number;
}

// 하드코딩 폴백 (DB 연결 실패 시)
const fallbackProducts: Product[] = [
  {
    id: 'always',
    name: 'Always',
    glb: '/models/Always_Black.glb',
    textures: [{ name: 'Default', url: '/models/Always_240x170.png' }],
    realWorldHeight: 0.22,
  },
  {
    id: 'daily',
    name: 'Daily',
    glb: '/models/Daily_Black.glb',
    textures: [{ name: 'Default', url: '/models/Daily_255x52.png' }],
    realWorldHeight: 0.18,
  },
  {
    id: 'doublewall',
    name: 'Double Wall',
    glb: '/models/DoubleWall_Ivory.glb',
    textures: [{ name: 'Default', url: '/models/DoubleWall_253x55.png' }],
    realWorldHeight: 0.15,
  },
  {
    id: 'mono',
    name: 'Mono',
    glb: '/models/Mono_Black.glb',
    textures: [{ name: 'Default', url: '/models/Mono_205x143.png' }],
    realWorldHeight: 0.20,
  },
  {
    id: 'uni-onetouch',
    name: 'Uni Onetouch',
    glb: '/models/UniOnetouch_Pink.glb',
    textures: [{ name: 'Default', url: '/models/Uni-onetouch_215x120.png' }],
    realWorldHeight: 0.21,
  },
];

export async function fetchProducts(): Promise<Product[]> {
  try {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: Product[] = await res.json();
    console.log(`[Data] DB에서 ${data.length}개 제품 로드`);
    return data;
  } catch (err) {
    console.warn('[Data] API 연결 실패, 폴백 데이터 사용:', err);
    return fallbackProducts;
  }
}

// 동기 접근용 (기존 코드 호환)
export let products: Product[] = [...fallbackProducts];

export function setProducts(list: Product[]) {
  products = list;
}
