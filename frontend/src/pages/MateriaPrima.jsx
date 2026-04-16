import { useEffect, useState } from 'react';
import {
  getMateriaPrima,
  createMateriaPrima,
  updateMateriaPrima,
  deleteMateriaPrima,
  getQRCode,
} from '../services/api';

const emptyForm = {
  descricao: '',
  largura: '',
  comprimento: '',
  espessura: '',
  quantidade: '',
  estoque_minimo: '',
  estoque_maximo: '',
};

export default function MateriaPrima() {
  const [materiais, setMateriais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [qrModal, setQrModal] = useState(null); // { qrcode, material }
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const load = () => {
    setLoading(true);
    getMateriaPrima()
      .then((r) => setMateriais(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setSucesso('');
    try {
      if (editId) {
        await updateMateriaPrima(editId, form);
        setSucesso('Matéria-prima atualizada.');
      } else {
        await createMateriaPrima(form);
        setSucesso('Matéria-prima criada.');
      }
      setForm(emptyForm);
      setEditId(null);
      setShowForm(false);
      load();
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao guardar.');
    }
  };

  const handleEdit = (m) => {
    setForm({
      descricao: m.descricao,
      largura: m.largura,
      comprimento: m.comprimento,
      espessura: m.espessura,
      quantidade: m.quantidade,
      estoque_minimo: m.estoque_minimo,
      estoque_maximo: m.estoque_maximo,
    });
    setEditId(m.id);
    setShowForm(true);
    setErro('');
    setSucesso('');
  };

  const handleDelete = async (id, nome) => {
    if (!confirm(`Eliminar "${nome}"?`)) return;
    try {
      await deleteMateriaPrima(id);
      setSucesso('Matéria-prima eliminada.');
      load();
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao eliminar.');
    }
  };

  const handleQR = async (id) => {
    try {
      const r = await getQRCode(id);
      setQrModal(r.data);
    } catch (err) {
      setErro('Erro ao gerar QR Code.');
    }
  };

  const printQR = () => {
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>QR Code — ${qrModal.material.descricao}</title></head>
      <body style="text-align:center;font-family:sans-serif;padding:20px">
        <h2>${qrModal.material.descricao}</h2>
        <p>ID: ${qrModal.material.id}</p>
        <img src="${qrModal.qrcode}" style="width:250px"/>
        <script>window.print();window.close();<\/script>
      </body></html>`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Matérias-Primas</h1>
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setEditId(null);
            setShowForm(true);
            setErro('');
            setSucesso('');
          }}
        >
          + Nova matéria-prima
        </button>
      </div>

      {erro && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{erro}</div>}
      {sucesso && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 text-sm">{sucesso}</div>}

      {/* Formulário */}
      {showForm && (
        <div className="card border-blue-200">
          <h2 className="font-semibold text-gray-800 mb-4">{editId ? 'Editar' : 'Nova'} matéria-prima</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="label">Descrição *</label>
              <input className="input" required value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} placeholder="Ex: Chapa Aço Inox" />
            </div>
            <div>
              <label className="label">Largura (mm) *</label>
              <input className="input" type="number" step="0.001" required value={form.largura} onChange={(e) => setForm({ ...form, largura: e.target.value })} placeholder="0.000" />
            </div>
            <div>
              <label className="label">Comprimento (mm) *</label>
              <input className="input" type="number" step="0.001" required value={form.comprimento} onChange={(e) => setForm({ ...form, comprimento: e.target.value })} placeholder="0.000" />
            </div>
            <div>
              <label className="label">Espessura (mm) *</label>
              <input className="input" type="number" step="0.001" required value={form.espessura} onChange={(e) => setForm({ ...form, espessura: e.target.value })} placeholder="0.000" />
            </div>
            <div>
              <label className="label">Quantidade inicial</label>
              <input className="input" type="number" step="0.001" value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} placeholder="0" />
            </div>
            <div>
              <label className="label">Estoque mínimo</label>
              <input className="input" type="number" step="0.001" value={form.estoque_minimo} onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })} placeholder="0" />
            </div>
            <div>
              <label className="label">Estoque máximo</label>
              <input className="input" type="number" step="0.001" value={form.estoque_maximo} onChange={(e) => setForm({ ...form, estoque_maximo: e.target.value })} placeholder="0" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex gap-3 pt-2">
              <button type="submit" className="btn-primary">
                {editId ? 'Guardar alterações' : 'Criar matéria-prima'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setShowForm(false); setErro(''); setSucesso(''); }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabela */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="text-center py-10 text-gray-400">A carregar...</div>
        ) : materiais.length === 0 ? (
          <div className="text-center py-10 text-gray-400">Sem matérias-primas registadas.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">L × C × E (mm)</th>
                  <th className="px-4 py-3 font-medium">Quantidade</th>
                  <th className="px-4 py-3 font-medium">Mín / Máx</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {materiais.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400">#{m.id}</td>
                    <td className="px-4 py-3 font-medium">{m.descricao}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {m.largura} × {m.comprimento} × {m.espessura}
                    </td>
                    <td className="px-4 py-3 font-semibold">{parseFloat(m.quantidade).toFixed(3)}</td>
                    <td className="px-4 py-3 text-gray-600">{m.estoque_minimo} / {m.estoque_maximo}</td>
                    <td className="px-4 py-3">
                      <span className={`badge-${m.estado_stock}`}>
                        {m.estado_stock === 'critico' ? 'Crítico' : m.estado_stock === 'baixo' ? 'Baixo' : m.estado_stock === 'maximo' ? 'Máximo' : 'Normal'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleQR(m.id)}
                          className="text-xs btn bg-gray-100 text-gray-700 hover:bg-gray-200 py-1 px-2"
                          title="QR Code"
                        >
                          QR
                        </button>
                        <button
                          onClick={() => handleEdit(m)}
                          className="text-xs btn bg-blue-50 text-blue-700 hover:bg-blue-100 py-1 px-2"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(m.id, m.descricao)}
                          className="text-xs btn bg-red-50 text-red-700 hover:bg-red-100 py-1 px-2"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal QR Code */}
      {qrModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center">
            <h3 className="font-bold text-lg mb-1">{qrModal.material.descricao}</h3>
            <p className="text-sm text-gray-500 mb-4">ID: #{qrModal.material.id}</p>
            <img src={qrModal.qrcode} alt="QR Code" className="mx-auto w-56 h-56" />
            <p className="text-xs text-gray-400 mt-2">Aponta a câmara para registar movimentações</p>
            <div className="flex gap-3 mt-6">
              <button onClick={printQR} className="btn-primary flex-1">Imprimir</button>
              <button onClick={() => setQrModal(null)} className="btn-secondary flex-1">Fechar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
