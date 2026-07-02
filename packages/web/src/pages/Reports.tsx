import { formatYearMonth } from '@bv/shared';
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MoneyText } from '../components/MoneyText';
import { Card, EmptyState, SkeletonRows } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { useByCard, useByCategory, useByTag, useGroupTotals } from '../hooks/useReports';
import { cn } from '../lib/cn';

/** Orden de mayor a menor gasto (ARS primario, USD desempata). */
function sortSpend<T extends { ars: number; usd: number }>(arr: T[]): T[] {
  return [...arr].sort((a, b) => b.ars - a.ars || b.usd - a.usd);
}

function TotalRow({
  label,
  emoji,
  ars,
  usd,
  highlight,
}: {
  label: string;
  emoji?: string;
  ars: number;
  usd: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 px-4 py-2.5',
        highlight && 'border-primary border-l-2 bg-primary-soft',
      )}
    >
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-sm',
          highlight ? 'font-medium text-fg' : 'text-fg',
        )}
      >
        {emoji ? `${emoji} ` : ''}
        {label}
      </span>
      <span className="flex gap-3 text-sm">
        <MoneyText amount={ars} currency="ARS" className="text-fg" />
        {usd > 0 && <MoneyText amount={usd} currency="USD" className="text-muted" />}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-semibold text-fg">{title}</h2>
      <Card className="p-0">
        <div className="divide-y divide-border">{children}</div>
      </Card>
    </section>
  );
}

const hasSpend = (t: { ars: number; usd: number }) => t.ars > 0 || t.usd > 0;

export function Reports() {
  const [month] = useSelectedMonth();
  const { data: months, isPending: monthsPending } = useMonths();
  const monthExists = months?.some((m) => m.yearMonth === month) ?? false;
  const { data: catalog } = useCatalog();

  const groups = useGroupTotals(month, monthExists);
  const byCat = useByCategory(month, monthExists);
  const byCard = useByCard(month, monthExists);
  const byTag = useByTag(month, monthExists);

  const catById = useMemo(
    () => new Map((catalog?.categories ?? []).map((c) => [c.id, c])),
    [catalog],
  );
  const cardById = useMemo(() => new Map((catalog?.cards ?? []).map((c) => [c.id, c])), [catalog]);

  const groupRows = sortSpend(groups.data ?? []);
  const catRows = sortSpend(byCat.data ?? []);
  const cardRows = sortSpend(byCard.data ?? []);
  const tagRows = sortSpend(byTag.data ?? []);

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-semibold text-fg text-lg leading-tight">Reportes</h1>
          <p className="text-dim text-xs capitalize">{formatYearMonth(month)}</p>
        </div>
      </header>

      {monthsPending ? (
        <>
          {['Grupos', 'Por categoría', 'Por tarjeta', 'Por tag'].map((title) => (
            <Section key={title} title={title}>
              <SkeletonRows rows={3} />
            </Section>
          ))}
        </>
      ) : !monthExists ? (
        <EmptyState
          title="Mes sin crear"
          description="Creá este mes desde el inicio."
          action={
            <Link to="/" className="text-primary text-sm hover:underline">
              Ir al inicio
            </Link>
          }
        />
      ) : (
        <>
          <Section title="Grupos">
            {groups.isLoading ? (
              <SkeletonRows rows={3} />
            ) : groupRows.length > 0 ? (
              groupRows.map((g, i) => (
                <TotalRow
                  key={g.id}
                  label={g.name}
                  emoji={g.emoji ?? undefined}
                  ars={g.ars}
                  usd={g.usd}
                  highlight={i === 0 && hasSpend(g)}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">
                Sin grupos. Crealos en Catálogos → Grupos.
              </p>
            )}
          </Section>

          <Section title="Por categoría">
            {byCat.isLoading ? (
              <SkeletonRows rows={4} />
            ) : catRows.length > 0 ? (
              catRows.map((t, i) => {
                const cat = catById.get(t.categoryId);
                return (
                  <TotalRow
                    key={t.categoryId}
                    label={cat?.label ?? 'Categoría'}
                    emoji={cat?.emoji ?? undefined}
                    ars={t.ars}
                    usd={t.usd}
                    highlight={i === 0 && hasSpend(t)}
                  />
                );
              })
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Sin gastos.</p>
            )}
          </Section>

          <Section title="Por tarjeta">
            {byCard.isLoading ? (
              <SkeletonRows rows={2} />
            ) : cardRows.length > 0 ? (
              cardRows.map((t, i) => (
                <TotalRow
                  key={t.cardId}
                  label={cardById.get(t.cardId)?.label ?? 'Tarjeta'}
                  emoji="💳"
                  ars={t.ars}
                  usd={t.usd}
                  highlight={i === 0 && hasSpend(t)}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Sin gastos con tarjeta.</p>
            )}
          </Section>

          <Section title="Por tag">
            {byTag.isLoading ? (
              <SkeletonRows rows={2} />
            ) : tagRows.length > 0 ? (
              tagRows.map((t, i) => (
                <TotalRow
                  key={t.tag}
                  label={`#${t.tag}`}
                  ars={t.ars}
                  usd={t.usd}
                  highlight={i === 0 && hasSpend(t)}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Sin tags.</p>
            )}
          </Section>
        </>
      )}
    </main>
  );
}
