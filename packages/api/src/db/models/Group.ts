import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const selectorSchema = new Schema(
  {
    type: { type: String, required: true, enum: ['category', 'subcategory', 'tag'] },
    refId: { type: String, default: null },
    value: { type: String, default: null },
  },
  { _id: false },
);

const groupSchema = new Schema(
  {
    name: { type: String, required: true },
    emoji: { type: String, default: null },
    selectors: { type: [selectorSchema], default: [] },
    sort: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export type GroupDoc = InferSchemaType<typeof groupSchema>;

export const Group: Model<GroupDoc> =
  (models.Group as Model<GroupDoc>) ?? model<GroupDoc>('Group', groupSchema);
