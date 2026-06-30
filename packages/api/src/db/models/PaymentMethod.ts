import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const paymentMethodSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    emoji: { type: String, default: null },
    requiresCard: { type: Boolean, required: true, default: false },
    sort: { type: Number, required: true, default: 0 },
    archivedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

export type PaymentMethodDoc = InferSchemaType<typeof paymentMethodSchema>;

export const PaymentMethod: Model<PaymentMethodDoc> =
  (models.PaymentMethod as Model<PaymentMethodDoc>) ??
  model<PaymentMethodDoc>('PaymentMethod', paymentMethodSchema);
