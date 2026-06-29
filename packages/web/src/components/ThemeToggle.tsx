import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeProvider';

/** Botón para alternar tema claro/oscuro. */
export function ThemeToggle() {
  const { mode, toggleMode } = useTheme();
  const isDark = mode === 'dark';
  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-fg transition-colors hover:bg-surface-2"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
