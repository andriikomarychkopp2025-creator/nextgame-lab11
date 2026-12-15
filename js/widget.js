/* NextGame — віджет «Коли я пройду гру?» (ЛР №11, Vanilla JS).

   Що робить: за тривалістю гри, годинами на день і днями на тиждень рахує,
   скільки часу займе проходження і коли приблизно буде фінал.
   Результат перераховується одразу при будь-якій зміні — кнопки «Розрахувати» немає.

   Захист від помилок (Defensive Programming), три рівні:
   1) HTML5: min / max / step / required на полях (index.html);
   2) JS-валідація: порожнє поле, не число, isNaN / Infinity, вихід за діапазон;
   3) безпечне виведення: тільки textContent, жодного innerHTML.

   Ізоляція: весь код — усередині IIFE, глобальних змінних немає.
   Кожен віджет шукає свої елементи лише всередині власного [data-playtime-widget],
   тому на одній сторінці можуть незалежно працювати кілька копій. */
(function () {
	"use strict";

	// ===== Бізнес-правила (усі «магічні числа» в одному місці) =====
	const RULES = {
		hoursPerDay: { min: 0.5, max: 24 },  // годин гри на день
		customHours: { min: 1, max: 500 },   // тривалість «своєї» гри
		played: { min: 0, max: 2000 },       // уже зіграні години
		days: { min: 1, max: 7 },            // ігрових днів на тиждень
		completionistFactor: 2,              // «на 100%» — умовно вдвічі довше за сюжет
		manyHoursPerDay: 12,                 // понад 12 год/день — попередження, але не помилка
		longPlanDays: 365,                   // план довший за рік — попередження
	};

	// ===== Класи Tailwind для станів =====
	const FIELD_ERROR = ["border-danger", "ring-2", "ring-danger/30"];
	const FIELD_OK = ["border-line"];
	const NOTE_STYLES = {
		info: "border-brand",
		success: "border-accent-bright",
		warning: "border-warning",
		error: "border-danger",
	};

	// ===== Допоміжні функції =====

	// Українські відмінки: 1 день, 2 дні, 5 днів. Для дробових — форма «години» (2,5 години).
	function plural(n, forms) {
		if (!Number.isInteger(n)) return forms[1];
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return forms[0];
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
		return forms[2];
	}

	const DAY = ["день", "дні", "днів"];
	const WEEK = ["тиждень", "тижні", "тижнів"];
	const MONTH = ["місяць", "місяці", "місяців"];
	const YEAR = ["рік", "роки", "років"];

	// 7.5 → «7,5», 1200 → «1 200» (український формат чисел)
	function formatNumber(n) {
		return n.toLocaleString("uk-UA", { maximumFractionDigits: 1 });
	}

	function formatDate(date) {
		return date.toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" });
	}

	/* Читає число з поля і перевіряє його.
	   Повертає { ok: true, value } або { ok: false, error: "текст для користувача" }. */
	function readNumber(input, range, messages) {
		// badInput: браузер не зміг розібрати введене (наприклад, «1e» чи «2..5») — value тоді порожній
		if (input.validity && input.validity.badInput) {
			return { ok: false, error: "Введи число, наприклад 1,5" };
		}
		const raw = input.value.trim();
		if (raw === "") return { ok: false, error: messages.empty };

		const value = Number(raw);
		if (Number.isNaN(value) || !Number.isFinite(value)) {
			return { ok: false, error: "Введи число, наприклад 1,5" };
		}
		if (value < range.min) return { ok: false, error: messages.min };
		if (value > range.max) return { ok: false, error: messages.max };
		return { ok: true, value: value };
	}

	// Позначає поле як помилкове (червона рамка + текст під полем) або знімає позначку.
	function setFieldState(input, errorEl, message) {
		const hasError = Boolean(message);
		input.classList.remove(...(hasError ? FIELD_OK : FIELD_ERROR));
		input.classList.add(...(hasError ? FIELD_ERROR : FIELD_OK));
		input.setAttribute("aria-invalid", String(hasError));
		if (errorEl) {
			errorEl.textContent = message || "";
			errorEl.classList.toggle("hidden", !hasError);
		}
	}

	// Показує або ховає рядок форми (Tailwind: hidden ↔ flex).
	function toggleRow(row, visible) {
		if (!row) return;
		row.classList.toggle("hidden", !visible);
		row.classList.toggle("flex", visible);
	}

	// «Чиста» функція розрахунку: тільки числа на вході, тільки числа на виході, без DOM.
	function calculatePlaytime(gameHours, completionist, playedHours, hoursPerDay, daysPerWeek) {
		const totalHours = gameHours * (completionist ? RULES.completionistFactor : 1);
		const leftHours = Math.max(totalHours - playedHours, 0);
		const weeklyHours = hoursPerDay * daysPerWeek;
		const sessions = Math.ceil(leftHours / hoursPerDay);        // скільки ігрових днів
		const calendarDays = Math.ceil((leftHours / weeklyHours) * 7); // скільки днів за календарем
		const finishDate = new Date();
		finishDate.setDate(finishDate.getDate() + calendarDays);
		return {
			totalHours: totalHours,
			leftHours: leftHours,
			weeklyHours: weeklyHours,
			sessions: sessions,
			calendarDays: calendarDays,
			finishDate: finishDate,
			progress: Math.min(Math.round((playedHours / totalHours) * 100), 100),
			done: leftHours === 0,
		};
	}

	// Тривалість «людською мовою»: 9 днів, ≈ 5 тижнів, ≈ 4 місяці, ≈ 3 роки.
	function describeDuration(days) {
		if (days < 14) return days + " " + plural(days, DAY);
		if (days < 120) {
			const weeks = Math.round(days / 7);
			return "≈ " + weeks + " " + plural(weeks, WEEK);
		}
		if (days < 730) {
			const months = Math.round(days / 30.4);
			return "≈ " + months + " " + plural(months, MONTH);
		}
		const years = Math.round(days / 365);
		return "≈ " + years + " " + plural(years, YEAR);
	}

	// Нормалізація для пошуку: регістр, діакритика і розділові знаки не важливі
	// («Ragnarök» знаходиться за «ragnarok», «GTA-5» — за «gta 5»).
	function normalize(text) {
		return String(text || "")
			.toLowerCase()
			.normalize("NFD")
			.replace(/[̀-ͯ]/g, "")
			.replace(/[^a-z0-9а-яіїєґ]+/g, " ")
			.trim();
	}

	let pickerCount = 0; // лічильник для унікальних id списків (усередині IIFE, не глобальний)

	/* Поле пошуку гри з випадним списком (combobox).
	   input — текстове поле, list — <ul role="listbox"> з пунктами <li role="option">.
	   onSelect викликається, коли користувач обрав гру. Повертає об'єкт із getSelected(). */
	function initGamePicker(input, list, emptyItem, onSelect) {
		const options = Array.from(list.querySelectorAll('[role="option"]'));
		const ACTIVE = "bg-raised";

		// Унікальні id: потрібні для aria-activedescendant, навіть якщо віджетів на сторінці кілька
		pickerCount += 1;
		list.id = "pt-game-list-" + pickerCount;
		input.setAttribute("aria-controls", list.id);
		options.forEach((option, i) => {
			option.id = list.id + "-option-" + i;
			option.dataset.search = normalize((option.dataset.title || "") + " " + (option.dataset.aliases || ""));
		});

		let selected = options.find((o) => o.getAttribute("aria-selected") === "true") || options[0] || null;
		let active = null;

		const titleOf = (option) => (option ? option.dataset.title || option.textContent.trim() : "");
		const visibleOptions = () => options.filter((o) => !o.classList.contains("hidden"));

		function setActive(option) {
			if (active) active.classList.remove(ACTIVE);
			active = option || null;
			if (active) {
				active.classList.add(ACTIVE);
				input.setAttribute("aria-activedescendant", active.id);
				active.scrollIntoView({ block: "nearest" });
			} else {
				input.removeAttribute("aria-activedescendant");
			}
		}

		function open() {
			list.classList.remove("hidden");
			input.setAttribute("aria-expanded", "true");
		}

		// Закрити список і повернути в поле назву обраної гри (якщо щось недописане — воно не «зависає»)
		function close() {
			list.classList.add("hidden");
			input.setAttribute("aria-expanded", "false");
			setActive(null);
			input.value = titleOf(selected);
		}

		// Показати лише ігри, у назві чи синонімах яких є всі введені слова. «Інша гра» — завжди.
		function filter(query) {
			const words = normalize(query).split(" ").filter(Boolean);
			let found = 0;
			options.forEach((option) => {
				const isCustom = option.dataset.value === "custom";
				const match = isCustom || words.every((w) => option.dataset.search.includes(w));
				option.classList.toggle("hidden", !match);
				if (match && !isCustom) found += 1;
			});
			if (emptyItem) emptyItem.classList.toggle("hidden", found > 0);
			setActive(visibleOptions()[0]);
		}

		function choose(option) {
			if (!option) return;
			selected = option;
			options.forEach((o) => o.setAttribute("aria-selected", String(o === option)));
			close();
			onSelect(option);
		}

		function move(step) {
			const visible = visibleOptions();
			if (visible.length === 0) return;
			const index = visible.indexOf(active);
			const next = index === -1 ? 0 : (index + step + visible.length) % visible.length;
			setActive(visible[next]);
		}

		// Фокус: показати весь список і виділити текст, щоб одразу писати нову назву
		input.addEventListener("focus", () => {
			filter("");
			setActive(selected);
			open();
			input.select();
		});
		input.addEventListener("input", () => {
			filter(input.value);
			open();
		});
		input.addEventListener("keydown", (event) => {
			const isOpen = input.getAttribute("aria-expanded") === "true";
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				if (!isOpen) { filter(""); open(); }
				move(event.key === "ArrowDown" ? 1 : -1);
			} else if (event.key === "Enter") {
				event.preventDefault(); // Enter обирає гру, а не відправляє форму
				if (isOpen && active) choose(active);
			} else if (event.key === "Escape" && isOpen) {
				event.preventDefault();
				close();
			}
		});
		input.addEventListener("blur", close);

		// mousedown + preventDefault: поле не втрачає фокус до того, як спрацює вибір
		list.addEventListener("mousedown", (event) => event.preventDefault());
		list.addEventListener("click", (event) => {
			const option = event.target.closest('[role="option"]');
			if (option && list.contains(option)) choose(option);
		});

		input.value = titleOf(selected);
		return { getSelected: () => selected };
	}

	// ===== Один екземпляр віджета =====
	function initPlaytimeWidget(root) {
		const el = (name) => root.querySelector('[data-pt="' + name + '"]');

		// Без цих елементів віджет не може працювати
		const REQUIRED = ["game", "game-list", "hours", "days", "duration", "finish", "left", "sessions", "weekly", "note"];
		const missing = REQUIRED.filter((name) => !el(name));
		if (missing.length > 0) {
			// Не кидаємо TypeError — лише попередження для розробника, решта сторінки працює далі
			console.warn('[Коли я пройду гру?] Віджет вимкнено: не знайдено елементи data-pt="' + missing.join('", "') + '"');
			const note = el("note");
			if (note) note.textContent = "Калькулятор тимчасово недоступний.";
			return;
		}

		const ui = {
			form: el("form"),
			game: el("game"),
			gameList: el("game-list"),
			gameEmpty: el("game-empty"),
			customRow: el("custom-row"),
			customHours: el("custom-hours"),
			customHoursError: el("custom-hours-error"),
			hours: el("hours"),
			hoursError: el("hours-error"),
			days: el("days"),
			daysValue: el("days-value"),
			completionist: el("completionist"),
			started: el("started"),
			playedRow: el("played-row"),
			played: el("played"),
			playedError: el("played-error"),
			cover: el("cover"),
			duration: el("duration"),
			finish: el("finish"),
			left: el("left"),
			sessions: el("sessions"),
			weekly: el("weekly"),
			progressRow: el("progress-row"),
			progressLabel: el("progress-label"),
			progressBar: el("progress-bar"),
			progressFill: el("progress-fill"),
			note: el("note"),
		};

		function showNote(type, text) {
			Object.values(NOTE_STYLES).forEach((cls) => ui.note.classList.remove(cls));
			ui.note.classList.add(NOTE_STYLES[type]);
			ui.note.textContent = text;
		}

		function clearResult() {
			[ui.duration, ui.finish, ui.left, ui.sessions, ui.weekly].forEach((node) => {
				node.textContent = "—";
			});
			toggleRow(ui.progressRow, false);
		}

		function update() {
			const errors = [];
			const option = picker.getSelected(); // обраний пункт <li> зі списку ігор
			const isCustom = Boolean(option) && option.dataset.value === "custom";
			const isStarted = Boolean(ui.started && ui.started.checked);

			toggleRow(ui.customRow, isCustom);
			toggleRow(ui.playedRow, isStarted);

			// --- Тривалість гри ---
			let gameHours = null;
			let gameTitle = "";
			if (!option) {
				errors.push("Обери гру зі списку.");
			} else if (isCustom) {
				if (!ui.customHours) {
					errors.push("Немає поля для тривалості своєї гри.");
				} else {
					const res = readNumber(ui.customHours, RULES.customHours, {
						empty: "Вкажи, скільки годин триває гра",
						min: "Гра має тривати хоча б 1 годину",
						max: "Понад 500 годин? Вкажи до 500",
					});
					setFieldState(ui.customHours, ui.customHoursError, res.ok ? "" : res.error);
					if (res.ok) gameHours = res.value;
					else errors.push(res.error);
				}
			} else {
				const fromHtml = Number(option.dataset.hours);
				gameTitle = option.dataset.title || "";
				if (Number.isFinite(fromHtml) && fromHtml > 0) gameHours = fromHtml;
				else errors.push("Для цієї гри немає даних про тривалість. Обери іншу або «Інша гра».");
			}

			// --- Годин на день ---
			const hoursRes = readNumber(ui.hours, RULES.hoursPerDay, {
				empty: "Вкажи, скільки годин на день граєш",
				min: "Мінімум — пів години (0,5)",
				max: "У добі лише 24 години",
			});
			setFieldState(ui.hours, ui.hoursError, hoursRes.ok ? "" : hoursRes.error);
			if (!hoursRes.ok) errors.push(hoursRes.error);

			// --- Днів на тиждень (повзунок): ціле число в межах 1–7, навіть якщо HTML змінили в DevTools ---
			let days = Math.round(Number(ui.days.value));
			if (!Number.isFinite(days)) days = 5;
			days = Math.min(Math.max(days, RULES.days.min), RULES.days.max);
			if (ui.daysValue) ui.daysValue.textContent = days + " " + plural(days, DAY);

			// --- Уже зіграно ---
			let played = 0;
			if (isStarted && ui.played) {
				const res = readNumber(ui.played, RULES.played, {
					empty: "Вкажи, скільки годин уже зіграно (або 0)",
					min: "Зіграні години не можуть бути від'ємними",
					max: "Забагато годин — вкажи до 2000",
				});
				setFieldState(ui.played, ui.playedError, res.ok ? "" : res.error);
				if (res.ok) played = res.value;
				else errors.push(res.error);
			}

			// --- Обкладинка ---
			if (ui.cover) {
				const cover = option && option.dataset.cover;
				ui.cover.classList.toggle("hidden", !cover);
				if (cover) {
					ui.cover.src = cover;
					ui.cover.alt = "Обкладинка гри " + gameTitle;
				}
			}

			// --- Є помилки: прочерки замість NaN / Infinity ---
			if (errors.length > 0 || gameHours === null) {
				clearResult();
				showNote("error", errors[0] || "Перевір поля, позначені червоним.");
				return;
			}

			const r = calculatePlaytime(gameHours, ui.completionist && ui.completionist.checked, played, hoursRes.value, days);

			// Прогрес (лише коли «Я вже почав»)
			toggleRow(ui.progressRow, isStarted);
			if (isStarted && ui.progressFill) {
				ui.progressFill.style.width = r.progress + "%";
				if (ui.progressLabel) ui.progressLabel.textContent = r.progress + "%";
				if (ui.progressBar) ui.progressBar.setAttribute("aria-valuenow", String(r.progress));
			}

			if (r.done) {
				ui.duration.textContent = "Уже все! 🎉";
				ui.finish.textContent = "Ти награв(-ла) достатньо, щоб побачити фінальні титри.";
				ui.left.textContent = "0 год";
				ui.sessions.textContent = "0";
				ui.weekly.textContent = formatNumber(r.weeklyHours) + " год";
				showNote("success", "Схоже, гру пройдено. Час обрати наступну — загляни в каталог!");
				return;
			}

			ui.duration.textContent = describeDuration(r.calendarDays);
			ui.finish.textContent = "Фінальні титри — приблизно " + formatDate(r.finishDate);
			ui.left.textContent = formatNumber(r.leftHours) + " год";
			ui.sessions.textContent = formatNumber(r.sessions);
			ui.weekly.textContent = formatNumber(r.weeklyHours) + " год";

			// Підказка: від найважливішого до звичайної поради
			if (hoursRes.value > RULES.manyHoursPerDay) {
				showNote("warning", "Понад " + RULES.manyHoursPerDay + " годин на день — не забувай про сон і перерви 🙂");
			} else if (r.calendarDays > RULES.longPlanDays) {
				showNote("warning", "План більше ніж на рік. Може, варто обрати коротшу гру в каталозі?");
			} else if (r.calendarDays <= 7) {
				showNote("success", "Встигнеш за тиждень — якраз на вихідні чи канікули.");
			} else if (days < RULES.days.max) {
				const faster = calculatePlaytime(gameHours, ui.completionist && ui.completionist.checked, played, hoursRes.value, days + 1);
				const saved = r.calendarDays - faster.calendarDays;
				showNote("info", "Ще один ігровий день на тиждень — і фінал буде на " + saved + " " + plural(saved, DAY) + " раніше.");
			} else {
				showNote("info", "Ти й так граєш щодня — пришвидшать хіба довші сесії.");
			}
		}

		// Пошук гри: після вибору — перерахунок; для «Інша гра» — одразу фокус на полі тривалості
		const picker = initGamePicker(ui.game, ui.gameList, ui.gameEmpty, (option) => {
			update();
			if (option.dataset.value === "custom" && ui.customHours) ui.customHours.focus();
		});

		// Делегування подій: один обробник на весь віджет ловить input (числа, повзунок)
		// і change (select, checkbox). Тому кожна зміна одразу перераховує результат.
		root.addEventListener("input", update);
		root.addEventListener("change", update);
		// Enter у полі не має перезавантажувати сторінку
		if (ui.form) ui.form.addEventListener("submit", (event) => event.preventDefault());

		update();
	}

	function initAll() {
		document.querySelectorAll("[data-playtime-widget]").forEach(initPlaytimeWidget);
	}

	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
	else initAll();
})();
