import "server-only";
import bcrypt from "bcryptjs";

const COST = 12;

/** Hash fixo usado quando o e-mail não existe, para o login levar o mesmo tempo. */
const DUMMY_HASH = "$2b$12$eaHhKjTU/eWJZRypQUhuZOkS47BqX2vIzs86OHHdvV3HFAnLaBRru";

export function hashPassword(password: string) {
  return bcrypt.hash(password, COST);
}

export async function verifyPassword(password: string, hash: string | null | undefined) {
  const matches = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return Boolean(hash) && matches;
}
