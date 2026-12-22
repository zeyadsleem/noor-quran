/**
 * Domain catalog (pure, imports nothing): single source of truth for the
 * site constants, the one teacher, tracks, EGP package prices and FAQs.
 * Seed, API services, pages and WebMCP all read from here — change a price
 * or the teacher once, here. Contact details are still placeholders.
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

/** The one teacher at Noor — booking is fixed to him. */
export const TEACHER = {
	slug: 'mohamed-elkoumi',
	nameAr: 'الشيخ محمد الكومي',
	nameEn: 'Sheikh Mohamed El-Koumi',
	titleAr: 'خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر',
	titleEn: 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University',
	bioAr:
		'أتابع كل طالب بنفسي: خطة ورد يومية واضحة، تسميع وتصحيح تلاوة أثناء القراءة، ومراجعة أسبوعية حتى يثبت الحفظ ويحسن الأداء.',
	bioEn:
		'I follow every student personally: a clear daily wird plan, recitation correction as you read, and weekly revision until memorization sticks.',
	availabilityAr: 'السبت–الخميس · ٩ص–٩م',
	availabilityEn: 'Sat–Thu · 9am–9pm',
	languages: ['ar', 'en'],
	profilePath: '/teachers'
} as const;

/**
 * Public monthly packages, prices in Egyptian pounds (EGP) only.
 * The seed upserts exactly these into the DB on every boot, so visitors,
 * agents and the database always read the same numbers.
 */
export const PACKAGES = [
	{
		slug: 'ind-4',
		nameAr: 'الأساسية',
		nameEn: 'Starter',
		mode: 'individual',
		sessions: 4,
		priceEgp: 300,
		popular: false
	},
	{
		slug: 'ind-8',
		nameAr: 'المنتظمة',
		nameEn: 'Regular',
		mode: 'individual',
		sessions: 8,
		priceEgp: 550,
		popular: true
	},
	{
		slug: 'ind-12',
		nameAr: 'المكثفة',
		nameEn: 'Intensive',
		mode: 'individual',
		sessions: 12,
		priceEgp: 750,
		popular: false
	},
	{
		slug: 'ind-20',
		nameAr: 'رحلة الحفظ',
		nameEn: 'Hifz Journey',
		mode: 'individual',
		sessions: 20,
		priceEgp: 1100,
		popular: false
	},
	{
		slug: 'grp-4',
		nameAr: 'جماعية أساسية',
		nameEn: 'Group Starter',
		mode: 'group',
		sessions: 4,
		priceEgp: 150,
		popular: false
	},
	{
		slug: 'grp-8',
		nameAr: 'جماعية منتظمة',
		nameEn: 'Group Regular',
		mode: 'group',
		sessions: 8,
		priceEgp: 275,
		popular: true
	},
	{
		slug: 'grp-12',
		nameAr: 'جماعية مكثفة',
		nameEn: 'Group Intensive',
		mode: 'group',
		sessions: 12,
		priceEgp: 375,
		popular: false
	},
	{
		slug: 'grp-20',
		nameAr: 'جماعية رحلة الحفظ',
		nameEn: 'Group Hifz Journey',
		mode: 'group',
		sessions: 20,
		priceEgp: 550,
		popular: false
	}
] as const;

export type PackageMode = (typeof PACKAGES)[number]['mode'];

/** FAQ shown on /pricing; [Arabic, English] pairs. */
export const FAQS: readonly { q: readonly [string, string]; a: readonly [string, string] }[] = [
	{
		q: ['هل الحصة التجريبية مجانية فعلًا؟', 'Is the trial class really free?'],
		a: [
			'نعم، حصة مباشرة ٣٠ دقيقة دون أي التزام: نسمع تلاوتك، نحدد مستواك ومسارك المناسب، ونرسم خطة وردك قبل أن تختار أي باقة.',
			'Yes — a live 30-minute class with no commitment: we hear your recitation, place your level and track, and sketch your wird plan before you choose any package.'
		]
	},
	{
		q: [
			'ما الفرق بين الباقة الفردية والجماعية؟',
			'What is the difference between 1-on-1 and group?'
		],
		a: [
			'الفردية حصة خاصة بك وحدك مع المعلّم بخطة شخصية كاملة. الجماعية حلقة صغيرة حتى ٦ طلاب في مستوى متقارب، تأخذ فيها دورك في التسميع وتستمع لزملائك، وبنحو نصف السعر.',
			'1-on-1 is a private class with a fully personal plan. Group is a small halaqa of up to 6 students at a similar level where you take your recitation turn and listen to peers, at about half the price.'
		]
	},
	{
		q: ['كيف أدفع وأفعّل باقتي؟', 'How do I pay and activate my package?'],
		a: [
			'تواصل معنا عبر واتساب بعد اختيار الباقة، وسنرشدك لطريقة الدفع المناسبة لبلدك ونفعّل رصيد حصصك فور التأكيد. الأسعار بالجنيه المصري.',
			'Message us on WhatsApp after choosing a package; we will guide you to the payment method for your country and activate your session balance on confirmation. Prices are in Egyptian pounds (EGP).'
		]
	}
];
