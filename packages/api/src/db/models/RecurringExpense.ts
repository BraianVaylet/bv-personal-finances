import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const recurringSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'Subcategory', default: null },
    amount: { type: Number, required: true },
    currency: { type: String, required: true, enum: ['ARS', 'USD'] },
    description: { type: String, default: null },
    paidBy: { type: String, required: true },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['efectivo', 'debito', 'mercadopago', 'lemon', 'credito'],
    },
    cardId: { type: Schema.Types.ObjectId, ref: 'Card', default: null },
    tag: { type: String, default: null },
    active: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

export type RecurringExpenseDoc = InferSchemaType<typeof recurringSchema>;

export const RecurringExpense: Model<RecurringExpenseDoc> =
  (models.RecurringExpense as Model<RecurringExpenseDoc>) ??
  model<RecurringExpenseDoc>('RecurringExpense', recurringSchema);
