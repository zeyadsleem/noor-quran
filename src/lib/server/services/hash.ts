/** SHA-256 hex via WebCrypto (Workers + Node). Used for idempotency
 * payload fingerprints and for hashing rate-limit subjects so raw IPs
 * and emails are never stored as counter keys. */
export async function sha256Hex(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Canonical fingerprint of a mutation payload: same key + different
 * fingerprint is a 409, never a silent replay of the old result. */
export async function payloadFingerprint(parts: Record<string, unknown>): Promise<string> {
	const canonical = Object.keys(parts)
		.sort()
		.map((k) => `${k}=${JSON.stringify(parts[k] ?? null)}`)
		.join('&');
	return sha256Hex(canonical);
}
