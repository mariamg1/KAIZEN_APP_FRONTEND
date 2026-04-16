require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDB } = require('./config/db');

const materiaPrimaRoutes = require('./routes/materiaPrima');
const stocksRoutes = require('./routes/stocks');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/materia-prima', materiaPrimaRoutes);
app.use('/api/stocks', stocksRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const start = async () => {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`Backend a correr em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Falha ao iniciar servidor:', err.message);
    process.exit(1);
  }
};

start();
