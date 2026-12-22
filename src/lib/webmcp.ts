/**
 * WebMCP tools for Noor — lets an AI agent in the browser understand and
 * use this site: list tracks, read EGP pricing, teacher info, open the
 * booking form, contact details and FAQ.
 *
 * Safety: every tool is read-only except `navigate_to_booking`, which only
 * navigates to the booking form with presets — it never submits a booking,
 * sends a message, or touches an account. The user reviews and confirms.
 *
 * Registration is feature-detected: `document.modelContext` first (current
 * spec, typed by webmcp-types), then the older `navigator.modelContext`
 * fallback. Browsers without WebMCP simply skip registration.
 */
import type { WebMCP } from 'webmcp-types';
import { FAQS, PACKAGES, SITE, TEACHER, TRACKS } from '#lib/domain/catalog.ts';

declare global {
	interface Navigator {
		/** Older WebMCP location; current spec puts it on `document`. */
		readonly modelContext?: WebMCP.ModelContext;
	}
}

export type NavigateFn = (path: string) => unknown;

const TRACK_IDS = TRACKS.map((t) => t.id) as readonly string[];

const noInput = { type: 'object', properties: {}, additionalProperties: false } as const;

function str(input: Record<string, unknown>, key: string): string | undefined {
	const v = input?.[key];
	return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

function bool(input: Record<string, unknown>, key: string): boolean {
	return input?.[key] === true;
}

/** Build the tool definitions. `navigate` is injected (SvelteKit `goto`). */
export function createWebMcpTools(navigate: NavigateFn): WebMCP.ModelContextTool[] {
	return [
		{
			name: 'list_tracks',
			title: 'List study tracks',
			description:
				'List the Quran study tracks offered at Noor (memorization, recitation & tajweed, Noorani Qaida, Arabic for non-natives) with Arabic and English names, descriptions, and the booking path for each track.',
			inputSchema: noInput,
			annotations: { readOnlyHint: true },
			execute: () => ({
				teacher: TEACHER.nameEn,
				tracks: TRACKS.map((t) => ({
					id: t.id,
					nameAr: t.ar,
					nameEn: t.en,
					descriptionAr: t.descAr,
					descriptionEn: t.descEn,
					bookingPath: `/book?track=${t.id}`
				}))
			})
		},
		{
			name: 'get_pricing',
			title: 'Get package pricing (EGP)',
			description:
				'Get Noor monthly package pricing in Egyptian pounds (EGP) for live 45-minute sessions with Sheikh Mohamed El-Koumi. Optionally filter by mode: "individual" (1-on-1), "group" (small halaqa, up to 6 students), or "all" (default). The first trial class (30 minutes) is free.',
			inputSchema: {
				type: 'object',
				properties: {
					mode: {
						type: 'string',
						enum: ['individual', 'group', 'all'],
						description: 'Which packages to return. Defaults to all.'
					}
				},
				additionalProperties: false
			},
			annotations: { readOnlyHint: true },
			execute: (input) => {
				const mode = str(input, 'mode') ?? 'all';
				if (!['individual', 'group', 'all'].includes(mode))
					throw new Error(`mode must be "individual", "group" or "all", got "${mode}".`);
				return {
					currency: 'EGP',
					period: 'monthly',
					lessonDurationMin: SITE.lessonDurationMin,
					groupCapacity: SITE.groupCapacity,
					freeTrial: {
						durationMin: SITE.trialDurationMin,
						priceEgp: 0,
						bookingPath: '/book?trial=1'
					},
					packages: PACKAGES.filter((p) => mode === 'all' || p.mode === mode).map((p) => ({
						slug: p.slug,
						nameAr: p.nameAr,
						nameEn: p.nameEn,
						mode: p.mode,
						sessionsPerMonth: p.sessions,
						priceEgp: p.priceEgp,
						pricePerSessionEgp: Math.round((p.priceEgp / p.sessions) * 100) / 100,
						popular: p.popular,
						bookingPath: `/book?mode=${p.mode}`
					})),
					pricingPath: '/pricing'
				};
			}
		},
		{
			name: 'teacher_info',
			title: 'About the teacher',
			description:
				'Information about the teacher at Noor: Sheikh Mohamed El-Koumi (الشيخ محمد الكومي), the single teacher for all tracks, his background, availability, and profile page.',
			inputSchema: noInput,
			annotations: { readOnlyHint: true },
			execute: () => ({
				nameAr: TEACHER.nameAr,
				nameEn: TEACHER.nameEn,
				titleAr: TEACHER.titleAr,
				titleEn: TEACHER.titleEn,
				bioAr: TEACHER.bioAr,
				bioEn: TEACHER.bioEn,
				availabilityAr: TEACHER.availabilityAr,
				availabilityEn: TEACHER.availabilityEn,
				timezone: SITE.timezone,
				languages: [...TEACHER.languages],
				tracks: [...TRACK_IDS],
				lessonDurationMin: SITE.lessonDurationMin,
				profilePath: TEACHER.profilePath
			})
		},
		{
			name: 'navigate_to_booking',
			title: 'Open the booking form',
			description:
				'Open the Noor booking form, optionally preset with a track, package mode, or the free trial. This only navigates — it does NOT submit a booking or send anything. The user picks a time and confirms on the form themselves.',
			inputSchema: {
				type: 'object',
				properties: {
					track: {
						type: 'string',
						enum: [...TRACK_IDS],
						description: 'Study track to preset: hifz, tajweed, qaida, or arabic.'
					},
					mode: {
						type: 'string',
						enum: ['individual', 'group'],
						description: 'Package mode to preset.'
					},
					trial: {
						type: 'boolean',
						description: 'Preset the free 30-minute trial class.'
					}
				},
				additionalProperties: false
			},
			annotations: { readOnlyHint: false, consequentialHint: false },
			execute: async (input) => {
				const track = str(input, 'track');
				const mode = str(input, 'mode');
				const trial = bool(input, 'trial');
				if (track && !TRACK_IDS.includes(track))
					throw new Error(`track must be one of ${TRACK_IDS.join(', ')}, got "${track}".`);
				if (mode && !['individual', 'group'].includes(mode))
					throw new Error(`mode must be "individual" or "group", got "${mode}".`);
				const params = new URLSearchParams();
				if (track) params.set('track', track);
				if (mode) params.set('mode', mode);
				if (trial) params.set('trial', '1');
				const path = params.size ? `/book?${params}` : '/book';
				await navigate(path);
				return {
					ok: true,
					navigatedTo: path,
					submitted: false,
					note: 'Booking form opened with presets. Nothing was submitted — the user chooses a time and confirms.'
				};
			}
		},
		{
			name: 'contact_info',
			title: 'Contact information',
			description:
				'Public contact details for Noor as published on the contact page: WhatsApp, email, phone, working hours and timezone. This only reads the details; it does not send any message.',
			inputSchema: noInput,
			annotations: { readOnlyHint: true },
			execute: () => ({
				nameAr: SITE.nameAr,
				nameEn: SITE.nameEn,
				whatsapp: SITE.whatsapp,
				whatsappLink: SITE.whatsappLink,
				email: SITE.email,
				phone: SITE.phone,
				hoursAr: SITE.hoursAr,
				hoursEn: SITE.hoursEn,
				timezone: SITE.timezone,
				contactPath: '/contact',
				// The published details are still placeholders in domain/catalog.ts;
				// say so instead of presenting them as confirmed contacts.
				detailsArePlaceholders:
					SITE.email.endsWith('.example') || SITE.whatsappLink.includes('000000000')
			})
		},
		{
			name: 'faq',
			title: 'Frequently asked questions',
			description:
				'Frequently asked questions about Noor (free trial, individual vs group, payment), in Arabic and English. Optionally pass a query to filter questions/answers containing that text.',
			inputSchema: {
				type: 'object',
				properties: {
					query: {
						type: 'string',
						description: 'Optional text to filter the FAQ by (Arabic or English).'
					}
				},
				additionalProperties: false
			},
			annotations: { readOnlyHint: true },
			execute: (input) => {
				const query = str(input, 'query')?.toLowerCase();
				const faqs = FAQS.map((f) => ({
					questionAr: f.q[0],
					questionEn: f.q[1],
					answerAr: f.a[0],
					answerEn: f.a[1]
				})).filter(
					(f) =>
						!query ||
						[f.questionAr, f.questionEn, f.answerAr, f.answerEn].some((s) =>
							s.toLowerCase().includes(query)
						)
				);
				return { faqs, pricingPath: '/pricing' };
			}
		}
	];
}

/** Feature-detect WebMCP: `document.modelContext`, then `navigator` fallback. */
export function getModelContext(): WebMCP.ModelContext | undefined {
	if (typeof document !== 'undefined' && typeof document.modelContext?.registerTool === 'function')
		return document.modelContext;
	if (
		typeof navigator !== 'undefined' &&
		typeof navigator.modelContext?.registerTool === 'function'
	)
		return navigator.modelContext;
	return undefined;
}

/**
 * Register all Noor tools with the browser's model context.
 * Returns a cleanup function that unregisters them (via AbortSignal);
 * a no-op when WebMCP is unavailable.
 */
export function registerWebMcpTools(navigate: NavigateFn): () => void {
	const modelContext = getModelContext();
	if (!modelContext) return () => {};
	const controller = new AbortController();
	for (const tool of createWebMcpTools(navigate)) {
		try {
			const result = modelContext.registerTool(tool, { signal: controller.signal });
			// registerTool is async in current spec; never let a rejection
			// (e.g. duplicate name on remount) break the page.
			if (result && typeof result.catch === 'function') result.catch(() => {});
		} catch {
			// Older implementations may throw synchronously — skip that tool.
		}
	}
	return () => controller.abort();
}
