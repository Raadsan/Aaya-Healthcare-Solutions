import { compare, hash } from "bcryptjs";

const ROUNDS = 12;

export function hashPassword(password: string) {
  return hash(password, ROUNDS);
}

export function comparePassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}
