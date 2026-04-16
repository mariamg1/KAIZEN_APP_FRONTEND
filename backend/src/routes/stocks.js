const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

// GET /api/stocks — listar todas as movimentações (com filtros opcionais)
router.get('/', async (req, res) => {
  const { materia_prima_id, data_inicio, data_fim, limit = 100, offset = 0 } = req.query;

  let conditions = [];
  let params = [];
  let paramIndex = 1;

  if (materia_prima_id) {
    conditions.push(`s.materia_prima_id = $${paramIndex++}`);
    params.push(materia_prima_id);
  }
  if (data_inicio) {
    conditions.push(`s.data >= $${paramIndex++}`);
    params.push(data_inicio);
  }
  if (data_fim) {
    conditions.push(`s.data <= $${paramIndex++}`);
    params.push(data_fim + ' 23:59:59');
  }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  params.push(limit, offset);

  try {
    const result = await pool.query(
      `SELECT
        s.id,
        s.materia_prima_id,
        mp.descricao,
        mp.largura,
        mp.comprimento,
        mp.espessura,
        s.quer_reduzir,
        s.quantidade,
        s.data,
        s.observacao
       FROM stocks s
       JOIN materia_prima mp ON s.materia_prima_id = mp.id
       ${where}
       ORDER BY s.data DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM stocks s ${where}`,
      params.slice(0, params.length - 2)
    );

    res.json({
      total: parseInt(countResult.rows[0].count),
      movimentacoes: result.rows,
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// GET /api/stocks/materia-prima/:id — movimentações de uma matéria-prima
router.get('/materia-prima/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT s.*, mp.descricao, mp.largura, mp.comprimento, mp.espessura
       FROM stocks s
       JOIN materia_prima mp ON s.materia_prima_id = mp.id
       WHERE s.materia_prima_id = $1
       ORDER BY s.data DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// POST /api/stocks — registar movimentação (entrada ou saída)
router.post('/', async (req, res) => {
  const { materia_prima_id, quer_reduzir, quantidade, observacao } = req.body;

  if (!materia_prima_id || quantidade == null || quantidade <= 0) {
    return res.status(400).json({ erro: 'Campos obrigatórios: materia_prima_id, quantidade (> 0).' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Verificar se a matéria-prima existe e obter stock atual
    const mpResult = await client.query(
      'SELECT id, quantidade, estoque_minimo FROM materia_prima WHERE id = $1 FOR UPDATE',
      [materia_prima_id]
    );
    if (mpResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ erro: 'Matéria-prima não encontrada.' });
    }

    const material = mpResult.rows[0];
    const novaQuantidade = quer_reduzir
      ? parseFloat(material.quantidade) - parseFloat(quantidade)
      : parseFloat(material.quantidade) + parseFloat(quantidade);

    if (novaQuantidade < 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        erro: `Stock insuficiente. Stock atual: ${material.quantidade}. Tentou reduzir: ${quantidade}.`,
      });
    }

    // Atualizar stock na matéria-prima
    await client.query(
      'UPDATE materia_prima SET quantidade = $1 WHERE id = $2',
      [novaQuantidade, materia_prima_id]
    );

    // Registar movimentação
    const stockResult = await client.query(
      `INSERT INTO stocks (materia_prima_id, quer_reduzir, quantidade, observacao)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [materia_prima_id, quer_reduzir || false, quantidade, observacao || null]
    );

    await client.query('COMMIT');

    res.status(201).json({
      movimentacao: stockResult.rows[0],
      stock_atual: novaQuantidade,
      alerta_minimo: novaQuantidade <= material.estoque_minimo,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ erro: err.message });
  } finally {
    client.release();
  }
});

// GET /api/stocks/resumo — resumo de stocks por matéria-prima
router.get('/resumo', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        mp.id,
        mp.descricao,
        mp.largura,
        mp.comprimento,
        mp.espessura,
        mp.quantidade AS stock_atual,
        mp.estoque_minimo,
        mp.estoque_maximo,
        COUNT(s.id) AS total_movimentacoes,
        SUM(CASE WHEN s.quer_reduzir = false THEN s.quantidade ELSE 0 END) AS total_entradas,
        SUM(CASE WHEN s.quer_reduzir = true THEN s.quantidade ELSE 0 END) AS total_saidas,
        CASE
          WHEN mp.quantidade <= mp.estoque_minimo THEN 'critico'
          WHEN mp.quantidade <= mp.estoque_minimo * 1.2 THEN 'baixo'
          WHEN mp.quantidade >= mp.estoque_maximo THEN 'maximo'
          ELSE 'normal'
        END AS estado_stock
      FROM materia_prima mp
      LEFT JOIN stocks s ON mp.id = s.materia_prima_id
      GROUP BY mp.id
      ORDER BY mp.descricao
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;
