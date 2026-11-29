/** JWT `amr` claim: one entry per way the session was authenticated (password, otp, oauth, recovery…), unix seconds. */
export type Amr = { method: string; timestamp: number }[];

/** Sudo window: sensitive actions (deleting the account) need a sign-in this recent. */
export const REAUTH_MS = 15 * 60_000;

/** Latest real sign-in in ms. Token refreshes keep the original amr, so this can't be renewed without signing in. */
export const lastSignIn = (amr: Amr | undefined) => Math.max(0, ...(amr ?? []).map((a) => a.timestamp * 1000));

export const isRecent = (authAt: number, now = Date.now()) => now - authAt < REAUTH_MS;
