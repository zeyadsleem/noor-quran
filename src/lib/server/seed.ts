import { eq } from 'drizzle-orm';
import type { Db } from './db';
import * as s from './db/schema';
import { addDays, localDateStr, zonedToUtc } from '#lib/shared/slots.ts';
import { SITE } from '#lib/config.ts';

export const DEMO_STUDENT_EMAIL = 'demo@noor.app';
export const DEMO_TEACHER_EMAIL = 'teacher@noor.app';
export const DEMO_PASSWORD = 'demo1234';

const TEACHERS = [
	{ slug: 'ahmed-samy', nameAr: 'أحمد سامي', nameEn: 'Ahmed Samy', titleAr: 'معلّم حفظ وتجويد', titleEn: 'Memorization & tajweed teacher', tracks: ['hifz', 'tajweed'], languages: ['ar', 'en'], rating: 4.9, reviewsCount: 132, yearsExp: 9, studentsCount: 240, color: '#0f766e', start: 9, end: 21, bioAr: 'أرافق الطالب في رحلة الحفظ بخطة واضحة ومراجعة أسبوعية، مع تصحيح التلاوة أثناء القراءة حتى يثبت الحفظ ويحسن الأداء.', bioEn: 'I guide students through memorization with a clear plan and weekly revision, correcting recitation as they read until it sticks.', availabilityAr: 'السبت–الخميس · ٩ص–٩م', availabilityEn: 'Sat–Thu · 9am–9pm' },
	{ slug: 'fatima-nour', nameAr: 'فاطمة نور', nameEn: 'Fatima Nour', titleAr: 'معلّمة قاعدة نورانية للأطفال', titleEn: 'Noorani Qaida teacher for kids', tracks: ['qaida', 'hifz'], languages: ['ar', 'en'], rating: 5.0, reviewsCount: 98, yearsExp: 7, studentsCount: 310, color: '#b45309', start: 10, end: 20, bioAr: 'أحبّب الأطفال في القرآن بأسلوب مرح وتدرّج هادئ في الحروف والنطق، مع تقرير قصير لولي الأمر بعد كل حصة.', bioEn: 'I help children love the Quran with a playful, gentle path through letters and pronunciation, plus a short parent update after each class.', availabilityAr: 'السبت–الأربعاء · ١٠ص–٨م', availabilityEn: 'Sat–Wed · 10am–8pm' },
	{ slug: 'yusuf-hassan', nameAr: 'يوسف حسن', nameEn: 'Yusuf Hassan', titleAr: 'معلّم تلاوة وتجويد', titleEn: 'Recitation & tajweed teacher', tracks: ['tajweed', 'hifz'], languages: ['ar'], rating: 4.8, reviewsCount: 76, yearsExp: 12, studentsCount: 180, color: '#155e75', start: 8, end: 18, bioAr: 'تركيزي على إتقان مخارج الحروف وأحكام التجويد بالتطبيق العملي، من مستوى المبتدئ حتى القراءة المتقنة.', bioEn: 'My focus is precise articulation points and applied tajweed rules, from beginner level to polished recitation.', availabilityAr: 'الأحد–الخميس · ٨ص–٦م', availabilityEn: 'Sun–Thu · 8am–6pm' },
	{ slug: 'maryam-ali', nameAr: 'مريم علي', nameEn: 'Maryam Ali', titleAr: 'معلّمة عربي لغير الناطقين', titleEn: 'Arabic for non-natives teacher', tracks: ['arabic', 'qaida'], languages: ['ar', 'en', 'fr'], rating: 4.9, reviewsCount: 154, yearsExp: 8, studentsCount: 420, color: '#7c2d12', start: 9, end: 22, bioAr: 'أدرّس العربية لغير الناطقين بها من الصفر: قراءة وفهم ومحادثة، بأمثلة من الحياة اليومية والقرآن.', bioEn: 'I teach Arabic to non-natives from zero: reading, understanding and conversation, with everyday and Quranic examples.', availabilityAr: 'يوميًا · ٩ص–١٠م', availabilityEn: 'Daily · 9am–10pm' },
	{ slug: 'omar-farouk', nameAr: 'عمر فاروق', nameEn: 'Omar Farouk', titleAr: 'معلّم حفظ للكبار', titleEn: 'Memorization teacher for adults', tracks: ['hifz'], languages: ['ar', 'en'], rating: 4.7, reviewsCount: 61, yearsExp: 6, studentsCount: 140, color: '#365314', start: 16, end: 22, bioAr: 'برامج حفظ مرنة للكبار المشغولين: ورد صغير ثابت ومتابعة ذكية تناسب جدول عملك دون ضغط.', bioEn: 'Flexible memorization for busy adults: a small steady portion and smart follow-up that fits your work schedule.', availabilityAr: 'السبت–الخميس · ٤–١٠م', availabilityEn: 'Sat–Thu · 4–10pm' },
	{ slug: 'khadija-omar', nameAr: 'خديجة عمر', nameEn: 'Khadija Omar', titleAr: 'معلّمة تجويد وقاعدة نورانية', titleEn: 'Tajweed & Noorani Qaida teacher', tracks: ['tajweed', 'qaida', 'arabic'], languages: ['ar', 'en'], rating: 4.9, reviewsCount: 88, yearsExp: 10, studentsCount: 260, color: '#831843', start: 9, end: 19, bioAr: 'صبر وتدرّج مع المبتدئين والأخوات، وتصحيح دقيق للتلاوة مع خطة مراجعة تناسب كل طالبة.', bioEn: 'Patient, gradual teaching for beginners and sisters, with careful recitation correction and a revision plan per student.', availabilityAr: 'السبت–الأربعاء · ٩ص–٧م', availabilityEn: 'Sat–Wed · 9am–7pm' },
	{ slug: 'bilal-karim', nameAr: 'بلال كريم', nameEn: 'Bilal Karim', titleAr: 'معلّم عربي وحفظ', titleEn: 'Arabic & memorization teacher', tracks: ['arabic', 'hifz'], languages: ['ar', 'en', 'ur'], rating: 4.8, reviewsCount: 70, yearsExp: 5, studentsCount: 165, color: '#1e3a5f', start: 10, end: 21, bioAr: 'أربط تعلّم العربية بفهم آيات الحفظ، فيتقدم الطالب في اللغة والقرآن معًا بخطوات ثابتة.', bioEn: 'I connect Arabic learning with understanding the verses being memorized, so language and Quran progress together.', availabilityAr: 'الأحد–الجمعة · ١٠ص–٩م', availabilityEn: 'Sun–Fri · 10am–9pm' }
];

const PACKAGES = [
	{ slug: 'ind-4', nameAr: 'الأساسية', nameEn: 'Starter', mode: 'individual', sessions: 4, priceUsd: 48, priceEgp: 2400, popular: false },
	{ slug: 'ind-8', nameAr: 'المنتظمة', nameEn: 'Regular', mode: 'individual', sessions: 8, priceUsd: 88, priceEgp: 4400, popular: true },
	{ slug: 'ind-12', nameAr: 'المكثفة', nameEn: 'Intensive', mode: 'individual', sessions: 12, priceUsd: 120, priceEgp: 6000, popular: false },
	{ slug: 'ind-20', nameAr: 'رحلة الحفظ', nameEn: 'Hifz Journey', mode: 'individual', sessions: 20, priceUsd: 180, priceEgp: 9000, popular: false },
	{ slug: 'grp-4', nameAr: 'جماعية أساسية', nameEn: 'Group Starter', mode: 'group', sessions: 4, priceUsd: 24, priceEgp: 1200, popular: false },
	{ slug: 'grp-8', nameAr: 'جماعية منتظمة', nameEn: 'Group Regular', mode: 'group', sessions: 8, priceUsd: 44, priceEgp: 2200, popular: true },
	{ slug: 'grp-12', nameAr: 'جماعية مكثفة', nameEn: 'Group Intensive', mode: 'group', sessions: 12, priceUsd: 60, priceEgp: 3000, popular: false },
	{ slug: 'grp-20', nameAr: 'جماعية رحلة الحفظ', nameEn: 'Group Hifz Journey', mode: 'group', sessions: 20, priceUsd: 90, priceEgp: 4500, popular: false }
];

let refCounter = 1000;
const ref = () => `NUR-${(refCounter++).toString(36).toUpperCase().padStart(4, '0')}`;

/** Idempotent demo seed. studentId/teacherUserId are Better Auth user ids. */
export async function seedDemo(db: Db, studentId: string, teacherUserId: string) {
	// Resumable: a previous run may have died mid-seed (e.g. D1 limits).
	const existingTeachers = await db.select().from(s.teachers);
	const existingLessons = await db.select({ id: s.lessons.id }).from(s.lessons).limit(1);
	if (existingTeachers.length && existingLessons.length) return;

	// Profiles
	await db.insert(s.profiles).values([
		{ userId: studentId, role: 'student', phone: '+20 100 111 2233', track: 'hifz' },
		{ userId: teacherUserId, role: 'admin', phone: '+20 100 444 5566', track: 'hifz' }
	]).onConflictDoNothing();

	const teacherRows: Record<string, string> = {};
	for (const [i, t] of TEACHERS.entries()) {
		const found = existingTeachers.find((x) => x.slug === t.slug);
		if (found) { teacherRows[t.slug] = found.id; continue; }
		const [row] = await db.insert(s.teachers).values({
			userId: i === 0 ? teacherUserId : null,
			slug: t.slug, nameAr: t.nameAr, nameEn: t.nameEn, titleAr: t.titleAr, titleEn: t.titleEn,
			bioAr: t.bioAr, bioEn: t.bioEn, tracks: JSON.stringify(t.tracks),
			languages: JSON.stringify(t.languages), rating: t.rating, reviewsCount: t.reviewsCount,
			yearsExp: t.yearsExp, studentsCount: t.studentsCount, color: t.color,
			availabilityAr: t.availabilityAr, availabilityEn: t.availabilityEn
		}).returning();
		teacherRows[t.slug] = row.id;
		// Availability: every day except Friday (5), teacher-specific hours.
		await db.insert(s.availability).values(
			[0, 1, 2, 3, 4, 5, 6].map((day) => ({
				teacherId: row.id, dayOfWeek: day,
				startMin: t.start * 60, endMin: t.end * 60, isOpen: day !== 5
			}))
		);
	}

	const pkgRows: Record<string, string> = {};
	const existingPkgs = await db.select().from(s.packages);
	for (const [i, p] of PACKAGES.entries()) {
		const found = existingPkgs.find((x) => x.slug === p.slug);
		if (found) { pkgRows[p.slug] = found.id; continue; }
		const [row] = await db.insert(s.packages).values({ ...p, durationMin: 45, sort: i }).returning();
		pkgRows[p.slug] = row.id;
	}

	// Demo student subscription: 8-session individual, 3 used.
	const existingSubs = await db.select().from(s.subscriptions);
	const foundSub = existingSubs.find((x) => x.studentEmail === DEMO_STUDENT_EMAIL);
	const [sub] = foundSub ? [foundSub] : await db.insert(s.subscriptions).values({
		studentUserId: studentId, studentName: 'طالب تجريبي', studentEmail: DEMO_STUDENT_EMAIL,
		packageId: pkgRows['ind-8'], totalSessions: 8, usedSessions: 3
	}).returning();
	// A few other students/subscriptions for the admin view.
	const others = [
		{ name: 'سارة محمود', email: 'sara@example.com', pkg: 'ind-12', total: 12, used: 5 },
		{ name: 'James Carter', email: 'james@example.com', pkg: 'arabic' in pkgRows ? 'ind-8' : 'ind-8', total: 8, used: 2 },
		{ name: 'أم يوسف', email: 'umm.yusuf@example.com', pkg: 'grp-8', total: 8, used: 4 },
		{ name: 'ليلى حسن', email: 'layla@example.com', pkg: 'ind-4', total: 4, used: 4 }
	];
	const otherSubs: string[] = [];
	for (const o of others) {
		const found = existingSubs.find((x) => x.studentEmail === o.email);
		if (found) { otherSubs.push(found.id); continue; }
		const [r] = await db.insert(s.subscriptions).values({
			studentName: o.name, studentEmail: o.email, packageId: pkgRows[o.pkg],
			totalSessions: o.total, usedSessions: o.used,
			status: o.used >= o.total ? 'exhausted' : 'active'
		}).returning();
		otherSubs.push(r.id);
	}

	const tz = SITE.timezone;
	const today = localDateStr(new Date(), tz);
	const at = (dayOffset: number, hour: number, min = 0) =>
		zonedToUtc(addDays(today, dayOffset), hour * 60 + min, tz);
	const lesson = (
		teacher: string, name: string, email: string, track: string,
		start: Date, status: string, opts: Partial<{ mode: string; isTrial: boolean; studentUserId: string; subscriptionId: string; packageId: string; capacity: number; phone: string }> = {}
	) => ({
		referenceCode: ref(), teacherId: teacherRows[teacher],
		studentUserId: opts.studentUserId ?? null, studentName: name, studentEmail: email,
		studentPhone: opts.phone ?? '+20 100 000 0000', track, mode: opts.mode ?? 'individual',
		isTrial: opts.isTrial ?? false, packageId: opts.packageId ?? null,
		subscriptionId: opts.subscriptionId ?? null,
		startsAt: start, endsAt: new Date(start.getTime() + 45 * 60_000),
		timezone: tz, status, capacity: opts.capacity ?? 1,
		meetingLink: status === 'booked' ? 'https://meet.example.com/noor-class' : ''
	});

	const lessonRows = [
		// Demo student: past completed + upcoming
		lesson('ahmed-samy', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(-7, 17), 'completed', { studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }),
		lesson('ahmed-samy', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(-4, 17), 'completed', { studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }),
		lesson('ahmed-samy', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'tajweed', at(-1, 18), 'completed', { studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }),
		lesson('ahmed-samy', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(1, 17), 'booked', { studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }),
		lesson('ahmed-samy', 'طالب تجريبي', DEMO_STUDENT_EMAIL, 'hifz', at(3, 17), 'booked', { studentUserId: studentId, subscriptionId: sub.id, packageId: pkgRows['ind-8'] }),
		// Today + upcoming for teacher/admin view
		lesson('ahmed-samy', 'سارة محمود', 'sara@example.com', 'hifz', at(0, 12), 'booked', { subscriptionId: otherSubs[0], packageId: pkgRows['ind-12'] }),
		lesson('ahmed-samy', 'James Carter', 'james@example.com', 'arabic', at(0, 19), 'booked', { subscriptionId: otherSubs[1] }),
		lesson('fatima-nour', 'أم يوسف', 'umm.yusuf@example.com', 'qaida', at(1, 11), 'booked', { mode: 'group', capacity: 6, subscriptionId: otherSubs[2], packageId: pkgRows['grp-8'] }),
		lesson('fatima-nour', 'ليلى حسن', 'layla@example.com', 'qaida', at(1, 11), 'booked', { mode: 'group', capacity: 6 }),
		lesson('maryam-ali', 'Emma Wilson', 'emma@example.com', 'arabic', at(2, 15), 'booked', { isTrial: true }),
		lesson('khadija-omar', 'نور الهدى', 'nour@example.com', 'tajweed', at(-2, 10), 'completed'),
		lesson('yusuf-hassan', 'محمود عادل', 'mahmoud@example.com', 'tajweed', at(-3, 9), 'no_show')
	];
	for (const row of lessonRows) await db.insert(s.lessons).values(row);

	const progressRows = [
		{ studentUserId: studentId, surahNumber: 1, surahAr: 'الفاتحة', surahEn: 'Al-Fatiha', ayahsTotal: 7, ayahsDone: 7, status: 'memorized' },
		{ studentUserId: studentId, surahNumber: 112, surahAr: 'الإخلاص', surahEn: 'Al-Ikhlas', ayahsTotal: 4, ayahsDone: 4, status: 'memorized' },
		{ studentUserId: studentId, surahNumber: 113, surahAr: 'الفلق', surahEn: 'Al-Falaq', ayahsTotal: 5, ayahsDone: 5, status: 'revising' },
		{ studentUserId: studentId, surahNumber: 114, surahAr: 'الناس', surahEn: 'An-Nas', ayahsTotal: 6, ayahsDone: 6, status: 'memorized' },
		{ studentUserId: studentId, surahNumber: 67, surahAr: 'الملك', surahEn: 'Al-Mulk', ayahsTotal: 30, ayahsDone: 18, status: 'in_progress' },
		{ studentUserId: studentId, surahNumber: 36, surahAr: 'يس', surahEn: 'Ya-Sin', ayahsTotal: 83, ayahsDone: 12, status: 'in_progress' }
	];
	for (const row of progressRows) await db.insert(s.progress).values(row).onConflictDoNothing();

	const upcoming = await db.select().from(s.lessons).where(eq(s.lessons.status, 'booked')).limit(4);
	if (upcoming.length) {
		for (const l of upcoming) await db.insert(s.outbox).values({
			lessonId: l.id, channel: 'whatsapp', recipient: l.studentPhone,
			body: `تذكير من نور: حصتك القادمة (${l.referenceCode}) تبدأ قريبًا. رابط الحصة: ${l.meetingLink || 'سيصلك قبل الموعد'}`,
			status: 'simulated',
			scheduledFor: new Date(l.startsAt.getTime() - 24 * 3600_000)
		});
	}
}
