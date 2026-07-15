import { EmptyState as MedanoEmptyState } from '@medano-ui/react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Estado vacío para listas sin datos. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return <MedanoEmptyState title={title} description={description} action={action} />;
}
