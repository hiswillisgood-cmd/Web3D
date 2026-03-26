import pg from 'pg';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'web3d',
  user: process.env.DB_USER || 'web3d',
  password: process.env.DB_PASS || 'web3d',
});

export async function initDB() {
  // products 테이블
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      glb_path VARCHAR(255) NOT NULL,
      real_world_height REAL DEFAULT 0.2,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // textures 테이블
  await pool.query(`
    CREATE TABLE IF NOT EXISTS textures (
      id SERIAL PRIMARY KEY,
      product_id VARCHAR(50) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name VARCHAR(100) NOT NULL,
      url VARCHAR(255) NOT NULL,
      sort_order INT DEFAULT 0
    )
  `);

  console.log('[DB] 테이블 초기화 완료');
}

export default pool;
