import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { getMateriaPrimaById, getMateriaPrima, createMovimentacao } from '../services/api';

export default function Scanner() {
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [material, setMaterial] = useState(null);
  const [form, setForm] = useState({ quer_reduzir: false, quantidade: '', observacao: '' });
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [manualId, setManualId] = useState('');
  const [materiais, setMateriais] = useState([]);

  useEffect(() => {
    getMateriaPrima()
      .then((r) => setMateriais(r.data))
      .catch(console.error);
  }, []);

  const loadMaterial = async (id) => {
    setErro('');
    setResultado(null);
    try {
      const r = await getMateriaPrimaById(id);
      setMaterial(r.data);
    } catch {
      setErro(`Matéria-prima com ID ${id} não encontrada.`);
      setMaterial(null);
    }
  };

  const startScanner = async () => {
    setErro('');
    const html5Qrcode = new Html5Qrcode('qr-reader');
    scannerRef.current = html5Qrcode;
    setScanning(true);

    try {
      await html5Qrcode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          stopScanner();
          try {
            const data = JSON.parse(decodedText);
            if (data.id) loadMaterial(data.id);
            else setErro('QR Code inválido.');
          } catch {
            setErro('QR Code não reconhecido. Formato inválido.');
          }
        },
        () => {}
      );
    } catch {
      setErro('Não foi possível aceder à câmara. Usa a seleção manual.');
      setScanning(false);
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => () => stopScanner(), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setResultado(null);
    try {
      const r = await createMovimentacao({
        materia_prima_id: material.id,
        quer_reduzir: form.quer_reduzir,
        quantidade: parseFloat(form.quantidade),
        observacao: form.observacao,
      });
      setResultado(r.data);
      setForm({ quer_reduzir: false, quantidade: '', observacao: '' });
      // atualizar stock exibido
      setMaterial((prev) => ({ ...prev, quantidade: r.data.stock_atual }));
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao registar movimentação.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900">Scanner QR / Registar Movimentação</h1>

      {/* Scanner */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-gray-800">1. Identificar Matéria-Prima</h2>

        <div className="flex gap-3">
          {!scanning ? (
            <button onClick={startScanner} className="btn-primary">
              Abrir câmara
            </button>
          ) : (
            <button onClick={stopScanner} className="btn-danger">
              Parar câmara
            </button>
          )}
        </div>

        <div id="qr-reader" className={`w-full rounded-lg overflow-hidden ${!scanning ? 'hidden' : ''}`} style={{ maxWidth: 400 }} />

        {/* Seleção manual */}
        <div className="border-t pt-4">
          <p className="text-sm text-gray-500 mb-2">Ou seleciona diretamente:</p>
          <div className="flex gap-2">
            <select
              className="input flex-1"
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
            >
              <option value="">— Selecionar matéria-prima —</option>
              {materiais.map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.id} — {m.descricao} ({m.largura}×{m.comprimento}×{m.espessura}mm)
                </option>
              ))}
            </select>
            <button
              className="btn-secondary"
              disabled={!manualId}
              onClick={() => loadMaterial(manualId)}
            >
              Selecionar
            </button>
          </div>
        </div>
      </div>

      {erro && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{erro}</div>}

      {/* Info do material */}
      {material && (
        <div className="card border-blue-200 bg-blue-50">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-blue-500 font-medium uppercase tracking-wide">Material selecionado</p>
              <h3 className="font-bold text-blue-900 text-lg mt-0.5">{material.descricao}</h3>
              <p className="text-sm text-blue-700">
                {material.largura} × {material.comprimento} × {material.espessura} mm
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-blue-500">Stock atual</p>
              <p className="text-2xl font-bold text-blue-900">{parseFloat(material.quantidade).toFixed(3)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Formulário de movimentação */}
      {material && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4">2. Registar Movimentação</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tipo de operação */}
            <div>
              <label className="label">Tipo de operação</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  className={`flex-1 py-3 rounded-lg border-2 font-medium text-sm transition-colors ${
                    !form.quer_reduzir
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                  onClick={() => setForm({ ...form, quer_reduzir: false })}
                >
                  Entrada (adicionar)
                </button>
                <button
                  type="button"
                  className={`flex-1 py-3 rounded-lg border-2 font-medium text-sm transition-colors ${
                    form.quer_reduzir
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                  onClick={() => setForm({ ...form, quer_reduzir: true })}
                >
                  Saída (reduzir)
                </button>
              </div>
            </div>

            <div>
              <label className="label">Quantidade *</label>
              <input
                className="input"
                type="number"
                step="0.001"
                min="0.001"
                required
                value={form.quantidade}
                onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
                placeholder="0.000"
              />
            </div>

            <div>
              <label className="label">Observação (opcional)</label>
              <input
                className="input"
                value={form.observacao}
                onChange={(e) => setForm({ ...form, observacao: e.target.value })}
                placeholder="Ex: Produção lote #123"
              />
            </div>

            <button type="submit" className={form.quer_reduzir ? 'btn-danger w-full justify-center' : 'btn-success w-full justify-center'}>
              {form.quer_reduzir ? 'Registar saída' : 'Registar entrada'}
            </button>
          </form>
        </div>
      )}

      {/* Resultado */}
      {resultado && (
        <div className={`rounded-xl p-4 border ${resultado.alerta_minimo ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <p className={`font-semibold ${resultado.alerta_minimo ? 'text-red-800' : 'text-green-800'}`}>
            Movimentação registada com sucesso!
          </p>
          <p className="text-sm mt-1">
            Novo stock: <strong>{parseFloat(resultado.stock_atual).toFixed(3)}</strong>
          </p>
          {resultado.alerta_minimo && (
            <p className="text-sm text-red-700 mt-1 font-medium">
              Atenção: stock abaixo do mínimo definido!
            </p>
          )}
        </div>
      )}
    </div>
  );
}
