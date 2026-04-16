# Gestão de Stock — Matérias-Primas

Stack: Node.js + Express + PostgreSQL + React + Vite + Tailwind CSS

## Arranque rápido (desenvolvimento local)

### Pré-requisitos
- [Node.js 20+](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para PostgreSQL local)

### 1. Iniciar a base de dados PostgreSQL

```bash
docker-compose up postgres -d
```

### 2. Instalar e arrancar o backend

```bash
cd backend
npm install
# Copia o ficheiro de ambiente:
cp .env.example .env
npm run dev
```

O backend fica disponível em `http://localhost:3001`

### 3. Instalar e arrancar o frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend fica disponível em `http://localhost:5173`

---

## Estrutura da base de dados

### Tabela `materia_prima`
| Campo | Tipo | Descrição |
|---|---|---|
| id | SERIAL PK | Identificador único |
| descricao | VARCHAR(255) | Nome/descrição |
| largura | DECIMAL(10,3) | Largura em mm |
| comprimento | DECIMAL(10,3) | Comprimento em mm |
| espessura | DECIMAL(10,3) | Espessura em mm |
| quantidade | DECIMAL(10,3) | Stock atual |
| estoque_minimo | DECIMAL(10,3) | Alerta de stock mínimo |
| estoque_maximo | DECIMAL(10,3) | Limite máximo de stock |
| criado_em | TIMESTAMP | Data de criação |

> UNIQUE constraint em (descricao, largura, comprimento, espessura)

### Tabela `stocks`
| Campo | Tipo | Descrição |
|---|---|---|
| id | SERIAL PK | Identificador único |
| materia_prima_id | INTEGER FK | Referência à matéria-prima |
| quer_reduzir | BOOLEAN | TRUE = saída, FALSE = entrada |
| quantidade | DECIMAL(10,3) | Quantidade movimentada (> 0) |
| data | TIMESTAMP | Data/hora da movimentação |
| observacao | TEXT | Nota opcional |

---

## API REST

| Método | Endpoint | Descrição |
|---|---|---|
| GET | /api/materia-prima | Listar todas |
| POST | /api/materia-prima | Criar nova |
| GET | /api/materia-prima/:id | Obter por ID |
| PUT | /api/materia-prima/:id | Atualizar |
| DELETE | /api/materia-prima/:id | Eliminar |
| GET | /api/materia-prima/:id/qrcode | Gerar QR Code |
| GET | /api/stocks | Listar movimentações |
| POST | /api/stocks | Registar movimentação |
| GET | /api/stocks/resumo | Resumo de stocks |
| GET | /api/stocks/materia-prima/:id | Movimentações por material |

---

## Deploy no Railway (produção)

1. Cria uma conta em [railway.app](https://railway.app)
2. Cria um projeto → Add Plugin → PostgreSQL
3. Railway fornece um `DATABASE_URL` automático
4. Faz deploy da pasta `backend` e define a variável:
   ```
   DATABASE_URL=<url-fornecido-pelo-railway>
   NODE_ENV=production
   ```
5. Para o frontend, usa [Vercel](https://vercel.com) ou Netlify, com a variável:
   ```
   VITE_API_URL=https://<url-do-teu-backend>.railway.app
   ```

---

## Fluxo de utilização

1. **Criar matérias-primas** → página "Matérias-Primas"
2. **Gerar QR Code** → clicar em "QR" na tabela → imprimir e colar na prateleira/caixa
3. **Registar movimentação** → página "Scanner QR" → apontar câmara ao QR → escolher Entrada/Saída → inserir quantidade
4. **Consultar histórico** → página "Movimentações" (com filtros por material e data)
5. **Ver estado global** → Dashboard (alertas de stock crítico e barras de progresso)
