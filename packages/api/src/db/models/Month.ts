import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const monthSchema = new Schema(
  {
    yearMonth: { type: String, required: true, unique: true },
    status: { type: String, required: true, enum: ['open', 'closed'], default: 'open' },
    restoManualArs: { type: Number, required: true, default: 0 },
    restoManualUsd: { type: Number, required: true, default: 0 },
    note: { type: String, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    closedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

export type MonthDoc = InferSchemaType<typeof monthSchema>;

export const Month: Model<MonthDoc> =
  (models.Month as Model<MonthDoc>) ?? model<MonthDoc>('Month', monthSchema);
