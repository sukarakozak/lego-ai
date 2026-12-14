/*
 * DreamBrixy partner panel (Demo Mode).
 * Reads and writes the shared marketplace in market.js, so changes show up on the customer pages
 * in the same browser: catalog and print prices feed the customer's estimate, quotes and status
 * changes appear in the customer's "My orders".
 */
{
    const M = ModuraMarket;
    const $ = id => document.getElementById(id);
    const esc = Modura.escape;
    const money = Modura.money;
    const DAY = 86400000;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
    const dateTimeFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
    const shortFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

    const COLOR_HEX = {
        White: "#F2F3F5", Black: "#1B1B22", Gray: "#8D93A0", Silver: "#C3C8D2", Red: "#D9363E", Orange: "#FF8A1F",
        Yellow: "#F5C518", Green: "#2EAD5B", Teal: "#159A8C", Blue: "#2F6FED", Navy: "#22307A", Purple: "#7B3FE4",
        Pink: "#FF5DA2", Sand: "#D9B98C", Terracotta: "#C8643B", "Wood brown": "#8B5A3C"
    };
    // measured from the Print studio sample models (cm³, cm², cm)
    const PRINT_CHECKS = [
        { key: "vase", title: "Spiral Vase", material: "PLA", volume: 92, area: 1272.4, h: 20, colors: 1 },
        { key: "figurine", title: "Cat Figurine", material: "Resin", volume: 196.3, area: 376.2, h: 5, colors: 3 },
        { key: "stand", title: "Phone Stand", material: "PETG", volume: 182.9, area: 394.7, h: 10.2, colors: 2 }
    ];
    const BRICK_CHECKS = [["castle", "Fantasy Wizard Castle"], ["space", "Space Explorer Base"], ["gamer", "Aesthetic Gamer Room"]];

    let me = null;
    let viewer = null;
    let typing = false;

    // ---------- Small helpers ----------
    const fmtDate = ts => dateFmt.format(new Date(ts));
    const statusClass = s => s === "Pending Request" ? "s-pending" : s === "Quote Sent" ? "s-quote"
        : s === "Delivered" ? "s-done" : s === "Cancelled" ? "s-cancel" : "s-active";
    const chip = s => `<span class="status-chip ${statusClass(s)}">${esc(M.label(s))}</span>`;
    const catChip = c => `<span class="cat-chip ${c}">${esc(M.CATEGORIES[c].name)}</span>`;
    const detail = (o, label) => ((o.item.details || []).find(d => d.label === label) || {}).value || "";
    const thumbOf = o => o.item.image || (o.category === "printing" ? "assets/studio-print.svg" : "assets/studio-bricks.svg");
    const mine = o => o.supplierId === me.id;
    const firstName = name => String(name || "Customer").split(" ")[0];
    const num = (v, min = 0) => Math.max(min, Number(v) || 0);
    const pctOf = r => `${Math.round(r * 1000) / 10}%`;
    const myPct = () => pctOf(M.rateFor(me));
    const orderRate = o => o.commissionRate ?? M.rateFor(me);

    function disposeViewer() {
        if (viewer) viewer.dispose();
        viewer = null;
    }

    // ---------- Shell ----------
    function signedIn() {
        me = M.session();
        $("gate").hidden = !!me;
        $("app").hidden = !me;
        $("who").hidden = !me;
        if (!me) return false;
        $("whoCompany").textContent = me.company;
        $("whoContact").textContent = `${me.contact}, ${me.city}`;
        return true;
    }

    function navItems() {
        const stats = M.stats(me.id);
        const items = [
            ["overview", "Overview"],
            ["requests", "Requests", stats.pending],
            ["orders", "Orders"],
            "-"
        ];
        if (me.categories.includes("modular")) items.push(["catalog", "Parts catalog"]);
        if (me.categories.includes("printing")) items.push(["printing", "3D printing"]);
        items.push("-", ["earnings", "Earnings"], ["plans", "Partnership plans"], ["profile", "Company profile"]);
        return items;
    }

    function renderNav(current) {
        $("side").innerHTML = navItems().map(item => item === "-" ? "<hr>" :
            `<a href="#${item[0]}"${current === item[0] ? ' aria-current="page"' : ""}>${item[1]}${item[2] ? `<span class="count" aria-label="${item[2]} open">${item[2]}</span>` : ""}</a>`
        ).join("");
    }

    function route() {
        disposeViewer();
        if (!signedIn()) return;
        const hash = location.hash.replace("#", "") || "overview";
        const [name, arg] = hash.split("/");
        const views = { overview, welcome: overview, requests, request, orders, catalog, printing, earnings, plans, profile };
        const view = views[name] || overview;
        const navKey = name === "request" ? "requests" : name === "welcome" ? "overview" : (views[name] ? name : "overview");
        renderNav(navKey);
        view(arg, name);
    }

    function head(title, text, extra = "") {
        return `<div class="view-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div><div class="btn-row">${extra}<span class="demo-pill">Demo Mode</span></div></div>`;
    }

    function approvalNotice() {
        if (M.isActive(me)) return "";
        const text = me.approval === "pending"
            ? "<b>Your application is waiting for DreamBrixy's approval.</b> You can set up your catalog and prices now. Customers see you once you're approved. Demo Mode: approve it yourself in the Admin view of the demo bar."
            : me.approval === "rejected"
                ? `<b>Your application wasn't approved.</b> ${esc(me.approvalNote || "")} Contact DreamBrixy to apply again (Demo Mode).`
                : `<b>Your account is paused by DreamBrixy.</b> ${esc(me.approvalNote || "")} Customers can't choose you for now (Demo Mode).`;
        return `<div class="notice" style="margin-bottom: 16px;">${text}</div>`;
    }

    // ---------- Overview ----------
    function overview(arg, name) {
        const s = M.stats(me.id);
        const sold = s.list.filter(o => !["Pending Request", "Quote Sent", "Cancelled"].includes(o.status));
        const avg = sold.length ? s.volume / sold.length : 0;
        const fresh = name === "welcome" || !Object.values(me.routes || {}).some(Boolean);
        const hour = new Date().getHours();
        const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

        $("view").innerHTML = `
            ${head(`${hello}, ${esc(firstName(me.contact))}`, `${esc(me.company)} on DreamBrixy. Requests from customers, your sales and what you earn.`)}
            ${approvalNotice()}
            ${fresh && M.isActive(me) ? `<div class="notice" style="margin-bottom: 16px;"><b>Your partner account is ready.</b> Check your prices in ${me.categories.includes("modular") ? `<a href="#catalog">Parts catalog</a>` : ""}${me.categories.length > 1 ? " and " : ""}${me.categories.includes("printing") ? `<a href="#printing">3D printing</a>` : ""}, then turn on <a href="#profile">Receive new customer requests</a> to get the next customer requests in this demo.</div>` : ""}
            <div class="kpis">
                <div class="kpi"><span>Total orders</span><b>${s.total}</b><small>All requests you received</small></div>
                <div class="kpi"><span>Pending requests</span><b>${s.pending}</b><small>Waiting for your answer or the customer's</small></div>
                <div class="kpi"><span>Active orders</span><b>${s.active}</b><small>Accepted, in production or shipped</small></div>
                <div class="kpi"><span>Completed orders</span><b>${s.completed}</b><small>Delivered</small></div>
                <div class="kpi"><span>Total sales volume</span><b>${money(s.volume)}</b><small>Accepted orders, incl. design fees</small></div>
                <div class="kpi"><span>Platform commission</span><b>${money(s.commission)}</b><small>Your plan now: ${myPct()} of the product price</small></div>
                <div class="kpi mine"><span>Your earnings</span><b>${money(s.payout)}</b><small>Product minus commission, plus shipping</small></div>
                <div class="kpi"><span>Average order</span><b>${money(avg)}</b><small>${sold.length} accepted orders</small></div>
            </div>
            <div class="grid-2">
                <section class="card" aria-labelledby="salesTitle">
                    <h2 id="salesTitle">Sales performance</h2>
                    <p class="sub">Accepted order value per week, last 8 weeks</p>
                    <div id="weekly"></div>
                </section>
                <section class="card" aria-labelledby="splitTitle">
                    <h2 id="splitTitle">Where the money goes</h2>
                    <p class="sub">All accepted orders, ${money(s.volume)}</p>
                    <div id="split"></div>
                </section>
            </div>
            <section class="card" aria-labelledby="recentTitle">
                <div class="view-head" style="margin-bottom: 10px;"><div><h2 id="recentTitle">Latest requests</h2></div><a href="#requests">All requests</a></div>
                ${requestTable(s.list.slice(0, 6), true)}
            </section>`;
        weeklyChart($("weekly"), sold);
        splitChart($("split"), s);
        bindRowClicks();
    }

    function weeklyChart(el, sold) {
        const now = Date.now();
        const weeks = Array.from({ length: 8 }, (_, i) => ({ start: now - (8 - i) * 7 * DAY, modular: 0, printing: 0 }));
        for (const o of sold) {
            const i = 7 - Math.floor((now - o.placedAt) / (7 * DAY));
            if (i >= 0 && i < 8) weeks[i][o.category] += M.finance(o).amount;
        }
        const top = Math.max(50, ...weeks.map(w => w.modular + w.printing));
        const step = top > 400 ? 200 : top > 200 ? 100 : top > 100 ? 50 : 25;
        const max = Math.ceil(top / step) * step;
        const ticks = [0, max / 2, max];
        el.innerHTML = `
            <div class="legend"><span><i style="background: var(--chart-modular)"></i>Modular Building</span><span><i style="background: var(--chart-printing)"></i>3D Printing</span></div>
            <div class="bars">
                <div class="yaxis">${ticks.map(t => `<span style="bottom: ${(t / max) * 100}%">$${t}</span>`).join("")}</div>
                <div class="plot">
                    ${ticks.slice(1).map(t => `<span class="grid-line" style="bottom: ${(t / max) * 100}%"></span>`).join("")}
                    ${weeks.map((w, i) => `
                        <div class="col" tabindex="0" data-tip="Week of ${shortFmt.format(new Date(w.start))}<br>Modular Building: ${money(w.modular)}<br>3D Printing: ${money(w.printing)}<br><b>Total: ${money(w.modular + w.printing)}</b>">
                            ${w.printing ? `<span class="seg" style="height: ${(w.printing / max) * 100}%; background: var(--chart-printing)"></span>` : ""}
                            ${w.modular ? `<span class="seg" style="height: ${(w.modular / max) * 100}%; background: var(--chart-modular)"></span>` : ""}
                        </div>`).join("")}
                </div>
                <div class="xaxis">${weeks.map(w => `<span>${shortFmt.format(new Date(w.start))}</span>`).join("")}</div>
            </div>
            <details style="margin-top: 10px;"><summary class="hint" style="cursor: pointer;">Show as table</summary>
                <table class="data" style="margin-top: 8px;"><thead><tr><th>Week of</th><th class="num">Modular</th><th class="num">3D Printing</th><th class="num">Total</th></tr></thead>
                <tbody>${weeks.map(w => `<tr><td>${shortFmt.format(new Date(w.start))}</td><td class="num">${money(w.modular)}</td><td class="num">${money(w.printing)}</td><td class="num">${money(w.modular + w.printing)}</td></tr>`).join("")}</tbody></table>
            </details>`;
        // the top segment of each column gets the rounded end
        for (const col of el.querySelectorAll(".col")) {
            const segs = col.querySelectorAll(".seg");
            segs.forEach((seg, k) => { seg.style.borderRadius = k === 0 ? "4px 4px 0 0" : "0"; });
        }
        bindTips(el);
    }

    function splitChart(el, s) {
        const parts = [
            ["Your earnings", `Product price minus ${myPct()}, plus shipping`, s.payout, "var(--chart-mine)"],
            ["Platform commission", `${myPct()} of the product price`, s.commission, "var(--chart-platform)"],
            ["Digital design fees", "Kept by DreamBrixy for the AI design", s.designFees, "var(--line)"]
        ];
        const total = parts.reduce((a, p) => a + p[2], 0) || 1;
        el.innerHTML = `
            <div class="split-bar" role="img" aria-label="Your earnings ${Math.round((s.payout / total) * 100)} percent">
                ${parts.map(p => `<span style="flex: ${p[2]}; background: ${p[3]}" data-tip="${esc(p[0])}: ${money(p[2])}"></span>`).join("")}
            </div>
            <div class="split-rows">
                ${parts.map(p => `<div><i style="background: ${p[3]}"></i><span>${esc(p[0])}<small>${esc(p[1])}</small></span><b>${money(p[2])}</b></div>`).join("")}
            </div>`;
        bindTips(el);
    }

    function bindTips(root) {
        const tip = $("tip");
        root.querySelectorAll("[data-tip]").forEach(node => {
            const show = event => {
                tip.innerHTML = node.dataset.tip;
                tip.hidden = false;
                const r = node.getBoundingClientRect();
                const x = event && event.clientX ? event.clientX : r.left + r.width / 2;
                const y = event && event.clientY ? event.clientY : r.top;
                tip.style.left = `${Math.min(window.innerWidth - tip.offsetWidth - 8, x + 12)}px`;
                tip.style.top = `${Math.max(8, y - tip.offsetHeight - 12)}px`;
            };
            node.addEventListener("mousemove", show);
            node.addEventListener("focus", () => show());
            node.addEventListener("mouseleave", () => { tip.hidden = true; });
            node.addEventListener("blur", () => { tip.hidden = true; });
        });
    }

    // ---------- Requests ----------
    function requestTable(list, compact = false) {
        if (!list.length) return `<p class="notice">Nothing here yet. New customer requests appear as soon as a customer sends one.</p>`;
        return `<div class="table-wrap"><table class="data">
            <thead><tr><th>Request</th><th>Design</th><th>Customer</th>${compact ? "" : "<th>Category</th>"}<th>Placed</th><th class="num">Order value</th><th>Status</th></tr></thead>
            <tbody>${list.map(o => `
                <tr class="clickable" data-open="${esc(o.id)}" tabindex="0">
                    <td><b>${esc(o.id)}</b></td>
                    <td><div style="display: flex; gap: 10px; align-items: center;"><img class="thumb" src="${esc(thumbOf(o))}" alt=""><span class="cell-title"><b>${esc(o.item.title)}</b><small>${o.totals.qty} × ${esc(M.CATEGORIES[o.category].name)}</small></span></div></td>
                    <td>${esc(o.customer.name)}<br><small class="hint">${esc(o.customer.address.split(",").pop().trim())}</small></td>
                    ${compact ? "" : `<td>${catChip(o.category)}</td>`}
                    <td>${fmtDate(o.placedAt)}</td>
                    <td class="num">${money(o.totals.total)}</td>
                    <td>${chip(o.status)}</td>
                </tr>`).join("")}</tbody></table></div>`;
    }

    function bindRowClicks() {
        document.querySelectorAll("[data-open]").forEach(row => {
            const go = () => { location.hash = `request/${row.dataset.open}`; };
            row.addEventListener("click", go);
            row.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
        });
    }

    let requestFilter = "open";
    let requestCategory = "all";
    function requests() {
        const all = M.forSupplier(me.id);
        const groups = {
            open: o => ["Pending Request", "Quote Sent"].includes(o.status),
            active: o => M.ACTIVE.includes(o.status),
            done: o => o.status === "Delivered",
            cancelled: o => o.status === "Cancelled",
            all: () => true
        };
        const list = all.filter(groups[requestFilter]).filter(o => requestCategory === "all" || o.category === requestCategory);
        const count = k => all.filter(groups[k]).length;
        $("view").innerHTML = `
            ${head("Production requests", "Customers send these from the Bricks and Print studios. Accept at the estimate, send your own quote, or decline.")}
            <div class="toolbar" role="group" aria-label="Filter requests">
                ${[["open", "Waiting"], ["active", "Active"], ["done", "Completed"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, t]) =>
                    `<button type="button" class="chip-filter" data-filter="${k}" aria-pressed="${requestFilter === k}">${t} (${count(k)})</button>`).join("")}
                <span class="spacer"></span>
                ${me.categories.length > 1 ? `<select id="catFilter" style="width: auto; margin: 0;" aria-label="Category">
                    <option value="all">Both categories</option><option value="modular">Modular Building</option><option value="printing">3D Printing</option></select>` : ""}
            </div>
            ${requestTable(list)}`;
        $("view").querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { requestFilter = b.dataset.filter; requests(); }));
        if ($("catFilter")) {
            $("catFilter").value = requestCategory;
            $("catFilter").addEventListener("change", () => { requestCategory = $("catFilter").value; requests(); });
        }
        bindRowClicks();
    }

    // Parts of a brick model: saved with the request, or one of the sample models
    function brickParts(o) {
        const m = o.item.model || {};
        if (Array.isArray(m.parts)) return m.parts;
        if (m.sample && ModuraSamples.has(m.sample)) return ModuraSamples.get(m.sample);
        return null;
    }

    function printModel(o) {
        const m = o.item.model || {};
        if (m.model && Array.isArray(m.model.parts)) return m.model;
        if (m.sample && ModuraPrintSamples.has(m.sample)) return ModuraPrintSamples.get(m.sample, m.colors || []);
        return null;
    }

    function modelFile(o) {
        const m = o.item.model || {};
        if (o.category === "modular") {
            return { format: "modura-bricks-v1", request: o.id, title: o.item.title, units: "x and z in studs, y in plates", colorChanges: m.colorMap || {}, sizeRatio: m.sizeRatio || 1, parts: brickParts(o) || [] };
        }
        return { format: "modura-print-v1", request: o.id, title: o.item.title, units: "centimeters, y up", material: m.material || detail(o, "Material"), colorChanges: m.colorMap || {}, scale: m.scale || 1, model: printModel(o) };
    }

    function mountViewer(o) {
        const el = $("viewer");
        if (!el) return;
        ModuraModel.load().then(() => {
            if (!$("viewer") || $("viewer") !== el) return;
            el.innerHTML = "";
            if (o.category === "modular") {
                const parts = brickParts(o);
                if (!parts) throw { code: "no_model" };
                viewer = ModuraModel.mount(el, parts, { reduceMotion });
            } else {
                const model = printModel(o);
                if (!model) throw { code: "no_model" };
                viewer = ModuraPrintView.mount(el, model, { reduceMotion });
            }
            viewer.recolor(((o.item.model || {}).colorMap) || {});
        }).catch(() => {
            el.innerHTML = `<img src="${esc(thumbOf(o))}" alt="">`;
            $("viewerNote").textContent = "3D preview isn't available here, showing the design image.";
        });
    }

    function partsListHtml(o) {
        const parts = brickParts(o);
        if (!parts) return "";
        const m = o.item.model || {};
        const est = M.estimateBricks({ parts, mode: "demo", sizeRatio: m.sizeRatio || 1, supplierId: me.id });
        const qty = o.totals.qty || 1;
        return `
            <section class="card">
                <h2>Parts list</h2>
                <p class="sub">${parts.length} model parts matched to ${est.lines.length} catalog parts${qty > 1 ? `, for ${qty} sets` : ""}. Prices from your catalog today.</p>
                ${est.shortages ? `<p class="notice" style="margin-bottom: 10px;"><b>${est.shortages} part${est.shortages > 1 ? "s are" : " is"} short on stock.</b> The estimate added ${M.modularSettings(me.id).backorderDays} days for restocking.</p>` : ""}
                <div class="table-wrap" style="max-height: 320px;"><table class="data">
                    <thead><tr><th>Code</th><th>Part</th><th class="num">Needed</th><th>Stock</th><th class="num">Unit</th><th class="num">Line</th></tr></thead>
                    <tbody>${est.lines.map(l => `<tr>
                        <td>${esc(l.code)}</td><td>${esc(l.name)}${l.exact ? "" : ' <small class="hint">(covers larger parts)</small>'}</td>
                        <td class="num">${l.need * qty}${l.billable > l.need ? ` <small class="hint">min ${l.moq}</small>` : ""}</td>
                        <td>${l.stock >= l.need * qty ? `<span class="stock-ok">In stock (${l.stock})</span>` : `<span class="stock-low">Short (${l.stock})</span>`}</td>
                        <td class="num">${money(l.price)}</td><td class="num">${money(l.cost * qty)}</td></tr>`).join("")}</tbody>
                </table></div>
            </section>`;
    }

    function moneyBox(o) {
        const f = M.finance(o);
        const quoted = o.quote && ["Quote Sent"].includes(o.status);
        const q = o.quote;
        const prod = quoted ? q.production : f.production;
        const ship = quoted ? q.shipping : f.shipping;
        const commission = Math.round(prod * orderRate(o) * 100) / 100;
        return `
            <section class="card">
                <h2>${o.status === "Pending Request" ? "Customer's estimate" : quoted ? "Your quote" : "Order amount"}</h2>
                <p class="sub">${o.status === "Pending Request" ? "Calculated from your prices when the customer sent the request. Not a binding quote." : "Payment: " + esc(M.paymentStatus(o))}</p>
                <div class="money">
                    <div><span>Digital design fee <small class="hint">(to DreamBrixy)</small></span><span>${money(f.designFee)}</span></div>
                    <div><span>Production${o.totals.qty > 1 ? ` (${o.totals.qty} pieces)` : ""}</span><span>${money(prod)}</span></div>
                    <div><span>Shipping</span><span>${money(ship)}</span></div>
                    <div class="sum"><span>Customer pays</span><span>${money(f.designFee + prod + ship)}</span></div>
                    <div class="muted"><span>Platform commission, ${pctOf(orderRate(o))} of production</span><span>−${money(commission)}</span></div>
                    <div class="yours"><span>You receive</span><span>${money(prod - commission + ship)}</span></div>
                </div>
            </section>`;
    }

    function actionBox(o) {
        const est = o.totals;
        if (o.status === "Pending Request") {
            return `
                <section class="card action-box">
                    <h2>Respond to this request</h2>
                    <p class="sub">The customer sees your answer in their orders right away.</p>
                    <div class="btn-row">
                        <button type="button" class="btn" id="acceptBtn">Accept at ${money(est.total)}</button>
                        <button type="button" class="btn secondary" id="quoteBtn">Send a custom quote</button>
                        <button type="button" class="btn danger" id="declineBtn">Decline</button>
                    </div>
                    ${quoteForm(o)}
                    ${declineForm()}
                </section>`;
        }
        if (o.status === "Quote Sent") {
            return `
                <section class="card action-box">
                    <h2>Waiting for the customer</h2>
                    <p class="sub">You quoted ${money((est.designFee || 0) + o.quote.production + o.quote.shipping)}${o.quote.message ? `: “${esc(o.quote.message)}”` : ""}. The customer can accept it in their orders.</p>
                    <div class="btn-row">
                        <button type="button" class="btn secondary" id="quoteBtn">Change the quote</button>
                        <button type="button" class="btn danger" id="declineBtn">Withdraw and decline</button>
                    </div>
                    ${quoteForm(o)}
                    ${declineForm()}
                </section>`;
        }
        const next = M.NEXT[o.status] || [];
        if (next.length) {
            return `
                <section class="card action-box">
                    <h2>Update the order</h2>
                    <p class="sub">Now: ${esc(M.label(o.status))}. The customer sees each step.</p>
                    <div class="btn-row">
                        ${next.map(s => `<button type="button" class="btn${s === next[0] ? "" : " secondary"}" data-status="${esc(s)}">Mark as ${esc(M.label(s))}</button>`).join("")}
                        <button type="button" class="btn danger" id="declineBtn">Cancel order</button>
                    </div>
                    ${declineForm(true)}
                </section>`;
        }
        return `<section class="card"><h2>${o.status === "Delivered" ? "Delivered" : "Cancelled"}</h2><p class="sub" style="margin: 0;">${o.status === "Delivered" ? `Payout: ${esc(M.paymentStatus(o))}.` : esc(o.cancelReason || "This order was cancelled.")}</p></section>`;
    }

    function quoteForm(o) {
        const q = o.quote || {};
        const production = q.production ?? o.totals.production;
        const shipping = q.shipping ?? o.totals.shipping;
        const lead = q.leadDays ?? ((o.item.pricing || {}).leadDays || 3);
        return `
            <form class="quote-form" id="quoteForm" hidden novalidate>
                <div class="field-row">
                    <div><label for="qProd">Production price, all pieces ($)</label><input id="qProd" type="number" min="0" step="0.01" value="${production}"></div>
                    <div><label for="qShip">Shipping ($)</label><input id="qShip" type="number" min="0" step="0.01" value="${shipping}"></div>
                </div>
                <div class="field-row">
                    <div><label for="qLead">Ready in (working days)</label><input id="qLead" type="number" min="1" step="1" value="${lead}"></div>
                    <div><label>Customer pays / you receive</label><p id="qPreview" style="padding: 10px 0; font-weight: 650;"></p></div>
                </div>
                <div><label for="qMsg">Message to the customer</label><textarea id="qMsg" placeholder="For example: we'll use transparent parts for the windows">${esc(q.message && q.message !== "Confirmed at the estimated price." ? q.message : "")}</textarea></div>
                <div class="btn-row"><button type="submit" class="btn">Send quote</button><button type="button" class="btn secondary" id="quoteCancel">Close</button></div>
            </form>`;
    }

    function declineForm(isCancel = false) {
        return `
            <form class="quote-form" id="declineForm" hidden novalidate>
                <label for="dReason">${isCancel ? "Why are you cancelling?" : "Why are you declining?"}</label>
                <select id="dReason">
                    <option>Parts or material out of stock</option>
                    <option>Outside our production capacity</option>
                    <option>We can't produce this design as shown</option>
                    <option>Other</option>
                </select>
                <textarea id="dNote" placeholder="A short note for the customer (optional)"></textarea>
                <div class="btn-row"><button type="submit" class="btn danger">${isCancel ? "Cancel order" : "Decline request"}</button><button type="button" class="btn secondary" id="declineCancel">Close</button></div>
            </form>`;
    }

    function request(id) {
        const o = M.order(id);
        if (!o || !mine(o)) {
            $("view").innerHTML = `<a class="back-link" href="#requests">← All requests</a><p class="notice">This request isn't in your panel.</p>`;
            return;
        }
        const flowIndex = M.FLOW.indexOf(o.status);
        const facts = [
            ["Customer", `${o.customer.name}, ${o.customer.address.split(",").pop().trim()}`],
            ["Customer's words", detail(o, "Your request")],
            ["Designed by", detail(o, "Designed by")],
            ["Quantity", String(o.totals.qty)],
            ["Object", detail(o, "Object")],
            ["Material", detail(o, "Material")],
            ["Size", detail(o, "Size")],
            ["Colors", detail(o, "Colors") || detail(o, "Color palette")],
            ["Color changes", detail(o, "Color changes")],
            ["Estimated weight", detail(o, "Estimated weight")],
            ["Printing time", detail(o, "Printing time")],
            ["Photo", detail(o, "Photo")],
            ["Customer notes", o.notes]
        ].filter(([, v]) => v);

        $("view").innerHTML = `
            <a class="back-link" href="#requests">← All requests</a>
            <div class="view-head">
                <div><h1>${esc(o.id)}</h1><p>${catChip(o.category)} ${chip(o.status)} <span class="hint">Placed ${dateTimeFmt.format(new Date(o.placedAt))}</span></p></div>
                <div class="btn-row"><span class="demo-pill">Demo Mode</span></div>
            </div>
            ${o.status === "Cancelled" ? `<p class="notice" style="margin-bottom: 16px;"><b>Cancelled.</b> ${esc(o.cancelReason || "")}</p>` : `
            <ol class="flow-steps" aria-label="Order progress">${M.FLOW.map((s, i) => `<li class="${i <= flowIndex ? "done" : ""} ${i === flowIndex ? "now" : ""}">${esc(M.label(s))}</li>`).join("")}</ol>`}
            <div class="detail">
                <div class="stack">
                    <section class="card">
                        <h2>${esc(o.item.title)}</h2>
                        <p class="sub">${esc(o.item.description || "")}</p>
                        <div class="viewer" id="viewer"></div>
                        <div class="model-bar" style="margin: 10px 0 0;">
                            <small class="hint" id="viewerNote">3D preview of the customer's design. Drag to turn it.</small>
                            <span class="btn-row"><button type="button" class="btn small secondary" id="copyModel">Copy model file</button><button type="button" class="btn small secondary" id="downloadModel">Download model file</button></span>
                        </div>
                    </section>
                    <section class="card">
                        <h2>Design details</h2>
                        <dl class="facts" style="margin-top: 10px;">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
                    </section>
                    ${o.category === "modular" ? partsListHtml(o) : ""}
                </div>
                <div class="stack">
                    ${actionBox(o)}
                    ${moneyBox(o)}
                    <section class="card">
                        <h2>History</h2>
                        <ol class="timeline" style="margin-top: 10px;">${(o.history || []).slice().reverse().map(h => `<li><span><b>${esc(M.label(h.status))}</b> <small>${dateTimeFmt.format(new Date(h.at))}, by ${h.by === "supplier" ? "you" : "the customer"}${h.note ? `. ${esc(h.note)}` : ""}</small></span></li>`).join("")}</ol>
                    </section>
                </div>
            </div>`;

        mountViewer(o);
        bindRequestActions(o);
    }

    function bindRequestActions(o) {
        const show = (id, on) => { if ($(id)) $(id).hidden = !on; };
        const preview = () => {
            if (!$("qPreview")) return;
            const prod = num($("qProd").value), ship = num($("qShip").value);
            const pays = (o.totals.designFee || 0) + prod + ship;
            const gets = prod - prod * orderRate(o) + ship;
            $("qPreview").textContent = `${money(pays)} / ${money(gets)}`;
        };
        if ($("acceptBtn")) $("acceptBtn").addEventListener("click", () => { M.acceptAtEstimate(o.id); request(o.id); renderNav("requests"); });
        if ($("quoteBtn")) $("quoteBtn").addEventListener("click", () => { show("quoteForm", true); show("declineForm", false); preview(); $("qProd").focus(); });
        if ($("quoteCancel")) $("quoteCancel").addEventListener("click", () => show("quoteForm", false));
        if ($("declineBtn")) $("declineBtn").addEventListener("click", () => { show("declineForm", true); show("quoteForm", false); $("dReason").focus(); });
        if ($("declineCancel")) $("declineCancel").addEventListener("click", () => show("declineForm", false));
        if ($("quoteForm")) {
            $("quoteForm").addEventListener("input", preview);
            $("quoteForm").addEventListener("submit", e => {
                e.preventDefault();
                M.sendQuote(o.id, { production: num($("qProd").value), shipping: num($("qShip").value), leadDays: num($("qLead").value, 1), message: $("qMsg").value.trim() });
                request(o.id);
                renderNav("requests");
            });
        }
        if ($("declineForm")) {
            $("declineForm").addEventListener("submit", e => {
                e.preventDefault();
                const reason = $("dReason").value === "Other" ? ($("dNote").value.trim() || "Other reason") : $("dReason").value + ($("dNote").value.trim() ? `. ${$("dNote").value.trim()}` : "");
                if (o.status === "Pending Request" || o.status === "Quote Sent") M.decline(o.id, reason);
                else M.setStatus(o.id, "Cancelled", reason);
                request(o.id);
                renderNav("requests");
            });
        }
        $("view").querySelectorAll("[data-status]").forEach(b => b.addEventListener("click", () => {
            M.setStatus(o.id, b.dataset.status);
            request(o.id);
        }));
        const fileText = () => JSON.stringify(modelFile(o), null, 2);
        $("copyModel").addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(fileText());
                $("copyModel").textContent = "Copied";
            } catch (e) {
                $("copyModel").textContent = "Couldn't copy";
            }
            setTimeout(() => { if ($("copyModel")) $("copyModel").textContent = "Copy model file"; }, 2000);
        });
        $("downloadModel").addEventListener("click", () => {
            const url = URL.createObjectURL(new Blob([fileText()], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `${o.id}-model.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            $("viewerNote").textContent = "If nothing downloads here, use Copy model file.";
        });
    }

    // ---------- Orders ----------
    let orderFilter = "all";
    function orders() {
        const all = M.forSupplier(me.id);
        const list = all.filter(o => orderFilter === "all" || (orderFilter === "active" ? M.ACTIVE.includes(o.status) : o.status === orderFilter));
        $("view").innerHTML = `
            ${head("Orders", "Change the status as the order moves through your workshop. The customer sees every change in their orders.")}
            <div class="toolbar" role="group" aria-label="Filter orders">
                ${[["all", "All"], ["Pending Request", "Pending Request"], ["Quote Sent", "Quote Sent"], ["active", "Active"], ["Delivered", "Delivered"], ["Cancelled", "Cancelled"]].map(([k, t]) =>
                    `<button type="button" class="chip-filter" data-filter="${esc(k)}" aria-pressed="${orderFilter === k}">${t}</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Order</th><th>Design</th><th>Customer</th><th class="num">Order value</th><th class="num">You receive</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>${list.map(o => {
                    const f = M.finance(o);
                    const next = M.NEXT[o.status] || [];
                    const canCancel = !["Delivered", "Cancelled", "Pending Request", "Quote Sent"].includes(o.status);
                    const control = ["Pending Request", "Quote Sent"].includes(o.status)
                        ? `${chip(o.status)} <a href="#request/${esc(o.id)}">Respond</a>`
                        : next.length || canCancel
                            ? `<select data-set="${esc(o.id)}" aria-label="Status of ${esc(o.id)}" style="width: auto;">
                                <option value="">${esc(M.label(o.status))}</option>
                                ${next.map(s => `<option value="${esc(s)}">→ ${esc(M.label(s))}</option>`).join("")}
                                ${canCancel ? `<option value="Cancelled">→ Cancelled</option>` : ""}
                               </select>`
                            : chip(o.status);
                    return `<tr>
                        <td><a href="#request/${esc(o.id)}"><b>${esc(o.id)}</b></a><br><small class="hint">${fmtDate(o.placedAt)}</small></td>
                        <td><span class="cell-title"><b>${esc(o.item.title)}</b><small>${catChip(o.category)} ${o.totals.qty} pc</small></span></td>
                        <td>${esc(o.customer.name)}</td>
                        <td class="num">${money(f.amount)}</td>
                        <td class="num">${o.status === "Cancelled" ? "–" : money(f.payout)}</td>
                        <td><small>${esc(M.paymentStatus(o))}</small></td>
                        <td>${control}</td></tr>`;
                }).join("") || `<tr><td colspan="7" class="hint">No orders with this status.</td></tr>`}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { orderFilter = b.dataset.filter; orders(); }));
        $("view").querySelectorAll("[data-set]").forEach(sel => sel.addEventListener("change", () => {
            if (!sel.value) return;
            M.setStatus(sel.dataset.set, sel.value, sel.value === "Cancelled" ? "Cancelled by the maker" : "");
            orders();
        }));
    }

    // ---------- Parts catalog (modular) ----------
    let catalogSearch = "";
    let catalogCategory = "all";
    let editing = null;  // part id, "new", or null
    const PART_CATEGORIES = ["Brick", "Plate", "Tile", "Slope", "Round", "Wheel", "Baseplate"];
    const CONNECTIONS = ["Studs and tubes", "Smooth top", "Studs, angled top", "Axle", "Clip", "Hinge", "Studs"];

    function liveBricks() {
        if (!$("liveBricks")) return;
        $("liveBricks").innerHTML = BRICK_CHECKS.map(([key, title]) => {
            const e = M.estimateBricks({ parts: ModuraSamples.get(key), mode: "ai", supplierId: me.id });
            return `<div><span>${esc(title)}</span><b>${money(e.total)}</b><small>Production ${money(e.production)}, shipping ${money(e.shipping)}</small></div>`;
        }).join("");
    }

    function flash(id) {
        const el = $(id);
        if (!el) return;
        el.textContent = "Saved. Customer estimates use the new prices.";
        clearTimeout(el._t);
        el._t = setTimeout(() => { el.textContent = ""; }, 2500);
    }

    function catalog() {
        const rows = M.catalog(me.id);
        const settings = M.modularSettings(me.id);
        const routed = M.supplierFor("modular").id === me.id;
        const list = rows.filter(r => (catalogCategory === "all" || r.category === catalogCategory) &&
            (!catalogSearch || `${r.code} ${r.name} ${r.category}`.toLowerCase().includes(catalogSearch.toLowerCase())));

        $("view").innerHTML = `
            ${head("Parts catalog", "Your modular parts, prices and stock. Customer estimates in the Bricks studio are priced part by part from this list.", `<button type="button" class="btn" id="addPart">Add part</button>`)}
            <div class="grid-2">
                <section class="card">
                    <h2>Kit and shipping</h2>
                    <p class="sub">Added to every modular order you produce.</p>
                    <div class="settings-row">
                        <div><label for="kitFee">Kit packing and instructions ($)</label><input id="kitFee" type="number" min="0" step="0.1" value="${settings.kitFee}"></div>
                        <div><label for="shipBase">Shipping per order ($)</label><input id="shipBase" type="number" min="0" step="0.1" value="${settings.shipBase}"></div>
                        <div><label for="backorder">Extra days when a part is short</label><input id="backorder" type="number" min="0" step="1" value="${settings.backorderDays}"></div>
                    </div>
                    <p class="saved-flash" id="settingsSaved" aria-live="polite"></p>
                </section>
                <section class="card">
                    <h2>Live price check</h2>
                    <p class="sub">${routed ? "What customers see right now for these sample designs" : "With your prices. Turn on requests in Company profile so customers see them."}</p>
                    <div class="live-check" id="liveBricks"></div>
                </section>
            </div>
            <section class="card editor" id="editor" hidden></section>
            <div class="toolbar">
                <input type="search" id="partSearch" placeholder="Search code or name" value="${esc(catalogSearch)}" aria-label="Search parts">
                <select id="partCat" style="width: auto; margin: 0;" aria-label="Category">
                    <option value="all">All categories</option>${PART_CATEGORIES.map(c => `<option${c === catalogCategory ? " selected" : ""}>${c}</option>`).join("")}
                </select>
                <span class="spacer"></span>
                <span class="saved-flash" id="rowSaved" aria-live="polite"></span>
                <span class="hint">${rows.length} parts</span>
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th></th><th>Code</th><th>Part</th><th>Size</th><th>Colors and material</th><th class="num">Stock</th><th class="num">Unit price ($)</th><th class="num">Min. order</th><th class="num">Prep</th><th class="num">Ship / pc</th><th></th></tr></thead>
                <tbody>${list.map(r => `
                    <tr>
                        <td><img class="thumb" src="${esc(M.partImage(r, r.category === "Baseplate" ? "#2EAD5B" : r.category === "Tile" ? "#2F6FED" : r.category === "Slope" ? "#FF8A1F" : "#D9363E"))}" alt=""></td>
                        <td style="white-space: nowrap;"><b>${esc(r.code)}</b></td>
                        <td><span class="cell-title"><b>${esc(r.name)}</b><small>${esc(r.category)}, ${esc(r.connection)}</small></span></td>
                        <td style="white-space: nowrap;">${r.category === "Wheel" ? `⌀ ${r.w} studs` : `${r.w} × ${r.d}`}<br><small class="hint">${r.category === "Wheel" ? "wheel" : r.h === 3 ? "1 brick high" : r.h % 3 === 0 ? `${r.h / 3} bricks high` : `${r.h} plate${r.h > 1 ? "s" : ""} high`}</small></td>
                        <td><small>${esc(r.colors)}<br><span class="hint">${esc(r.material)}</span></small></td>
                        <td class="num"><input type="number" min="0" step="1" value="${r.stock}" data-field="stock" data-id="${esc(r.id)}" aria-label="Stock of ${esc(r.code)}">${r.stock < 100 ? '<br><small class="stock-low">Low</small>' : ""}</td>
                        <td class="num"><input type="number" min="0" step="0.01" value="${r.price}" data-field="price" data-id="${esc(r.id)}" aria-label="Unit price of ${esc(r.code)}"></td>
                        <td class="num">${r.moq}</td>
                        <td class="num">${r.prepDays} d</td>
                        <td class="num">$${Number(r.shipFee).toFixed(3)}</td>
                        <td class="num" style="white-space: nowrap;"><button type="button" class="btn small secondary" data-edit="${esc(r.id)}">Edit</button> <button type="button" class="btn small danger" data-del="${esc(r.id)}">Delete</button></td>
                    </tr>`).join("") || `<tr><td colspan="11" class="hint">No parts match. Add one with Add part.</td></tr>`}</tbody>
            </table></div>`;

        liveBricks();
        const saveSettings = () => {
            M.saveModularSettings(me.id, { kitFee: num($("kitFee").value), shipBase: num($("shipBase").value), backorderDays: Math.round(num($("backorder").value)) });
            liveBricks();
            flash("settingsSaved");
        };
        ["kitFee", "shipBase", "backorder"].forEach(id => $(id).addEventListener("change", saveSettings));
        $("partSearch").addEventListener("input", () => { catalogSearch = $("partSearch").value; typing = true; catalog(); $("partSearch").focus(); $("partSearch").setSelectionRange(catalogSearch.length, catalogSearch.length); typing = false; });
        $("partCat").addEventListener("change", () => { catalogCategory = $("partCat").value; catalog(); });
        $("addPart").addEventListener("click", () => openEditor("new"));
        $("view").querySelectorAll("[data-field]").forEach(input => input.addEventListener("change", () => {
            const all = M.catalog(me.id);
            const row = all.find(r => r.id === input.dataset.id);
            if (!row) return;
            row[input.dataset.field] = input.dataset.field === "stock" ? Math.round(num(input.value)) : Math.round(num(input.value) * 100) / 100;
            M.saveCatalog(me.id, all);
            liveBricks();
            flash("rowSaved");
        }));
        $("view").querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => openEditor(b.dataset.edit)));
        $("view").querySelectorAll("[data-del]").forEach(b => {
            let armed = false;
            b.addEventListener("click", () => {
                if (!armed) {
                    armed = true;
                    b.textContent = "Confirm";
                    setTimeout(() => { armed = false; if (b.isConnected) b.textContent = "Delete"; }, 3000);
                    return;
                }
                M.saveCatalog(me.id, M.catalog(me.id).filter(r => r.id !== b.dataset.del));
                catalog();
                flash("rowSaved");
            });
        });
        if (editing) openEditor(editing);
    }

    function openEditor(id) {
        editing = id;
        const rows = M.catalog(me.id);
        const r = id === "new"
            ? { code: "", name: "", category: "Brick", w: 2, d: 2, h: 3, colors: "18 standard colors", material: "ABS", connection: "Studs and tubes", stock: 1000, price: 0.1, moq: 10, prepDays: 1, shipFee: 0.004, image: null }
            : rows.find(x => x.id === id);
        if (!r) { editing = null; return; }
        const ed = $("editor");
        ed.hidden = false;
        ed.innerHTML = `
            <h2>${id === "new" ? "Add a part" : `Edit ${esc(r.code)}`}</h2>
            <p class="sub">Customers' estimates use these values as soon as you save.</p>
            <form id="partForm" novalidate>
                <div class="editor-grid">
                    <div><label for="pCode">Part code</label><input id="pCode" value="${esc(r.code)}" required></div>
                    <div class="wide"><label for="pName">Part name</label><input id="pName" value="${esc(r.name)}" required></div>
                    <div><label for="pCat">Category</label><select id="pCat">${PART_CATEGORIES.map(c => `<option${c === r.category ? " selected" : ""}>${c}</option>`).join("")}</select></div>
                    <div><label for="pW">Width (studs)</label><input id="pW" type="number" min="1" max="48" step="1" value="${r.w}"></div>
                    <div><label for="pD">Length (studs)</label><input id="pD" type="number" min="1" max="48" step="1" value="${r.d}"></div>
                    <div><label for="pH">Height (plates; brick = 3)</label><input id="pH" type="number" min="0" max="9" step="1" value="${r.h}"></div>
                    <div><label for="pConn">Connection type</label><select id="pConn">${CONNECTIONS.map(c => `<option${c === r.connection ? " selected" : ""}>${c}</option>`).join("")}</select></div>
                    <div class="wide"><label for="pColors">Colors</label><input id="pColors" value="${esc(r.colors)}"></div>
                    <div><label for="pMat">Material</label><input id="pMat" value="${esc(r.material)}"></div>
                    <div><label for="pStock">Stock</label><input id="pStock" type="number" min="0" step="1" value="${r.stock}"></div>
                    <div><label for="pPrice">Unit price ($)</label><input id="pPrice" type="number" min="0" step="0.01" value="${r.price}"></div>
                    <div><label for="pMoq">Minimum order</label><input id="pMoq" type="number" min="1" step="1" value="${r.moq}"></div>
                    <div><label for="pPrep">Preparation (days)</label><input id="pPrep" type="number" min="0" step="1" value="${r.prepDays}"></div>
                    <div><label for="pShip">Shipping per piece ($)</label><input id="pShip" type="number" min="0" step="0.001" value="${r.shipFee}"></div>
                    <div class="wide"><label for="pImg">Picture <span class="hint">(optional, a drawing is made if empty)</span></label>
                        <div class="part-preview"><img id="pPreview" src="" alt=""><input id="pImg" type="file" accept="image/png,image/jpeg,image/webp" style="margin: 0;"></div></div>
                </div>
                <p id="partError" class="form-error" role="alert" hidden style="color: var(--error); margin-top: 10px;"></p>
                <div class="btn-row" style="margin-top: 14px;">
                    <button type="submit" class="btn">${id === "new" ? "Add part" : "Save changes"}</button>
                    <button type="button" class="btn secondary" id="partCancel">Cancel</button>
                    ${r.image ? `<button type="button" class="btn secondary" id="pImgClear">Remove picture</button>` : ""}
                </div>
            </form>`;
        let image = r.image || null;
        const preview = () => {
            $("pPreview").src = M.partImage({ image, category: $("pCat").value, w: num($("pW").value, 1), d: num($("pD").value, 1), h: num($("pH").value) }, "#D9363E");
        };
        preview();
        $("partForm").addEventListener("input", preview);
        $("partForm").addEventListener("change", preview);
        $("pImg").addEventListener("change", () => {
            const file = $("pImg").files[0];
            if (!file) return;
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
                const c = document.createElement("canvas");
                const k = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
                c.width = Math.round(img.naturalWidth * k);
                c.height = Math.round(img.naturalHeight * k);
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                image = c.toDataURL("image/jpeg", 0.8);
                URL.revokeObjectURL(url);
                preview();
            };
            img.src = url;
        });
        if ($("pImgClear")) $("pImgClear").addEventListener("click", () => { image = null; preview(); });
        $("partCancel").addEventListener("click", () => { editing = null; ed.hidden = true; });
        $("partForm").addEventListener("submit", e => {
            e.preventDefault();
            const code = $("pCode").value.trim(), name = $("pName").value.trim();
            if (!code || !name) {
                $("partError").textContent = "Add a part code and a part name.";
                $("partError").hidden = false;
                return;
            }
            const all = M.catalog(me.id);
            if (all.some(x => x.code.toLowerCase() === code.toLowerCase() && x.id !== r.id)) {
                $("partError").textContent = `The code ${code} is already in your catalog.`;
                $("partError").hidden = false;
                return;
            }
            const next = {
                id: r.id || "part-" + Math.random().toString(36).slice(2, 8), code, name, category: $("pCat").value,
                w: Math.round(num($("pW").value, 1)), d: Math.round(num($("pD").value, 1)), h: Math.round(num($("pH").value)),
                colors: $("pColors").value.trim() || "18 standard colors", material: $("pMat").value.trim() || "ABS", connection: $("pConn").value,
                stock: Math.round(num($("pStock").value)), price: Math.round(num($("pPrice").value) * 100) / 100,
                moq: Math.round(num($("pMoq").value, 1)), prepDays: Math.round(num($("pPrep").value)), shipFee: num($("pShip").value), image
            };
            const i = all.findIndex(x => x.id === next.id);
            if (i >= 0) all[i] = next; else all.unshift(next);
            M.saveCatalog(me.id, all);
            editing = null;
            catalog();
            flash("rowSaved");
        });
        ed.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
        $("pCode").focus({ preventScroll: true });
    }

    // ---------- 3D printing settings ----------
    function livePrint() {
        if (!$("livePrint")) return;
        $("livePrint").innerHTML = PRINT_CHECKS.map(c => {
            const st = M.printSettings(me.id);
            const mat = st.materials.find(m => m.name === c.material);
            const off = !mat || !mat.enabled || !st.technologies[mat.tech].enabled;
            if (off) return `<div><span>${esc(c.title)}, ${esc(c.material)}</span><b>–</b><small>You don't offer ${esc(c.material)} right now</small></div>`;
            const e = M.estimatePrint({ material: c.material, volume: c.volume, area: c.area, heightCm: c.h, colorCount: c.colors, mode: "ai", supplierId: me.id });
            return `<div><span>${esc(c.title)}, ${esc(c.material)}</span><b>${money(e.total)}</b><small>${Math.round(e.grams)} g, ${e.hours.toFixed(1)} h, production ${money(e.production)}</small></div>`;
        }).join("");
    }

    function printing() {
        const st = M.printSettings(me.id);
        const routed = M.supplierFor("printing").id === me.id;
        const TECH_INFO = {
            FDM: "Melted filament, layer by layer. Cheap and strong.",
            SLA: "Resin hardened by light. Finest details.",
            SLS: "Nylon powder fused by a laser. Strong parts, no supports."
        };
        $("view").innerHTML = `
            ${head("3D printing", "Your printers, materials and fees. Customer estimates in the Print studio are calculated from these values.")}
            <section class="card" style="margin-bottom: 16px;">
                <h2>Live price check</h2>
                <p class="sub">${routed ? "What customers see right now for these sample designs" : "With your prices. Turn on requests in Company profile so customers see them."}</p>
                <div class="live-check" id="livePrint"></div>
                <p class="saved-flash" id="printSaved" aria-live="polite" style="margin-top: 8px;"></p>
            </section>
            <section class="card" style="margin-bottom: 16px;">
                <h2>Print technologies</h2>
                <p class="sub">Build volume limits the largest size a customer can choose.</p>
                <div class="tech-cards">
                    ${Object.entries(st.technologies).map(([name, t]) => `
                        <div class="tech-card${t.enabled ? " on" : ""}">
                            <header><h3>${name}</h3><label class="switch"><input type="checkbox" data-tech="${name}" data-k="enabled"${t.enabled ? " checked" : ""}> Offered</label></header>
                            <p>${TECH_INFO[name]}</p>
                            <div><label>Max print size, cm (W × D × H)</label>
                                <div class="mini">
                                    <input type="number" min="1" step="1" value="${t.build.w}" data-tech="${name}" data-k="build.w" aria-label="${name} width">
                                    <input type="number" min="1" step="1" value="${t.build.d}" data-tech="${name}" data-k="build.d" aria-label="${name} depth">
                                    <input type="number" min="1" step="1" value="${t.build.h}" data-tech="${name}" data-k="build.h" aria-label="${name} height">
                                </div></div>
                            <div class="mini" style="grid-template-columns: 1fr 1fr;">
                                <div><label for="h-${name}">Printer hour ($)</label><input id="h-${name}" type="number" min="0" step="0.1" value="${t.hourly}" data-tech="${name}" data-k="hourly"></div>
                                <div><label for="f-${name}">Finishing ($)</label><input id="f-${name}" type="number" min="0" step="0.5" value="${t.finishing}" data-tech="${name}" data-k="finishing"></div>
                            </div>
                        </div>`).join("")}
                </div>
            </section>
            <section class="card" style="margin-bottom: 16px;">
                <h2>Materials and colors</h2>
                <p class="sub">Customers can only pick materials you offer, in the colors you stock.</p>
                <div class="table-wrap"><table class="data">
                    <thead><tr><th>Offered</th><th>Material</th><th>Technology</th><th class="num">Price per gram ($)</th><th>Colors in stock</th></tr></thead>
                    <tbody>${st.materials.map((m, i) => `
                        <tr>
                            <td><label class="switch"><input type="checkbox" data-mat="${i}" data-k="enabled"${m.enabled ? " checked" : ""} aria-label="Offer ${esc(m.name)}"></label></td>
                            <td><b>${esc(m.name)}</b>${st.technologies[m.tech].enabled ? "" : `<br><small class="stock-low">${m.tech} is off</small>`}</td>
                            <td>${m.tech}</td>
                            <td class="num"><input type="number" min="0" step="0.001" value="${m.perGram}" data-mat="${i}" data-k="perGram" aria-label="Price per gram of ${esc(m.name)}"><br><small class="hint">${money(m.perGram * 1000)} / kg</small></td>
                            <td><div class="color-toggles">${M.ALL_COLORS.map(c => `<button type="button" class="color-toggle" style="background: ${COLOR_HEX[c]}" data-mat="${i}" data-color="${esc(c)}" aria-pressed="${m.colors.includes(c)}" title="${esc(c)}" aria-label="${esc(c)} for ${esc(m.name)}"></button>`).join("")}</div></td>
                        </tr>`).join("")}</tbody>
                </table></div>
            </section>
            <section class="card">
                <h2>Fees, capacity and shipping</h2>
                <p class="sub">Every print costs at least the minimum production fee.</p>
                <div class="settings-row">
                    <div><label for="minFee">Minimum production fee ($)</label><input id="minFee" type="number" min="0" step="0.5" value="${st.minFee}" data-gen="minFee"></div>
                    <div><label for="paint">Painting, per extra color ($)</label><input id="paint" type="number" min="0" step="0.5" value="${st.paintingPerColor}" data-gen="paintingPerColor"></div>
                    <div><label for="cap">Daily capacity (printer hours)</label><input id="cap" type="number" min="1" step="1" value="${st.dailyCapacityHours}" data-gen="dailyCapacityHours"></div>
                    <div><label for="lead">Base production time (days)</label><input id="lead" type="number" min="0" step="1" value="${st.leadDays}" data-gen="leadDays"></div>
                    <div><label for="pship">Shipping per order ($)</label><input id="pship" type="number" min="0" step="0.1" value="${st.shipping}" data-gen="shipping"></div>
                </div>
            </section>`;

        livePrint();
        const save = s => { M.savePrintSettings(me.id, s); livePrint(); flash("printSaved"); };
        $("view").querySelectorAll("[data-tech]").forEach(input => input.addEventListener("change", () => {
            const s = M.printSettings(me.id);
            const t = s.technologies[input.dataset.tech];
            const k = input.dataset.k;
            if (k === "enabled") t.enabled = input.checked;
            else if (k.startsWith("build.")) t.build[k.split(".")[1]] = num(input.value, 1);
            else t[k] = num(input.value);
            save(s);
            input.closest(".tech-card").classList.toggle("on", t.enabled);
            if (k === "enabled") printing();
        }));
        $("view").querySelectorAll("input[data-mat]").forEach(input => input.addEventListener("change", () => {
            const s = M.printSettings(me.id);
            const m = s.materials[+input.dataset.mat];
            if (input.dataset.k === "enabled") m.enabled = input.checked;
            else m.perGram = num(input.value);
            save(s);
            if (input.dataset.k === "perGram") printing();
        }));
        $("view").querySelectorAll("button[data-color]").forEach(b => b.addEventListener("click", () => {
            const s = M.printSettings(me.id);
            const m = s.materials[+b.dataset.mat];
            const c = b.dataset.color;
            if (m.colors.includes(c)) {
                if (m.colors.length === 1) return;   // keep at least one color
                m.colors = m.colors.filter(x => x !== c);
            } else {
                m.colors.push(c);
            }
            b.setAttribute("aria-pressed", String(m.colors.includes(c)));
            save(s);
        }));
        $("view").querySelectorAll("[data-gen]").forEach(input => input.addEventListener("change", () => {
            const s = M.printSettings(me.id);
            s[input.dataset.gen] = num(input.value, input.dataset.gen === "dailyCapacityHours" ? 1 : 0);
            save(s);
        }));
    }

    // ---------- Earnings ----------
    function earnings() {
        const s = M.stats(me.id);
        const rows = s.list.filter(o => !["Pending Request", "Quote Sent"].includes(o.status));
        const sold = rows.filter(o => o.status !== "Cancelled");
        const total = k => sold.reduce((a, o) => a + M.finance(o)[k], 0);
        const ex = sold[0];
        const exF = ex ? M.finance(ex) : null;
        $("view").innerHTML = `
            ${head("Earnings and commission", `The digital design fee belongs to DreamBrixy. The physical product belongs to you, minus the platform commission (${myPct()} on your plan). Shipping goes to you.`)}
            <div class="kpis">
                <div class="kpi"><span>Sales volume</span><b>${money(total("amount"))}</b><small>${sold.length} accepted orders</small></div>
                <div class="kpi"><span>Design fees, to DreamBrixy</span><b>${money(total("designFee"))}</b><small>AI design and 3D preview</small></div>
                <div class="kpi"><span>Commission, to DreamBrixy</span><b>${money(total("commission"))}</b><small>On ${money(total("production"))} product sales</small></div>
                <div class="kpi mine"><span>Your earnings</span><b>${money(total("payout"))}</b><small>Incl. ${money(total("shipping"))} shipping</small></div>
            </div>
            ${ex ? `
            <section class="card" style="margin-bottom: 16px;">
                <h2>How one order splits: ${esc(ex.id)}</h2>
                <p class="sub">${esc(ex.item.title)}, ${money(exF.amount)} paid by the customer</p>
                <div class="split-bar" role="img" aria-label="Order split">
                    <span style="flex: ${exF.payout}; background: var(--chart-mine)" data-tip="You: ${money(exF.payout)}"></span>
                    <span style="flex: ${exF.commission}; background: var(--chart-platform)" data-tip="Commission: ${money(exF.commission)}"></span>
                    <span style="flex: ${exF.designFee}; background: var(--line)" data-tip="Design fee: ${money(exF.designFee)}"></span>
                </div>
                <div class="split-rows">
                    <div><i style="background: var(--chart-mine)"></i><span>To you<small>Product ${money(exF.production)} − commission ${money(exF.commission)} + shipping ${money(exF.shipping)}</small></span><b>${money(exF.payout)}</b></div>
                    <div><i style="background: var(--chart-platform)"></i><span>Platform commission<small>${pctOf(exF.rate)} of the product price</small></span><b>${money(exF.commission)}</b></div>
                    <div><i style="background: var(--line)"></i><span>Digital design fee<small>Belongs to DreamBrixy</small></span><b>${money(exF.designFee)}</b></div>
                </div>
            </section>` : ""}
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Order</th><th>Status</th><th class="num">Order value</th><th class="num">Design fee<br><small>to DreamBrixy</small></th><th class="num">Product</th><th class="num">Commission<br><small>by plan</small></th><th class="num">Shipping</th><th class="num">You receive</th><th>Payment</th></tr></thead>
                <tbody>${rows.map(o => {
                    const f = M.finance(o);
                    const x = o.status === "Cancelled";
                    return `<tr>
                        <td><a href="#request/${esc(o.id)}"><b>${esc(o.id)}</b></a><br><small class="hint">${fmtDate(o.placedAt)}</small></td>
                        <td>${chip(o.status)}</td>
                        <td class="num">${x ? "–" : money(f.amount)}</td>
                        <td class="num">${x ? "–" : money(f.designFee)}</td>
                        <td class="num">${x ? "–" : money(f.production)}</td>
                        <td class="num">${x ? "–" : "−" + money(f.commission)}</td>
                        <td class="num">${x ? "–" : money(f.shipping)}</td>
                        <td class="num"><b>${x ? "–" : money(f.payout)}</b></td>
                        <td><small>${esc(M.paymentStatus(o))}</small></td></tr>`;
                }).join("")}</tbody>
                <tfoot><tr><td colspan="2"><b>Total</b></td><td class="num"><b>${money(total("amount"))}</b></td><td class="num">${money(total("designFee"))}</td><td class="num">${money(total("production"))}</td><td class="num">−${money(total("commission"))}</td><td class="num">${money(total("shipping"))}</td><td class="num"><b>${money(total("payout"))}</b></td><td></td></tr></tfoot>
            </table></div>
            <p class="hint" style="margin-top: 10px;">Demo Mode: payments are simulated. In a live version the platform holds the customer's payment from quote acceptance until delivery, then pays the maker out.</p>`;
        bindTips($("view"));
    }

    // ---------- Partnership plans ----------
    function plans() {
        const PLANS = ModuraPlatform.plans();
        $("view").innerHTML = `
            ${head("Partnership plans", "Three ways to work with DreamBrixy. These show future revenue models: example prices, nothing is charged in this demo.")}
            <div class="plans">
                ${PLANS.map(p => `
                    <section class="plan${me.plan === p.id ? " current" : ""}" aria-labelledby="plan-${p.id}">
                        ${me.plan === p.id ? `<span class="studio-tag panel-tag" style="align-self: flex-start;">Your plan</span>` : ""}
                        <h2 id="plan-${p.id}">${p.name}</h2>
                        <p class="price">${p.price} <small>${p.per}</small></p>
                        <p class="who-for">${p.who}</p>
                        <ul>${p.points.map(x => `<li>${x}</li>`).join("")}</ul>
                        ${me.plan === p.id ? `<button type="button" class="btn secondary" disabled>Current plan</button>`
                            : p.id === "enterprise" ? `<button type="button" class="btn secondary" data-contact>Request a demo call</button>`
                            : `<button type="button" class="btn${p.id === "business" ? "" : " secondary"}" data-plan="${p.id}">${p.id === "business" ? "Start a 30-day trial" : "Switch to this plan"}</button>`}
                    </section>`).join("")}
            </div>
            <p class="notice" id="planNote" style="margin-top: 16px;" hidden></p>`;
        $("view").querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => {
            me.plan = b.dataset.plan;
            M.saveSupplier(me);
            plans();
            $("planNote").innerHTML = `<b>Plan changed in Demo Mode.</b> Nothing is charged. New requests use the ${myPct()} commission of this plan; earlier orders keep their rate.`;
            $("planNote").hidden = false;
        }));
        $("view").querySelectorAll("[data-contact]").forEach(b => b.addEventListener("click", () => {
            ModuraPlatform.addLead("enterprise", { company: me.company, name: me.contact, email: me.email, country: me.country, interest: ["White label", "API"], message: "Requested from the partner panel" });
            $("planNote").innerHTML = "<b>Demo Mode: request saved for the admin dashboard.</b> Nobody is contacted. In a live version the DreamBrixy team would get in touch about licensing and API access.";
            $("planNote").hidden = false;
        }));
    }

    // ---------- Company profile ----------
    function profile() {
        const routed = c => M.supplierFor(c) && M.supplierFor(c).id === me.id;
        $("view").innerHTML = `
            ${head("Company profile", "Your details and which customer requests you receive.")}
            <div class="grid-2">
                <form class="card" id="profileForm" novalidate>
                    <h2>Company details</h2>
                    <p class="sub">Shown to customers on their orders.</p>
                    <label for="fCompany">Company name</label><input id="fCompany" value="${esc(me.company)}" required>
                    <div class="field-row">
                        <div><label for="fContact">Contact person</label><input id="fContact" value="${esc(me.contact)}" required></div>
                        <div><label for="fPhone">Phone</label><input id="fPhone" value="${esc(me.phone)}"></div>
                    </div>
                    <label for="fEmail">Email</label><input id="fEmail" type="email" value="${esc(me.email)}" required>
                    <div class="field-row">
                        <div><label for="fCountry">Country</label><input id="fCountry" value="${esc(me.country)}"></div>
                        <div><label for="fCity">City</label><input id="fCity" value="${esc(me.city)}"></div>
                    </div>
                    <label for="fAbout">About</label><textarea id="fAbout">${esc(me.about || "")}</textarea>
                    <fieldset style="margin-bottom: 16px;"><legend style="font-size: 1rem; margin-bottom: 8px;">What you produce</legend>
                        <label class="switch" style="margin-bottom: 8px;"><input type="checkbox" id="fModular"${me.categories.includes("modular") ? " checked" : ""}> Modular Building</label><br>
                        <label class="switch"><input type="checkbox" id="fPrinting"${me.categories.includes("printing") ? " checked" : ""}> 3D Printing</label>
                    </fieldset>
                    <p id="profileError" role="alert" hidden style="color: var(--error); margin-bottom: 10px;"></p>
                    <div class="btn-row"><button type="submit" class="btn">Save profile</button><span class="saved-flash" id="profileSaved" aria-live="polite"></span></div>
                </form>
                <div class="stack">
                    <section class="card">
                        <h2>Receive new customer requests</h2>
                        <p class="sub">${M.isActive(me) ? "Customers compare all approved makers. The partner switched on here is the default maker for a category, whose prices the studios show first." : "Available once DreamBrixy approves your account."}</p>
                        ${["modular", "printing"].filter(c => me.categories.includes(c)).map(c => `
                            <div class="money" style="margin-bottom: 12px;"><div>
                                <span><b>${M.CATEGORIES[c].name}</b><br><small class="hint">Now: ${esc(M.supplierFor(c).company)}</small></span>
                                <label class="switch"><input type="checkbox" data-route="${c}"${routed(c) ? " checked" : ""}${M.isActive(me) ? "" : " disabled"} aria-label="Receive ${M.CATEGORIES[c].name} requests"></label>
                            </div></div>`).join("")}
                    </section>
                    <section class="card">
                        <h2>Account</h2>
                        <p class="sub">Partner since ${fmtDate(me.joined)}. Plan: ${esc({ marketplace: "Marketplace Partner", business: "Business SaaS", enterprise: "Enterprise / White Label" }[me.plan] || me.plan)}.</p>
                        <button type="button" class="btn secondary" id="signOut2">Sign out</button>
                        <label for="asMaker" style="margin-top: 16px;">Demo Mode: view the panel as another maker</label>
                        <select id="asMaker">${M.suppliers().map(x => `<option value="${esc(x.id)}"${x.id === me.id ? " selected" : ""}>${esc(x.company)}${M.isActive(x) ? "" : ` (${esc(x.approval)})`}</option>`).join("")}</select>
                    </section>
                </div>
            </div>`;
        $("view").querySelectorAll("[data-route]").forEach(input => input.addEventListener("change", () => {
            M.setRouting(me.id, input.dataset.route, input.checked);
            profile();
        }));
        $("signOut2").addEventListener("click", signOut);
        $("asMaker").addEventListener("change", () => { M.signIn($("asMaker").value); location.hash = "overview"; route(); });
        $("profileForm").addEventListener("submit", e => {
            e.preventDefault();
            const cats = [$("fModular").checked && "modular", $("fPrinting").checked && "printing"].filter(Boolean);
            if (!$("fCompany").value.trim() || !$("fContact").value.trim() || !$("fEmail").checkValidity() || !cats.length) {
                $("profileError").textContent = "Add a company name, contact person, a valid email and at least one category.";
                $("profileError").hidden = false;
                return;
            }
            $("profileError").hidden = true;
            Object.assign(me, {
                company: $("fCompany").value.trim(), contact: $("fContact").value.trim(), phone: $("fPhone").value.trim(),
                email: $("fEmail").value.trim(), country: $("fCountry").value.trim(), city: $("fCity").value.trim(), about: $("fAbout").value.trim(),
                categories: cats
            });
            for (const c of ["modular", "printing"]) if (!cats.includes(c) && me.routes && me.routes[c]) { me.routes[c] = false; }
            M.saveSupplier(me);
            if (cats.includes("modular") && !M.catalog(me.id).length) M.saveCatalog(me.id, M.catalogTemplate(1));
            if (cats.includes("printing")) M.savePrintSettings(me.id, M.printSettings(me.id));
            M.setRouting(me.id, "modular", !!(me.routes && me.routes.modular));
            signedIn();
            renderNav("profile");
            $("profileSaved").textContent = "Saved";
            setTimeout(() => { if ($("profileSaved")) $("profileSaved").textContent = ""; }, 2000);
        });
    }

    function signOut() {
        M.signOut();
        disposeViewer();
        location.hash = "";
        route();
    }

    // ---------- Start ----------
    $("gateDemo").addEventListener("click", () => { M.signInDemo(); route(); });
    // sign in with a partner account created in this browser (Demo Mode: email only, no password)
    $("gateLogin").addEventListener("submit", event => {
        event.preventDefault();
        if (!M.signInWithEmail($("gateEmail").value)) {
            $("gateError").textContent = "No partner account with this email in this browser. Create one on the For makers page, or use the demo supplier.";
            $("gateError").hidden = false;
            return;
        }
        $("gateError").hidden = true;
        route();
    });
    $("gateEmail").addEventListener("input", () => { $("gateError").hidden = true; });
    $("signOut").addEventListener("click", signOut);
    window.addEventListener("hashchange", () => { route(); $("view").focus({ preventScroll: true }); window.scrollTo(0, 0); });
    // another tab (the customer side) changed the shared data: refresh views that only show data
    M.onChange(() => {
        const name = (location.hash.replace("#", "") || "overview").split("/")[0];
        if (typing || !["overview", "welcome", "requests", "request", "orders", "earnings"].includes(name)) return;
        const active = document.activeElement;
        if (active && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) return;
        route();
    });
    route();
}
