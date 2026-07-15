import type { ReactNode } from 'react';
import { AuthLayout } from '@medano-ui/react';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Layout de autenticación. Delega en el template único de medano (AuthLayout):
 * lo único propio de la app es el logo y el nombre.
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <AuthLayout
      logo={<img src="/icon.svg" alt="" className="h-10 w-10 rounded-md" />}
      appName="BV Finanzas"
      title={title}
      subtitle={subtitle}
      footer={footer}
    >
      {children}
    </AuthLayout>
  );
}
