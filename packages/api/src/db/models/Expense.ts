import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const expenseSchema = new Schema(
  {
    yearMonth: { type: String, required: true },
    date: { type: Number, required: true }, // epoch ms
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'Subcategory', default: null },
    amount: { type: Number, required: true }, // centavos
    currency: { type: String, required: true, enum: ['ARS', 'USD'] },
    description: { type: String, default: null },
    paidBy: { type: String, required: true }, // members.key
    paymentMethod: {
      type: String,
      required: true,
      enum: ['efectivo', 'debito', 'mercadopago', 'lemon', 'credito'],
    },
    cardId: { type: Schema.Types.ObjectId, ref: 'Card', default: null },
    tag: { type: String, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);
expenseSchema.index({ yearMonth: 1, categoryId: 1 });
expenseSchema.index({ yearMonth: 1, cardId: 1 });
expenseSchema.index({ yearMonth: 1, tag: 1 });
expenseSchema.index({ yearMonth: 1, paidBy: 1 });
expenseSchema.index({ yearMonth: 1, date: -1 });

export type ExpenseDoc = InferSchemaType<typeof expenseSchema>;

export const Expense: Model<ExpenseDoc> =
  (models.Expense as Model<ExpenseDoc>) ?? model<ExpenseDoc>('Expense', expenseSchema);
