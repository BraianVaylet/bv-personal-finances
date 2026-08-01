import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const { Schema, model, models } = mongoose;

const todoSchema = new Schema(
  {
    title: { type: String, required: true },
    notes: { type: String, default: null },
    done: { type: Boolean, required: true, default: false },
    doneAt: { type: Number, default: null },
    // Posición manual en el checklist. Índice para que el list ordenado no scanee.
    sort: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export type TodoDoc = InferSchemaType<typeof todoSchema>;

export const Todo: Model<TodoDoc> =
  (models.Todo as Model<TodoDoc>) ?? model<TodoDoc>('Todo', todoSchema);
