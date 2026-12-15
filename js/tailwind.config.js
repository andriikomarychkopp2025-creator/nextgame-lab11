/* Дизайн-токени NextGame для Tailwind CSS (Play CDN).
   Імена кольорів стають класами: bg-surface, text-muted, border-line, bg-primary тощо.
   Самі значення лежать у CSS-змінних (css/style.css): у темній темі одні, у світлій — інші,
   тож перемикач теми міняє кольори всього сайту без зміни класів.
   <alpha-value> дозволяє прозорість: bg-chrome/80, shadow-primary/30. */
const themeColor = (name) => `rgb(var(--ng-${name}) / <alpha-value>)`;

const nextGameConfig = {
	theme: {
		extend: {
			colors: {
				page: themeColor("page"),         // фон сторінки
				chrome: themeColor("chrome"),     // шапка і підвал
				surface: themeColor("surface"),   // картки й панелі
				raised: themeColor("raised"),     // підняті елементи, теги, поля
				line: {
					DEFAULT: themeColor("line"),  // рамки
					soft: themeColor("line-soft"), // світлі рамки іконок
				},
				track: themeColor("track"),       // неактивні поділки шкал (квіз)
				ink: themeColor("ink"),           // основний текст
				subtle: themeColor("subtle"),     // виділений текст у підказках квізу
				muted: themeColor("muted"),       // другорядний текст
				primary: {
					DEFAULT: themeColor("primary"),      // головні кнопки
					dark: themeColor("primary-dark"),    // стан active
				},
				brand: {
					DEFAULT: themeColor("brand"),        // логотип, обраний варіант
					soft: themeColor("brand-soft"),      // акцентний текст і посилання
				},
				accent: {
					DEFAULT: themeColor("accent"),       // бірюзовий акцент
					bright: themeColor("accent-bright"), // рамка фокусу, позитивні значення
				},
				danger: themeColor("danger"),
				warning: themeColor("warning"),
			},
			fontFamily: {
				sans: ["Inter", "system-ui", "sans-serif"],
			},
		},
	},
};

// У браузері налаштування читає Play CDN (глобальний об'єкт tailwind),
// а розширення Tailwind CSS IntelliSense у VS Code — через module.exports.
if (typeof tailwind !== "undefined") tailwind.config = nextGameConfig;
if (typeof module !== "undefined") module.exports = nextGameConfig;
