import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AuthShell } from '../components/AuthShell';
import { Button, FieldError, Input, Label } from '../components/ui';
import { ApiError } from '../lib/apiClient';

export function Login() {
  const { login } = useAuth();
  const [alias, setAlias] = useState('');
  const [password, setPassword] = useState('');

  const error = login.error instanceof ApiError ? login.error.message : undefined;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate({ alias, password });
  }

  return (
    <AuthShell
      title="Ingresar"
      subtitle="Accedé a las finanzas del hogar."
      footer={
        <span>
          ¿Primera vez?{' '}
          <Link to="/register" className="text-primary hover:underline">
            Crear cuenta
          </Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <Label htmlFor="alias">Usuario</Label>
          <Input
            id="alias"
            autoComplete="username"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" className="w-full" loading={login.isPending}>
          Ingresar
        </Button>
      </form>
      <p className="mt-3 text-center text-dim text-xs">
        <Link to="/recover" className="hover:underline">
          Olvidé mi contraseña
        </Link>
      </p>
    </AuthShell>
  );
}
