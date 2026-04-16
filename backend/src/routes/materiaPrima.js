const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { pool } = require('../config/db');

// GET /api/materia-prima — listar todas com estado de stock
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, descricao, largura, comprimento, espessura,
        quantidade, estoque_minimo, estoque_maximo, criado_em,
        CASE
          WHEN quantidade <= estoque_minimo THEN 'critico'
          WHEN quantidade <= estoque_minimo * 1.2 THEN 'baixo'
          WHEN quantidade >= estoque_maximo THEN 'maximo'
          ELSE 'normal'
        END AS estado_stock
      FROM materia_prima
      ORDER BY descricao
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// GET /api/materia-prima/:id — obter por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT *,
        CASE
          WHEN quantidade <= estoque_minimo THEN 'critico'
          WHEN quantidade <= estoque_minimo * 1.2 THEN 'baixo'
          WHEN quantidade >= estoque_maximo THEN 'maximo'
          ELSE 'normal'
        END AS estado_stock
       FROM materia_prima WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Matéria-prima não encontrada.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// POST /api/materia-prima — criar nova
router.post('/', async (req, res) => {
  const { descricao, largura, comprimento, espessura, quantidade, estoque_minimo, estoque_maximo } = req.body;

  if (!descricao || largura == null || comprimento == null || espessura == null) {
    return res.status(400).json({ erro: 'Campos obrigatórios: descricao, largura, comprimento, espessura.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO materia_prima (descricao, largura, comprimento, espessura, quantidade, estoque_minimo, estoque_maximo)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [descricao, largura, comprimento, espessura, quantidade || 0, estoque_minimo || 0, estoque_maximo || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ erro: 'Já existe uma matéria-prima com essa descrição, largura, comprimento e espessura.' });
    }
    res.status(500).json({ erro: err.message });
  }
});

// PUT /api/materia-prima/:id — atualizar
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { descricao, largura, comprimento, espessura, estoque_minimo, estoque_maximo } = req.body;

  try {
    const result = await pool.query(
      `UPDATE materia_prima
       SET descricao = COALESCE($1, descricao),
           largura = COALESCE($2, largura),
           comprimento = COALESCE($3, comprimento),
           espessura = COALESCE($4, espessura),
           estoque_minimo = COALESCE($5, estoque_minimo),
           estoque_maximo = COALESCE($6, estoque_maximo)
       WHERE id = $7
       RETURNING *`,
      [descricao, largura, comprimento, espessura, estoque_minimo, estoque_maximo, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Matéria-prima não encontrada.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ erro: 'Já existe uma matéria-prima com essa combinação única.' });
    }
    res.status(500).json({ erro: err.message });
  }
});

// DELETE /api/materia-prima/:id — eliminar
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM materia_prima WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Matéria-prima não encontrada.' });
    }
    res.json({ mensagem: 'Matéria-prima eliminada com sucesso.' });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// GET /api/materia-prima/:id/qrcode — gerar QR Code (data URL PNG)
router.get('/:id/qrcode', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT id, descricao FROM materia_prima WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Matéria-prima não encontrada.' });
    }

    const payload = JSON.stringify({ id: result.rows[0].id, descricao: result.rows[0].descricao });
    const dataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });

    res.json({ qrcode: dataUrl, material: result.rows[0] });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;
