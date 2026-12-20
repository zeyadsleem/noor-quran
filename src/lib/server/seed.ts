import { eq, ne } from 'drizzle-orm';
import type { Db } from './db';
import * as s from './db/schema';
import { addDays, localDateStr, zonedToUtc } from '#lib/shared/slots.ts';
import { SITE } from '#lib/config.ts';

export const DEMO_STUDENT_EMAIL = 'demo@noor.app';
export const DEMO_TEACHER_EMAIL = 'teacher@noor.app';
export const DEMO_PASSWORD = 'demo1234';

const TEACHERS = [
	{
		slug: 'mohamed-elkoumi',
		nameAr: 'الشيخ محمد الكومي',
		nameEn: 'Sheikh Mohamed El-Koumi',
		titleAr: 'خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر',
		titleEn: 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University',
		tracks: ['hifz', 'tajweed', 'qaida', 'arabic'],
		languages: ['ar', 'en'],
		rating: 4.9,
		reviewsCount: 132,
		yearsExp: 9,
		studentsCount: 240,
		color: '#0b4f3a',
		start: 9,
		end: 21,
		bioAr:
			'أنا الشيخ محمد الكومي، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر. أتابع كل طالب بنفسي: خطة ورد يومية واضحة، تسميع وتصحيح تلاوة أثناء القراءة، ومراجعة أسبوعية حتى يثبت الحفظ ويحسن الأداء.',
		bioEn:
			'I am Sheikh Mohamed El-Koumi, a graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University. I follow every student personally: a clear daily wird plan, recitation correction as you read, and weekly revision until memorization sticks.',
		availabilityAr: 'السبت–الخميس · ٩ص–٩م',
		availabilityEn: 'Sat–Thu · 9am–9pm'
	}
];

const PACKAGES = [
	{
		slug: 'ind-4',
		nameAr: 'الأساسية',
		nameEn: 'Starter',
		mode: 'individual',
		sessions: 4,
		priceUsd: 0,
		priceEgp: 300,
		popular: false
	},
	{
		slug: 'ind-8',
		nameAr: 'المنتظمة',
		nameEn: 'Regular',
		mode: 'individual',
		sessions: 8,
		priceUsd: 0,
		priceEgp: 550,
		popular: true
	},
	{
		slug: 'ind-12',
		nameAr: 'المكثفة',
		nameEn: 'Intensive',
		mode: 'individual',
		sessions: 12,
		priceUsd: 0,
		priceEgp: 750,
		popular: false
	},
	{
		slug: 'ind-20',
		nameAr: 'رحلة الحفظ',
		nameEn: 'Hifz Journey',
		mode: 'individual',
		sessions: 20,
		priceUsd: 0,
		priceEgp: 1100,
		popular: false
	},
	{
		slug: 'grp-4',
		nameAr: 'جماعية أساسية',
		nameEn: 'Group Starter',
		mode: 'group',
		sessions: 4,
		priceUsd: 0,
		priceEgp: 150,
		popular: false
	},
	{
		slug: 'grp-8',
		nameAr: 'جماعية منتظمة',
		nameEn: 'Group Regular',
		mode: 'group',
		sessions: 8,
		priceUsd: 0,
		priceEgp: 275,
		popular: true
	},
	{
		slug: 'grp-12',
		nameAr: 'جماعية مكثفة',
		nameEn: 'Group Intensive',
		mode: 'group',
		sessions: 12,
		priceUsd: 0,
		priceEgp: 375,
		popular: false
	},
	{
		slug: 'grp-20',
		nameAr: 'جماعية رحلة الحفظ',
		nameEn: 'Group Hifz Journey',
		mode: 'group',
		sessions: 20,
		priceUsd: 0,
		priceEgp: 550,
		popular: false
	}
];

let refCounter = 1000;
const ref = () => `NUR-${(refCounter++).toString(36).toUpperCase().padStart(4, '0')}`;

/** Idempotent demo seed. studentId/teacherUserId are Better Auth user ids. */
export async function seedDemo(db: Db, studentId: string, teacherUserId: string) {
	// Resumable: a previous run may have died mid-seed (e.g. D1 limits).
	const existingTeachers = await db.select().from(s.teachers);
	const existingLessons = await db.select({ id: s.lessons.id }).from(s.lessons).limit(1);

	// Profiles
	await db
		.insert(s.profiles)
		.values([
			{ userId: studentId, role: 'student', phone: '+20 100 111 2233', track: 'hifz' },
			{ userId: teacherUserId, role: 'admin', phone: '+20 100 444 5566', track: 'hifz' }
		])
		.onConflictDoNothing();

	// Convergence (runs every boot): exactly one teacher — Sheikh Mohamed
	// El-Koumi — and EGP package prices, even on an already-seeded live DB.
	const sheikh = TEACHERS[0];
	const sheikhFields = {
		userId: teacherUserId,
		slug: sheikh.slug,
		nameAr: sheikh.nameAr,
		nameEn: sheikh.nameEn,
		titleAr: sheikh.titleAr,
		titleEn: sheikh.titleEn,
		bioAr: sheikh.bioAr,
		bioEn: sheikh.bioEn,
		tracks: JSON.stringify(sheikh.tracks),
		languages: JSON.stringify(sheikh.languages),
		rating: sheikh.rating,
		reviewsCount: sheikh.reviewsCount,
		yearsExp: sheikh.yearsExp,
		studentsCount: sheikh.studentsCount,
		color: sheikh.color,
		availabilityAr: sheikh.availabilityAr,
		availabilityEn: sheikh.availabilityEn,
		active: true
	};
	let mainTeacher =
		existingTeachers.find((x) => x.slug === sheikh.slug) ??
		existingTeachers.find((x) => x.userId === teacherUserId) ??
		existingTeachers.find((x) => x.slug === 'ahmed-samy');
	if (mainTeacher) {
		await db.update(s.teachers).set(sheikhFields).where(eq(s.teachers.id, mainTeacher.id));
		mainTeacher = { ...mainTeacher, ...sheikhFields };
	} else {
		[mainTeacher] = await db.insert(s.teachers).values(sheikhFields).returning();
	}
	// Any other demo teachers: reassign their lessons to the sheikh, deactivate.
	await db
		.update(s.lessons)
		.set({ teacherId: mainTeacher.id })
		.where(ne(s.lessons.teacherId, mainTeacher.id));
	await db.update(s.teachers).set({ active: false }).where(ne(s.teachers.id, mainTeacher.id));
	const existingAvail = await db
		.select()
		.from(s.availability)
		.where(eq(s.availability.teacherId, mainTeacher.id));
	if (!existingAvail.length) {
		await db.insert(s.availability).values(
			[0, 1, 2, 3, 4, 5, 6].map((day) => ({
				teacherId: mainTeacher.id,
				dayOfWeek: day,
				startMin: sheikh.start * 60,
				endMin: sheikh.end * 60,
				isOpen: day !== 5
			}))
		);
	}
	const teacherRows: Record<string, string> = { [sheikh.slug]: mainTeacher.id };

	const pkgRows: Record<string, string> = {};
	const existingPkgs = await db.select().from(s.packages);
	for (const [i, p] of PACKAGES.entries()) {
		const found = existingPkgs.find((x) => x.slug === p.slug);
		if (found) {
			await db
				.update(s.packages)
				.set({ ...p, durationMin: 45, sort: i, active: true })
				.where(eq(s.packages.id, found.id));
			pkgRows[p.slug] = found.id;
			continue;
		}
		const [row] = await db
			.insert(s.packages)
			.values({ ...p, durationMin: 45, sort: i })
			.returning();
		pkgRows[p.slug] = row.id;
	}

	if (existingLessons.length) return;

	// Demo student subscription: 8-session individual, 3 used.
	const existingSubs = await db.select().from(s.subscriptions);
	const foundSub = existingSubs.find((x) => x.studentEmail === DEMO_STUDENT_EMAIL);
	const [sub] = foundSub
		? [foundSub]
		: await db
				.insert(s.subscriptions)
				.values({
					studentUserId: studentId,
					studentName: 'طالب تجريبي',
					studentEmail: DEMO_STUDENT_EMAIL,
					packageId: pkgRows['ind-8'],
					totalSessions: 8,
					usedSessions: 3
				})
				.returning();
	// A few other students/subscriptions for the admin view.
	const others = [
		{ name: 'سارة محمود', email: 'sara@example.com', pkg: 'ind-12', total: 12, used: 5 },
		{
			name: 'James Carter',
			email: 'james@example.com',
			pkg: 'arabic' in pkgRows ? 'ind-8' : 'ind-8',
			total: 8,
			used: 2
		},
		{ name: 'أم يوسف', email: 'umm.yusuf@example.com', pkg: 'grp-8', total: 8, used: 4 },
		{ name: 'ليلى حسن', email: 'layla@example.com', pkg: 'ind-4', total: 4, used: 4 }
	];
	const otherSubs: string[] = [];
	for (const o of others) {
		const found = existingSubs.find((x) => x.studentEmail === o.email);
		if (found) {
			otherSubs.push(found.id);
			continue;
		}
		const [r] = await db
			.insert(s.subscriptions)
			.values({
				studentName: o.name,
				studentEmail: o.email,
				packageId: pkgRows[o.pkg],
				totalSessions: o.total,
				usedSessions: o.used,
				status: o.used >= o.total ? 'exhausted' : 'active'
			})
			.returning();
		otherSubs.push(r.id);
	}

	const tz = SITE.timezone;
	const today = localDateStr(new Date(), tz);
	const at = (dayOffset: number, hour: number, min = 0) =>
		zonedToUtc(addDays(today, dayOffset), hour * 60 + min, tz);
	const lesson = (
		teacher: string,
		name: string,
		email: string,
		track: string,
		start: Date,
		status: string,
		opts: Partial<{
			mode: string;
			isTrial: boolean;
			studentUserId: string;
			subscriptionId: string;
			packageId: string;
			capacity: number;
			phone: string;
		}> = {}
	) => ({
		referenceCode: ref(),
		teacherId: teacherRows[teacher],
		studentUserId: opts.studentUserId ?? null,
		studentName: name,
		studentEmail: email,
		studentPhone: opts.phone ?? '+20 100 000 0000',
		track,
		mode: opts.mode ?? 'individual',
		isTrial: opts.isTrial ?? false,
		packageId: opts.packageId ?? null,
		subscriptionId: opts.subscriptionId ?? null,
		startsAt: start,
		endsAt: new Date(start.getTime() + 45 * 60_000),
		timezone: tz,
		status,
		capacity: opts.capacity ?? 1,
		meetingLink: status === 'booked' ? 'https://meet.example.com/noor-class' : ''
	});

	const lessonRows = [
		// Demo student: past completed + upcoming
		lesson('mohamed-elkoumi', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(-7, 17), 'completed', {
			studentUserId: studentId,
			subscriptionId: sub.id,
			packageId: pkgRows['ind-8']
		}),
		lesson('mohamed-elkoumi', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(-4, 17), 'completed', {
			studentUserId: studentId,
			subscriptionId: sub.id,
			packageId: pkgRows['ind-8']
		}),
		lesson(
			'mohamed-elkoumi',
			'طالب تجريبي',
			DEMO_STUDENT_EMAIL,
			'tajweed',
			at(-1, 18),
			'completed',
			{ studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }
		),
		lesson('mohamed-elkoumi', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(1, 17), 'booked', {
			studentUserId: studentId,
			subscriptionId: sub.id,
			packageId: pkgRows['ind-8']
		}),
		lesson('mohamed-elkoumi', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(3, 17), 'booked', {
			studentUserId: studentId,
			subscriptionId: sub.id,
			packageId: pkgRows['ind-8']
		}),
		// Today + upcoming for teacher/admin view
		lesson('mohamed-elkoumi', 'سارة محمود', 'sara@example.com', 'hifz', at(0, 12), 'booked', {
			subscriptionId: otherSubs[0],
			packageId: pkgRows['ind-12']
		}),
		lesson('mohamed-elkoumi', 'James Carter', 'james@example.com', 'arabic', at(0, 19), 'booked', {
			subscriptionId: otherSubs[1]
		}),
		lesson('mohamed-elkoumi', 'أم يوسف', 'umm.yusuf@example.com', 'qaida', at(1, 11), 'booked', {
			mode: 'group',
			capacity: 6,
			subscriptionId: otherSubs[2],
			packageId: pkgRows['grp-8']
		}),
		lesson('mohamed-elkoumi', 'ليلى حسن', 'layla@example.com', 'qaida', at(1, 11), 'booked', {
			mode: 'group',
			capacity: 6
		}),
		lesson('mohamed-elkoumi', 'Emma Wilson', 'emma@example.com', 'arabic', at(2, 15), 'booked', {
			isTrial: true
		}),
		lesson('mohamed-elkoumi', 'نور الهدى', 'nour@example.com', 'tajweed', at(-2, 10), 'completed'),
		lesson('mohamed-elkoumi', 'محمود عادل', 'mahmoud@example.com', 'tajweed', at(-3, 9), 'no_show')
	];
	for (const row of lessonRows) await db.insert(s.lessons).values(row);

	const progressRows = [
		{
			studentUserId: studentId,
			surahNumber: 1,
			surahAr: 'الفاتحة',
			surahEn: 'Al-Fatiha',
			ayahsTotal: 7,
			ayahsDone: 7,
			status: 'memorized'
		},
		{
			studentUserId: studentId,
			surahNumber: 112,
			surahAr: 'الإخلاص',
			surahEn: 'Al-Ikhlas',
			ayahsTotal: 4,
			ayahsDone: 4,
			status: 'memorized'
		},
		{
			studentUserId: studentId,
			surahNumber: 113,
			surahAr: 'الفلق',
			surahEn: 'Al-Falaq',
			ayahsTotal: 5,
			ayahsDone: 5,
			status: 'revising'
		},
		{
			studentUserId: studentId,
			surahNumber: 114,
			surahAr: 'الناس',
			surahEn: 'An-Nas',
			ayahsTotal: 6,
			ayahsDone: 6,
			status: 'memorized'
		},
		{
			studentUserId: studentId,
			surahNumber: 67,
			surahAr: 'الملك',
			surahEn: 'Al-Mulk',
			ayahsTotal: 30,
			ayahsDone: 18,
			status: 'in_progress'
		},
		{
			studentUserId: studentId,
			surahNumber: 36,
			surahAr: 'يس',
			surahEn: 'Ya-Sin',
			ayahsTotal: 83,
			ayahsDone: 12,
			status: 'in_progress'
		}
	];
	for (const row of progressRows) await db.insert(s.progress).values(row).onConflictDoNothing();

	const upcoming = await db.select().from(s.lessons).where(eq(s.lessons.status, 'booked')).limit(4);
	if (upcoming.length) {
		for (const l of upcoming)
			await db.insert(s.outbox).values({
				lessonId: l.id,
				channel: 'whatsapp',
				recipient: l.studentPhone,
				body: `تذكير من نور: حصتك القادمة (${l.referenceCode}) تبدأ قريبًا. رابط الحصة: ${l.meetingLink || 'سيصلك قبل الموعد'}`,
				status: 'simulated',
				scheduledFor: new Date(l.startsAt.getTime() - 24 * 3600_000)
			});
	}
}
