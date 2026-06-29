export interface Bar {
  label: string;
  value: number;
}

/** Barras verticales simples (sin dependencias). */
export function BarChart({ data }: { data: Bar[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  if (data.length === 0) {
    return <p className="py-6 text-center text-muted text-sm">Sin datos.</p>;
  }
  return (
    <div>
      <div className="flex h-32 items-end gap-2">
        {data.map((d) => (
          <div
            key={d.label}
            className="flex-1 rounded-t bg-primary"
            style={{ height: `${Math.max((d.value / max) * 100, 2)}%` }}
            title={String(d.value)}
          />
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center text-[10px] text-dim">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
