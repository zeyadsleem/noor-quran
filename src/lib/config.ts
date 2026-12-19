/**
 * Single editable place for public contact details + brand constants.
 * Change these placeholders before going live — the contact page, footer
 * and WhatsApp buttons all read from here.
 */
export const SITE = {
	nameAr: 'نور',
	nameEn: 'Noor',
	taglineAr: 'تعلّم القرآن الكريم أونلاين مع الشيخ محمد الكومي',
	taglineEn: 'Learn the Quran online with Sheikh Mohamed El-Koumi',
	whatsapp: '+20 100 000 0000', // placeholder — edit me
	whatsappLink: 'https://wa.me/201000000000', // placeholder — edit me
	email: 'hello@noor-quran.example', // placeholder — edit me
	phone: '+20 100 000 0000', // placeholder — edit me
	hoursAr: 'يوميًا من ٨ صباحًا حتى ١٠ مساءً (بتوقيت القاهرة)',
	hoursEn: 'Daily 8am–10pm (Cairo time)',
	timezone: 'Africa/Cairo',
	groupCapacity: 6,
	lessonDurationMin: 45,
	trialDurationMin: 30
} as const;

export const TRACKS = [
	{
		id: 'hifz',
		ar: 'حفظ',
		en: 'Memorization',
		descAr: 'خطة حفظ ومراجعة متدرجة حسب مستواك، مع متابعة دقيقة لما أتممته.',
		descEn: 'A paced memorization and revision plan matched to your level, with close follow-up.'
	},
	{
		id: 'tajweed',
		ar: 'تلاوة وتجويد',
		en: 'Recitation & Tajweed',
		descAr: 'تصحيح التلاوة وأحكام التجويد عمليًا أثناء القراءة، خطوة بخطوة.',
		descEn: 'Practical correction of recitation and tajweed rules as you read, step by step.'
	},
	{
		id: 'qaida',
		ar: 'قاعدة نورانية',
		en: 'Noorani Qaida',
		descAr: 'تأسيس الأطفال والمبتدئين في الحروف والنطق الصحيح بأسلوب ممتع.',
		descEn: 'Foundations for kids and beginners: letters and correct pronunciation, taught gently.'
	},
	{
		id: 'arabic',
		ar: 'عربي لغير الناطقين',
		en: 'Arabic for non-natives',
		descAr: 'عربية فصيحة للقراءة والفهم والمحادثة، من الصفر حتى الإتقان.',
		descEn: 'Modern Standard Arabic for reading, understanding and conversation, from zero up.'
	}
] as const;

export type TrackId = (typeof TRACKS)[number]['id'];
export const trackLabel = (id: string, locale: 'ar' | 'en') =>
	TRACKS.find((t) => t.id === id)?.[locale] ?? id;
