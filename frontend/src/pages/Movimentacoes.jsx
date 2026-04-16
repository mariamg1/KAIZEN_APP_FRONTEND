import { useEffect, useState } from 'react';
import { getStocks, getMateriaPrima } from '../services/api';

export default function Movimentacoes() {
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [total, setTotal] = useState(0);
  const [materiais, setMateriais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState({
    materia_prima_id: '',
    data_inicio: '',
    data_fim: '',
  });
  const [pagina, setPagina] = useState(0);
  const POR_PAGINA = 20;

  useEffect(() => {
    getMateriaPrima().then((r) => setMateriais(r.data)).catch(console.error);
  }, []);

  const load = (pg = 0) => {
    setLoading(true);
    const params = {
      ...filtros,
      limit: POR_PAGINA,
      offset: pg * POR_PAGINA,
    };
    // remover chaves vazias
    Object.keys(params).forEach((k) => !params[k] && delete params[k]);

    getStocks(params)
      .then((r) => {
        setMovimentacoes(r.data.movimentacoes);
        setTotal(r.data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(0); setPagina(0); }, []);

  const handleFiltrar = (e) => {
    e.preventDefault();
    setPagina(0);
    load(0);
  };

  const handleLimpar = () => {
    setFiltros({ materia_prima_id: '', data_inicio: '', data_fim: '' });
    setPagina(0);
    setLoading(true);
    getStocks({ limit: POR_PAGINA, offset: 0 })
      .then((r) => { setMovimentacoes(r.data.movimentacoes); setTotal(r.data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const totalPaginas = Math.ceil(total / POR_PAGINA);

  const fmt = (val) => parseFloat(val).toFixed(3);
  const fmtData = (d) => {
    const dt = new Date(d);
    return dt.toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Movimentações de Stock</h1>

      {/* Filtros */}
      <div className="card">
        <form onSubmit={handleFiltrar} className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="label">Matéria-prima</label>
            <select
              className="input"
              value={filtros.materia_prima_id}
              onChange={(e) => setFiltros({ ...filtros, materia_prima_id: e.target.value })}
            >
              <option value="">Todas</option>
              {materiais.map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.id} — {m.descricao}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Data início</label>
            <input
              type="date"
              className="input"
              value={filtros.data_inicio}
              onChange={(e) => setFiltros({ ...filtros, data_inicio: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Data fim</label>
            <input
              type="date"
              className="input"
              value={filtros.data_fim}
              onChange={(e) => setFiltros({ ...filtros, data_fim: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Filtrar</button>
            <button type="button" className="btn-secondary" onClick={handleLimpar}>Limpar</button>
          </div>
        </form>
      </div>

      {/* Totais rápidos */}
      <div className="flex gap-4 text-sm text-gray-600">
        <span>Total: <strong>{total}</strong> movimentações</span>
        <span className="text-green-600">
          Entradas: <strong>
            {movimentacoes.filter((m) => !m.quer_reduzir).reduce((s, m) => s + parseFloat(m.quantidade), 0).toFixed(3)}
          </strong>
        </span>
        <span className="text-red-600">
          Saídas: <strong>
            {movimentacoes.filter((m) => m.quer_reduzir).reduce((s, m) => s + parseFloat(m.quantidade), 0).toFixed(3)}
          </strong>
        </span>
      </div>

      {/* Tabela */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="text-center py-10 text-gray-400">A carregar...</div>
        ) : movimentacoes.length === 0 ? (
          <div className="text-center py-10 text-gray-400">Sem movimentações encontradas.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Material</th>
                  <th className="px-4 py-3 font-medium">Dimensões (mm)</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Quantidade</th>
                  <th className="px-4 py-3 font-medium">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {movimentacoes.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmtData(m.data)}</td>
                    <td className="px-4 py-3 font-medium">{m.descricao}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {m.largura} × {m.comprimento} × {m.espessura}
                    </td>
                    <td className="px-4 py-3">
                      {m.quer_reduzir ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          Saída
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          Entrada
                        </span>
                      )}
                    </td>
                    <td className={`px-4 py-3 font-semibold ${m.quer_reduzir ? 'text-red-600' : 'text-green-600'}`}>
                      {m.quer_reduzir ? '-' : '+'}{fmt(m.quantidade)}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{m.observacao || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginação */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Página {pagina + 1} de {totalPaginas}
          </span>
          <div className="flex gap-2">
            <button
              className="btn-secondary py-1"
              disabled={pagina === 0}
              onClick={() => { setPagina(pagina - 1); load(pagina - 1); }}
            >
              Anterior
            </button>
            <button
              className="btn-secondary py-1"
              disabled={pagina >= totalPaginas - 1}
              onClick={() => { setPagina(pagina + 1); load(pagina + 1); }}
            >
              Seguinte
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
