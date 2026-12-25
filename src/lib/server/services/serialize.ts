import type * as s from '../db/schema';

/** Pure row -> DTO serializers (services layer; no DB access). */
export const parseJson = <T>(v: string, fallback: T): T => {
	try {
		return JSON.parse(v) as T;
	} catch {
		return fallback;
	}
};

export function publicTeacher(t: s.Teacher) {
	return {
		id: t.id,
		slug: t.slug,
		nameAr: t.nameAr,
		nameEn: t.nameEn,
		titleAr: t.titleAr,
		titleEn: t.titleEn,
		bioAr: t.bioAr,
		bioEn: t.bioEn,
		tracks: parseJson<string[]>(t.tracks, []),
		languages: parseJson<string[]>(t.languages, []),
		rating: t.rating,
		reviewsCount: t.reviewsCount,
		yearsExp: t.yearsExp,
		studentsCount: t.studentsCount,
		timezone: t.timezone,
		color: t.color,
		availabilityAr: t.availabilityAr,
		availabilityEn: t.availabilityEn
	};
}
export const serializeLesson = (l: s.Lesson, teacher?: s.Teacher) => ({
	id: l.id,
	referenceCode: l.referenceCode,
	track: l.track,
	mode: l.mode,
	isTrial: l.isTrial,
	status: l.status,
	startsAt: l.startsAt.toISOString(),
	endsAt: l.endsAt.toISOString(),
	timezone: l.timezone,
	meetingLink: l.meetingLink,
	version: l.version,
	capacity: l.capacity,
	studentName: l.studentName,
	studentEmail: l.studentEmail,
	studentPhone: l.studentPhone,
	notes: l.notes,
	teacherId: l.teacherId,
	teacherNameAr: teacher?.nameAr ?? '',
	teacherNameEn: teacher?.nameEn ?? '',
	teacherColor: teacher?.color ?? '#0f766e'
});
