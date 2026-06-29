import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const incomeSchema = new Schema(
  {
    yearMonth: { type: String, required: true },
    type: { type: String, required: true, enum: ['salary', 'other'] },
    member: { type: String, default: null }, // members.key (type=salary)
    description: { type: String, default: null }, // (type=other)
    amountArs: { type: Number, required: true, default: 0 },
    amountUsd: { type: Number, required: true, default: 0 },
    source: { type: String, default: null }, // "carryover" | "manual"
  },
  { timestamps: true },
);
incomeSchema.index({ yearMonth: 1, type: 1 });

export type IncomeDoc = InferSchemaType<typeof incomeSchema>;

export const Income: Model<IncomeDoc> =
  (models.Income as Model<IncomeDoc>) ?? model<IncomeDoc>('Income', incomeSchema);
