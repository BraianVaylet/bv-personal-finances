import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { PublicOnlyRoute } from './auth/PublicOnlyRoute';
import { Catalog } from './pages/Catalog';
import { Dashboard } from './pages/Dashboard';
import { Expenses } from './pages/Expenses';
import { Home } from './pages/Home';
import { Incomes } from './pages/Incomes';
import { Login } from './pages/Login';
import { Recover } from './pages/Recover';
import { Recurring } from './pages/Recurring';
import { Register } from './pages/Register';
import { Reports } from './pages/Reports';
import { Summary } from './pages/Summary';

export function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/recover" element={<Recover />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Home />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/incomes" element={<Incomes />} />
        <Route path="/summary" element={<Summary />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/recurring" element={<Recurring />} />
        <Route path="/catalog" element={<Catalog />} />
      </Route>
    </Routes>
  );
}
