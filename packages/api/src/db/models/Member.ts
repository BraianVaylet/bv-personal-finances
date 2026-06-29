import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const memberSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    color: { type: String, default: null },
    sort: { type: Number, required: true, default: 0 },
    archivedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

export type MemberDoc = InferSchemaType<typeof memberSchema>;

export const Member: Model<MemberDoc> =
  (models.Member as Model<MemberDoc>) ?? model<MemberDoc>('Member', memberSchema);
