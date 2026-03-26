import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// GET /api/products - 전체 목록 (textures 포함)
router.get('/', async (_req, res) => {
  try {
    const { rows: products } = await pool.query(
      'SELECT * FROM products ORDER BY created_at'
    );

    const { rows: textures } = await pool.query(
      'SELECT * FROM textures ORDER BY product_id, sort_order'
    );

    const result = products.map((p) => ({
      id: p.id,
      name: p.name,
      glb: p.glb_path,
      realWorldHeight: p.real_world_height,
      textures: textures
        .filter((t) => t.product_id === p.id)
        .map((t) => ({ name: t.name, url: t.url })),
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB 조회 실패' });
  }
});

// GET /api/products/:id - 단일 조회
router.get('/:id', async (req, res) => {
  try {
    const { rows: products } = await pool.query(
      'SELECT * FROM products WHERE id = $1',
      [req.params.id]
    );

    if (products.length === 0) {
      res.status(404).json({ error: '제품 없음' });
      return;
    }

    const p = products[0];
    const { rows: textures } = await pool.query(
      'SELECT * FROM textures WHERE product_id = $1 ORDER BY sort_order',
      [p.id]
    );

    res.json({
      id: p.id,
      name: p.name,
      glb: p.glb_path,
      realWorldHeight: p.real_world_height,
      textures: textures.map((t) => ({ name: t.name, url: t.url })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB 조회 실패' });
  }
});

// POST /api/products - 추가
router.post('/', async (req, res) => {
  const { id, name, glb, realWorldHeight, textures } = req.body;

  try {
    await pool.query(
      `INSERT INTO products (id, name, glb_path, real_world_height)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         glb_path = EXCLUDED.glb_path,
         real_world_height = EXCLUDED.real_world_height,
         updated_at = NOW()`,
      [id, name, glb, realWorldHeight || 0.2]
    );

    // 텍스처 교체
    if (textures && Array.isArray(textures)) {
      await pool.query('DELETE FROM textures WHERE product_id = $1', [id]);
      for (let i = 0; i < textures.length; i++) {
        const t = textures[i];
        await pool.query(
          'INSERT INTO textures (product_id, name, url, sort_order) VALUES ($1, $2, $3, $4)',
          [id, t.name, t.url, i]
        );
      }
    }

    res.status(201).json({ message: '등록 완료', id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '등록 실패' });
  }
});

// PUT /api/products/:id - 수정
router.put('/:id', async (req, res) => {
  const { name, glb, realWorldHeight, textures } = req.body;

  try {
    const { rowCount } = await pool.query(
      `UPDATE products SET
         name = COALESCE($1, name),
         glb_path = COALESCE($2, glb_path),
         real_world_height = COALESCE($3, real_world_height),
         updated_at = NOW()
       WHERE id = $4`,
      [name, glb, realWorldHeight, req.params.id]
    );

    if (rowCount === 0) {
      res.status(404).json({ error: '제품 없음' });
      return;
    }

    if (textures && Array.isArray(textures)) {
      await pool.query('DELETE FROM textures WHERE product_id = $1', [req.params.id]);
      for (let i = 0; i < textures.length; i++) {
        const t = textures[i];
        await pool.query(
          'INSERT INTO textures (product_id, name, url, sort_order) VALUES ($1, $2, $3, $4)',
          [req.params.id, t.name, t.url, i]
        );
      }
    }

    res.json({ message: '수정 완료' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '수정 실패' });
  }
});

// DELETE /api/products/:id - 삭제
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM products WHERE id = $1',
      [req.params.id]
    );

    if (rowCount === 0) {
      res.status(404).json({ error: '제품 없음' });
      return;
    }

    res.json({ message: '삭제 완료' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '삭제 실패' });
  }
});

export default router;
