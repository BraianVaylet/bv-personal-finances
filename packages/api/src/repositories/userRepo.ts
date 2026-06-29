import type { PublicUser } from '@bv/shared';
import { User } from '../db/models';

/** Documento de usuario tal como lo consume el servicio (lean). */
export interface UserRecord {
  id: string;
  alias: string;
  passwordHash: string;
  recoveryQuestion: string | null;
  recoveryAnswerHash: string | null;
  failedAttempts: number;
  lockedUntil: number | null;
}

export interface CreateUserInput {
  alias: string;
  passwordHash: string;
  recoveryQuestion?: string;
  recoveryAnswerHash?: string;
  usedRegisterToken?: string;
}

// biome-ignore lint/suspicious/noExplicitAny: documentos lean de Mongoose sin tipos generados
function toRecord(doc: any): UserRecord {
  return {
    id: String(doc._id),
    alias: doc.alias,
    passwordHash: doc.passwordHash,
    recoveryQuestion: doc.recoveryQuestion ?? null,
    recoveryAnswerHash: doc.recoveryAnswerHash ?? null,
    failedAttempts: doc.failedAttempts ?? 0,
    lockedUntil: doc.lockedUntil ?? null,
  };
}

export function createUserRepo() {
  return {
    async findByAlias(alias: string): Promise<UserRecord | null> {
      const doc = await User.findOne({ alias }).lean();
      return doc ? toRecord(doc) : null;
    },

    async findPublicById(id: string): Promise<PublicUser | null> {
      const doc = await User.findById(id).lean();
      return doc ? { id: String(doc._id), alias: doc.alias } : null;
    },

    async existsByUsedToken(token: string): Promise<boolean> {
      return (await User.exists({ usedRegisterToken: token })) !== null;
    },

    async count(): Promise<number> {
      return User.countDocuments();
    },

    async create(input: CreateUserInput): Promise<PublicUser> {
      const doc = await User.create({
        alias: input.alias,
        passwordHash: input.passwordHash,
        recoveryQuestion: input.recoveryQuestion ?? null,
        recoveryAnswerHash: input.recoveryAnswerHash ?? null,
        usedRegisterToken: input.usedRegisterToken ?? null,
      });
      return { id: String(doc._id), alias: doc.alias };
    },

    async setAttempts(
      id: string,
      failedAttempts: number,
      lockedUntil: number | null,
    ): Promise<void> {
      await User.updateOne({ _id: id }, { failedAttempts, lockedUntil });
    },

    async updatePassword(id: string, passwordHash: string): Promise<void> {
      await User.updateOne({ _id: id }, { passwordHash });
    },
  };
}

export type UserRepo = ReturnType<typeof createUserRepo>;
