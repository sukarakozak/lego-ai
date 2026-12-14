/*
 * DreamBrixy platform helpers (Demo Mode), shared by the customer, business and admin pages:
 * My Designs (saved designs), design files for download, business leads and the demo admin session.
 * Everything is kept in this browser only (localStorage). Nothing is uploaded or sent anywhere.
 *
 * Needs order.js (Modura) and market.js (ModuraMarket) first. samples3d.js is used when present.
 */
const ModuraPlatform = (() => {
    const KEYS = { designs: "moduraDesigns", leads: "moduraLeads", admin: "moduraAdminSession" };

    function read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            return false;
        }
    }

    const uid = prefix => prefix + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const studioName = item => (Modura.STUDIOS[item.studio] || Modura.STUDIOS.bricks).name;

    // ---------- My Designs ----------
    // { id, name, item (as handed to checkout), state (to reopen in the studio), createdAt, updatedAt,
    //   purchased: { orderId, at } | null, orders: [orderId], shared: bool, check: { verdict, issues, at } | null }
    const designs = () => {
        const list = read(KEYS.designs, []);
        return (Array.isArray(list) ? list : []).sort((a, b) => b.updatedAt - a.updatedAt);
    };
    const design = id => designs().find(d => d.id === id) || null;

    function saveDesign(record) {
        const list = designs();
        const now = Date.now();
        const existing = record.id ? list.find(d => d.id === record.id) : null;
        const next = existing
            ? { ...existing, ...record, updatedAt: now }
            : { purchased: null, orders: [], shared: false, check: null, ...record, id: uid("DSN"), createdAt: now, updatedAt: now };
        if (!next.name) next.name = next.item.title;
        const out = existing ? list.map(d => d.id === next.id ? next : d) : [next, ...list];
        if (!write(KEYS.designs, out)) {
            return { ok: false, error: "This browser's storage for the demo is full. Delete a saved design and try again." };
        }
        return { ok: true, id: next.id, design: next };
    }

    function updateDesign(id, change) {
        const list = designs();
        const d = list.find(x => x.id === id);
        if (!d) return null;
        change(d);
        write(KEYS.designs, list);
        return d;
    }

    const renameDesign = (id, name) => updateDesign(id, d => { d.name = String(name).trim().slice(0, 80) || d.item.title; d.updatedAt = Date.now(); });
    const removeDesign = id => write(KEYS.designs, designs().filter(d => d.id !== id));
    const setShared = (id, on) => updateDesign(id, d => { d.shared = !!on; });
    const markPurchased = (id, orderId) => updateDesign(id, d => { d.purchased = { orderId, at: Date.now() }; });
    const markOrdered = (id, orderId) => updateDesign(id, d => { d.orders = [...new Set([...(d.orders || []), orderId])]; });
    const setCheck = (id, check) => updateDesign(id, d => { d.check = { ...check, at: Date.now() }; });

    // Smaller picture for storage (the studio snapshot can be large)
    function shrinkImage(url, max = 640) {
        return new Promise(resolve => {
            if (!url || !url.startsWith("data:image")) return resolve(url);
            const img = new Image();
            img.onload = () => {
                const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
                const c = document.createElement("canvas");
                c.width = Math.round(img.naturalWidth * k);
                c.height = Math.round(img.naturalHeight * k);
                const g = c.getContext("2d");
                g.fillStyle = "#EEF1F7";
                g.fillRect(0, 0, c.width, c.height);
                g.drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL("image/jpeg", 0.8));
            };
            img.onerror = () => resolve(url);
            img.src = url;
        });
    }

    // ---------- Design files ----------
    const BRICK_COLORS = [
        ["White", "#F2F3F5"], ["Light gray", "#C3C8D2"], ["Dark gray", "#5A5E6B"], ["Black", "#1B1B22"],
        ["Red", "#D9363E"], ["Dark red", "#8E1F2A"], ["Orange", "#FF8A1F"], ["Yellow", "#F5C518"],
        ["Tan", "#D9B98C"], ["Brown", "#8B5A3C"], ["Green", "#2EAD5B"], ["Dark green", "#1E7A3E"],
        ["Light blue", "#9ED8F0"], ["Blue", "#2F6FED"], ["Navy", "#22307A"], ["Cyan", "#22C7D6"],
        ["Purple", "#7B3FE4"], ["Pink", "#FF4FA0"]
    ];

    function colorName(hex) {
        const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
        const [r, g, b] = rgb(hex);
        let best = BRICK_COLORS[0], dist = Infinity;
        for (const c of BRICK_COLORS) {
            const [r2, g2, b2] = rgb(c[1]);
            const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
            if (d < dist) { dist = d; best = c; }
        }
        return best[0];
    }

    function partName(p) {
        const a = Math.min(p.w, p.d), b = Math.max(p.w, p.d);
        const dims = `${a} × ${b}`;
        const tall = p.h % 3 === 0 && p.h > 3 ? ` × ${p.h / 3}` : "";
        const plates = p.h % 3 !== 0 && p.h > 1 ? `, ${p.h} plates high` : "";
        switch (p.shape) {
            case "wheel": return `Wheel, ${p.d} studs wide`;
            case "round": return (p.h === 1 ? "Round plate " : "Round brick ") + dims + tall + plates;
            case "slope": return "Slope " + dims + tall + plates;
            case "tile": return (p.h === 1 ? "Tile " : "Smooth brick ") + dims + tall + plates;
            default: return (p.h === 1 ? "Plate " : "Brick ") + dims + tall + plates;
        }
    }

    // Brick parts of a design: saved with it, or the sample model it came from
    function brickParts(item) {
        const m = (item && item.model) || {};
        if (Array.isArray(m.parts) && m.parts.length) return m.parts;
        if (m.sample && typeof ModuraSamples === "object" && ModuraSamples.has(m.sample)) return ModuraSamples.get(m.sample);
        return null;
    }

    function partsTable(parts, colorMap = {}) {
        const rows = {};
        const maker = ModuraMarket.supplierFor("modular");
        const cat = maker ? ModuraMarket.catalog(maker.id) : [];
        for (const p of parts) {
            const hex = (colorMap[p.color.toLowerCase()] || p.color).toLowerCase();
            const name = partName(p);
            const key = name + "|" + hex;
            if (!rows[key]) {
                const m = ModuraMarket.matchPart(cat, ModuraMarket.kindOf(p));
                rows[key] = { name, color: colorName(hex), hex, qty: 0, code: m ? m.part.code + (m.per > 1 ? ` x${m.per}` : "") : "" };
            }
            rows[key].qty++;
        }
        return Object.values(rows).sort((a, b) => a.color.localeCompare(b.color) || b.qty - a.qty);
    }

    // Layer by layer, about 8 to 20 steps (same idea as the Bricks studio's instructions)
    function brickSteps(parts) {
        const order = parts.map((_, i) => i).sort((a, b) => parts[a].y - parts[b].y || parts[a].z - parts[b].z || parts[a].x - parts[b].x);
        const target = Math.max(3, Math.ceil(parts.length / 14));
        const steps = [];
        let current = [];
        let lastY = null;
        for (const i of order) {
            if (current.length >= target && parts[i].y !== lastY) {
                steps.push(current);
                current = [];
            }
            current.push(i);
            lastY = parts[i].y;
        }
        if (current.length) steps.push(current);
        return steps;
    }

    const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const esc = s => Modura.escape(s);
    const slug = s => String(s || "design").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "design";

    const DEMO_NOTE = "Made with the DreamBrixy demo. This design has not been checked or tested by a maker, so it is not confirmed as ready for production.";

    function licenseText(d, purchased) {
        return [
            `DreamBrixy design license (Demo Mode example, not a real license)`,
            ``,
            `Design: ${d.name} (${d.id})`,
            purchased ? `Purchased: ${new Date(purchased.at).toISOString().slice(0, 10)}, order ${purchased.orderId}` : "Not purchased",
            ``,
            `In a live version, buying the design pack would let you build or print this design for yourself`,
            `and give it as a gift. Selling copies would need a commercial license.`,
            `Your own words and photos stay yours. See "Privacy and your designs" on the DreamBrixy site.`,
            ``,
            DEMO_NOTE
        ].join("\n");
    }

    // Files that come with the design pack
    function packFiles(d) {
        const item = d.item;
        const base = slug(d.name);
        const files = [];
        if (item.studio === "bricks") {
            const parts = brickParts(item) || [];
            const colorMap = (item.model && item.model.colorMap) || {};
            const table = partsTable(parts, colorMap);
            files.push({
                name: `${base}-parts-list.csv`, type: "text/csv",
                text: ["Color,Part,Quantity,Catalog code"].concat(table.map(r => [r.color, r.name, r.qty, r.code].map(csvCell).join(","))).join("\n")
            });
            const steps = brickSteps(parts);
            const stepHtml = steps.map((ids, n) => {
                const rows = partsTable(ids.map(i => parts[i]), colorMap);
                return `<section><h2>Step ${n + 1} of ${steps.length}</h2><ul>${rows.map(r =>
                    `<li><i style="background:${r.hex}"></i>${r.qty} × ${esc(r.name)}, ${esc(r.color)}</li>`).join("")}</ul></section>`;
            }).join("");
            files.push({
                name: `${base}-building-instructions.html`, type: "text/html",
                text: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(d.name)}: building instructions</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;color:#1A1B3A}h1{margin-bottom:4px}
.note{background:#FFF6D6;padding:10px 14px;border-radius:8px;font-size:14px}section{border-top:1px solid #ddd;padding:14px 0}
ul{list-style:none;padding:0;columns:2}li{margin:4px 0;display:flex;gap:8px;align-items:center}
i{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid #0003}</style></head><body>
<h1>${esc(d.name)}</h1><p>${parts.length} parts, ${steps.length} steps, bottom to top. Full parts list in the CSV file.</p>
${item.image && item.image.startsWith("data:image") ? `<p><img src="${item.image}" alt="" style="max-width:100%;border-radius:10px"></p>` : ""}
<p class="note">${esc(DEMO_NOTE)}</p>${stepHtml}</body></html>`
            });
            files.push({
                name: `${base}-model.json`, type: "application/json",
                text: JSON.stringify({ format: "modura-bricks-v1", design: d.id, title: d.name, units: "x and z in studs, y in plates (3 plates = 1 brick)", colorChanges: colorMap, sizeRatio: (item.model && item.model.sizeRatio) || 1, parts }, null, 1)
            });
        } else {
            const m = item.model || {};
            const g = item.geometry || {};
            files.push({
                name: `${base}-print-sheet.txt`, type: "text/plain",
                text: [
                    `${d.name}: print sheet`,
                    ``,
                    `Material: ${m.material || "PLA"}`,
                    g.size ? `Size: ${g.size.w.toFixed(1)} × ${g.size.d.toFixed(1)} × ${g.size.h.toFixed(1)} cm (width × depth × height)` : "",
                    g.colors ? `Colors: ${g.colors.join(", ")}` : "",
                    g.volume ? `Solid volume: about ${Math.round(g.volume)} cm³` : "",
                    ``,
                    `Suggested starting settings (general guidance, not tested on this model):`,
                    `FDM: 0.2 mm layers, 3 walls, 15% infill, supports where the model overhangs.`,
                    `Resin: 0.05 mm layers, hollow with a 2.5 mm shell and add drain holes.`,
                    ``,
                    `The 3D file (STL) downloads separately from My Designs.`,
                    ``,
                    DEMO_NOTE
                ].filter(line => line !== "").join("\n")
            });
            files.push({
                name: `${base}-model.json`, type: "application/json",
                text: JSON.stringify({ format: "modura-print-v1", design: d.id, title: d.name, units: "centimeters, y up", material: m.material, scale: m.scale || 1, colorChanges: m.colorMap || {}, sample: m.sample || null, model: m.model || null }, null, 1)
            });
        }
        files.push({ name: `${base}-license.txt`, type: "text/plain", text: licenseText(d, d.purchased) });
        return files;
    }

    // Free with every saved design: a short summary
    function summaryText(d) {
        const lines = [`${d.name}`, `${studioName(d.item)}, saved ${new Date(d.createdAt).toISOString().slice(0, 10)}`, ""];
        if (d.item.description) lines.push(d.item.description, "");
        for (const r of d.item.details || []) if (r.value) lines.push(`${r.label}: ${r.value}`);
        lines.push("", DEMO_NOTE);
        return lines.join("\n");
    }

    // Save a file. Downloads can be blocked inside some previews; callers offer copying instead.
    function download(name, data, type = "text/plain") {
        try {
            const blob = data instanceof Blob ? data : new Blob([data], { type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            return true;
        } catch (e) {
            return false;
        }
    }

    // ---------- Leads from the business page ----------
    // Sample requests so the admin view has something to review (fictional companies, Demo Mode).
    // Added once per browser and again after Reset demo.
    const DAY = 86400000;
    function sampleLeads() {
        const now = Date.now();
        const lead = (n, daysAgo, status, data) => ({ id: "LEAD-sample" + n, kind: "business-demo", at: now - daysAgo * DAY, status, demo: true, ...data });
        return [
            lead(1, 0.3, "New", { company: "Oyuncak Dünyası", name: "Melis Arslan", email: "melis@oyuncakdunyasi.example", phone: "+90 216 555 11 20", country: "Türkiye", type: "Retailer or online shop", size: "51–250 people", interest: ["Software subscription"], message: "We'd like customers to design sets in our shop." }),
            lead(2, 2, "Contacted", { company: "Kidsmart Education", name: "Okan Tekin", email: "okan@kidsmart.example", phone: "", country: "Türkiye", type: "School or education", size: "11–50 people", interest: ["Licensing"], message: "Licensing for 40 school workshops." }),
            lead(3, 4, "Demo booked", { company: "ToyBox Brands", name: "Hande Ercan", email: "hande@toybox.example", phone: "+90 212 555 30 44", country: "Türkiye", type: "Toy or hobby brand", size: "More than 250", interest: ["White label", "API integration"], message: "The designer under our own brand." }),
            lead(4, 6, "New", { company: "PrintCloud API", name: "Ali Vural", email: "ali@printcloud.example", phone: "", country: "Türkiye", type: "3D print farm", size: "1–10 people", interest: ["API integration"], message: "Connect our print farm by API." }),
            lead(5, 11, "Closed", { company: "Makerhane", name: "Derya Polat", email: "derya@makerhane.example", phone: "", country: "Türkiye", type: "Manufacturer", size: "11–50 people", interest: ["Software subscription", "Licensing"], message: "" })
        ];
    }
    function leads() {
        const list = read(KEYS.leads, null);
        if (list) return list;
        const seeded = sampleLeads();
        write(KEYS.leads, seeded);
        return seeded;
    }
    function addLead(kind, data) {
        const lead = { id: uid("LEAD"), kind, at: Date.now(), status: "New", ...data };
        write(KEYS.leads, [lead, ...leads()]);
        return lead;
    }
    const setLeadStatus = (id, status) => write(KEYS.leads, leads().map(l => l.id === id ? { ...l, status } : l));

    // ---------- Premium for customers (Demo Mode: nothing is charged) ----------
    const premium = () => read("moduraPremium", null);
    const startPremium = period => write("moduraPremium", { period: period === "yearly" ? "yearly" : "monthly", since: Date.now() });
    const endPremium = () => { try { localStorage.removeItem("moduraPremium"); } catch (e) { /* ignore */ } };
    // price of a design pack for this customer: included with Premium
    const packPrice = mode => premium() ? 0 : ModuraMarket.PLATFORM.digitalPack[mode];

        // ---------- Demo admin ----------
    const adminSession = () => !!read(KEYS.admin, null);
    const adminSignIn = () => write(KEYS.admin, { at: Date.now() });
    const adminSignOut = () => { try { localStorage.removeItem(KEYS.admin); } catch (e) { /* ignore */ } };

    // ---------- Partnership plans (prices and rates from the admin settings) ----------
    function plans() {
        const st = ModuraMarket.settings();
        const pct = r => `${Math.round(r * 1000) / 10}%`;
        return [
            {
                id: "marketplace", name: "Marketplace Partner", price: st.planPrices.marketplace ? `$${st.planPrices.marketplace}` : "$0",
                per: `/ month + ${pct(st.rates.marketplace)} commission`,
                who: "For makers who want customers without building a shop.",
                points: ["Receive AI-designed production requests", "Your own catalog, prices and stock", "Quotes, order tracking and payouts", `${pct(st.rates.marketplace)} commission on the product price only`]
            },
            {
                id: "business", name: "Business SaaS", price: `$${st.planPrices.business}`, per: `/ month + ${pct(st.rates.business)} commission`,
                who: "For workshops that sell to their own customers too.",
                points: ["Everything in Marketplace Partner", "DreamBrixy's AI design software for your own customers", "Bulk catalog import and stock sync", "Sales analytics and demand forecasts", `Lower ${pct(st.rates.business)} commission on marketplace orders`]
            },
            {
                id: "enterprise", name: "Enterprise / White Label", price: `From $${st.planPrices.enterprise}`, per: "/ month, licensing",
                who: "For manufacturers and brands with their own channels.",
                points: ["The DreamBrixy designer under your brand, on your website", "API for designs, pricing and orders", "Embeddable widget and single sign-on", "Integrations with ERP, slicers and production systems", `${pct(st.rates.enterprise)} commission, dedicated support and service levels`]
            }
        ];
    }

    return {
        plans, premium, startPremium, endPremium, packPrice,
        designs, design, saveDesign, renameDesign, removeDesign, setShared, markPurchased, markOrdered, setCheck, shrinkImage,
        brickParts, partsTable, partName, colorName, brickSteps, packFiles, summaryText, licenseText, download, slug, DEMO_NOTE,
        leads, addLead, setLeadStatus, adminSession, adminSignIn, adminSignOut
    };
})();
