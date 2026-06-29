import type { DollarSale } from '@bv/shared';
import { DollarSale as DollarSaleModel } from '../db/models';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toDollarSale(d: any): DollarSale {
  return {
    id: String(d._id),
    yearMonth: d.yearMonth,
    date: d.date,
    usdAmount: d.usdAmount,
    arsObtained: d.arsObtained,
    price: d.price ?? 0,
    note: d.note ?? null,
  };
}

/** Precio = ARS por USD (las unidades en centavos se cancelan). Redondeado a 2. */
function computePrice(usdAmount: number, arsObtained: number): number {
  if (!usdAmount) return 0;
  return Math.round((arsObtained / usdAmount) * 100) / 100;
}

export function createDollarSaleRepo() {
  return {
    async listByMonth(yearMonth: string): Promise<DollarSale[]> {
      const docs = await DollarSaleModel.find({ yearMonth }).sort({ date: -1, _id: -1 }).lean();
      return docs.map(toDollarSale);
    },
    async findById(id: string): Promise<DollarSale | null> {
      const d = await DollarSaleModel.findById(id).lean();
      return d ? toDollarSale(d) : null;
    },
    async create(input: {
      yearMonth: string;
      date: number;
      usdAmount: number;
      arsObtained: number;
      note?: string;
    }): Promise<DollarSale> {
      const d = await DollarSaleModel.create({
        ...input,
        note: input.note ?? null,
        price: computePrice(input.usdAmount, input.arsObtained),
      });
      return toDollarSale(d);
    },
    async update(
      id: string,
      patch: { date?: number; usdAmount?: number; arsObtained?: number; note?: string | null },
    ): Promise<DollarSale | null> {
      const current = await DollarSaleModel.findById(id).lean();
      if (!current) return null;
      const set: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(patch)) if (v !== undefined) set[k] = v;
      const usd = (set.usdAmount as number) ?? current.usdAmount;
      const ars = (set.arsObtained as number) ?? current.arsObtained;
      set.price = computePrice(usd, ars);
      const d = await DollarSaleModel.findByIdAndUpdate(id, set, { new: true }).lean();
      return d ? toDollarSale(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await DollarSaleModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },

    /** Suma de ventas del mes (USD vendidos / ARS obtenidos, centavos). */
    async sumByMonth(yearMonth: string): Promise<{ usd: number; ars: number }> {
      const rows = await DollarSaleModel.aggregate([
        { $match: { yearMonth } },
        { $group: { _id: null, usd: { $sum: '$usdAmount' }, ars: { $sum: '$arsObtained' } } },
      ]);
      return { usd: rows[0]?.usd ?? 0, ars: rows[0]?.ars ?? 0 };
    },

    /** Suma de ventas por mes en un rango. */
    async sumByMonthRange(
      from: string,
      to: string,
    ): Promise<Map<string, { usd: number; ars: number }>> {
      const rows = await DollarSaleModel.aggregate([
        { $match: { yearMonth: { $gte: from, $lte: to } } },
        {
          $group: { _id: '$yearMonth', usd: { $sum: '$usdAmount' }, ars: { $sum: '$arsObtained' } },
        },
      ]);
      return new Map(rows.map((r) => [r._id as string, { usd: r.usd, ars: r.ars }]));
    },
  };
}

export type DollarSaleRepo = ReturnType<typeof createDollarSaleRepo>;
