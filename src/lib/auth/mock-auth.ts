import { readRecord, readText, remove, saveRecord, saveText } from "@/lib/preview-storage";
import type { AuthResult, AuthService, Session } from "./types";

/**
 * Stand-in for BE-3. Accounts live in this browser only and nothing is emailed.
 * It protects nothing, so real applicant data must never sit behind it.
 */
type Account = {
  passwordHash: string | null;
  verified: boolean;
  code?: string;
  codeExpiresAt?: number;
};

const ACCOUNTS_KEY = "preview-accounts";
const SESSION_KEY = "preview-session";
const CODE_LIFETIME = 10 * 60 * 1000;
const GOOGLE_EMAIL = "google.hacker@example.com";

const listeners = new Set<() => void>();

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));
const normalize = (email: string) => email.trim().toLowerCase();

const readAccounts = () => readRecord<Account>(ACCOUNTS_KEY);

function saveAccount(email: string, account: Account) {
  saveRecord(ACCOUNTS_KEY, { ...readAccounts(), [email]: account });
}

function findAccount(email: string): Account | undefined {
  const accounts = readAccounts();
  return Object.hasOwn(accounts, email) ? accounts[email] : undefined;
}

async function hash(email: string, password: string) {
  const bytes = new TextEncoder().encode(`${email}:${password}`);
  // Browsers offer real hashing only on https and localhost. A phone testing the preview over Wi-Fi
  // gets a simple checksum instead, so sign-up still works there.
  if (!window.isSecureContext) {
    return bytes.reduce((sum, byte) => (sum * 31 + byte) % 2 ** 32, 7).toString(16);
  }
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newCode() {
  const [number] = crypto.getRandomValues(new Uint32Array(1));
  return String(number % 1_000_000).padStart(6, "0");
}

function sendCode(email: string, account: Account): AuthResult {
  const code = newCode();
  saveAccount(email, { ...account, code, codeExpiresAt: Date.now() + CODE_LIFETIME });
  return { status: "code-sent", previewCode: code };
}

function startSession(email: string): AuthResult {
  saveText(SESSION_KEY, email);
  listeners.forEach((listener) => listener());
  return { status: "signed-in" };
}

function checkCode(account: Account | undefined, code: string): AuthResult | null {
  if (!account?.code || account.code !== code.trim()) return { status: "error", code: "wrong-code" };
  if ((account.codeExpiresAt ?? 0) < Date.now()) return { status: "error", code: "expired-code" };
  return null;
}

export const mockAuth: AuthService = {
  async signUp(rawEmail, password) {
    await wait();
    const email = normalize(rawEmail);
    if (findAccount(email)?.verified) return { status: "error", code: "email-taken" };
    return sendCode(email, { passwordHash: await hash(email, password), verified: false });
  },

  async signIn(rawEmail, password) {
    await wait();
    const email = normalize(rawEmail);
    const account = findAccount(email);
    if (!account?.passwordHash || account.passwordHash !== (await hash(email, password))) {
      return { status: "error", code: "wrong-credentials" };
    }
    return account.verified ? startSession(email) : sendCode(email, account);
  },

  async signInWithGoogle() {
    await wait();
    const account = findAccount(GOOGLE_EMAIL) ?? { passwordHash: null, verified: true };
    saveAccount(GOOGLE_EMAIL, { ...account, verified: true });
    return startSession(GOOGLE_EMAIL);
  },

  async resendCode(rawEmail) {
    await wait();
    const email = normalize(rawEmail);
    const account = findAccount(email);
    return account ? sendCode(email, account) : { status: "code-sent" };
  },

  async verifyEmail(rawEmail, code) {
    await wait();
    const email = normalize(rawEmail);
    const account = findAccount(email);
    const problem = checkCode(account, code);
    if (problem || !account) return problem ?? { status: "error", code: "unknown" };
    saveAccount(email, { passwordHash: account.passwordHash, verified: true });
    return startSession(email);
  },

  async requestPasswordReset(rawEmail) {
    return mockAuth.resendCode(rawEmail, "reset");
  },

  async resetPassword(rawEmail, code, password) {
    await wait();
    const email = normalize(rawEmail);
    const problem = checkCode(findAccount(email), code);
    if (problem) return problem;
    // Reading the emailed code also proves the address is theirs.
    saveAccount(email, { passwordHash: await hash(email, password), verified: true });
    return startSession(email);
  },

  async signOut() {
    remove(SESSION_KEY);
    listeners.forEach((listener) => listener());
  },
};

export function subscribeToSession(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The signed-in email, or null. */
export function readSessionEmail(): Session["email"] | null {
  return readText(SESSION_KEY);
}
