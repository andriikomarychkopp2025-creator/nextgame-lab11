/* NextGame — тема сайту (темна за замовчуванням / світла).
   Підключено в <head> ДО стилів, щоб збережена тема застосувалася ще до першого малювання
   сторінки і не було «спалаху» темної теми. Перемикач у шапці — у js/main.js. */
(function () {
	try {
		if (localStorage.getItem("nextgame-theme") === "light") {
			document.documentElement.dataset.theme = "light";
		}
	} catch (e) {
		// сховище недоступне — лишаємо темну тему
	}
})();
