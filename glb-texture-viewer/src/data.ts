export interface Product {
  id: string;
  name: string;
  glb: string;
  textures: { name: string; url: string }[];
}

export const products: Product[] = [
  {
    id: 'always',
    name: 'Always',
    glb: '/models/Always_Black.glb',
    textures: [
      { name: 'Default', url: '/models/Always_240x170.png' },
    ],
  },
  {
    id: 'daily',
    name: 'Daily',
    glb: '/models/Daily_Black.glb',
    textures: [
      { name: 'Default', url: '/models/Daily_255x52.png' },
    ],
  },
  {
    id: 'doublewall',
    name: 'Double Wall',
    glb: '/models/DoubleWall_Ivory.glb',
    textures: [
      { name: 'Default', url: '/models/DoubleWall_253x55.png' },
    ],
  },
  {
    id: 'mono',
    name: 'Mono',
    glb: '/models/Mono_Black.glb',
    textures: [
      { name: 'Default', url: '/models/Mono_205x143.png' },
    ],
  },
  {
    id: 'uni-onetouch',
    name: 'Uni Onetouch',
    glb: '/models/UniOnetouch_Pink.glb',
    textures: [
      { name: 'Default', url: '/models/Uni-onetouch_215x120.png' },
    ],
  },
];
