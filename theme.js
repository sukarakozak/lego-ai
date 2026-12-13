/*
 * DreamBrixy dark / light mode.
 * Load in <head> right after style.css so the page never flashes the wrong colors.
 * Dark is the default; the choice is remembered in this browser.
 */
(function () {
    var KEY = "moduraTheme";
    var root = document.documentElement;
    var mode = "dark";

    try {
        var saved = localStorage.getItem(KEY);
        if (saved === "light" || saved === "dark") mode = saved;
    } catch (e) { /* storage blocked: stay on dark */ }

    root.setAttribute("data-color", mode);

    var SUN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></g></svg>';
    var MOON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.6A8.5 8.5 0 0 1 9.4 4a8.5 8.5 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';

    function addToggle() {
        var bar = document.querySelector(".brand-bar");
        if (!bar || bar.querySelector(".theme-toggle")) return;

        var button = document.createElement("button");
        button.type = "button";
        button.className = "theme-toggle";
        button.setAttribute("aria-label", "Dark mode");
        button.innerHTML = '<span class="opt light">' + SUN + '</span><span class="opt dark">' + MOON + '</span>';

        function sync() {
            var dark = root.getAttribute("data-color") === "dark";
            button.setAttribute("aria-pressed", dark ? "true" : "false");
            button.title = dark ? "Switch to light mode" : "Switch to dark mode";
        }

        button.addEventListener("click", function () {
            var next = root.getAttribute("data-color") === "dark" ? "light" : "dark";
            root.setAttribute("data-color", next);
            try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
            sync();
        });

        sync();
        bar.appendChild(button);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", addToggle);
    } else {
        addToggle();
    }
})();
