const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const initDB = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS materia_prima (
        id SERIAL PRIMARY KEY,
        descricao VARCHAR(255) NOT NULL,
        largura DECIMAL(10,3) NOT NULL,
        comprimento DECIMAL(10,3) NOT NULL,
        espessura DECIMAL(10,3) NOT NULL,
        quantidade DECIMAL(10,3) NOT NULL DEFAULT 0,
        estoque_minimo DECIMAL(10,3) NOT NULL DEFAULT 0,
        estoque_maximo DECIMAL(10,3) NOT NULL DEFAULT 0,
        criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE(descricao, largura, comprimento, espessura)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS stocks (
        id SERIAL PRIMARY KEY,
        materia_prima_id INTEGER NOT NULL REFERENCES materia_prima(id) ON DELETE CASCADE,
        quer_reduzir BOOLEAN NOT NULL DEFAULT FALSE,
        quantidade DECIMAL(10,3) NOT NULL CHECK (quantidade > 0),
        data TIMESTAMP NOT NULL DEFAULT NOW(),
        observacao TEXT
      );
    `);

    await client.query('COMMIT');
    console.log('Base de dados inicializada com sucesso.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Erro ao inicializar base de dados:', err.message);
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { pool, initDB };
