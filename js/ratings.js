/* NextGame — оцінки гравців у магазинах для вікна «Детальніше» (catalog.html).
   Дані зібрано вручну зі сторінок магазинів; ключ — Steam App ID із data-steam кнопки.
   Магазини не дозволяють сайту брати ці дані напряму в браузері, тому вони статичні.
   steam:       підсумок Steam, % схвальних і кількість відгуків англійською
   epic:        середня оцінка гравців Epic (з 5; кількість Epic не показує) і адреса сторінки гри
   playstation: середня оцінка (з 5), кількість оцінок і ID товару в PlayStation Store
   null — гри немає в цьому магазині. */

const GAME_RATINGS_DATE = "03.12.2026";

const GAME_RATINGS = {
	// God of War Ragnarök
	2322010: {
		steam: { label: "Дуже схвальні", percent: 89, count: 16791 },
		epic: { score: 4.9, slug: "god-of-war-ragnarok-3ca641" },
		playstation: { score: 4.78, count: 214535, id: "UP9000-PPSA08329_00-GOWRAGNAROK00000" },
	},
	// Need for Speed: Most Wanted
	1262560: {
		steam: { label: "Здебільшого схвальні", percent: 74, count: 9211 },
		epic: { score: 4.5, slug: "need-for-speed-most-wanted-ecf84d" },
		playstation: null,
	},
	// Grand Theft Auto V
	3240220: {
		steam: { label: "Дуже схвальні", percent: 82, count: 86651 },
		epic: { score: 4.7, slug: "grand-theft-auto-v" },
		playstation: { score: 4.46, count: 1044040, id: "UP1004-PPSA03420_00-GTAVCROSSGENBUND" },
	},
	// Resident Evil 4
	2050650: {
		steam: { label: "Надзвичайно схвальні", percent: 96, count: 75018 },
		epic: null,
		playstation: { score: 4.74, count: 165317, id: "UP0102-PPSA07411_00-RE4RMAINGAME0000" },
	},
	// Dying Light: The Beast
	3008130: {
		steam: { label: "Дуже схвальні", percent: 87, count: 27634 },
		epic: { score: 4.7, slug: "dying-light-the-beast-60a36c" },
		playstation: { score: 4.52, count: 28190, id: "UP3050-PPSA24002_00-DLTHEBEASTP5US00" },
	},
	// The Witcher 3: Wild Hunt
	292030: {
		steam: { label: "Надзвичайно схвальні", percent: 96, count: 254015 },
		epic: { score: 4.9, slug: "the-witcher-3-wild-hunt" },
		playstation: { score: 4.83, count: 304927, id: "UP4497-PPSA03972_00-00000000000GOTY7" },
	},
};
