/*
 * DreamBrixy admin dashboard (Demo Mode): users, maker approvals, orders, commission and fees,
 * subscriptions, leads and platform revenue. Reads and changes the shared demo data in this browser.
 */
{
    const M = ModuraMarket;
    const P = ModuraPlatform;
    const $ = id => document.getElementById(id);
    const esc = Modura.escape;
    const money = Modura.money;
    const DAY = 86400000;
    const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
    const shortFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const pct = r => `${Math.round(r * 1000) / 10}%`;
    const sold = o => o.type === "digital" || !["Pending Request", "Quote Sent", "Cancelled"].includes(o.status);
    const city = o => String((o.customer && o.customer.address) || "").split(",").pop().trim();
    const makerName = id => (M.supplier(id) || {}).company || "–";
    const planName = id => (M.PLANS[id] || {}).name || id;

    function head(title, text) {
        return `<div class="view-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div><div class="btn-row"><span class="demo-pill">Demo Mode</span></div></div>`;
    }

    // ---------- Money ----------
    function revenue() {
        const list = M.orders().filter(sold);
        const sum = f => Math.round(list.reduce((s, o) => s + f(o), 0) * 100) / 100;
        const physical = list.filter(o => o.type !== "digital");
        const digital = list.filter(o => o.type === "digital");
        const st = M.settings();
        const prem = P.premium();
        const subs = M.suppliers().filter(M.isActive).reduce((s, x) => s + (st.planPrices[x.plan] || 0), 0)
            + (prem ? (prem.period === "yearly" ? st.premium.yearly / 12 : st.premium.monthly) : 0);
        return {
            list, physical, digital,
            gmv: sum(o => M.finance(o).amount),
            designFees: Math.round(physical.reduce((s, o) => s + M.finance(o).designFee, 0) * 100) / 100,
            commission: sum(o => M.finance(o).commission),
            digitalSales: Math.round(digital.reduce((s, o) => s + M.finance(o).amount, 0) * 100) / 100,
            payouts: sum(o => M.finance(o).payout),
            subscriptions: subs
        };
    }

    // ---------- Shell ----------
    const VIEWS = [
        ["overview", "Overview"], ["users", "Users"], ["makers", "Maker approvals"], ["orders", "Orders"], "-",
        ["fees", "Commission and fees"], ["subscriptions", "Subscriptions"], ["leads", "Business leads"]
    ];

    function signedIn() {
        const on = P.adminSession();
        $("gate").hidden = on;
        $("app").hidden = !on;
        $("who").hidden = !on;
        return on;
    }

    function renderNav(current) {
        const pending = M.suppliers().filter(s => s.approval === "pending").length;
        const newLeads = P.leads().filter(l => l.status === "New").length;
        const counts = { makers: pending, leads: newLeads };
        $("side").innerHTML = VIEWS.map(v => v === "-" ? "<hr>" :
            `<a href="#${v[0]}"${current === v[0] ? ' aria-current="page"' : ""}>${v[1]}${counts[v[0]] ? `<span class="count">${counts[v[0]]}</span>` : ""}</a>`).join("");
    }

    function route() {
        if (!signedIn()) return;
        const name = (location.hash.replace("#", "") || "overview").split("/")[0];
        const views = { overview, users, makers, orders, fees, subscriptions, leads };
        const key = views[name] ? name : "overview";
        renderNav(key);
        views[key]();
    }

    // ---------- Overview ----------
    function overview() {
        const r = revenue();
        const platformTotal = r.designFees + r.commission + r.digitalSales;
        const pending = M.suppliers().filter(s => s.approval === "pending");
        const openOrders = M.orders().filter(o => ["Pending Request", "Quote Sent"].includes(o.status)).length;
        $("view").innerHTML = `
            ${head("Platform overview", "DreamBrixy earns from its design software: design fees, digital design packs, commission on orders made by partner makers, and software subscriptions.")}
            ${pending.length ? `<div class="notice" style="margin-bottom: 16px;"><b>${pending.length} maker${pending.length > 1 ? "s are" : " is"} waiting for approval.</b> <a href="#makers">Review applications</a></div>` : ""}
            <div class="kpis">
                <div class="kpi mine"><span>Platform revenue</span><b>${money(platformTotal)}</b><small>Design fees, packs and commission</small></div>
                <div class="kpi"><span>Digital design fees</span><b>${money(r.designFees)}</b><small>On ${r.physical.length} maker orders</small></div>
                <div class="kpi"><span>Design pack sales</span><b>${money(r.digitalSales)}</b><small>${r.digital.length} digital purchases</small></div>
                <div class="kpi"><span>Commission</span><b>${money(r.commission)}</b><small>Rates by maker plan</small></div>
                <div class="kpi"><span>Subscriptions</span><b>${money(r.subscriptions)}</b><small>Monthly, example prices</small></div>
                <div class="kpi"><span>Order value</span><b>${money(r.gmv)}</b><small>All accepted orders</small></div>
                <div class="kpi"><span>Paid to makers</span><b>${money(r.payouts)}</b><small>Product minus commission, plus shipping</small></div>
                <div class="kpi"><span>Open requests</span><b>${openOrders}</b><small>Waiting for a maker or customer</small></div>
            </div>
            <div class="grid-2">
                <section class="card"><h2>Platform revenue by week</h2><p class="sub">Last 8 weeks, accepted orders and design packs</p><div id="weekly"></div></section>
                <section class="card"><h2>Where the money goes</h2><p class="sub">All accepted orders, ${money(r.gmv)}</p><div id="split"></div></section>
            </div>`;
        weekly($("weekly"), r.list);
        const parts = [
            ["To makers", "Product minus commission, plus shipping", r.payouts, "var(--chart-modular)"],
            ["Design fees and packs", "DreamBrixy's design software", r.designFees + r.digitalSales, "var(--chart-mine)"],
            ["Commission", "DreamBrixy, by maker plan", r.commission, "var(--chart-printing)"]
        ];
        $("split").innerHTML = `
            <div class="split-bar">${parts.map(p => `<span style="flex: ${p[2]}; background: ${p[3]}" data-tip="${esc(p[0])}: ${money(p[2])}"></span>`).join("")}</div>
            <div class="split-rows">${parts.map(p => `<div><i style="background: ${p[3]}"></i><span>${esc(p[0])}<small>${esc(p[1])}</small></span><b>${money(p[2])}</b></div>`).join("")}</div>`;
        bindTips($("view"));
    }

    function weekly(el, list) {
        const now = Date.now();
        const weeks = Array.from({ length: 8 }, (_, i) => ({ start: now - (8 - i) * 7 * DAY, design: 0, commission: 0, packs: 0 }));
        for (const o of list) {
            const i = 7 - Math.floor((now - o.placedAt) / (7 * DAY));
            if (i < 0 || i > 7) continue;
            const f = M.finance(o);
            if (o.type === "digital") weeks[i].packs += f.amount;
            else { weeks[i].design += f.designFee; weeks[i].commission += f.commission; }
        }
        const SERIES = [["design", "Design fees", "var(--chart-mine)"], ["commission", "Commission", "var(--chart-printing)"], ["packs", "Design packs", "var(--chart-modular)"]];
        const top = Math.max(10, ...weeks.map(w => w.design + w.commission + w.packs));
        const step = top > 40 ? 20 : top > 20 ? 10 : 5;
        const max = Math.ceil(top / step) * step;
        const ticks = [0, max / 2, max];
        el.innerHTML = `
            <div class="legend">${SERIES.map(s => `<span><i style="background: ${s[2]}"></i>${s[1]}</span>`).join("")}</div>
            <div class="bars">
                <div class="yaxis">${ticks.map(t => `<span style="bottom: ${(t / max) * 100}%">$${t}</span>`).join("")}</div>
                <div class="plot">
                    ${ticks.slice(1).map(t => `<span class="grid-line" style="bottom: ${(t / max) * 100}%"></span>`).join("")}
                    ${weeks.map(w => `<div class="col" tabindex="0" data-tip="Week of ${shortFmt.format(new Date(w.start))}<br>${SERIES.map(s => `${s[1]}: ${money(w[s[0]])}`).join("<br>")}<br><b>Total: ${money(w.design + w.commission + w.packs)}</b>">
                        ${SERIES.slice().reverse().map(s => w[s[0]] ? `<span class="seg" style="height: ${(w[s[0]] / max) * 100}%; background: ${s[2]}"></span>` : "").join("")}</div>`).join("")}
                </div>
                <div class="xaxis">${weeks.map(w => `<span>${shortFmt.format(new Date(w.start))}</span>`).join("")}</div>
            </div>
            <details style="margin-top: 10px;"><summary class="hint" style="cursor: pointer;">Show as table</summary>
<div class="table-wrap" style="margin-top: 8px;">                <table class="data"><thead><tr><th>Week of</th>${SERIES.map(s => `<th class="num">${s[1]}</th>`).join("")}</tr></thead>
                <tbody>${weeks.map(w => `<tr><td>${shortFmt.format(new Date(w.start))}</td>${SERIES.map(s => `<td class="num">${money(w[s[0]])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
            </details>`;
        el.querySelectorAll(".col").forEach(col => col.querySelectorAll(".seg").forEach((seg, k) => { seg.style.borderRadius = k === 0 ? "4px 4px 0 0" : "0"; }));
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

    // ---------- Users ----------
    function users() {
        const people = {};
        for (const o of M.orders()) {
            const email = (o.customer && o.customer.email) || "unknown";
            const p = people[email] || (people[email] = { name: o.customer.name, email, city: city(o), orders: 0, spend: 0, last: 0, here: false });
            p.orders++;
            if (sold(o)) p.spend += M.finance(o).amount;
            p.last = Math.max(p.last, o.placedAt);
            if (o.mine) p.here = true;
        }
        const designs = P.designs().length;
        const list = Object.values(people).sort((a, b) => b.last - a.last);
        const makers = M.suppliers();
        $("view").innerHTML = `
            ${head("Users", "Customers who ordered or bought design files, and the maker accounts. These are sample people made up for the demo, plus anyone who ordered in this browser.")}
            <div class="kpis">
                <div class="kpi"><span>Customers</span><b>${list.length}</b><small>With at least one order</small></div>
                <div class="kpi"><span>Makers</span><b>${makers.length}</b><small>${makers.filter(M.isActive).length} approved</small></div>
                <div class="kpi"><span>Saved designs</span><b>${designs}</b><small>In this browser's My designs</small></div>
                <div class="kpi"><span>Average spend</span><b>${money(list.length ? list.reduce((s, p) => s + p.spend, 0) / list.length : 0)}</b><small>Per customer</small></div>
            </div>
            <section class="card" style="margin-bottom: 16px;"><h2>Customers</h2>
                <div class="table-wrap" style="margin-top: 10px;"><table class="data"><thead><tr><th>Name</th><th>Email</th><th>City</th><th class="num">Orders</th><th class="num">Spent</th><th>Last order</th></tr></thead>
                <tbody>${list.map(p => `<tr><td><b>${esc(p.name)}</b>${p.here ? ' <span class="cat-chip printing">This browser</span>' : ""}</td><td>${esc(p.email)}</td><td>${esc(p.city)}</td><td class="num">${p.orders}</td><td class="num">${money(p.spend)}</td><td>${dateFmt.format(new Date(p.last))}</td></tr>`).join("")}</tbody></table></div>
            </section>
            <section class="card"><h2>Makers</h2>
                <div class="table-wrap" style="margin-top: 10px;"><table class="data"><thead><tr><th>Company</th><th>Contact</th><th>City</th><th>Categories</th><th>Plan</th><th>Status</th></tr></thead>
                <tbody>${makers.map(s => `<tr><td><b>${esc(s.company)}</b></td><td>${esc(s.contact)}<br><small class="hint">${esc(s.email)}</small></td><td>${esc(s.city)}</td><td>${s.categories.map(c => `<span class="cat-chip ${c}">${esc(M.CATEGORIES[c].name)}</span>`).join(" ")}</td><td>${esc(planName(s.plan))}</td><td>${statusText(s)}</td></tr>`).join("")}</tbody></table></div>
            </section>`;
    }

    function statusText(s) {
        const a = s.approval || "approved";
        return a === "approved" ? '<span class="state-ok">Approved</span>' : a === "pending" ? '<span class="state-wait">Waiting</span>'
            : a === "rejected" ? '<span class="state-stop">Not approved</span>' : '<span class="state-stop">Paused</span>';
    }

    // ---------- Maker approvals ----------
    function makers() {
        const all = M.suppliers();
        const pending = all.filter(s => s.approval === "pending");
        const stats = id => {
            const list = M.orders().filter(o => o.supplierId === id);
            return { count: list.length, gmv: list.filter(sold).reduce((s, o) => s + M.finance(o).amount, 0) };
        };
        $("view").innerHTML = `
            ${head("Maker approvals", "New partners appear here after they sign up. Approved makers show up in the customer's maker comparison and can receive requests.")}
            <section class="card" style="margin-bottom: 16px;"><h2>Waiting for approval</h2>
                <div class="queue" style="margin-top: 10px;">${pending.map(s => `
                    <div class="queue-item" data-id="${esc(s.id)}">
                        <div><b>${esc(s.company)}</b> <span class="hint">${esc(s.city)}, ${esc(s.country)}</span>
                            <small>${s.categories.map(c => M.CATEGORIES[c].name).join(" and ")}. Applied ${dateFmt.format(new Date(s.appliedAt || s.joined))}. ${esc(s.contact)}, ${esc(s.email)}, ${esc(s.phone)}</small>
                            ${s.about ? `<small>${esc(s.about)}</small>` : ""}</div>
                        <div class="btn-row"><button type="button" class="btn small" data-approve>Approve</button><button type="button" class="btn small danger" data-reject>Reject</button></div>
                        <form class="reject-form" hidden><input placeholder="Reason, shown to the maker" aria-label="Reason"><button type="submit" class="btn small danger">Reject application</button></form>
                    </div>`).join("") || '<p class="hint">No applications waiting. New partners sign up on the partner or business page.</p>'}</div>
            </section>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Maker</th><th>Categories</th><th>Plan</th><th class="num">Commission</th><th class="num">Orders</th><th class="num">Order value</th><th>Status</th><th></th></tr></thead>
                <tbody>${all.filter(s => s.approval !== "pending").map(s => {
                    const st = stats(s.id);
                    const a = s.approval || "approved";
                    return `<tr data-id="${esc(s.id)}"><td><b>${esc(s.company)}</b><br><small class="hint">${esc(s.city)}</small></td>
                        <td>${s.categories.map(c => `<span class="cat-chip ${c}">${esc(M.CATEGORIES[c].name)}</span>`).join(" ")}</td>
                        <td>${esc(planName(s.plan))}</td><td class="num">${pct(M.rateFor(s))}</td><td class="num">${st.count}</td><td class="num">${money(st.gmv)}</td>
                        <td>${statusText(s)}${s.approvalNote ? `<br><small class="hint">${esc(s.approvalNote)}</small>` : ""}</td>
                        <td class="num">${a === "approved"
                            ? (s.id === M.DEMO_ID ? '<small class="hint">Demo account</small>' : '<button type="button" class="btn small secondary" data-pause>Pause</button>')
                            : '<button type="button" class="btn small secondary" data-approve>Approve</button>'}</td></tr>`;
                }).join("")}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", () => {
            M.setApproval(b.closest("[data-id]").dataset.id, "approved");
            route();
        }));
        $("view").querySelectorAll("[data-pause]").forEach(b => b.addEventListener("click", () => {
            M.setApproval(b.closest("[data-id]").dataset.id, "paused", "Paused by the DreamBrixy team.");
            route();
        }));
        $("view").querySelectorAll("[data-reject]").forEach(b => b.addEventListener("click", () => {
            const form = b.closest(".queue-item").querySelector(".reject-form");
            form.hidden = false;
            form.querySelector("input").focus();
        }));
        $("view").querySelectorAll(".reject-form").forEach(form => form.addEventListener("submit", event => {
            event.preventDefault();
            M.setApproval(form.closest("[data-id]").dataset.id, "rejected", form.querySelector("input").value.trim());
            route();
        }));
    }

    // ---------- Orders ----------
    let orderFilter = "all";
    function orders() {
        const groups = {
            all: () => true,
            open: o => ["Pending Request", "Quote Sent"].includes(o.status),
            active: o => M.ACTIVE.includes(o.status),
            done: o => o.status === "Delivered" && o.type !== "digital",
            digital: o => o.type === "digital",
            cancelled: o => o.status === "Cancelled"
        };
        const all = M.orders().slice().sort((a, b) => b.placedAt - a.placedAt);
        const list = all.filter(groups[orderFilter]);
        $("view").innerHTML = `
            ${head("Orders", "Every request, order and design pack on the platform, with the commission DreamBrixy keeps on each.")}
            <div class="toolbar" role="group" aria-label="Filter orders">
                ${[["all", "All"], ["open", "Waiting"], ["active", "In progress"], ["done", "Delivered"], ["digital", "Design packs"], ["cancelled", "Cancelled"]].map(([k, t]) =>
                    `<button type="button" class="chip-filter" data-filter="${k}" aria-pressed="${orderFilter === k}">${t} (${all.filter(groups[k]).length})</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Order</th><th>Design</th><th>Customer</th><th>Maker</th><th>Status</th><th class="num">Order value</th><th class="num">Commission</th><th class="num">DreamBrixy keeps</th></tr></thead>
                <tbody>${list.map(o => {
                    const f = M.finance(o);
                    const counts = sold(o);
                    return `<tr><td><b>${esc(o.id)}</b><br><small class="hint">${dateFmt.format(new Date(o.placedAt))}</small></td>
                        <td><span class="cell-title"><b>${esc(o.item.title)}</b><small>${o.type === "digital" ? "Design pack" : `${o.totals.qty} × ${esc(M.CATEGORIES[o.category].name)}`}</small></span></td>
                        <td>${esc(o.customer.name)}</td><td>${o.type === "digital" ? "–" : esc(makerName(o.supplierId))}</td>
                        <td><span class="status-chip ${o.type === "digital" ? "s-done" : o.status === "Cancelled" ? "s-cancel" : ["Pending Request"].includes(o.status) ? "s-pending" : o.status === "Quote Sent" ? "s-quote" : o.status === "Delivered" ? "s-done" : "s-active"}">${o.type === "digital" ? "Files unlocked" : esc(M.label(o.status))}</span></td>
                        <td class="num">${money(f.amount)}</td>
                        <td class="num">${o.type === "digital" ? "–" : `${money(f.commission)}<br><small class="hint">${pct(f.rate)}</small>`}</td>
                        <td class="num"><b>${counts ? money(f.platform) : "–"}</b></td></tr>`;
                }).join("") || '<tr><td colspan="8" class="hint">No orders here.</td></tr>'}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { orderFilter = b.dataset.filter; orders(); }));
    }

    // ---------- Commission and fees ----------
    function fees() {
        const st = M.settings();
        const field = (id, labelText, value, isPct = false, step = "0.5") => `
            <div${isPct ? ' class="pct"' : ""}><label for="${id}">${labelText}</label><input id="${id}" type="number" min="0" step="${isPct ? "0.5" : step}" value="${isPct ? Math.round(value * 1000) / 10 : value}"></div>`;
        $("view").innerHTML = `
            ${head("Commission and fees", "Set what DreamBrixy charges. Changes apply to new estimates and requests right away; orders already placed keep their rate.")}
            <form id="feeForm" novalidate>
                <section class="card" style="margin-bottom: 16px;"><h2>Commission by maker plan</h2><p class="sub">Taken from the product price only. Shipping and the design fee aren't included.</p>
                    <div class="rate-grid">
                        ${field("rMarket", "Marketplace Partner", st.rates.marketplace, true)}
                        ${field("rBusiness", "Business SaaS", st.rates.business, true)}
                        ${field("rEnterprise", "Enterprise / White Label", st.rates.enterprise, true)}
                    </div></section>
                <section class="card" style="margin-bottom: 16px;"><h2>Design software fees</h2><p class="sub">Kept by DreamBrixy in full.</p>
                    <div class="rate-grid">
                        ${field("dAi", "Design fee, AI design ($)", st.designFee.ai)}
                        ${field("dDemo", "Design fee, matched design ($)", st.designFee.demo)}
                        ${field("pAi", "Design pack, AI design ($)", st.digitalPack.ai)}
                        ${field("pDemo", "Design pack, matched design ($)", st.digitalPack.demo)}
                        ${field("express", "Express shipping extra ($)", st.expressExtra)}
                    </div></section>
                <section class="card" style="margin-bottom: 16px;"><h2>Software subscriptions</h2><p class="sub">Monthly price per maker plan. Example prices for the investor demo.</p>
                    <div class="rate-grid">
                        ${field("sMarket", "Marketplace Partner ($ / month)", st.planPrices.marketplace, false, "1")}
                        ${field("sBusiness", "Business SaaS ($ / month)", st.planPrices.business, false, "1")}
                        ${field("sEnterprise", "Enterprise, from ($ / month)", st.planPrices.enterprise, false, "1")}
                        ${field("premMonth", "Premium for customers ($ / month)", st.premium.monthly, false, "0.01")}
                        ${field("premYear", "Premium for customers ($ / year)", st.premium.yearly, false, "1")}
                    </div></section>
                <div class="btn-row"><button type="submit" class="btn">Save changes</button><button type="button" class="btn secondary" id="feeReset">Back to the defaults</button><span class="saved-flash" id="feeSaved" aria-live="polite"></span></div>
                <p class="notice" style="margin-top: 16px;" id="feeExample"></p>
            </form>`;
        const val = id => Math.max(0, Number($(id).value) || 0);
        const example = () => {
            const rate = val("rMarket") / 100;
            $("feeExample").innerHTML = `<b>Example:</b> an AI-designed set with a $30.00 product price and $6.00 shipping. The customer pays ${money(val("dAi") + 36)}. DreamBrixy keeps ${money(val("dAi") + 30 * rate)} (design fee ${money(val("dAi"))} and commission ${money(30 * rate)}); a Marketplace maker receives ${money(30 - 30 * rate + 6)}.`;
        };
        example();
        $("feeForm").addEventListener("input", example);
        $("feeForm").addEventListener("submit", event => {
            event.preventDefault();
            M.saveSettings({
                rates: { marketplace: Math.min(0.5, val("rMarket") / 100), business: Math.min(0.5, val("rBusiness") / 100), enterprise: Math.min(0.5, val("rEnterprise") / 100) },
                designFee: { ai: val("dAi"), demo: val("dDemo") },
                digitalPack: { ai: val("pAi"), demo: val("pDemo") },
                expressExtra: val("express"),
                planPrices: { marketplace: val("sMarket"), business: val("sBusiness"), enterprise: val("sEnterprise") },
                premium: { monthly: val("premMonth"), yearly: val("premYear") }
            });
            $("feeSaved").textContent = "Saved. New estimates use these fees.";
        });
        $("feeReset").addEventListener("click", () => {
            try { localStorage.removeItem("moduraPlatformSettings"); } catch (e) { /* ignore */ }
            fees();
            $("feeSaved").textContent = "Back to the default fees.";
        });
    }

    // ---------- Subscriptions ----------
    function subscriptions() {
        const st = M.settings();
        const list = M.suppliers();
        const prem = P.premium();
        const premMonthly = prem ? (prem.period === "yearly" ? st.premium.yearly / 12 : st.premium.monthly) : 0;
        const mrr = list.filter(M.isActive).reduce((s, x) => s + (st.planPrices[x.plan] || 0), 0) + premMonthly;
        const count = id => list.filter(s => s.plan === id && M.isActive(s)).length;
        $("view").innerHTML = `
            ${head("Subscriptions", "Makers pay for DreamBrixy's software by plan. Demo Mode: nobody is billed.")}
            <div class="kpis">
                <div class="kpi mine"><span>Monthly subscription revenue</span><b>${money(mrr)}</b><small>Makers and Premium, example prices</small></div>
                <div class="kpi"><span>Premium customers</span><b>${prem ? 1 : 0}</b><small>${prem ? `This browser, ${prem.period}, ${money(premMonthly)} a month` : `${money(st.premium.monthly)} a month or ${money(st.premium.yearly)} a year`}</small></div>
                ${Object.keys(M.PLANS).map(id => `<div class="kpi"><span>${esc(planName(id))}</span><b>${count(id)}</b><small>${money(st.planPrices[id])} a month, ${pct(st.rates[id])} commission</small></div>`).join("")}
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Maker</th><th>Plan</th><th class="num">Monthly fee</th><th class="num">Commission</th><th>Billing</th></tr></thead>
                <tbody>${list.map(s => `<tr data-id="${esc(s.id)}"><td><b>${esc(s.company)}</b><br><small class="hint">${statusText(s)}</small></td>
                    <td><select data-plan aria-label="Plan for ${esc(s.company)}" style="width: auto; margin: 0;">${Object.keys(M.PLANS).map(id => `<option value="${id}"${s.plan === id ? " selected" : ""}>${esc(planName(id))}</option>`).join("")}</select></td>
                    <td class="num">${money(st.planPrices[s.plan] || 0)}</td><td class="num">${pct(M.rateFor(s))}</td>
                    <td>${!M.isActive(s) ? '<small class="hint">Not billed until approved</small>' : st.planPrices[s.plan] ? "Monthly, demo billing" : "No monthly fee"}</td></tr>`).join("")}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-plan]").forEach(sel => sel.addEventListener("change", () => {
            const s = M.supplier(sel.closest("[data-id]").dataset.id);
            s.plan = sel.value;
            M.saveSupplier(s);
            subscriptions();
        }));
    }

    // ---------- Leads ----------
    function leads() {
        const list = P.leads();
        const kinds = { "business-demo": "Business demo request", enterprise: "Enterprise call", partner: "Partner sign-up" };
        $("view").innerHTML = `
            ${head("Business leads", "Requests from the For Businesses page and from makers asking about Enterprise. Saved in this browser; nobody is emailed.")}
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Company</th><th>Contact</th><th>Request</th><th>Interested in</th><th>Received</th><th>Status</th></tr></thead>
                <tbody>${list.map(l => `<tr data-id="${esc(l.id)}">
                    <td><b>${esc(l.company)}</b><br><small class="hint">${esc(l.country || "")}${l.size ? `, ${esc(l.size)}` : ""}</small></td>
                    <td>${esc(l.name)}<br><small class="hint">${esc(l.email)}${l.phone ? `, ${esc(l.phone)}` : ""}</small></td>
                    <td>${esc(kinds[l.kind] || l.kind)}${l.type ? `<br><small class="hint">${esc(l.type)}</small>` : ""}${l.message ? `<br><small class="hint">“${esc(l.message)}”</small>` : ""}</td>
                    <td>${esc((l.interest || []).join(", "))}</td>
                    <td>${dateFmt.format(new Date(l.at))}</td>
                    <td><select data-status aria-label="Status" style="width: auto; margin: 0;">${["New", "Contacted", "Demo booked", "Closed"].map(s => `<option${l.status === s ? " selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")
                    || '<tr><td colspan="6" class="hint">No leads yet. Send one from the For Businesses page.</td></tr>'}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-status]").forEach(sel => sel.addEventListener("change", () => {
            P.setLeadStatus(sel.closest("[data-id]").dataset.id, sel.value);
            renderNav("leads");
        }));
    }

    // ---------- Start ----------
    $("gateDemo").addEventListener("click", () => { P.adminSignIn(); route(); });
    $("signOut").addEventListener("click", () => { P.adminSignOut(); location.hash = ""; route(); });
    window.addEventListener("hashchange", () => { route(); $("view").focus({ preventScroll: true }); window.scrollTo(0, 0); });
    M.onChange(() => {
        const a = document.activeElement;
        if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
        route();
    });
    route();
}
