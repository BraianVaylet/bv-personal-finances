import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const dollarSaleSchema = new Schema(
  {
    yearMonth: { type: String, required: true },
    date: { type: Number, required: true },
    usdAmount: { type: Number, required: true }, // centavos USD
    arsObtained: { type: Number, required: true }, // centavos ARS
    price: { type: Number, required: true, default: 0 }, // ARS por USD (calculado)
    note: { type: String, default: null },
  },
  { timestamps: true },
);
dollarSaleSchema.index({ yearMonth: 1 });

export type DollarSaleDoc = InferSchemaType<typeof dollarSaleSchema>;

export const DollarSale: Model<DollarSaleDoc> =
  (models.DollarSale as Model<DollarSaleDoc>) ??
  model<DollarSaleDoc>('DollarSale', dollarSaleSchema);
