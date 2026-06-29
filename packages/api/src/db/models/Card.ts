import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const cardSchema = new Schema(
  {
    label: { type: String, required: true },
    brand: { type: String, default: null },
    sort: { type: Number, required: true, default: 0 },
    archivedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

export type CardDoc = InferSchemaType<typeof cardSchema>;

export const Card: Model<CardDoc> =
  (models.Card as Model<CardDoc>) ?? model<CardDoc>('Card', cardSchema);
