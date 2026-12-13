/*
 * DreamBrixy Demo Mode bar: a small switch on every page to jump between the customer side,
 * the supplier dashboard and the admin dashboard during a presentation, and to reset the demo data.
 * Needs market.js (ModuraMarket).
 */
(function () {
    if (typeof ModuraMarket !== "object") return;

    const page = location.pathname.split("/").pop() || "index.html";
    const RESET_LABEL = window.ModuraI18n && ModuraI18n.lang === "tr" ? "Sıfırla" : 'Reset<span class="reset-word"> demo</span>';
    const supplierSide = /^(supplier|partner)\.html$/.test(page);
    const adminSide = page === "admin.html";
    try {
        if (!supplierSide && !adminSide) sessionStorage.setItem("moduraLastCustomerPage", page + location.hash);
    } catch (e) { /* ignore */ }

    const css = `
    .demo-bar { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 50;
        display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 12px; border-radius: 999px;
        background: #1A1B3A; color: #EEF1F7; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6);
        border: 1px solid rgba(255,255,255,.12); font-family: var(--font); font-size: 0.8125rem; }
    .demo-bar .demo-tag { font-weight: 700; letter-spacing: .01em; display: inline-flex; align-items: center; gap: 6px; }
    .demo-bar .demo-word { margin-left: -2px; }
    .demo-bar .demo-tag::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #F5C518; }
    .demo-bar .demo-views { display: inline-flex; padding: 2px; border-radius: 999px; background: rgba(255,255,255,.08); }
    .demo-bar a { color: #C9D0E3; text-decoration: none; padding: 6px 12px; border-radius: 999px; font-weight: 600; white-space: nowrap; }
    .demo-bar a[aria-current="page"] { background: #EEF1F7; color: #1A1B3A; }
    .demo-bar a:hover { color: #FFFFFF; }
    .demo-bar a[aria-current="page"]:hover { color: #1A1B3A; }
    .demo-bar button { width: auto; padding: 6px 10px; border-radius: 999px; background: transparent; color: #C9D0E3;
        font-size: 0.8125rem; font-weight: 600; border: 1px solid rgba(255,255,255,.18); }
    .demo-bar button:hover { background: rgba(255,255,255,.08); color: #FFFFFF; }
    .demo-bar button { white-space: nowrap; }
    .demo-bar button.confirm { border-color: #FF9CC8; color: #FF9CC8; }
    body { padding-bottom: 64px; }
    @media (max-width: 520px) { .demo-bar .demo-word, .demo-bar .reset-word { display: none; } .demo-bar { bottom: 8px; gap: 4px; padding-left: 10px; }
        .demo-bar a { padding: 6px 9px; } .demo-bar button { padding: 6px 8px; } }
    @media (max-width: 380px) { .demo-bar .demo-tag { display: none; } }
    @media print { .demo-bar { display: none; } }`;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    let lastCustomer = "index.html";
    try { lastCustomer = sessionStorage.getItem("moduraLastCustomerPage") || "index.html"; } catch (e) { /* ignore */ }

    const bar = document.createElement("div");
    bar.className = "demo-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Demo controls");
    bar.innerHTML = `
        <span class="demo-tag" title="Everything here is a simulation: no real accounts, payments, makers or production.">Demo<span class="demo-word">Mode</span></span>
        <span class="demo-views">
            <a href="${lastCustomer.replace(/"/g, "")}" data-view="customer"${supplierSide || adminSide ? "" : ' aria-current="page"'}>Customer</a>
            <a href="supplier.html" data-view="supplier"${supplierSide ? ' aria-current="page"' : ""}>Supplier</a>
            <a href="admin.html" data-view="admin"${adminSide ? ' aria-current="page"' : ""}>Admin</a>
        </span>
        <button type="button" data-reset>${RESET_LABEL}</button>`;
    document.body.appendChild(bar);

    // Opening the supplier side signs in with the demo supplier, so a presenter never hits a login wall
    bar.querySelector('[data-view="supplier"]').addEventListener("click", event => {
        if (!ModuraMarket.session()) {
            ModuraMarket.signInDemo();
        }
        if (page === "supplier.html") event.preventDefault();
    });
    bar.querySelector('[data-view="admin"]').addEventListener("click", event => {
        try { localStorage.setItem("moduraAdminSession", JSON.stringify({ at: Date.now() })); } catch (e) { /* ignore */ }
        if (adminSide) event.preventDefault();
    });

    const reset = bar.querySelector("[data-reset]");
    let armed = false;
    reset.addEventListener("click", () => {
        if (!armed) {
            armed = true;
            reset.textContent = "Select again to reset";
            reset.classList.add("confirm");
            setTimeout(() => {
                armed = false;
                reset.innerHTML = RESET_LABEL;
                reset.classList.remove("confirm");
            }, 4000);
            return;
        }
        ModuraMarket.reset();
        location.href = supplierSide ? "supplier.html" : adminSide ? "admin.html" : "index.html";
    });
})();
