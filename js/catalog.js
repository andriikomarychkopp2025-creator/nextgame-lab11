/* NextGame — каталог: пошук за назвою, фільтри й сортування (catalog.html).
   Логіка фільтрів: усередині однієї групи — «АБО» (PC або Xbox),
   між групами — «І» (PC і RPG). Фільтри застосовуються одразу при зміні. */

// ===== Дані ігор =====
// Ключ — Steam App ID (data-game на картці). Платформи, режими й тривалість — як на картках;
// мова — за списком мов у Steam; передплати — станом на грудень 2026 (каталоги Game Pass
// і PS Plus часто змінюються). Підсумок відгуків Steam береться з js/ratings.js.
const CATALOG_GAMES = {
	2322010: {
		title: "God of War Ragnarök",
		aliases: "god of war ragnarok gow бог війни",
		platform: ["pc", "playstation"],
		genre: ["action", "adventure"],
		mode: ["solo"],
		hours: 26,
		crossplay: false,
		sub: ["psplus"],
		price: 1699,
		lang: [],
	},
	1262560: {
		title: "Need for Speed: Most Wanted",
		aliases: "need for speed most wanted nfs mw",
		platform: ["pc", "playstation", "xbox"],
		genre: ["racing"],
		mode: ["solo", "online"],
		hours: 20,
		crossplay: false,
		sub: ["eaplay"],
		price: 699,
		lang: [],
	},
	3240220: {
		title: "Grand Theft Auto V",
		aliases: "grand theft auto v gta 5 gta v гта",
		platform: ["pc", "playstation", "xbox"],
		genre: ["action", "adventure"],
		mode: ["solo", "online"],
		hours: 31,
		crossplay: false,
		sub: [],
		price: 1349,
		lang: [],
	},
	2050650: {
		title: "Resident Evil 4",
		aliases: "resident evil 4 re4 re 4 резидент",
		platform: ["pc", "playstation", "xbox"],
		genre: ["action", "horror"],
		mode: ["solo"],
		hours: 16,
		crossplay: false,
		sub: [],
		price: 1200,
		lang: [],
	},
	3008130: {
		title: "Dying Light: The Beast",
		aliases: "dying light the beast dl даїнг лайт",
		platform: ["pc", "playstation", "xbox"],
		genre: ["action", "horror"],
		mode: ["solo", "coop"],
		hours: 19,
		crossplay: false,
		sub: [],
		price: 1599,
		lang: [],
	},
	292030: {
		title: "The Witcher 3: Wild Hunt",
		aliases: "the witcher 3 wild hunt відьмак дикий гін ведьмак witcher",
		platform: ["pc", "playstation", "xbox", "switch"],
		genre: ["rpg", "adventure"],
		mode: ["solo"],
		hours: 52,
		crossplay: false,
		sub: ["gamepass", "psplus"],
		price: 1349,
		lang: ["ua-subs"],
	},
};

// Підсумок Steam → значення фільтра «Відгуки в Steam»
const STEAM_LEVEL = {
	"Надзвичайно схвальні": "op",
	"Дуже схвальні": "vp",
	"Здебільшого схвальні": "positive",
	"Схвальні": "positive",
};

// Тривалість у годинах → значення фільтра «Час проходження»
const lengthGroup = (hours) => {
	if (hours < 5) return "short";
	if (hours < 15) return "medium";
	if (hours <= 40) return "long";
	return "epic";
};

// Пошук без урахування регістру й діакритики: «ragnarok» знайде «Ragnarök»
const normalize = (text) =>
	text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

document.addEventListener("DOMContentLoaded", () => {
	const grid = document.getElementById("catalog-grid");
	const filters = document.getElementById("catalog-filters");
	const searchForm = document.getElementById("catalog-search");
	if (!grid || !filters || !searchForm) return;

	const searchInput = searchForm.querySelector('input[name="q"]');
	const countHeading = document.getElementById("catalog-count");
	const statusText = document.getElementById("catalog-status");
	const chips = document.getElementById("catalog-chips");
	const emptyBox = document.getElementById("catalog-empty");
	const shownText = document.getElementById("catalog-shown");
	const results = document.getElementById("catalog-results");
	const sortMenu = document.getElementById("sort-menu");

	const cards = [...grid.querySelectorAll("article[data-game]")];
	const originalOrder = [...cards];
	let sortMode = "relevance";

	// Назви сортувань у меню → ключ
	const SORTS = {
		"За релевантністю": "relevance",
		"Спочатку дешевші": "price-asc",
		"Спочатку дорожчі": "price-desc",
		"Найкоротші": "hours-asc",
		"Найдовші": "hours-desc",
	};

	const gameOf = (card) => CATALOG_GAMES[card.dataset.game];
	const steamLevel = (card) => {
		const label = typeof GAME_RATINGS !== "undefined" ? GAME_RATINGS[card.dataset.game]?.steam?.label : null;
		return STEAM_LEVEL[label] || null;
	};

	// Зчитуємо стан форми: { platform: ["pc"], genre: [...], ... }
	const readFilters = () => {
		const data = new FormData(filters);
		const state = {};
		for (const [name, value] of data.entries()) {
			if (name === "priceMin" || name === "priceMax") continue;
			(state[name] ||= []).push(value);
		}
		const toNumber = (v) => {
			const digits = String(v || "").replace(/\D/g, "");
			return digits ? Number(digits) : null;
		};
		state.priceMin = toNumber(data.get("priceMin"));
		state.priceMax = toNumber(data.get("priceMax"));
		state.query = normalize(searchInput.value);
		return state;
	};

	// Чи підходить гра під усі вибрані фільтри
	const matches = (card, state) => {
		const game = gameOf(card);
		if (!game) return true;
		const anyOf = (selected, values) => !selected || selected.some((v) => values.includes(v));

		if (state.query) {
			const haystack = normalize(`${game.title} ${game.aliases}`);
			if (!state.query.split(" ").every((word) => haystack.includes(word))) return false;
		}
		if (!anyOf(state.platform, game.platform)) return false;
		if (!anyOf(state.genre, game.genre)) return false;
		if (!anyOf(state.mode, game.mode)) return false;
		if (!anyOf(state.length, [lengthGroup(game.hours)])) return false;
		if (state.crossplay && !game.crossplay) return false;
		if (!anyOf(state.sub, game.sub)) return false;
		if (state.free && game.price !== 0) return false;
		if (state.priceMin !== null && game.price < state.priceMin) return false;
		if (state.priceMax !== null && game.price > state.priceMax) return false;
		// Мова: якщо вибрано кілька пунктів — потрібні всі (і субтитри, і озвучка)
		if (state.lang && !state.lang.every((v) => game.lang.includes(v))) return false;
		if (state.steam && !state.steam.includes("any") && !state.steam.includes(steamLevel(card))) return false;
		return true;
	};

	const sortCards = () => {
		const by = {
			"price-asc": (a, b) => gameOf(a).price - gameOf(b).price,
			"price-desc": (a, b) => gameOf(b).price - gameOf(a).price,
			"hours-asc": (a, b) => gameOf(a).hours - gameOf(b).hours,
			"hours-desc": (a, b) => gameOf(b).hours - gameOf(a).hours,
		}[sortMode];
		const ordered = [...originalOrder];
		return by ? ordered.sort(by) : ordered; // sort стабільний: при рівних цінах лишається початковий порядок
	};

	// Підпис активного фільтра для «чипа» — текст його мітки у формі
	const labelFor = (input) => input.closest("label")?.textContent.trim() || input.value;

	const plural = (n, [one, few, many]) => {
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return one;
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
		return many;
	};

	const chipClass =
		"inline-flex min-h-8 items-center gap-1.5 border border-brand bg-raised px-2.5 py-1.5 text-[13px] leading-4 text-brand-soft transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright";

	// Підпис поточного набору чипів: якщо він не змінився, не перемальовуємо їх.
	// Інакше подія change (наприклад, з поля ціни при втраті фокусу) замінила б чип
	// просто під курсором, і клік по ньому «губився» б.
	let chipsKey = null;

	const renderChips = (state) => {
		const items = [];
		if (state.query) items.push({ text: `«${searchInput.value.trim()}»`, clear: () => (searchInput.value = "") });
		filters.querySelectorAll("input[type=checkbox]:checked").forEach((input) => {
			items.push({ text: labelFor(input), clear: () => (input.checked = false) });
		});
		const priceMin = filters.elements.priceMin;
		const priceMax = filters.elements.priceMax;
		if (state.priceMin !== null || state.priceMax !== null) {
			const from = state.priceMin !== null ? `від ${state.priceMin}` : "";
			const to = state.priceMax !== null ? `до ${state.priceMax}` : "";
			items.push({ text: `Ціна ${[from, to].filter(Boolean).join(" ")} ₴`, clear: () => { priceMin.value = ""; priceMax.value = ""; } });
		}

		const key = items.map((item) => item.text).join("|");
		if (key === chipsKey) return;
		chipsKey = key;

		chips.replaceChildren();
		if (!items.length) {
			chips.innerHTML = '<span class="py-1.5 px-2.5 bg-raised border border-brand text-[13px] leading-4 text-brand-soft">Усі ігри</span> <span class="text-[13px] leading-4 text-muted">Фільтри не вибрано</span>';
			return;
		}
		items.forEach((item) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = chipClass;
			button.innerHTML = `<span></span><span aria-hidden="true">✕</span>`;
			button.firstChild.textContent = item.text;
			button.setAttribute("aria-label", `Прибрати фільтр: ${item.text}`);
			button.addEventListener("click", () => {
				item.clear();
				update();
				// фокус на наступний чип або на поле пошуку, щоб не загубити його з клавіатури
				(chips.querySelector("button") || searchInput).focus();
			});
			chips.append(button);
		});
	};

	const update = () => {
		const state = readFilters();
		let visible = 0;
		sortCards().forEach((card) => {
			const show = matches(card, state);
			card.hidden = !show;
			card.classList.toggle("hidden", !show);
			if (show) visible += 1;
			grid.append(card); // переставляємо в DOM у порядку сортування
		});

		const total = cards.length;
		countHeading.textContent = `Знайдено ${visible}`;
		statusText.textContent = `Знайдено ${visible} ${plural(visible, ["гру", "гри", "ігор"])}`;
		shownText.textContent = visible ? `Показано 1–${visible} з ${total}` : `Показано 0 з ${total}`;
		emptyBox.classList.toggle("hidden", visible > 0);
		emptyBox.classList.toggle("flex", visible === 0);
		grid.classList.toggle("hidden", visible === 0);
		renderChips(state);
	};

	// Події: зміна фільтрів, введення в пошук, кнопки форм
	filters.addEventListener("change", update);
	filters.addEventListener("input", (event) => {
		if (event.target.name === "priceMin" || event.target.name === "priceMax") update();
	});
	filters.addEventListener("reset", () => setTimeout(update)); // після того, як браузер очистить поля
	filters.addEventListener("submit", (event) => {
		event.preventDefault();
		update();
		results.focus(); // «Застосувати фільтри» переводить до результатів (зручно на телефоні)
		results.scrollIntoView({ behavior: "smooth", block: "start" });
	});
	searchInput.addEventListener("input", update);
	searchForm.addEventListener("submit", (event) => {
		event.preventDefault();
		update();
	});
	document.querySelector("[data-catalog-reset]")?.addEventListener("click", () => {
		filters.reset();
		searchInput.value = "";
		searchInput.focus();
	});

	// Сортування: меню відкриває/закриває js/main.js, тут — сам порядок карток
	sortMenu?.addEventListener("click", (event) => {
		const option = event.target.closest("button");
		if (!option) return;
		sortMode = SORTS[option.textContent.trim()] || "relevance";
		update();
	});

	update();
});
