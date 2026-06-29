import { Session } from './Session';
import { User } from './User';

export { User, Session };

/** Sincroniza índices (unique alias/tokenHash, TTL de sesiones). Llamar tras conectar. */
export async function ensureIndexes(): Promise<void> {
  await Promise.all([User.init(), Session.init()]);
}
