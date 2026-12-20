import type { Locale } from '#lib/shared/format.ts';

const dict = {
	ar: {
		brand: 'نور',
		brandSub: 'Noor Quran',
		nav_tracks: 'المسارات',
		nav_plan: 'خطة الحفظ',
		nav_library: 'المكتبة والمسارات',
		nav_halaqat: 'الحلقات المباشرة',
		nav_about: 'عن الشيخ محمد',
		nav_teachers: 'الشيخ محمد الكومي',
		nav_pricing: 'الباقات',
		nav_faq: 'الأسئلة الشائعة',
		nav_contact: 'تواصل معنا',
		nav_login: 'تسجيل الدخول',
		nav_trial: 'حصة تجريبية مجانية',
		nav_dashboard: 'لوحتي',
		nav_teacher: 'لوحة المعلّم',
		nav_logout: 'تسجيل الخروج',
		book_now: 'احجز الآن',
		free: 'مجاني',
		loading: 'جارٍ التحميل…',
		save: 'حفظ',
		cancel: 'إلغاء',
		status_booked: 'مؤكدة',
		status_completed: 'مكتملة',
		status_cancelled: 'ملغاة',
		status_no_show: 'لم يحضر',
		individual: 'فردي',
		group: 'جماعي',
		trial: 'تجريبية',
		join: 'رابط الحصة',
		sessions: 'حصة',
		remaining: 'المتبقي'
	},
	en: {
		brand: 'Noor',
		brandSub: 'نور للقرآن',
		nav_tracks: 'Tracks',
		nav_plan: 'Memorization plan',
		nav_library: 'Library & tracks',
		nav_halaqat: 'Live halaqat',
		nav_about: 'About the Sheikh',
		nav_teachers: 'Sheikh Mohamed',
		nav_pricing: 'Packages',
		nav_faq: 'FAQ',
		nav_contact: 'Contact',
		nav_login: 'Sign in',
		nav_trial: 'Free trial class',
		nav_dashboard: 'My dashboard',
		nav_teacher: 'Teacher panel',
		nav_logout: 'Sign out',
		book_now: 'Book now',
		free: 'Free',
		loading: 'Loading…',
		save: 'Save',
		cancel: 'Cancel',
		status_booked: 'Booked',
		status_completed: 'Completed',
		status_cancelled: 'Cancelled',
		status_no_show: 'No-show',
		individual: '1-on-1',
		group: 'Group',
		trial: 'Trial',
		join: 'Join class',
		sessions: 'sessions',
		remaining: 'remaining'
	}
} as const;
export type DictKey = keyof (typeof dict)['ar'];

class I18n {
	locale = $state<Locale>('ar');
	get dir() {
		return this.locale === 'ar' ? 'rtl' : 'ltr';
	}
	get ar() {
		return this.locale === 'ar';
	}
	t = (key: DictKey): string => dict[this.locale][key];
	/** Pick Arabic or English copy inline. */
	pick = (ar: string, en: string): string => (this.locale === 'ar' ? ar : en);
	set(locale: Locale) {
		this.locale = locale;
		if (typeof document !== 'undefined') {
			document.documentElement.lang = locale;
			document.documentElement.dir = this.dir;
			localStorage.setItem('noor-locale', locale);
			// Cookie mirror: the server renders lang/dir + copy in this locale,
			// so a returning visitor never sees an AR->EN flip after hydration.
			document.cookie = `noor-locale=${locale}; path=/; max-age=31536000; samesite=lax`;
		}
	}
	toggle() {
		this.set(this.locale === 'ar' ? 'en' : 'ar');
	}
	init() {
		if (typeof localStorage !== 'undefined') {
			const saved = localStorage.getItem('noor-locale');
			if (saved === 'ar' || saved === 'en') this.set(saved);
		}
	}
}
export const i18n = new I18n();
