import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStocksResumo } from '../services/api';

const estadoBadge = (estado) => {
  const map = {
    normal: { cls: 'badge-normal', label: 'Normal' },
    baixo: { cls: 'badge-baixo', label: 'Stock Baixo' },
    critico: { cls: 'badge-critico', label: 'Crítico' },
    maximo: { cls: 'badge-maximo', label: 'Máximo' },
  };
  const b = map[estado] || map.normal;
  return <span className={b.cls}>{b.label}</span>;
};

const StockBar = ({ atual, minimo, maximo }) => {
  const max = maximo > 0 ? maximo : Math.max(atual * 1.5, minimo * 2, 1);
  const pct = Math.min((atual / max) * 100, 100);
  const color = atual <= minimo ? 'bg-red-500' : atual <= minimo * 1.2 ? 'bg-yellow-400' : 'bg-green-500';
  return (
    <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
      <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
};

export default function Dashboard() {
  const [resumo, setResumo] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStocksResumo()
      .then((r) => setResumo(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const criticos = resumo.filter((m) => m.estado_stock === 'critico');
  const baixos = resumo.filter((m) => m.estado_stock === 'baixo');
  const normais = resumo.filter((m) => m.estado_stock === 'normal');

  if (loading) return <div className="text-center py-20 text-gray-500">A carregar...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* Cartões resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-3xl font-bold text-gray-800">{resumo.length}</div>
          <div className="text-sm text-gray-500 mt-1">Total materiais</div>
        </div>
        <div className="card text-center border-red-200">
          <div className="text-3xl font-bold text-red-600">{criticos.length}</div>
          <div className="text-sm text-gray-500 mt-1">Stock crítico</div>
        </div>
        <div className="card text-center border-yellow-200">
          <div className="text-3xl font-bold text-yellow-600">{baixos.length}</div>
          <div className="text-sm text-gray-500 mt-1">Stock baixo</div>
        </div>
        <div className="card text-center border-green-200">
          <div className="text-3xl font-bold text-green-600">{normais.length}</div>
          <div className="text-sm text-gray-500 mt-1">Stock normal</div>
        </div>
      </div>

      {/* Alertas críticos */}
      {criticos.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <h2 className="font-semibold text-red-800 mb-3">Alertas de stock crítico</h2>
          <ul className="space-y-1">
            {criticos.map((m) => (
              <li key={m.id} className="text-sm text-red-700">
                <strong>{m.descricao}</strong> ({m.largura}×{m.comprimento}×{m.espessura}mm) — Stock:{' '}
                <strong>{m.stock_atual}</strong> / Mínimo: {m.estoque_minimo}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tabela de todos os materiais */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Estado do stock</h2>
          <Link to="/materia-prima" className="text-sm text-blue-600 hover:underline">
            Ver todos
          </Link>
        </div>
        {resumo.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            Sem matérias-primas. <Link to="/materia-prima" className="text-blue-600 hover:underline">Adicionar agora.</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="pb-2 pr-4 font-medium">Descrição</th>
                  <th className="pb-2 pr-4 font-medium">Dimensões (mm)</th>
                  <th className="pb-2 pr-4 font-medium">Stock atual</th>
                  <th className="pb-2 pr-4 font-medium">Min / Max</th>
                  <th className="pb-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resumo.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="py-2 pr-4 font-medium">{m.descricao}</td>
                    <td className="py-2 pr-4 text-gray-600">
                      {m.largura} × {m.comprimento} × {m.espessura}
                    </td>
                    <td className="py-2 pr-4">
                      <div className="font-semibold">{parseFloat(m.stock_atual).toFixed(2)}</div>
                      <StockBar atual={parseFloat(m.stock_atual)} minimo={parseFloat(m.estoque_minimo)} maximo={parseFloat(m.estoque_maximo)} />
                    </td>
                    <td className="py-2 pr-4 text-gray-600">
                      {m.estoque_minimo} / {m.estoque_maximo}
                    </td>
                    <td className="py-2">{estadoBadge(m.estado_stock)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
