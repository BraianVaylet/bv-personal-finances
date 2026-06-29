import { MoneyText } from './MoneyText';

export interface DonutSlice {
  label: string;
  value: number; // centavos
  color: string;
}

const R = 42;
const C = 2 * Math.PI * R;

/** Donut SVG + leyenda. Valores en centavos (ARS). */
export function DonutChart({ data, size = 160 }: { data: DonutSlice[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) {
    return <p className="py-6 text-center text-muted text-sm">Sin datos.</p>;
  }
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        role="img"
        aria-label="Distribución por categoría"
      >
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="14" />
        {data.map((d) => {
          const len = (d.value / total) * C;
          const el = (
            <circle
              key={d.label}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke={d.color}
              strokeWidth="14"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <ul className="flex-1 space-y-1">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-2 text-sm">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: d.color }}
            />
            <span className="min-w-0 flex-1 truncate text-muted">{d.label}</span>
            <MoneyText amount={d.value} currency="ARS" className="text-fg" />
          </li>
        ))}
      </ul>
    </div>
  );
}
