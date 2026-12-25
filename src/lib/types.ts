export interface TeacherDTO {
	id: string;
	slug: string;
	nameAr: string;
	nameEn: string;
	titleAr: string;
	titleEn: string;
	bioAr: string;
	bioEn: string;
	tracks: string[];
	languages: string[];
	rating: number;
	reviewsCount: number;
	yearsExp: number;
	studentsCount: number;
	timezone: string;
	color: string;
	availabilityAr: string;
	availabilityEn: string;
}
export interface PackageDTO {
	id: string;
	slug: string;
	nameAr: string;
	nameEn: string;
	mode: string;
	sessions: number;
	durationMin: number;
	priceEgp: number;
	popular: boolean;
}
export interface LessonDTO {
	id: string;
	referenceCode: string;
	track: string;
	mode: string;
	isTrial: boolean;
	status: string;
	startsAt: string;
	endsAt: string;
	timezone: string;
	meetingLink: string;
	version: number;
	capacity: number;
	studentName: string;
	studentEmail: string;
	studentPhone: string;
	notes: string;
	teacherId: string;
	teacherNameAr: string;
	teacherNameEn: string;
	teacherColor: string;
}
export const LANG_LABEL: Record<string, { ar: string; en: string }> = {
	ar: { ar: 'العربية', en: 'Arabic' },
	en: { ar: 'الإنجليزية', en: 'English' },
	fr: { ar: 'الفرنسية', en: 'French' },
	ur: { ar: 'الأردية', en: 'Urdu' }
};
