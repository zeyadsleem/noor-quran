import { sql } from 'drizzle-orm';
import { integer, real, sqliteTable, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

/* Better Auth core tables (sqlite provider shape) */
export const user = sqliteTable('user', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
	image: text('image'),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
});
export const session = sqliteTable('session', {
	id: text('id').primaryKey(),
	expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
	token: text('token').notNull().unique(),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent'),
	userId: text('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' })
});
export const account = sqliteTable('account', {
	id: text('id').primaryKey(),
	accountId: text('account_id').notNull(),
	providerId: text('provider_id').notNull(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	accessToken: text('access_token'),
	refreshToken: text('refresh_token'),
	idToken: text('id_token'),
	accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
	refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
	scope: text('scope'),
	password: text('password'),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
});
export const verification = sqliteTable('verification', {
	id: text('id').primaryKey(),
	identifier: text('identifier').notNull(),
	value: text('value').notNull(),
	expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
});

/* Noor domain */
const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date());

export const profiles = sqliteTable('profiles', {
	id: id(),
	userId: text('user_id')
		.notNull()
		.unique()
		.references(() => user.id, { onDelete: 'cascade' }),
	role: text('role').notNull().default('student'), // student | teacher | admin
	phone: text('phone').notNull().default(''),
	timezone: text('timezone').notNull().default('Africa/Cairo'),
	locale: text('locale').notNull().default('ar'),
	track: text('track').notNull().default('hifz'),
	createdAt: createdAt()
});

export const teachers = sqliteTable('teachers', {
	id: id(),
	userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
	slug: text('slug').notNull().unique(),
	nameAr: text('name_ar').notNull(),
	nameEn: text('name_en').notNull(),
	titleAr: text('title_ar').notNull().default(''),
	titleEn: text('title_en').notNull().default(''),
	bioAr: text('bio_ar').notNull().default(''),
	bioEn: text('bio_en').notNull().default(''),
	tracks: text('tracks').notNull().default('[]'), // JSON TrackId[]
	languages: text('languages').notNull().default('[]'), // JSON string[] e.g. ["ar","en"]
	rating: real('rating').notNull().default(5),
	reviewsCount: integer('reviews_count').notNull().default(0),
	yearsExp: integer('years_exp').notNull().default(1),
	studentsCount: integer('students_count').notNull().default(0),
	timezone: text('timezone').notNull().default('Africa/Cairo'),
	color: text('color').notNull().default('#0f766e'),
	availabilityVersion: integer('availability_version').notNull().default(0),
	availabilityAr: text('availability_ar').notNull().default(''),
	availabilityEn: text('availability_en').notNull().default(''),
	active: integer('active', { mode: 'boolean' }).notNull().default(true),
	createdAt: createdAt()
});

export const availability = sqliteTable(
	'availability',
	{
		id: id(),
		teacherId: text('teacher_id')
			.notNull()
			.references(() => teachers.id, { onDelete: 'cascade' }),
		dayOfWeek: integer('day_of_week').notNull(),
		startMin: integer('start_min').notNull(),
		endMin: integer('end_min').notNull(),
		isOpen: integer('is_open', { mode: 'boolean' }).notNull().default(true)
	},
	(t) => [uniqueIndex('availability_teacher_day_idx').on(t.teacherId, t.dayOfWeek)]
);

export const packages = sqliteTable('packages', {
	id: id(),
	slug: text('slug').notNull().unique(),
	nameAr: text('name_ar').notNull(),
	nameEn: text('name_en').notNull(),
	mode: text('mode').notNull().default('individual'), // individual | group
	sessions: integer('sessions').notNull(),
	durationMin: integer('duration_min').notNull().default(45),
	priceUsd: real('price_usd').notNull(),
	priceEgp: real('price_egp').notNull().default(0),
	popular: integer('popular', { mode: 'boolean' }).notNull().default(false),
	active: integer('active', { mode: 'boolean' }).notNull().default(true),
	sort: integer('sort').notNull().default(0),
	createdAt: createdAt()
});

export const subscriptions = sqliteTable(
	'subscriptions',
	{
		id: id(),
		studentUserId: text('student_user_id').references(() => user.id, { onDelete: 'set null' }),
		studentName: text('student_name').notNull(),
		studentEmail: text('student_email').notNull(),
		packageId: text('package_id')
			.notNull()
			.references(() => packages.id),
		totalSessions: integer('total_sessions').notNull(),
		usedSessions: integer('used_sessions').notNull().default(0),
		status: text('status').notNull().default('active'), // active | exhausted | cancelled
		idempotencyKey: text('idempotency_key'),
		debitToken: text('debit_token'),
		refundToken: text('refund_token'),
		createdAt: createdAt()
	},
	(t) => [
		index('subs_student_idx').on(t.studentUserId),
		index('subs_email_idx').on(t.studentEmail),
		uniqueIndex('subs_idempotency_idx')
			.on(t.studentEmail, t.packageId, t.idempotencyKey)
			.where(sql`${t.idempotencyKey} IS NOT NULL`),
		uniqueIndex('subs_one_active_user_idx')
			.on(t.studentUserId, t.packageId)
			.where(sql`${t.status} = 'active' AND ${t.studentUserId} IS NOT NULL`),
		uniqueIndex('subs_one_active_email_idx')
			.on(t.studentEmail, t.packageId)
			.where(sql`${t.status} = 'active' AND ${t.studentUserId} IS NULL`)
	]
);

export const lessons = sqliteTable(
	'lessons',
	{
		id: id(),
		referenceCode: text('reference_code').notNull().unique(),
		teacherId: text('teacher_id')
			.notNull()
			.references(() => teachers.id),
		studentUserId: text('student_user_id').references(() => user.id, { onDelete: 'set null' }),
		studentName: text('student_name').notNull(),
		studentEmail: text('student_email').notNull(),
		studentPhone: text('student_phone').notNull().default(''),
		track: text('track').notNull(),
		mode: text('mode').notNull().default('individual'),
		isTrial: integer('is_trial', { mode: 'boolean' }).notNull().default(false),
		packageId: text('package_id').references(() => packages.id),
		subscriptionId: text('subscription_id').references(() => subscriptions.id, {
			onDelete: 'set null'
		}),
		startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
		endsAt: integer('ends_at', { mode: 'timestamp_ms' }).notNull(),
		timezone: text('timezone').notNull().default('Africa/Cairo'),
		status: text('status').notNull().default('booked'), // booked | completed | cancelled | no_show
		meetingLink: text('meeting_link').notNull().default(''),
		capacity: integer('capacity').notNull().default(1),
		/** CAS version: bumped by every lesson mutation (cancel/reschedule/link/status). */
		version: integer('version').notNull().default(0),
		idempotencyKey: text('idempotency_key'),
		idempotencyFingerprint: text('idempotency_fingerprint'),
		availabilityVersion: integer('availability_version'),
		cancelToken: text('cancel_token'),
		notes: text('notes').notNull().default(''),
		createdAt: createdAt()
	},
	(t) => [
		index('lessons_teacher_start_idx').on(t.teacherId, t.startsAt),
		index('lessons_student_idx').on(t.studentUserId, t.startsAt),
		uniqueIndex('lessons_reference_idx').on(t.referenceCode),
		uniqueIndex('lessons_idempotency_idx')
			.on(t.studentEmail, t.idempotencyKey)
			.where(sql`${t.idempotencyKey} IS NOT NULL`)
	]
);

export const progress = sqliteTable(
	'progress',
	{
		id: id(),
		studentUserId: text('student_user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		surahNumber: integer('surah_number').notNull(),
		surahAr: text('surah_ar').notNull(),
		surahEn: text('surah_en').notNull(),
		ayahsTotal: integer('ayahs_total').notNull(),
		ayahsDone: integer('ayahs_done').notNull().default(0),
		status: text('status').notNull().default('in_progress'), // in_progress | memorized | revising
		/** CAS version: a stale tab saving with an old expectedVersion gets 409. */
		version: integer('version').notNull().default(0),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [uniqueIndex('progress_student_surah_idx').on(t.studentUserId, t.surahNumber)]
);

export const outbox = sqliteTable('outbox', {
	id: id(),
	lessonId: text('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
	channel: text('channel').notNull().default('whatsapp'), // whatsapp | email
	recipient: text('recipient').notNull(),
	body: text('body').notNull(),
	status: text('status').notNull().default('simulated'), // simulated | queued | sent | failed
	scheduledFor: integer('scheduled_for', { mode: 'timestamp_ms' }).notNull(),
	createdAt: createdAt()
});

export const contactMessages = sqliteTable(
	'contact_messages',
	{
		id: id(),
		name: text('name').notNull(),
		email: text('email').notNull(),
		phone: text('phone').notNull().default(''),
		message: text('message').notNull(),
		idempotencyKey: text('idempotency_key'),
		idempotencyFingerprint: text('idempotency_fingerprint'),
		createdAt: createdAt()
	},
	(t) => [
		uniqueIndex('contact_idempotency_idx')
			.on(t.email, t.idempotencyKey)
			.where(sql`${t.idempotencyKey} IS NOT NULL`)
	]
);

/** Fixed-window rate-limit counters, claimed atomically in SQL (services/rate-limit.ts). */
export const rateLimits = sqliteTable('rate_limits', {
	key: text('key').primaryKey(),
	count: integer('count').notNull().default(0),
	windowStart: integer('window_start').notNull()
});

/** Single-row bootstrap claim/completion marker (bootstrap.ts). */
export const bootstrapState = sqliteTable('bootstrap_state', {
	id: integer('id').primaryKey(),
	version: integer('version').notNull().default(0),
	claimedAt: integer('claimed_at').notNull().default(0),
	completedAt: integer('completed_at'),
	claimToken: text('claim_token')
});

export type Teacher = typeof teachers.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
