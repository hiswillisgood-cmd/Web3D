import pool, { initDB } from './db.js';

const products = [
  {
    id: 'always',
    name: 'Always',
    glb: '/models/Always_Black.glb',
    realWorldHeight: 0.22,
    textures: [{ name: 'Default', url: '/models/Always_240x170.png' }],
  },
  {
    id: 'daily',
    name: 'Daily',
    glb: '/models/Daily_Black.glb',
    realWorldHeight: 0.18,
    textures: [{ name: 'Default', url: '/models/Daily_255x52.png' }],
  },
  {
    id: 'doublewall',
    name: 'Double Wall',
    glb: '/models/DoubleWall_Ivory.glb',
    realWorldHeight: 0.15,
    textures: [{ name: 'Default', url: '/models/DoubleWall_253x55.png' }],
  },
  {
    id: 'mono',
    name: 'Mono',
    glb: '/models/Mono_Black.glb',
    realWorldHeight: 0.2,
    textures: [{ name: 'Default', url: '/models/Mono_205x143.png' }],
  },
  {
    id: 'uni-onetouch',
    name: 'Uni Onetouch',
    glb: '/models/UniOnetouch_Pink.glb',
    realWorldHeight: 0.21,
    textures: [{ name: 'Default', url: '/models/Uni-onetouch_215x120.png' }],
  },
];

async function seed() {
  try {
    await initDB();

    // 기존 데이터 초기화
    await pool.query('DELETE FROM textures');
    await pool.query('DELETE FROM products');

    for (const p of products) {
      await pool.query(
        `INSERT INTO products (id, name, glb_path, real_world_height)
         VALUES ($1, $2, $3, $4)`,
        [p.id, p.name, p.glb, p.realWorldHeight]
      );

      for (let i = 0; i < p.textures.length; i++) {
        const t = p.textures[i];
        await pool.query(
          `INSERT INTO textures (product_id, name, url, sort_order)
           VALUES ($1, $2, $3, $4)`,
          [p.id, t.name, t.url, i]
        );
      }
    }

    console.log(`[Seed] ${products.length}개 제품 시딩 완료`);
    await pool.end();
  } catch (err) {
    console.error('[Seed] 실패:', err);
    process.exit(1);
  }
}

seed();
