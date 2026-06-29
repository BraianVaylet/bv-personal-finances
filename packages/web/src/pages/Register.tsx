import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AuthShell } from '../components/AuthShell';
import { Button, FieldError, Input, Label } from '../components/ui';
import { ApiError } from '../lib/apiClient';

export function Register() {
  const { register } = useAuth();
  const [alias, setAlias] = useState('');
  const [password, setPassword] = useState('');
  const [registerToken, setRegisterToken] = useState('');
  const [recoveryQuestion, setRecoveryQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');

  const error = register.error instanceof ApiError ? register.error.message : undefined;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    register.mutate({
      alias,
      password,
      registerToken: registerToken || undefined,
      recoveryQuestion: recoveryQuestion || undefined,
      recoveryAnswer: recoveryAnswer || undefined,
    });
  }

  return (
    <AuthShell
      title="Crear cuenta"
      subtitle="Necesitás el token de registro del hogar."
      footer={
        <span>
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Ingresar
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="token">Token de registro</Label>
          <Input
            id="token"
            value={registerToken}
            onChange={(e) => setRegisterToken(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="rq">Pregunta de recuperación (opcional)</Label>
          <Input
            id="rq"
            value={recoveryQuestion}
            onChange={(e) => setRecoveryQuestion(e.target.value)}
          />
        </div>
        {recoveryQuestion && (
          <div>
            <Label htmlFor="ra">Respuesta</Label>
            <Input
              id="ra"
              value={recoveryAnswer}
              onChange={(e) => setRecoveryAnswer(e.target.value)}
            />
          </div>
        )}
        <FieldError>{error}</FieldError>
        <Button type="submit" className="w-full" loading={register.isPending}>
          Crear cuenta
        </Button>
      </form>
    </AuthShell>
  );
}
