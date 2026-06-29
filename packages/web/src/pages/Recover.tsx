import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Button, FieldError, Input, Label } from '../components/ui';
import { ApiError, api } from '../lib/apiClient';

export function Recover() {
  const navigate = useNavigate();
  const [alias, setAlias] = useState('');
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function fetchQuestion(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const { question } = await api.get<{ question: string }>(`/auth/recovery/${alias}`);
      setQuestion(question);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error inesperado.');
    } finally {
      setLoading(false);
    }
  }

  async function reset(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      await api.post('/auth/recovery', { alias, answer, newPassword });
      navigate('/login');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error inesperado.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Recuperar contraseña"
      footer={
        <Link to="/login" className="text-primary hover:underline">
          Volver a ingresar
        </Link>
      }
    >
      {question === null ? (
        <form onSubmit={fetchQuestion} className="space-y-4">
          <div>
            <Label htmlFor="alias">Usuario</Label>
            <Input id="alias" value={alias} onChange={(e) => setAlias(e.target.value)} required />
          </div>
          <FieldError>{error}</FieldError>
          <Button type="submit" className="w-full" loading={loading}>
            Continuar
          </Button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4">
          <p className="text-muted text-sm">{question}</p>
          <div>
            <Label htmlFor="answer">Respuesta</Label>
            <Input
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="np">Nueva contraseña</Label>
            <Input
              id="np"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <FieldError>{error}</FieldError>
          <Button type="submit" className="w-full" loading={loading}>
            Cambiar contraseña
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
