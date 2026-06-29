import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { PublicOnlyRoute } from './auth/PublicOnlyRoute';
import { Catalog } from './pages/Catalog';
import { Expenses } from './pages/Expenses';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Recover } from './pages/Recover';
import { Register } from './pages/Register';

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
        <Route path="/catalog" element={<Catalog />} />
      </Route>
    </Routes>
  );
}
