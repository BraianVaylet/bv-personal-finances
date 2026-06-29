import { formatYearMonth } from '@bv/shared';
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MoneyText } from '../components/MoneyText';
import { Card, EmptyState, Spinner } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { useByCard, useByCategory, useByTag, useGroupTotals } from '../hooks/useReports';

function TotalRow({
  label,
  emoji,
  ars,
  usd,
}: { label: string; emoji?: string; ars: number; usd: number }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1 truncate text-fg text-sm">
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

export function Reports() {
  const [month] = useSelectedMonth();
  const { data: months } = useMonths();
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

      {!monthExists ? (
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
          {/* Grupos (tablas 🟢) */}
          <Section title="Grupos">
            {groups.isLoading ? (
              <div className="p-4">
                <Spinner />
              </div>
            ) : groups.data && groups.data.length > 0 ? (
              groups.data.map((g) => (
                <TotalRow
                  key={g.id}
                  label={g.name}
                  emoji={g.emoji ?? undefined}
                  ars={g.ars}
                  usd={g.usd}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">
                Sin grupos. Crealos en Catálogos → Grupos.
              </p>
            )}
          </Section>

          {/* Por categoría */}
          <Section title="Por categoría">
            {byCat.data && byCat.data.length > 0 ? (
              byCat.data.map((t) => {
                const cat = catById.get(t.categoryId);
                return (
                  <TotalRow
                    key={t.categoryId}
                    label={cat?.label ?? 'Categoría'}
                    emoji={cat?.emoji ?? undefined}
                    ars={t.ars}
                    usd={t.usd}
                  />
                );
              })
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Sin gastos.</p>
            )}
          </Section>

          {/* Por tarjeta */}
          <Section title="Por tarjeta">
            {byCard.data && byCard.data.length > 0 ? (
              byCard.data.map((t) => (
                <TotalRow
                  key={t.cardId}
                  label={cardById.get(t.cardId)?.label ?? 'Tarjeta'}
                  emoji="💳"
                  ars={t.ars}
                  usd={t.usd}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-center text-muted text-sm">Sin gastos con tarjeta.</p>
            )}
          </Section>

          {/* Por tag (Filtros) */}
          <Section title="Por tag">
            {byTag.data && byTag.data.length > 0 ? (
              byTag.data.map((t) => (
                <TotalRow key={t.tag} label={`#${t.tag}`} ars={t.ars} usd={t.usd} />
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
