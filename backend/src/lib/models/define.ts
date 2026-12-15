import mongoose, { Model, Schema, SchemaOptions, Types } from "mongoose";

/**
 * Shared model helpers. Models are declared with explicit interfaces: Mongoose's InferSchemaType on large
 * files makes the TypeScript compiler run out of memory, so schemas are deliberately created untyped.
 * Feature models live in their own files (models/<feature>.ts) and import these.
 */
export type Id = Types.ObjectId;
export type Doc<T> = T & { _id: Id; createdAt: Date; updatedAt: Date };

export function define<T>(name: string, def: Record<string, unknown>, opts: SchemaOptions = { timestamps: true }, setup?: (s: Schema) => void): Model<Doc<T>> {
  if (mongoose.models[name]) {
    if (process.env.NODE_ENV === "production") return mongoose.models[name] as unknown as Model<Doc<T>>;
    mongoose.deleteModel(name); // development hot reload: pick up schema edits instead of keeping the stale model
  }
  const schema = new Schema(def as never, opts as never);
  setup?.(schema);
  return mongoose.model(name, schema) as unknown as Model<Doc<T>>;
}
/** createdAt only */
export const created: SchemaOptions = { timestamps: { createdAt: true, updatedAt: false } };
/** required, indexed ObjectId reference */
export const ref = (index = true) => ({ type: Schema.Types.ObjectId, required: true, index });
