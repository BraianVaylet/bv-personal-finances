import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const categorySchema = new Schema(
  {
    label: { type: String, required: true },
    emoji: { type: String, default: null },
    color: { type: String, default: null },
    sort: { type: Number, required: true, default: 0 },
    archivedAt: { type: Number, default: null },
  },
  { timestamps: true },
);
categorySchema.index({ archivedAt: 1, sort: 1 });

export type CategoryDoc = InferSchemaType<typeof categorySchema>;

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc>) ?? model<CategoryDoc>('Category', categorySchema);
