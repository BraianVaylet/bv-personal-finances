import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { PublicOnlyRoute } from './auth/PublicOnlyRoute';
import { UpdatePrompt } from './components/UpdatePrompt';
import { PageLoader } from './components/ui';
import { Home } from './pages/Home';
import { Login } from './pages/Login';

// Code-splitting por ruta: Home y Login van en el bundle inicial (primer paint);
// el resto se baja on-demand (Dashboard trae los charts, cada página sus forms).
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })));
const Recover = lazy(() => import('./pages/Recover').then((m) => ({ default: m.Recover })));
const Expenses = lazy(() => import('./pages/Expenses').then((m) => ({ default: m.Expenses })));
const Incomes = lazy(() => import('./pages/Incomes').then((m) => ({ default: m.Incomes })));
const Summary = lazy(() => import('./pages/Summary').then((m) => ({ default: m.Summary })));
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const Recurring = lazy(() => import('./pages/Recurring').then((m) => ({ default: m.Recurring })));
const Todos = lazy(() => import('./pages/Todos').then((m) => ({ default: m.Todos })));
const Catalog = lazy(() => import('./pages/Catalog').then((m) => ({ default: m.Catalog })));

export function App() {
  return (
    <>
      <UpdatePrompt />
      <Suspense fallback={<PageLoader />}>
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
            <Route path="/todos" element={<Todos />} />
            <Route path="/catalog" element={<Catalog />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
