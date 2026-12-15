/* NextGame — спільний скрипт для всіх сторінок. */

// ===== Гамбургер-меню (до lg) =====
const menuToggle = document.getElementById("menu-toggle");
const mainMenu = document.getElementById("main-menu");

if (menuToggle && mainMenu) {
	const setMenu = (open) => {
		menuToggle.setAttribute("aria-expanded", String(open));
		menuToggle.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
		mainMenu.classList.toggle("hidden", !open);
	};

	menuToggle.addEventListener("click", () => {
		setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
	});

	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
			setMenu(false);
			menuToggle.focus();
		}
	});
}

// ===== Перемикач теми: темна (основна) ↔ світла =====
// Тему на <html> ставить js/theme.js у <head>; тут — кнопка в шапці та збереження вибору.
const themeToggle = document.querySelector("[data-theme-toggle]");

if (themeToggle) {
	const themeLabel = themeToggle.querySelector("[data-theme-label]");
	const themeMeta = document.querySelector('meta[name="theme-color"]');

	const applyTheme = (theme) => {
		const isLight = theme === "light";
		if (isLight) document.documentElement.dataset.theme = "light";
		else delete document.documentElement.dataset.theme;

		// Текст кнопки описує дію: на яку тему перемкнеться сайт
		const label = isLight ? "Темна тема" : "Світла тема";
		themeLabel.textContent = label;
		themeToggle.title = label;
		// Колір панелі браузера на телефоні — під колір шапки
		if (themeMeta) themeMeta.content = isLight ? "#FFFFFF" : "#0E0C12";
	};

	applyTheme(document.documentElement.dataset.theme);

	themeToggle.addEventListener("click", () => {
		const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
		applyTheme(next);
		try {
			localStorage.setItem("nextgame-theme", next);
		} catch {
			// сховище недоступне — тема діє до перезавантаження сторінки
		}
	});
}

// ===== Dropdown сортування (сторінка «Каталог») =====
const sortToggle = document.getElementById("sort-toggle");
const sortMenu = document.getElementById("sort-menu");
const sortLabel = document.getElementById("sort-label");

if (sortToggle && sortMenu && sortLabel) {
	const setSort = (open) => {
		sortToggle.setAttribute("aria-expanded", String(open));
		sortMenu.classList.toggle("hidden", !open);
	};

	sortToggle.addEventListener("click", () => {
		setSort(sortToggle.getAttribute("aria-expanded") !== "true");
	});

	// Вибір варіанта: позначаємо його і показуємо в кнопці
	sortMenu.addEventListener("click", (event) => {
		const option = event.target.closest("button");
		if (!option) return;
		sortMenu.querySelectorAll("button").forEach((button) => {
			button.setAttribute("aria-current", String(button === option));
		});
		sortLabel.textContent = option.textContent;
		setSort(false);
		sortToggle.focus();
	});

	// Клік поза меню або Escape закривають його
	document.addEventListener("click", (event) => {
		if (!sortToggle.parentElement.contains(event.target)) setSort(false);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && sortToggle.getAttribute("aria-expanded") === "true") {
			setSort(false);
			sortToggle.focus();
		}
	});
}

// ===== Квіз: запам'ятовуємо відповіді між кроками =====
const quizForm = document.querySelector("form[data-quiz]");

if (quizForm) {
	const STORAGE_KEY = "nextgame-quiz";

	const loadAnswers = () => {
		try {
			return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
		} catch {
			return {};
		}
	};

	const saveAnswers = (answers) => {
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
		} catch {
			// сховище недоступне — просто не запам'ятовуємо
		}
	};

	// Відновлюємо варіанти, обрані раніше
	const saved = loadAnswers();
	quizForm.querySelectorAll("input[type=radio], input[type=checkbox]").forEach((input) => {
		if (saved[input.name]) input.checked = saved[input.name].includes(input.value);
	});

	// Зберігаємо кожну зміну вибору
	quizForm.addEventListener("change", () => {
		const answers = loadAnswers();
		const names = new Set([...quizForm.querySelectorAll("input[name]")].map((input) => input.name));
		names.forEach((name) => {
			answers[name] = [...quizForm.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
		});
		saveAnswers(answers);
	});
}

// ===== Вікно «Детальніше» (каталог): трейлер YouTube і посилання на Steam =====
const gameDialog = document.getElementById("game-dialog");

if (gameDialog) {
	const dialogTitle = document.getElementById("game-dialog-title");
	const videoBox = gameDialog.querySelector("[data-dialog-video]");
	const steamLink = gameDialog.querySelector("[data-dialog-steam]");
	const epicLink = gameDialog.querySelector("[data-dialog-epic]");
	const playstationLink = gameDialog.querySelector("[data-dialog-playstation]");
	const dialogMeta = gameDialog.querySelector("[data-dialog-meta]");
	const dialogPrice = gameDialog.querySelector("[data-dialog-price]");
	const dialogSource = gameDialog.querySelector("[data-dialog-source]");
	const ratingsList = gameDialog.querySelector("[data-dialog-ratings]");
	const ratingsDate = gameDialog.querySelector("[data-dialog-ratings-date]");
	let lastOpener = null;

	// ===== Оцінки гравців у трьох магазинах (дані — js/ratings.js) =====
	// Українські форми множини: 1 відгук, 2 відгуки, 5 відгуків
	const plural = (n, [one, few, many]) => {
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return one;
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
		return many;
	};
	const formatNumber = (n) => n.toLocaleString("uk-UA");

	const ratingCard = (store, rating, link) => {
		if (!rating) {
			return `<li class="flex flex-col gap-1 border border-line bg-page p-3">
				<p class="text-xs font-semibold uppercase leading-[15px] tracking-wide text-muted">${store}</p>
				<p class="text-sm leading-5 text-muted">Немає в цьому магазині</p>
			</li>`;
		}
		return `<li class="flex flex-col gap-1 border border-line bg-page p-3">
			<p class="text-xs font-semibold uppercase leading-[15px] tracking-wide text-muted">${store}</p>
			${rating}
			<a href="${link}" target="_blank" rel="noopener noreferrer" class="mt-auto inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold leading-5 text-brand-soft transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">
				Читати відгуки<span class="sr-only"> у ${store} (відкриється в новій вкладці)</span><span aria-hidden="true">↗</span>
			</a>
		</li>`;
	};

	const stars = (score) => `<p class="text-2xl font-bold leading-8 text-ink">${score.toLocaleString("uk-UA")} <span class="text-warning" aria-hidden="true">★</span><span class="text-sm font-normal text-muted"> з 5</span></p>`;

	const renderRatings = (steamId) => {
		const data = typeof GAME_RATINGS !== "undefined" ? GAME_RATINGS[steamId] : null;
		if (!data) {
			ratingsList.closest("section").classList.add("hidden");
			return;
		}
		ratingsList.closest("section").classList.remove("hidden");
		ratingsDate.textContent = `Дані магазинів станом на ${GAME_RATINGS_DATE}`;

		const { steam, epic, playstation } = data;
		ratingsList.innerHTML = [
			ratingCard("Steam", steam && `
				<p class="text-2xl font-bold leading-8 text-ink">${steam.percent}%<span class="text-sm font-normal text-muted"> схвальних</span></p>
				<p class="text-[13px] leading-5 text-accent-bright">${steam.label}</p>
				<p class="text-xs leading-[15px] text-muted">${formatNumber(steam.count)} ${plural(steam.count, ["відгук", "відгуки", "відгуків"])} англійською</p>`,
				`https://store.steampowered.com/app/${steamId}/#app_reviews_hash`),
			ratingCard("Epic Games Store", epic && `
				${stars(epic.score)}
				<p class="text-xs leading-[15px] text-muted">Оцінка гравців Epic</p>`,
				epic && `https://store.epicgames.com/p/${epic.slug}`),
			ratingCard("PlayStation Store", playstation && `
				${stars(playstation.score)}
				<p class="text-xs leading-[15px] text-muted">${formatNumber(playstation.count)} ${plural(playstation.count, ["оцінка", "оцінки", "оцінок"])}</p>`,
				playstation && `https://store.playstation.com/en-us/product/${playstation.id}`),
		].join("");
	};

	document.querySelectorAll("[data-game-dialog]").forEach((button) => {
		button.addEventListener("click", () => {
			const { title, video, steam, source } = button.dataset;
			lastOpener = button;
			dialogTitle.textContent = title;

			// Платформи, режим, жанр і тривалість та ціну беремо з тієї ж картки
			const card = button.closest("article");
			const tags = [...card.querySelectorAll("li")].map((item) => item.textContent.trim());
			const [genre, price] = [...card.querySelectorAll("p")].map((item) => item.textContent.trim());
			dialogMeta.textContent = [...tags, genre].join(" · ");
			dialogPrice.textContent = price;
			steamLink.href = `https://store.steampowered.com/app/${steam}/`;
			dialogSource.textContent = `Офіційний трейлер з YouTube-каналу ${source}`;
			renderRatings(steam);

			// Кнопки Epic і PlayStation Store: адреси з js/ratings.js, якщо гри в магазині немає — ховаємо кнопку
			const stores = typeof GAME_RATINGS !== "undefined" ? GAME_RATINGS[steam] : null;
			const epic = stores?.epic;
			const playstation = stores?.playstation;
			epicLink.classList.toggle("hidden", !epic);
			if (epic) epicLink.href = `https://store.epicgames.com/p/${epic.slug}`;
			playstationLink.classList.toggle("hidden", !playstation);
			if (playstation) playstationLink.href = `https://store.playstation.com/en-us/product/${playstation.id}`;

			// iframe створюємо лише під час відкриття, щоб сторінка каталогу не вантажила 6 плеєрів
			const frame = document.createElement("iframe");
			frame.src = `https://www.youtube-nocookie.com/embed/${video}`;
			frame.title = `Офіційний трейлер гри ${title} на YouTube`;
			frame.loading = "lazy";
			frame.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen";
			frame.referrerPolicy = "strict-origin-when-cross-origin";
			frame.className = "size-full border-0";
			videoBox.replaceChildren(frame);

			gameDialog.showModal();
		});
	});

	gameDialog.querySelectorAll("[data-dialog-close]").forEach((button) => {
		button.addEventListener("click", () => gameDialog.close());
	});

	// Клік по затемненому фону закриває вікно
	gameDialog.addEventListener("click", (event) => {
		if (event.target === gameDialog) gameDialog.close();
	});

	// Після закриття (кнопкою, фоном або Esc) прибираємо відео, щоб воно зупинилося, і повертаємо фокус
	gameDialog.addEventListener("close", () => {
		if (gameDialog.open) return; // вікно вже відкрили знову для іншої гри
		videoBox.replaceChildren();
		lastOpener?.focus();
	});
}

// ===== Hero: геймпад злегка зміщується за мишкою (лише ПК з мишкою) =====
// Записуємо зсув у CSS-змінні, а рух робить CSS (css/style.css, .hero::after).
const heroSection = document.querySelector(".hero");
if (heroSection && window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
	heroSection.addEventListener("pointermove", (event) => {
		const rect = heroSection.getBoundingClientRect();
		const x = (event.clientX - rect.left) / rect.width - 0.5;  // від −0,5 до 0,5
		const y = (event.clientY - rect.top) / rect.height - 0.5;
		heroSection.style.setProperty("--hero-shift-x", (x * 16).toFixed(1) + "px"); // до ±8 px
		heroSection.style.setProperty("--hero-shift-y", (y * 10).toFixed(1) + "px"); // до ±5 px
	});
	heroSection.addEventListener("pointerleave", () => {
		heroSection.style.setProperty("--hero-shift-x", "0px");
		heroSection.style.setProperty("--hero-shift-y", "0px");
	});
}
