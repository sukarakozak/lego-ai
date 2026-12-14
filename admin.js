/*
 * DreamBrixy admin dashboard (Demo Mode): users, maker applications, makers' catalogs, orders,
 * commission and fees, subscriptions, business requests and platform revenue.
 * Reads and changes the shared demo data in this browser. Sign-in is simulated: there is no password.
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
    const approvalOf = s => s.approval || "approved";
    const sampleChip = '<span class="sample-chip" title="Sample data made up for the demo">Sample</span>';
    const catChips = s => s.categories.map(c => `<span class="cat-chip ${c}">${esc(M.CATEGORIES[c].name)}</span>`).join(" ");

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
        ["overview", "Overview"], ["makers", "Maker applications"], ["catalogs", "Makers and catalogs"], ["orders", "Orders and commission"], ["users", "Users"], "-",
        ["fees", "Commission and fees"], ["subscriptions", "Subscriptions"], ["leads", "Business requests"]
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
        const views = { overview, users, makers, catalogs, orders, fees, subscriptions, leads };
        const key = views[name] ? name : "overview";
        renderNav(key);
        const parts = location.hash.replace("#", "").split("/");
        if (key === "makers" && parts[1] && M.supplier(parts[1])) return makerDetail(parts[1]);
        views[key]();
    }

    // ---------- Overview ----------
    function overview() {
        const r = revenue();
        const platformTotal = r.designFees + r.commission + r.digitalSales;
        const pending = M.suppliers().filter(s => s.approval === "pending");
        const openOrders = M.orders().filter(o => ["Pending Request", "Quote Sent"].includes(o.status)).length;
        const all = M.suppliers();
        const by = a => all.filter(s => approvalOf(s) === a).length;
        const customers = new Set(M.orders().map(o => (o.customer && o.customer.email) || "")).size;
        const requests = P.leads();
        const newRequests = requests.filter(l => l.status === "New").length;
        $("view").innerHTML = `
            ${head("Platform overview", "DreamBrixy earns from its design software: design fees, digital design packs, commission on orders made by partner makers, and software subscriptions.")}
            ${pending.length ? `<div class="notice" style="margin-bottom: 16px;"><b>${pending.length} maker${pending.length > 1 ? "s are" : " is"} waiting for approval.</b> <a href="#makers">Review applications</a></div>` : ""}
            <h2 class="kpi-title">Makers and users</h2>
            <div class="kpis">
                <a class="kpi link" href="#makers"><span>Makers</span><b>${all.length}</b><small>All partner accounts</small></a>
                <a class="kpi link" href="#makers/filter/pending"><span>Waiting for approval</span><b>${by("pending")}</b><small>New applications</small></a>
                <a class="kpi link" href="#makers/filter/approved"><span>Approved makers</span><b>${by("approved")}</b><small>Shown to customers</small></a>
                <a class="kpi link" href="#makers/filter/rejected"><span>Rejected applications</span><b>${by("rejected")}</b><small>${by("paused")} suspended</small></a>
                <a class="kpi link" href="#users"><span>Users</span><b>${customers + all.length}</b><small>${customers} customers and ${all.length} makers</small></a>
                <a class="kpi link" href="#leads"><span>Business requests</span><b>${requests.length}</b><small>${newRequests} new</small></a>
            </div>
            <h2 class="kpi-title">Orders and revenue</h2>
            <div class="kpis">
                <a class="kpi link" href="#orders"><span>Orders</span><b>${M.orders().length}</b><small>Requests, orders and design packs</small></a>
                <div class="kpi"><span>Transaction volume</span><b>${money(r.gmv)}</b><small>All accepted orders and design packs</small></div>
                <div class="kpi mine"><span>Design revenue</span><b>${money(r.designFees + r.digitalSales)}</b><small>Design fees and design packs</small></div>
                <div class="kpi mine"><span>Commission revenue</span><b>${money(r.commission)}</b><small>Rates by maker plan</small></div>
            </div>
            <h2 class="kpi-title">Revenue details</h2>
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
            : a === "rejected" ? '<span class="state-stop">Rejected</span>' : '<span class="state-stop">Suspended</span>';
    }

    // ---------- Maker applications ----------
    let makerStatus = "all", makerCat = "all";
    const STATUS_NAMES = [["all", "All"], ["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"], ["paused", "Suspended"]];
    const CAT_NAMES = [["all", "All categories"], ["modular", "Modular Building"], ["printing", "3D Printing"]];

    function actionButtons(s) {
        const a = approvalOf(s);
        const out = [];
        if (a !== "approved") out.push('<button type="button" class="btn small" data-approve>Approve</button>');
        if (a === "pending") out.push('<button type="button" class="btn small danger" data-reject>Reject</button>');
        if (a === "approved" && s.id !== M.DEMO_ID) out.push('<button type="button" class="btn small secondary" data-suspend>Suspend</button>');
        if (a === "approved" && s.id === M.DEMO_ID) out.push('<small class="hint">Demo account, stays on</small>');
        return out.join("");
    }

    function bindActions(root, after) {
        root.querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", () => {
            M.setApproval(b.closest("[data-id]").dataset.id, "approved");
            after();
        }));
        root.querySelectorAll("[data-suspend]").forEach(b => b.addEventListener("click", () => {
            M.setApproval(b.closest("[data-id]").dataset.id, "paused", "Suspended by the DreamBrixy team.");
            after();
        }));
        root.querySelectorAll("[data-reject]").forEach(b => b.addEventListener("click", () => {
            const id = b.closest("[data-id]").dataset.id;
            const form = root.querySelector(`.reject-form[data-for="${CSS.escape(id)}"]`);
            form.hidden = false;
            const row = form.closest(".reject-row");
            if (row) row.hidden = false;
            form.querySelector("input").focus();
        }));
        root.querySelectorAll(".reject-form").forEach(form => form.addEventListener("submit", event => {
            event.preventDefault();
            M.setApproval(form.dataset.for, "rejected", form.querySelector("input").value.trim() || "The application wasn't approved.");
            after();
        }));
    }

    function rejectForm(id) {
        return `<form class="reject-form" data-for="${esc(id)}" hidden><input placeholder="Reason, shown to the maker" aria-label="Reason"><button type="submit" class="btn small danger">Reject application</button></form>`;
    }

    function makers() {
        const parts = location.hash.replace("#", "").split("/");
        if (parts[1] === "filter" && STATUS_NAMES.some(x => x[0] === parts[2])) { makerStatus = parts[2]; history.replaceState(null, "", "#makers"); }
        const all = M.suppliers().slice().sort((a, b) => (b.appliedAt || b.joined) - (a.appliedAt || a.joined));
        const inCat = s => makerCat === "all" || s.categories.includes(makerCat);
        const inStatus = s => makerStatus === "all" || approvalOf(s) === makerStatus;
        const list = all.filter(s => inCat(s) && inStatus(s));
        $("view").innerHTML = `
            ${head("Maker applications", "Applications from Become a Partner arrive here. Approved makers sign in to the partner panel with their own account and appear in the customer's maker comparison; waiting, rejected and suspended makers are hidden from customers.")}
            <div class="toolbar" role="group" aria-label="Filter by status">
                ${STATUS_NAMES.map(([k, t]) => `<button type="button" class="chip-filter" data-status-filter="${k}" aria-pressed="${makerStatus === k}">${t} (${all.filter(s => inCat(s) && (k === "all" || approvalOf(s) === k)).length})</button>`).join("")}
            </div>
            <div class="toolbar" role="group" aria-label="Filter by category">
                ${CAT_NAMES.map(([k, t]) => `<button type="button" class="chip-filter" data-cat-filter="${k}" aria-pressed="${makerCat === k}">${t}</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data apps">
                <thead><tr><th>Company</th><th>Contact</th><th>Location</th><th>Category</th><th>Applied</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>${list.map(s => `
                    <tr data-id="${esc(s.id)}">
                        <td><b>${esc(s.company)}</b>${M.isSample(s) ? " " + sampleChip : ""}</td>
                        <td>${esc(s.contact)}<br><small class="hint">${esc(s.email)}${s.phone ? `<br>${esc(s.phone)}` : ""}</small></td>
                        <td>${esc(s.city)}<br><small class="hint">${esc(s.country || "")}</small></td>
                        <td>${catChips(s)}</td>
                        <td>${dateFmt.format(new Date(s.appliedAt || s.joined))}</td>
                        <td>${statusText(s)}${s.approvalNote ? `<br><small class="hint">${esc(s.approvalNote)}</small>` : ""}</td>
                        <td><div class="btn-row act"><a class="btn small secondary" href="#makers/${esc(s.id)}">View details</a>${actionButtons(s)}</div></td>
                    </tr>
                    ${approvalOf(s) === "pending" ? `<tr class="reject-row" data-id="${esc(s.id)}" hidden><td colspan="7">${rejectForm(s.id)}</td></tr>` : ""}`).join("")
                    || '<tr><td colspan="7" class="hint">No makers with this status.</td></tr>'}</tbody>
            </table></div>
            <p class="demo-note">Demo Mode: sample makers marked Sample are made up. Approving, rejecting or suspending changes the demo data in this browser only; nobody is emailed.</p>`;
        $("view").querySelectorAll("[data-status-filter]").forEach(b => b.addEventListener("click", () => { makerStatus = b.dataset.statusFilter; makers(); }));
        $("view").querySelectorAll("[data-cat-filter]").forEach(b => b.addEventListener("click", () => { makerCat = b.dataset.catFilter; makers(); }));
        bindActions($("view"), route);
    }

    // ---------- One maker: application, catalog, prices, stock and orders ----------
    function makerDetail(id) {
        const s = M.supplier(id);
        const a = approvalOf(s);
        const orders = M.forSupplier(id);
        const count = f => orders.filter(f).length;
        const decisions = (s.approvalLog || []).slice().reverse();
        const label = { approved: "Approved", pending: "Waiting", rejected: "Rejected", paused: "Suspended" };
        $("view").innerHTML = `
            <a class="back-link" href="#makers">← All maker applications</a>
            <div class="view-head"><div><h1>${esc(s.company)}</h1><p>${statusText(s)} ${M.isSample(s) ? sampleChip : ""} ${catChips(s)}</p></div>
                <div class="btn-row act" data-id="${esc(s.id)}">${actionButtons(s)}<span class="demo-pill">Demo Mode</span></div></div>
            ${a === "pending" ? `<div class="card reject-row" style="margin-bottom: 16px;" data-id="${esc(s.id)}" hidden>${rejectForm(s.id)}</div>` : ""}
            <div class="grid-2">
                <section class="card"><h2>Application</h2>
                    <dl class="facts" style="margin-top: 10px;">
                        <dt>Company</dt><dd>${esc(s.company)}</dd>
                        <dt>Contact person</dt><dd>${esc(s.contact)}</dd>
                        <dt>Email</dt><dd>${esc(s.email)}</dd>
                        <dt>Phone</dt><dd>${esc(s.phone || "–")}</dd>
                        <dt>City</dt><dd>${esc(s.city)}</dd>
                        <dt>Country</dt><dd>${esc(s.country || "–")}</dd>
                        <dt>Category</dt><dd>${catChips(s)}</dd>
                        <dt>Plan</dt><dd>${esc(planName(s.plan))}, ${pct(M.rateFor(s))} commission</dd>
                        <dt>Applied</dt><dd>${dateFmt.format(new Date(s.appliedAt || s.joined))}</dd>
                        <dt>Status</dt><dd>${statusText(s)}${s.approvalNote ? `<br><small class="hint">${esc(s.approvalNote)}</small>` : ""}</dd>
                    </dl>
                    <h3 class="mini-title">About the company</h3>
                    <p>${s.about ? esc(s.about) : '<span class="hint">No description given.</span>'}</p>
                    ${decisions.length ? `<h3 class="mini-title">Decisions</h3><ol class="timeline">${decisions.map(d => `<li><span><b>${esc(label[d.approval] || d.approval)}</b> <small>${dateFmt.format(new Date(d.at))}${d.note ? `. ${esc(d.note)}` : ""}</small></span></li>`).join("")}</ol>` : ""}
                </section>
                <section class="card"><h2>Orders</h2>
                    <div class="mini-kpis">
                        <div><b>${orders.length}</b><span>All</span></div>
                        <div><b>${count(o => ["Pending Request", "Quote Sent"].includes(o.status))}</b><span>Waiting</span></div>
                        <div><b>${count(o => M.ACTIVE.includes(o.status))}</b><span>In progress</span></div>
                        <div><b>${count(o => o.status === "Delivered")}</b><span>Delivered</span></div>
                    </div>
                    <div class="table-wrap" style="margin-top: 12px;"><table class="data"><thead><tr><th>Order</th><th>Status</th><th class="num">Order value</th></tr></thead>
                    <tbody>${orders.slice(0, 8).map(o => `<tr><td><b>${esc(o.id)}</b><br><small class="hint">${esc(o.item.title)}</small></td><td>${statusChip(o)}</td><td class="num">${money(M.finance(o).amount)}</td></tr>`).join("") || '<tr><td colspan="3" class="hint">No orders yet.</td></tr>'}</tbody></table></div>
                    ${orders.length > 8 ? `<p class="hint" style="margin-top: 8px;"><a href="#orders">See all orders</a></p>` : ""}
                </section>
            </div>
            ${s.categories.includes("modular") ? modularCard(s) : ""}
            ${s.categories.includes("printing") ? printingCard(s) : ""}
            <p class="demo-note">The maker edits the catalog, stock and prices in their partner panel. This view is read-only. Demo Mode: sample data made up for the demo.</p>`;
        bindActions($("view"), route);
    }

    function modularCard(s) {
        const rows = M.catalog(s.id);
        const set = M.modularSettings(s.id);
        const low = rows.filter(r => r.stock < 100).length;
        return `<section class="card" style="margin-top: 16px;"><h2><span class="cat-chip modular">Modular Building</span> Parts catalog</h2>
            <p class="sub">${rows.length} parts, ${low} low on stock. Kit packing fee ${money(set.kitFee)}, shipping from ${money(set.shipBase)}, back orders in ${set.backorderDays} days.</p>
            <div class="table-wrap" style="margin-top: 10px; max-height: 420px; overflow: auto;"><table class="data"><thead><tr><th>Code</th><th>Part</th><th class="num">Price</th><th class="num">Stock</th><th class="num">Minimum order</th><th class="num">Prep days</th></tr></thead>
            <tbody>${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="num">${money(r.price)}</td><td class="num">${r.stock}${r.stock < 100 ? ' <small class="stock-low">Low</small>' : ""}</td><td class="num">${r.moq}</td><td class="num">${r.prepDays}</td></tr>`).join("") || '<tr><td colspan="6" class="hint">No parts yet.</td></tr>'}</tbody></table></div></section>`;
    }

    function printingCard(s) {
        const st = M.printSettings(s.id);
        const techs = Object.entries(st.technologies);
        return `<section class="card" style="margin-top: 16px;"><h2><span class="cat-chip printing">3D Printing</span> Printers and materials</h2>
            <p class="sub">Minimum fee ${money(st.minFee)}, painting ${money(st.paintingPerColor)} per extra color, ready in ${st.leadDays} days, shipping ${money(st.shipping)}, ${st.dailyCapacityHours} printer hours a day.</p>
            <div class="grid-2" style="margin-top: 10px;">
                <div class="table-wrap"><table class="data"><thead><tr><th>Technology</th><th>Build size</th><th class="num">Machine time</th><th class="num">Finishing</th></tr></thead>
                <tbody>${techs.map(([k, t]) => `<tr><td><b>${k}</b><br><small class="${t.enabled ? "stock-ok" : "stock-low"}">${t.enabled ? "On" : "Off"}</small></td><td>${t.build.w} × ${t.build.d} × ${t.build.h} cm</td><td class="num">${money(t.hourly)} / hour</td><td class="num">${money(t.finishing)}</td></tr>`).join("")}</tbody></table></div>
                <div class="table-wrap"><table class="data"><thead><tr><th>Material</th><th class="num">Price</th><th>Colors</th></tr></thead>
                <tbody>${st.materials.map(m => `<tr><td><b>${esc(m.name)}</b> <small class="hint">${m.tech}</small><br><small class="${m.enabled && st.technologies[m.tech].enabled ? "stock-ok" : "stock-low"}">${m.enabled && st.technologies[m.tech].enabled ? "Offered" : "Not offered"}</small></td><td class="num">${money(m.perGram * 1000)} / kg</td><td>${m.colors.length}</td></tr>`).join("")}</tbody></table></div>
            </div></section>`;
    }

    // ---------- Makers and catalogs ----------
    let catalogCat = "all";
    function catalogs() {
        const rows = [];
        for (const s of M.suppliers()) for (const c of s.categories) if (catalogCat === "all" || catalogCat === c) rows.push([s, c]);
        const summary = (s, c) => {
            const list = M.forSupplier(s.id).filter(o => o.category === c);
            const orders = `${list.filter(o => ["Pending Request", "Quote Sent"].includes(o.status)).length} waiting, ${list.filter(o => M.ACTIVE.includes(o.status)).length} in progress, ${list.filter(o => o.status === "Delivered").length} delivered`;
            if (c === "modular") {
                const parts = M.catalog(s.id);
                const b24 = parts.find(p => p.code === "BR-2x4");
                return { catalog: `${parts.length} parts`, stock: `${parts.filter(p => p.stock < 100).length} low on stock`, prices: `Brick 2 × 4: ${b24 ? money(b24.price) : "–"}, kit fee ${money(M.modularSettings(s.id).kitFee)}`, orders };
            }
            const st = M.printSettings(s.id);
            const on = st.materials.filter(m => m.enabled && st.technologies[m.tech].enabled);
            const pla = on.find(m => m.name === "PLA") || on[0];
            return { catalog: `${on.length} materials`, stock: Object.keys(st.technologies).filter(k => st.technologies[k].enabled).join(", "), prices: pla ? `${pla.name} ${money(pla.perGram * 1000)} / kg, minimum ${money(st.minFee)}` : "–", orders };
        };
        $("view").innerHTML = `
            ${head("Makers and catalogs", "Each maker's catalog, stock, materials, production prices and order progress. Makers edit these in their partner panel.")}
            <div class="toolbar" role="group" aria-label="Filter by category">
                ${CAT_NAMES.map(([k, t]) => `<button type="button" class="chip-filter" data-cat-filter="${k}" aria-pressed="${catalogCat === k}">${t}</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Maker</th><th>Category</th><th>Status</th><th>Catalog</th><th>Stock or printers</th><th>Production prices</th><th>Orders</th><th></th></tr></thead>
                <tbody>${rows.map(([s, c]) => { const x = summary(s, c); return `<tr>
                    <td><b>${esc(s.company)}</b>${M.isSample(s) ? " " + sampleChip : ""}<br><small class="hint">${esc(s.city)}</small></td>
                    <td><span class="cat-chip ${c}">${esc(M.CATEGORIES[c].name)}</span></td>
                    <td>${statusText(s)}</td><td>${x.catalog}</td><td>${x.stock}</td><td>${x.prices}</td><td><small>${x.orders}</small></td>
                    <td class="num"><a class="btn small secondary" href="#makers/${esc(s.id)}">Open catalog</a></td></tr>`; }).join("")}</tbody>
            </table></div>`;
        $("view").querySelectorAll("[data-cat-filter]").forEach(b => b.addEventListener("click", () => { catalogCat = b.dataset.catFilter; catalogs(); }));
    }

    // ---------- Orders and commission ----------
    let orderFilter = "all", orderCat = "all";
    function statusChip(o) {
        return `<span class="status-chip ${o.type === "digital" ? "s-done" : o.status === "Cancelled" ? "s-cancel" : o.status === "Pending Request" ? "s-pending" : o.status === "Quote Sent" ? "s-quote" : o.status === "Delivered" ? "s-done" : "s-active"}">${o.type === "digital" ? "Files unlocked" : esc(M.label(o.status))}</span>`;
    }
    function orders() {
        const groups = {
            all: () => true,
            open: o => ["Pending Request", "Quote Sent"].includes(o.status),
            active: o => M.ACTIVE.includes(o.status),
            done: o => o.status === "Delivered" && o.type !== "digital",
            digital: o => o.type === "digital",
            cancelled: o => o.status === "Cancelled"
        };
        const inCat = o => orderCat === "all" || o.category === orderCat;
        const all = M.orders().slice().sort((a, b) => b.placedAt - a.placedAt).filter(inCat);
        const list = all.filter(groups[orderFilter]);
        const sum = f => list.filter(sold).reduce((t, o) => t + f(M.finance(o)), 0);
        $("view").innerHTML = `
            ${head("Orders and commission", "Every request, order and design pack, as the maker and the customer see it, with what each side gets. Commission is fixed when the request is sent: changing the rate under Commission and fees only affects new requests.")}
            <div class="toolbar" role="group" aria-label="Filter orders">
                ${[["all", "All"], ["open", "Waiting"], ["active", "In progress"], ["done", "Delivered"], ["digital", "Design packs"], ["cancelled", "Cancelled"]].map(([k, t]) =>
                    `<button type="button" class="chip-filter" data-filter="${k}" aria-pressed="${orderFilter === k}">${t} (${all.filter(groups[k]).length})</button>`).join("")}
            </div>
            <div class="toolbar" role="group" aria-label="Filter by category">
                ${CAT_NAMES.map(([k, t]) => `<button type="button" class="chip-filter" data-cat-filter="${k}" aria-pressed="${orderCat === k}">${t}</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data orders-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Maker</th><th>Category</th><th class="num">Production</th><th class="num">Design fee</th><th class="num">Shipping</th><th class="num">DreamBrixy commission</th><th class="num">To the maker</th><th>Status</th></tr></thead>
                <tbody>${list.map(o => {
                    const f = M.finance(o);
                    const digital = o.type === "digital";
                    return `<tr data-order="${esc(o.id)}"><td><b>${esc(o.id)}</b>${o.seed ? " " + sampleChip : ""}<br><small class="hint">${dateFmt.format(new Date(o.placedAt))}</small><br><small>${esc(o.item.title)}</small></td>
                        <td>${esc(o.customer.name)}<br><small class="hint">${esc(o.customer.email || "")}${city(o) ? `<br>${esc(city(o))}` : ""}</small></td>
                        <td>${digital ? '<small class="hint">No maker</small>' : esc(makerName(o.supplierId))}</td>
                        <td>${digital ? '<span class="cat-chip">Design pack</span>' : `<span class="cat-chip ${o.category}">${esc(M.CATEGORIES[o.category].name)}</span><br><small class="hint">Quantity ${o.totals.qty}</small>`}</td>
                        <td class="num">${digital ? "–" : money(f.production)}</td>
                        <td class="num">${money(f.designFee)}</td>
                        <td class="num">${digital ? "–" : money(f.shipping)}</td>
                        <td class="num">${digital ? "–" : `${money(f.commission)}<br><small class="hint">${pct(f.rate)}</small>`}</td>
                        <td class="num">${digital ? "–" : money(f.payout)}</td>
                        <td>${statusChip(o)}<br><small class="hint">${esc(M.paymentStatus(o))}</small></td></tr>`;
                }).join("") || '<tr><td colspan="10" class="hint">No orders here.</td></tr>'}</tbody>
                ${list.length ? `<tfoot><tr><td colspan="4"><b>Accepted orders in this list</b></td><td class="num"><b>${money(sum(f => f.production))}</b></td><td class="num"><b>${money(sum(f => f.designFee))}</b></td><td class="num"><b>${money(sum(f => f.shipping))}</b></td><td class="num"><b>${money(sum(f => f.commission))}</b></td><td class="num"><b>${money(sum(f => f.payout))}</b></td><td></td></tr></tfoot>` : ""}
            </table></div>
            <p class="demo-note">Demo Mode: sample orders marked Sample are made up; orders placed in this browser appear here and in the maker's partner panel. No real payments.</p>`;
        $("view").querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { orderFilter = b.dataset.filter; orders(); }));
        $("view").querySelectorAll("[data-cat-filter]").forEach(b => b.addEventListener("click", () => { orderCat = b.dataset.catFilter; orders(); }));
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

    // ---------- Business requests ----------
    const LEAD_CATS = [["all", "All"], ["subscription", "Software subscription"], ["licensing", "Licensing"], ["whitelabel", "White label"], ["api", "API integration"]];
    const leadCat = l => {
        const text = (l.interest || []).join(" ").toLowerCase();
        return { subscription: text.includes("subscription"), licensing: text.includes("licens"), whitelabel: text.includes("white label"), api: /\bapi\b/.test(text) };
    };
    let leadFilter = "all";
    function leads() {
        const all = P.leads();
        const list = all.filter(l => leadFilter === "all" || leadCat(l)[leadFilter]);
        const kinds = { "business-demo": "Business demo request", enterprise: "Enterprise call", partner: "Partner sign-up" };
        $("view").innerHTML = `
            ${head("Business requests", "Requests from Request a Business Demo on the For Businesses page, and Enterprise questions from makers. Saved in this browser; nobody is emailed.")}
            <div class="toolbar" role="group" aria-label="Filter by what they want">
                ${LEAD_CATS.map(([k, t]) => `<button type="button" class="chip-filter" data-lead-filter="${k}" aria-pressed="${leadFilter === k}">${t} (${all.filter(l => k === "all" || leadCat(l)[k]).length})</button>`).join("")}
            </div>
            <div class="table-wrap"><table class="data">
                <thead><tr><th>Company</th><th>Contact</th><th>Request</th><th>Interested in</th><th>Received</th><th>Status</th></tr></thead>
                <tbody>${list.map(l => `<tr data-id="${esc(l.id)}">
                    <td><b>${esc(l.company)}</b>${l.demo ? " " + sampleChip : ""}<br><small class="hint">${esc(l.country || "")}${l.size ? `, ${esc(l.size)}` : ""}</small></td>
                    <td>${esc(l.name)}<br><small class="hint">${esc(l.email)}${l.phone ? `, ${esc(l.phone)}` : ""}</small></td>
                    <td>${esc(kinds[l.kind] || l.kind)}${l.type ? `<br><small class="hint">${esc(l.type)}</small>` : ""}${l.message ? `<br><small class="hint">“${esc(l.message)}”</small>` : ""}</td>
                    <td>${(l.interest || []).map(i => `<span class="cat-chip">${esc(i)}</span>`).join(" ")}</td>
                    <td>${dateFmt.format(new Date(l.at))}</td>
                    <td><select data-status aria-label="Status" style="width: auto; margin: 0;">${["New", "Contacted", "Demo booked", "Closed"].map(s => `<option${l.status === s ? " selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")
                    || '<tr><td colspan="6" class="hint">No requests in this category yet. Send one from the For Businesses page.</td></tr>'}</tbody>
            </table></div>
            <p class="demo-note">Demo Mode: requests marked Sample are made up for the demo.</p>`;
        $("view").querySelectorAll("[data-lead-filter]").forEach(b => b.addEventListener("click", () => { leadFilter = b.dataset.leadFilter; leads(); }));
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
