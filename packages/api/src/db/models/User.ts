import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const userSchema = new Schema(
  {
    alias: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    recoveryQuestion: { type: String },
    recoveryAnswerHash: { type: String },
    failedAttempts: { type: Number, required: true, default: 0 },
    lockedUntil: { type: Number, default: null },
    // Token de registro consumido (registro de un solo uso).
    usedRegisterToken: { type: String, default: null },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> =
  (models.User as Model<UserDoc>) ?? model<UserDoc>('User', userSchema);
