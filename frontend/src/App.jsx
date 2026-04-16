import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import MateriaPrima from './pages/MateriaPrima';
import Scanner from './pages/Scanner';
import Movimentacoes from './pages/Movimentacoes';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-6 max-w-7xl">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/materia-prima" element={<MateriaPrima />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="/movimentacoes" element={<Movimentacoes />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
