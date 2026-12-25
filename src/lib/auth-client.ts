import { createAuthClient } from 'better-auth/svelte';

// Bounded auth requests: a hung sign-in must fail, not spin forever.
export const authClient = createAuthClient({ fetchOptions: { timeout: 15_000 } });
export const { signIn, signUp, signOut, useSession } = authClient;
