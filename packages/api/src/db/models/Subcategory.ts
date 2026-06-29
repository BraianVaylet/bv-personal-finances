import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const subcategorySchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    label: { type: String, required: true },
    emoji: { type: String, default: null },
    sort: { type: Number, required: true, default: 0 },
    archivedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

export type SubcategoryDoc = InferSchemaType<typeof subcategorySchema>;

export const Subcategory: Model<SubcategoryDoc> =
  (models.Subcategory as Model<SubcategoryDoc>) ??
  model<SubcategoryDoc>('Subcategory', subcategorySchema);
