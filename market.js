/*
 * DreamBrixy marketplace (Demo Mode).
 * DreamBrixy is a technology platform: it designs with AI and connects customers with makers.
 * This file keeps the demo marketplace in this browser (localStorage), shared by the customer pages
 * and the supplier dashboard: suppliers, the modular parts catalog, 3D printing settings,
 * price estimates, production requests, quotes, order statuses, commission and payouts.
 * Nothing here is a real account, payment, maker or production.
 *
 * Needs order.js (Modura) loaded first.
 */
const ModuraMarket = (() => {
    const KEYS = {
        suppliers: "moduraSuppliers",
        session: "moduraSupplierSession",
        catalog: "moduraCatalog",
        print: "moduraPrintSettings",
        modular: "moduraModularSettings",
        orders: "moduraOrders",
        seed: "moduraMarketSeed",
        settings: "moduraPlatformSettings"
    };
    const SEED_VERSION = 2;

    // ---------- Platform rules (editable in the admin dashboard, Demo Mode) ----------
    const DEFAULT_SETTINGS = {
        rates: { marketplace: 0.10, business: 0.05, enterprise: 0.04 },   // commission on the product (production) amount, by plan
        designFee: { ai: 8, demo: 5 },        // digital design fee on a physical order, kept by the platform
        digitalPack: { ai: 14, demo: 9 },     // design files only: model file, parts list, instructions
        expressExtra: 9,                      // added to the maker's shipping fee for express
        planPrices: { marketplace: 0, business: 149, enterprise: 990 },  // monthly software fee for makers, example prices
        premium: { monthly: 7.99, yearly: 79 }   // Premium for customers, example prices
    };
    const PLANS = {
        marketplace: { name: "Marketplace Partner" },
        business: { name: "Business SaaS" },
        enterprise: { name: "Enterprise / White Label" }
    };

    function settings() {
        const saved = read(KEYS.settings, {}) || {};
        const out = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
        for (const [k, v] of Object.entries(saved)) {
            if (v && typeof v === "object" && !Array.isArray(v)) Object.assign(out[k] || (out[k] = {}), v);
            else if (v !== undefined) out[k] = v;
        }
        return out;
    }
    const saveSettings = next => write(KEYS.settings, next);

    const PLATFORM = {
        get commission() { return settings().rates.marketplace; },
        get designFee() { return settings().designFee; },
        get digitalPack() { return settings().digitalPack; },
        get expressExtra() { return settings().expressExtra; }
    };

    const CATEGORIES = {
        modular: { name: "Modular Building", studio: "bricks" },
        printing: { name: "3D Printing", studio: "print" }
    };
    const categoryOf = studio => studio === "print" ? "printing" : "modular";

    const STATUSES = ["Pending Request", "Quote Sent", "Quote Accepted", "In Production", "Quality Control", "Shipped", "Delivered", "Cancelled"];
    const FLOW = STATUSES.slice(0, 7);
    const ACTIVE = ["Quote Accepted", "In Production", "Quality Control", "Shipped"];
    const LABELS = { "In Production": "In Production / Preparing" };
    const label = status => LABELS[status] || status;
    // what a supplier can move an order to next
    const NEXT = {
        "Quote Accepted": ["In Production"],
        "In Production": ["Quality Control"],
        "Quality Control": ["Shipped", "In Production"],
        "Shipped": ["Delivered"]
    };

    // ---------- Storage ----------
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

    const uid = prefix => prefix + "-" + Math.random().toString(36).slice(2, 8);
    const round2 = n => Math.round(n * 100) / 100;
    const DAY = 86400000;

    // ---------- Seed data ----------
    const DEMO_ID = "sup-atlas";

    // Sample makers. They are fictional companies made up for the demo.
    function seedSuppliers(now) {
        const base = { approval: "approved", demo: true };
        return [
            {
                ...base, id: DEMO_ID, company: "Atlas Maker Studio", contact: "Deniz Aydın",
                email: "demo@atlasmaker.example", phone: "+90 232 555 01 23", country: "Türkiye", city: "İzmir",
                about: "Brick kit packing and a farm of 12 FDM and 3 resin printers.",
                categories: ["modular", "printing"], routes: { modular: true, printing: true },
                plan: "marketplace", joined: now - 120 * DAY
            },
            {
                ...base, id: "sup-brickworks", company: "BrickWorks Supply", contact: "Ece Kaya",
                email: "hello@brickworks.example", phone: "+90 212 555 04 56", country: "Türkiye", city: "İstanbul",
                about: "Wholesale brick parts and custom kit assembly. Low prices, smaller stock of special parts.",
                categories: ["modular"], routes: { modular: false }, plan: "marketplace", joined: now - 60 * DAY
            },
            {
                ...base, id: "sup-kitforge", company: "KitForge Bursa", contact: "Onur Çelik",
                email: "orders@kitforge.example", phone: "+90 224 555 03 12", country: "Türkiye", city: "Bursa",
                about: "Large part stock and same-day kit picking.",
                categories: ["modular"], routes: { modular: false }, plan: "business", joined: now - 75 * DAY
            },
            {
                ...base, id: "sup-layerlab", company: "LayerLab Prints", contact: "Kerem Şahin",
                email: "team@layerlab.example", phone: "+90 312 555 07 89", country: "Türkiye", city: "Ankara",
                about: "Resin and nylon prints for miniatures and parts.",
                categories: ["printing"], routes: { printing: false }, plan: "business", joined: now - 45 * DAY
            },
            {
                ...base, id: "sup-marmara", company: "Marmara Filament Co.", contact: "Gizem Acar",
                email: "print@marmarafilament.example", phone: "+90 262 555 02 34", country: "Türkiye", city: "Kocaeli",
                about: "FDM printing only, low prices for larger prints.",
                categories: ["printing"], routes: { printing: false }, plan: "marketplace", joined: now - 30 * DAY
            },
            {
                id: "sup-egeprint", company: "Ege Print Collective", contact: "Tolga Ersoy",
                email: "hello@egeprint.example", phone: "+90 252 555 06 78", country: "Türkiye", city: "Muğla",
                about: "Four FDM printers, applying to join DreamBrixy.",
                categories: ["printing"], routes: {}, plan: "marketplace", joined: now - 2 * DAY,
                approval: "pending", appliedAt: now - 2 * DAY
            }
        ];
    }

    // Each sample maker prices and stocks a little differently, so the comparison has something to compare
    function seedPrices() {
        const brickworks = catalogTemplate(0.9).map(r => ({
            ...r,
            stock: ["Slope", "Round"].includes(r.category) ? Math.round(r.stock * 0.02) : Math.round(r.stock * 0.6),
            prepDays: r.prepDays + 1
        }));
        const kitforge = catalogTemplate(1.08).map(r => ({ ...r, stock: r.stock * 3, prepDays: 1 }));
        const layerlab = printTemplate(1.1);
        layerlab.technologies.SLS.enabled = true;
        layerlab.materials.forEach(m => { if (m.name === "Nylon PA12") m.enabled = true; });
        Object.assign(layerlab, { leadDays: 3, shipping: 6.49, minFee: 8 });
        const marmara = printTemplate(0.88);
        marmara.technologies.SLA.enabled = false;
        marmara.materials.forEach(m => { if (["TPU", "Wood-fill PLA"].includes(m.name)) m.enabled = false; });
        Object.assign(marmara, { leadDays: 4, shipping: 4.99, dailyCapacityHours: 16, minFee: 5 });
        const ege = printTemplate(0.95);
        ege.technologies.SLA.enabled = false;
        return {
            catalog: { [DEMO_ID]: catalogTemplate(1), "sup-brickworks": brickworks, "sup-kitforge": kitforge },
            print: { [DEMO_ID]: printTemplate(1), "sup-layerlab": layerlab, "sup-marmara": marmara, "sup-egeprint": ege },
            modular: {
                [DEMO_ID]: modularTemplate(),
                "sup-brickworks": { kitFee: 3.5, shipBase: 4.99, backorderDays: 10 },
                "sup-kitforge": { kitFee: 2, shipBase: 7.49, backorderDays: 4 }
            }
        };
    }

    // Standard parts and their prices; factor lets each supplier price a little differently
    function catalogTemplate(factor = 1) {
        const rows = [];
        const add = (category, w, d, h, price, stock, moq, prepDays, shipFee, connection, material = "ABS") => {
            const size = category === "Wheel" ? `${w} studs wide` : `${w} × ${d}`;
            const prefix = { Brick: "BR", Plate: "PL", Tile: "TL", Slope: "SL", Round: "RD", Wheel: "WH", Baseplate: "BP" }[category];
            rows.push({
                id: uid("part"), code: `${prefix}-${w}${category === "Wheel" ? "" : "x" + d}`,
                name: `${category} ${size}`, category, w, d, h,
                colors: category === "Wheel" ? "Black, Dark gray" : category === "Baseplate" ? "Gray, Green, Blue" : "18 standard colors",
                material, connection, stock, price: round2(price * factor), moq, prepDays, shipFee, image: null
            });
        };
        const studs = "Studs and tubes";
        [[1, 1, .06], [1, 2, .08], [1, 3, .10], [1, 4, .12], [1, 6, .16], [1, 8, .20], [2, 2, .10], [2, 3, .13], [2, 4, .16], [2, 6, .22]]
            .forEach(([w, d, p], i) => add("Brick", w, d, 3, p, [4200, 6800, 2100, 5200, 1600, 900, 3900, 1400, 4600, 1100][i], 10, 1, 0.004, studs));
        [[1, 1, .04], [1, 2, .05], [1, 4, .07], [1, 6, .09], [2, 2, .06], [2, 4, .09], [2, 6, .12], [4, 4, .16], [4, 8, .26], [6, 8, .34]]
            .forEach(([w, d, p], i) => add("Plate", w, d, 1, p, [5000, 6100, 3300, 1200, 4100, 3500, 900, 800, 420, 260][i], 10, 1, 0.003, studs));
        [[1, 1, .05], [1, 2, .07], [1, 4, .10], [2, 2, .09]]
            .forEach(([w, d, p], i) => add("Tile", w, d, 1, p, [3800, 4400, 1500, 2600][i], 10, 1, 0.003, "Smooth top"));
        [[1, 2, .09], [1, 3, .11], [2, 2, .12], [2, 4, .18]]
            .forEach(([w, d, p], i) => add("Slope", w, d, 3, p, [2400, 1300, 1900, 40][i], 10, 2, 0.004, "Studs, angled top"));
        [[1, 1, .07], [2, 2, .12], [4, 4, .32]]
            .forEach(([w, d, p], i) => add("Round", w, d, 3, p, [2900, 1700, 300][i], 10, 2, 0.004, studs));
        add("Wheel", 2, 2, 0, .35, 600, 4, 2, 0.02, "Axle", "ABS + rubber tire");
        add("Wheel", 3, 3, 0, .45, 380, 4, 2, 0.03, "Axle", "ABS + rubber tire");
        add("Baseplate", 8, 16, 1, 2.49, 140, 1, 1, 0.25, "Studs");
        add("Baseplate", 16, 16, 1, 3.99, 90, 1, 1, 0.4, "Studs");
        add("Baseplate", 32, 32, 1, 9.99, 35, 1, 2, 0.9, "Studs");
        return rows;
    }

    const ALL_COLORS = ["White", "Black", "Gray", "Silver", "Red", "Orange", "Yellow", "Green", "Teal", "Blue", "Navy", "Purple", "Pink", "Sand", "Terracotta", "Wood brown"];

    function printTemplate(factor = 1) {
        const m = (name, tech, perGram, colors, enabled = true) => ({ name, tech, perGram: round2(perGram * factor * 1000) / 1000, colors, enabled });
        return {
            technologies: {
                FDM: { enabled: true, build: { w: 25, d: 25, h: 30 }, hourly: 1.0, finishing: 4 },
                SLA: { enabled: true, build: { w: 20, d: 12, h: 20 }, hourly: 1.5, finishing: 6 },
                SLS: { enabled: false, build: { w: 30, d: 30, h: 30 }, hourly: 3.5, finishing: 8 }
            },
            materials: [
                m("PLA", "FDM", 0.040, ALL_COLORS.filter(c => c !== "Wood brown")),
                m("PETG", "FDM", 0.045, ["White", "Black", "Gray", "Red", "Orange", "Green", "Blue", "Navy", "Teal", "Terracotta"]),
                m("ABS", "FDM", 0.045, ["White", "Black", "Gray", "Red", "Blue", "Yellow"]),
                m("TPU", "FDM", 0.070, ["White", "Black", "Red", "Blue", "Pink"]),
                m("Wood-fill PLA", "FDM", 0.060, ["Wood brown", "Sand"]),
                m("Resin", "SLA", 0.090, ["Gray", "White", "Black", "Sand"]),
                m("Nylon PA12", "SLS", 0.120, ["White", "Black"], false)
            ],
            minFee: 6,
            paintingPerColor: 3,
            dailyCapacityHours: 40,
            leadDays: 2,
            shipping: 5.99
        };
    }

    function modularTemplate() {
        return { kitFee: 2.5, shipBase: 5.99, backorderDays: 7 };
    }

    const CUSTOMERS = [
        ["Elif Kaya", "İstanbul"], ["Mert Arslan", "Ankara"], ["Zeynep Tuna", "İzmir"], ["Can Demir", "Bursa"],
        ["Selin Öztürk", "Antalya"], ["Burak Yılmaz", "Eskişehir"], ["Ayla Sezer", "Muğla"], ["Emre Bozkurt", "Konya"]
    ];

    // Past demo orders for the demo supplier, so the dashboard has history
    function seedOrders(now) {
        const plan = [
            // days ago, studio, sample, title, production, status, qty
            [52, "bricks", "castle", "Fantasy Wizard Castle", 31.4, "Delivered", 1],
            [47, "print", "vase", "Spiral Vase", 9.8, "Delivered", 2],
            [44, "bricks", "space", "Space Explorer Base", 18.9, "Delivered", 1],
            [38, "print", "figurine", "Sleeping Cat Figurine", 14.2, "Delivered", 1],
            [33, "bricks", "gamer", "Aesthetic Gamer Room", 24.6, "Delivered", 1],
            [29, "print", "lamp", "Twisted Lamp Shade", 16.5, "Delivered", 1],
            [26, "bricks", "cyberpunk", "Cyberpunk Future City", 27.3, "Delivered", 2],
            [22, "print", "stand", "Phone Stand", 8.9, "Delivered", 3],
            [18, "bricks", "studio", "Dream Artist Studio", 19.7, "Delivered", 1],
            [15, "print", "planter", "Geometric Planter", 13.4, "Delivered", 2],
            [12, "bricks", "castle", "Dragon Keep", 35.9, "Cancelled", 1],
            [9, "print", "building", "Miniature Building", 22.8, "Shipped", 1],
            [7, "bricks", "space", "Moon Rover Outpost", 21.2, "Quality Control", 1],
            [5, "print", "keychain", "Name Keychain", 4.6, "In Production", 6],
            [3, "bricks", "gamer", "Retro Arcade Corner", 23.5, "Quote Accepted", 1],
            [2, "print", "vase", "Ocean Wave Vase", 11.2, "Quote Sent", 1],
            [1, "bricks", "cyberpunk", "Neon Night Market", 26.4, "Pending Request", 1],
            [0.2, "print", "figurine", "Resting Fox Figurine", 15.1, "Pending Request", 1]
        ];
        const images = { castle: "images/castle2.jpeg", space: "images/space1.jpeg", gamer: "images/gamer2.jpeg", cyberpunk: "images/cyberpunk3.jpeg", studio: "images/studio1.jpeg" };
        const printInfo = {
            vase: ["Vase", "PLA", [["Sand", "#D9B98C"]], "11.7 × 11.9 × 20 cm"],
            figurine: ["Figurine", "Resin", [["Gray", "#8D93A0"]], "9.6 × 9.8 × 5.1 cm"],
            lamp: ["Lamp shade", "PLA", [["White", "#F2F3F5"]], "15.3 × 15.3 × 17.2 cm"],
            stand: ["Phone stand", "PETG", [["Black", "#1B1B22"]], "9.2 × 8.2 × 10.2 cm"],
            planter: ["Planter", "PETG", [["Terracotta", "#C8643B"]], "12.4 × 12.4 × 14.4 cm"],
            building: ["Miniature building", "Resin", [["Silver", "#C3C8D2"], ["Red", "#D9363E"]], "14 × 11 × 14.4 cm"],
            keychain: ["Keychain", "PLA", [["White", "#F2F3F5"], ["Blue", "#2F6FED"]], "8.8 × 2.8 × 0.8 cm"]
        };
        return plan.map(([daysAgo, studio, sample, title, production, status, qty], n) => {
            const [name, city] = CUSTOMERS[n % CUSTOMERS.length];
            const placedAt = now - daysAgo * DAY - (n * 37 % 300) * 60000;
            const category = categoryOf(studio);
            const designFee = n % 3 === 0 ? PLATFORM.designFee.demo : PLATFORM.designFee.ai;
            const shipping = 5.99;
            const prod = round2(production * qty);
            const p = printInfo[sample];
            const item = studio === "bricks"
                ? {
                    studio, title, image: images[sample], description: "A custom brick set designed on DreamBrixy.",
                    details: [{ label: "Designed by", value: n % 3 === 0 ? "Demo matching" : "Claude (AI)" }, { label: "Size", value: "Medium" }],
                    price: round2(designFee + production), model: { kind: "bricks", sample, colorMap: {} }
                }
                : {
                    studio, title, image: null, description: "A custom 3D print designed on DreamBrixy.",
                    details: [
                        { label: "Designed by", value: n % 3 === 0 ? "Demo matching" : "Claude (AI)" },
                        { label: "Object", value: p[0] }, { label: "Material", value: p[1] },
                        { label: "Size", value: p[3] }, { label: "Colors", value: p[2].map(c => c[0]).join(", ") }
                    ],
                    price: round2(designFee + production),
                    model: { kind: "print", sample, colors: p[2], material: p[1], colorMap: {} }
                };
            item.pricing = { designFee, production, shipping, leadDays: studio === "bricks" ? 3 : 2, supplierId: DEMO_ID, category };
            const order = {
                id: "MOD-" + (studio === "print" ? "P" : "B") + "-" + (20410 + n * 137),
                placedAt, item, seed: true, mine: false, category, supplierId: DEMO_ID,
                customer: { name, email: name.split(" ")[0].toLowerCase() + "@example.com", address: city },
                notes: n % 4 === 1 ? "It's a gift, please pack it nicely." : "",
                shipping: "standard", payment: "after-quote",
                totals: { qty, designFee, production: prod, shipping, total: round2(designFee + prod + shipping) },
                commissionRate: 0.10,
                status: "Pending Request",
                history: [{ status: "Pending Request", at: placedAt, by: "customer" }],
                quote: null
            };
            const steps = status === "Cancelled" ? ["Cancelled"] : FLOW.slice(1, FLOW.indexOf(status) + 1);
            let t = placedAt;
            for (const s of steps) {
                t += (s === "Cancelled" ? 0.4 : 0.5 + (n % 3) * 0.3) * DAY;
                if (s === "Quote Sent" || (s === "Quote Accepted" && !order.quote)) {
                    const custom = n % 4 === 2;
                    order.quote = {
                        production: custom ? round2(prod * 1.08) : prod, shipping, leadDays: item.pricing.leadDays,
                        message: custom ? "Added a reinforced base so it ships safely." : "Confirmed at the estimated price.",
                        at: t, by: "supplier"
                    };
                }
                if (s === "Quote Accepted" && order.quote) {
                    order.totals.production = order.quote.production;
                    order.totals.shipping = order.quote.shipping;
                    order.totals.total = round2(designFee + order.quote.production + order.quote.shipping);
                    order.paidAt = t;
                }
                order.status = s;
                order.history.push({ status: s, at: Math.min(t, now), by: s === "Quote Accepted" ? "customer" : "supplier", note: s === "Cancelled" ? "Declined: the dragon wing parts are out of stock." : "" });
            }
            if (status === "Cancelled") order.cancelReason = "Declined: the dragon wing parts are out of stock.";
            return order;
        });
    }

    function init() {
        const seeded = read(KEYS.seed, 0);
        if (seeded === SEED_VERSION) return migrate();
        const now = Date.now();
        const suppliers = seedSuppliers(now);
        write(KEYS.suppliers, suppliers);
        const prices = seedPrices();
        write(KEYS.catalog, prices.catalog);
        write(KEYS.print, prices.print);
        write(KEYS.modular, prices.modular);
        const existing = read(KEYS.orders, []).filter(o => !o.seed);
        write(KEYS.orders, existing.concat(seedOrders(now)));
        write(KEYS.seed, SEED_VERSION);
        migrate();
    }

    // Sample applications for the admin review queue (fictional companies, Demo Mode)
    const SAMPLE_APPS_KEY = "moduraSampleApplications";
    function seedApplications() {
        if (read(SAMPLE_APPS_KEY, false)) return;
        const now = Date.now();
        const list = suppliers();
        const add = [
            {
                id: "sup-anadolu", company: "Anadolu Brick Lab", contact: "Sena Yıldız",
                email: "hello@anadolubrick.example", phone: "+90 222 555 08 41", country: "Türkiye", city: "Eskişehir",
                about: "Brick kit packing for schools and toy shops. Two packing lines, about 400 kits a week.",
                categories: ["modular"], routes: {}, plan: "marketplace", joined: now - 1 * DAY,
                approval: "pending", appliedAt: now - 1 * DAY, demo: true
            },
            {
                id: "sup-novaresin", company: "Nova Resin Studio", contact: "Arda Koç",
                email: "studio@novaresin.example", phone: "+90 242 555 09 17", country: "Türkiye", city: "Antalya",
                about: "Small resin studio, two SLA printers, mostly miniatures.",
                categories: ["printing"], routes: {}, plan: "marketplace", joined: now - 9 * DAY,
                approval: "rejected", appliedAt: now - 9 * DAY, approvalAt: now - 7 * DAY,
                approvalNote: "Sample prints didn't pass the quality check.", demo: true,
                approvalLog: [{ approval: "rejected", at: now - 7 * DAY, note: "Sample prints didn't pass the quality check." }]
            }
        ].filter(x => !list.some(y => y.id === x.id));
        if (add.length) {
            write(KEYS.suppliers, list.concat(add));
            const cat = read(KEYS.catalog, {}), pr = read(KEYS.print, {}), mod = read(KEYS.modular, {});
            if (!cat["sup-anadolu"]) { cat["sup-anadolu"] = catalogTemplate(0.95); mod["sup-anadolu"] = { kitFee: 2, shipBase: 5.49, backorderDays: 8 }; }
            if (!pr["sup-novaresin"]) { pr["sup-novaresin"] = printTemplate(1.15); pr["sup-novaresin"].technologies.FDM.enabled = false; }
            write(KEYS.catalog, cat); write(KEYS.print, pr); write(KEYS.modular, mod);
        }
        write(SAMPLE_APPS_KEY, true);
    }

    // Sample makers, applications and orders made up for the demo
    const SAMPLE_MAKERS = ["sup-atlas", "sup-brickworks", "sup-kitforge", "sup-layerlab", "sup-marmara", "sup-egeprint", "sup-anadolu", "sup-novaresin"];
    const isSample = s => !!s && (!!s.demo || SAMPLE_MAKERS.includes(s.id));

    // Orders saved by the earlier version of the demo become production requests
    function migrate() {
        seedApplications();
        const list = read(KEYS.orders, []);
        let changed = false;
        for (const o of list) {
            if (o.status && o.commissionRate === undefined && o.supplierId) {
                o.commissionRate = 0.10;
                changed = true;
            }
            if (o.status) continue;
            changed = true;
            o.category = categoryOf(o.item && o.item.studio);
            o.supplierId = supplierFor(o.category).id;
            o.mine = true;
            o.status = "Pending Request";
            o.history = [{ status: "Pending Request", at: o.placedAt, by: "customer" }];
            o.quote = null;
            const t = o.totals || {};
            o.totals = { qty: t.qty || 1, designFee: 0, production: round2(t.subtotal || 0), shipping: t.shipping || 0, total: t.total || 0 };
        }
        if (changed) write(KEYS.orders, list);
    }

    // Remove the customer's own demo orders, keep the makers' sample history
    function clearMine() {
        write(KEYS.orders, orders().filter(o => !o.mine));
    }

    // Back to the starting sample data: every DreamBrixy key in this browser except the light/dark and language choices
    function reset() {
        try {
            const keys = [];
            for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
            const keep = ["moduraTheme", "moduraLang"];   // display choices, not demo data
            for (const key of keys) if (key && key.startsWith("modura") && !keep.includes(key)) localStorage.removeItem(key);
        } catch (e) { /* ignore */ }
        init();
    }

    // ---------- Suppliers and session ----------
    const suppliers = () => read(KEYS.suppliers, []);
    const supplier = id => suppliers().find(s => s.id === id) || null;

    function saveSupplier(s) {
        const list = suppliers();
        const i = list.findIndex(x => x.id === s.id);
        if (i >= 0) list[i] = s; else list.push(s);
        write(KEYS.suppliers, list);
    }

    // Approved makers can receive requests and appear in the customer's maker comparison
    const isActive = s => !!s && (!s.approval || s.approval === "approved");

    // The maker that receives new requests for a category
    function supplierFor(category) {
        const list = suppliers().filter(isActive);
        return list.find(s => s.categories.includes(category) && s.routes && s.routes[category])
            || list.find(s => s.id === DEMO_ID) || list[0] || null;
    }

    // Approved makers of a category with prices set up, for the comparison screen
    function makersFor(category) {
        return suppliers().filter(s => isActive(s) && s.categories.includes(category) &&
            (category === "modular" ? catalog(s.id).length > 0 : !!read(KEYS.print, {})[s.id]));
    }

    // Commission rate for a maker, from their plan
    function rateFor(s) {
        const sup = typeof s === "string" ? supplier(s) : s;
        const rates = settings().rates;
        return rates[(sup && sup.plan) || "marketplace"] ?? rates.marketplace;
    }

    // Admin (Demo Mode): approve or stop a maker
    function setApproval(id, approval, note = "") {
        const s = supplier(id);
        if (!s) return null;
        s.approval = approval;
        s.approvalNote = note;
        s.approvalAt = Date.now();
        s.approvalLog = (s.approvalLog || []).concat({ approval, at: s.approvalAt, note });
        if (approval !== "approved") s.routes = {};
        saveSupplier(s);
        for (const c of ["modular", "printing"]) setRouting(id, c, false);
        return s;
    }

    // Only one supplier receives the demo requests of a category
    function setRouting(id, category, on) {
        const list = suppliers();
        if (on && !isActive(list.find(s => s.id === id))) return;
        for (const s of list) {
            s.routes = s.routes || {};
            if (s.id === id) s.routes[category] = !!on;
            else if (on) s.routes[category] = false;
        }
        if (!list.some(s => s.routes[category])) {
            const demo = list.find(s => s.id === DEMO_ID);
            if (demo) demo.routes[category] = true;
        }
        write(KEYS.suppliers, list);
    }

    const session = () => {
        const s = read(KEYS.session, null);
        return s && supplier(s.supplierId) ? supplier(s.supplierId) : null;
    };
    const signIn = id => write(KEYS.session, { supplierId: id, at: Date.now() });
    const signOut = () => { try { localStorage.removeItem(KEYS.session); } catch (e) { /* ignore */ } };

    function signInWithEmail(email) {
        const s = suppliers().find(x => x.email.toLowerCase() === String(email).trim().toLowerCase());
        if (s) signIn(s.id);
        return s || null;
    }

    function signInDemo() {
        signIn(DEMO_ID);
        return supplier(DEMO_ID);
    }

    function register(form) {
        const categories = form.activity === "both" ? ["modular", "printing"] : [form.activity === "printing" ? "printing" : "modular"];
        const s = {
            id: uid("sup"), company: form.company, contact: form.contact, email: form.email, phone: form.phone,
            country: form.country, city: form.city, about: form.about || "",
            categories, routes: {}, plan: "marketplace", joined: Date.now(),
            approval: "pending", appliedAt: Date.now()
        };
        saveSupplier(s);
        const cat = read(KEYS.catalog, {});
        const pr = read(KEYS.print, {});
        const mod = read(KEYS.modular, {});
        if (categories.includes("modular")) { cat[s.id] = catalogTemplate(1); mod[s.id] = modularTemplate(); }
        if (categories.includes("printing")) pr[s.id] = printTemplate(1);
        write(KEYS.catalog, cat);
        write(KEYS.print, pr);
        write(KEYS.modular, mod);
        signIn(s.id);
        return s;
    }

    // ---------- Modular catalog ----------
    const catalog = id => (read(KEYS.catalog, {})[id] || []);
    function saveCatalog(id, rows) {
        const all = read(KEYS.catalog, {});
        all[id] = rows;
        write(KEYS.catalog, all);
    }
    const modularSettings = id => Object.assign(modularTemplate(), read(KEYS.modular, {})[id] || {});
    function saveModularSettings(id, settings) {
        const all = read(KEYS.modular, {});
        all[id] = settings;
        write(KEYS.modular, all);
    }

    // Which catalog part a model part is made from, and how many
    function kindOf(p) {
        const a = Math.min(p.w, p.d), b = Math.max(p.w, p.d);
        if (p.shape === "wheel") return { category: "Wheel", a: p.d, b: p.d, layers: 1 };
        if (p.shape === "slope") return { category: "Slope", a, b, layers: Math.max(1, Math.round(p.h / 3)) };
        if (p.shape === "round") return { category: "Round", a, b, layers: Math.max(1, Math.round(p.h / 3)) };
        if (p.shape === "tile" && p.h === 1) return { category: "Tile", a, b, layers: 1 };
        if (p.h === 1 || p.h === 2) return { category: "Plate", a, b, layers: p.h };
        return { category: "Brick", a, b, layers: Math.max(1, Math.round(p.h / 3)) };
    }

    // Find the part, or cover a bigger area with the largest part of that kind that fits
    function matchPart(rows, kind) {
        const same = rows.filter(r => r.category === kind.category || (kind.category === "Plate" && r.category === "Baseplate"));
        if (!same.length) return null;
        const size = r => [Math.min(r.w, r.d), Math.max(r.w, r.d)];
        const exact = same.find(r => { const [a, b] = size(r); return a === kind.a && b === kind.b; });
        if (exact) return { part: exact, per: kind.layers, exact: true };
        const area = kind.a * kind.b;
        const fits = same.filter(r => { const [a, b] = size(r); return a <= kind.a && b <= Math.max(kind.a, kind.b) && r.category !== "Baseplate"; });
        const pick = (fits.length ? fits : same).slice().sort((x, y) => y.w * y.d - x.w * x.d)[0];
        const per = Math.ceil(area / (pick.w * pick.d)) * kind.layers;
        return { part: pick, per, exact: false };
    }

    // Price a brick model from a supplier's catalog
    function estimateBricks({ parts, mode, sizeRatio = 1, supplierId }) {
        const sup = supplierId ? supplier(supplierId) : supplierFor("modular");
        const rows = catalog(sup.id);
        const settings = modularSettings(sup.id);
        const lines = {};
        let unmatched = 0;
        for (const p of parts) {
            const m = matchPart(rows, kindOf(p));
            if (!m) { unmatched++; continue; }
            const line = lines[m.part.id] || (lines[m.part.id] = { part: m.part, need: 0, from: 0, exact: true });
            line.need += m.per;
            line.from += 1;
            if (!m.exact) line.exact = false;
        }
        let partsCost = 0, shipParts = 0, leadDays = 1, shortages = 0;
        const list = Object.values(lines).map(line => {
            const need = Math.ceil(line.need * sizeRatio * sizeRatio);
            const billable = Math.max(need, line.part.moq || 1);
            const cost = billable * line.part.price;
            const inStock = line.part.stock >= need;
            if (!inStock) shortages++;
            partsCost += cost;
            shipParts += need * (line.part.shipFee || 0);
            leadDays = Math.max(leadDays, line.part.prepDays || 1);
            return { code: line.part.code, name: line.part.name, price: line.part.price, need, billable, cost, moq: line.part.moq, inStock, stock: line.part.stock, exact: line.exact, partId: line.part.id };
        }).sort((x, y) => y.cost - x.cost);
        if (shortages) leadDays += settings.backorderDays;
        const production = round2(partsCost + settings.kitFee);
        const shipping = round2(settings.shipBase + shipParts);
        const designFee = PLATFORM.designFee[mode === "ai" ? "ai" : "demo"];
        return {
            category: "modular", supplierId: sup.id, supplierName: sup.company,
            designFee, production, shipping, total: round2(designFee + production + shipping),
            leadDays, lines: list, partsCost: round2(partsCost), kitFee: settings.kitFee, shipBase: settings.shipBase,
            shipParts: round2(shipParts), shortages, unmatched
        };
    }

    // ---------- 3D printing ----------
    const printSettings = id => read(KEYS.print, {})[id] || printTemplate(1);
    function savePrintSettings(id, settings) {
        const all = read(KEYS.print, {});
        all[id] = settings;
        write(KEYS.print, all);
    }

    // How each material prints: outer wall and infill (cm, share), speed for FDM
    const PROCESS = {
        PLA: { density: 1.24, shell: 0.12, infill: 0.15, gph: 15 },
        PETG: { density: 1.27, shell: 0.12, infill: 0.15, gph: 13 },
        ABS: { density: 1.04, shell: 0.12, infill: 0.15, gph: 13 },
        TPU: { density: 1.21, shell: 0.12, infill: 0.2, gph: 7 },
        "Wood-fill PLA": { density: 1.15, shell: 0.12, infill: 0.15, gph: 13 },
        Resin: { density: 1.15, shell: 0.25, infill: 0 },
        "Nylon PA12": { density: 1.01, shell: 0.2, infill: 0.5 }
    };

    function estimatePrint({ material, volume, area, heightCm, colorCount = 1, mode, supplierId }) {
        const sup = supplierId ? supplier(supplierId) : supplierFor("printing");
        const st = printSettings(sup.id);
        const mat = st.materials.find(m => m.name === material) || st.materials.find(m => m.enabled) || st.materials[0];
        const tech = st.technologies[mat.tech];
        const pr = PROCESS[mat.name] || PROCESS.PLA;
        const shell = Math.min(volume, area * pr.shell);
        const grams = Math.max(2, (shell + pr.infill * (volume - shell)) * pr.density);
        let hours;
        if (mat.tech === "SLA") hours = Math.max(0.5, (heightCm * 10 / 0.05) * 3.2 / 3600 + 0.25);
        else if (mat.tech === "SLS") hours = Math.max(1, heightCm / 1.5 + 1);
        else hours = Math.max(0.5, grams / pr.gph + 0.2);
        const materialCost = grams * 1.1 * mat.perGram;      // 10% for supports and waste
        const machine = hours * tech.hourly;
        const painting = Math.max(0, colorCount - 1) * st.paintingPerColor;
        const finishing = tech.finishing;
        const raw = materialCost + machine + painting + finishing;
        const production = round2(Math.max(st.minFee, raw));
        const designFee = PLATFORM.designFee[mode === "ai" ? "ai" : "demo"];
        const leadDays = st.leadDays + Math.ceil(hours / Math.max(1, st.dailyCapacityHours));
        return {
            category: "printing", supplierId: sup.id, supplierName: sup.company,
            material: mat.name, tech: mat.tech, grams, hours,
            materialCost: round2(materialCost), machine: round2(machine), painting: round2(painting), finishing,
            minFeeApplied: raw < st.minFee, minFee: st.minFee,
            designFee, production, shipping: st.shipping, total: round2(designFee + production + st.shipping), leadDays
        };
    }

    // ---------- Orders: requests, quotes, statuses ----------
    const orders = () => {
        const list = read(KEYS.orders, []);
        return Array.isArray(list) ? list : [];
    };
    const order = id => orders().find(o => o.id === id) || null;

    function update(id, change) {
        const list = orders();
        const o = list.find(x => x.id === id);
        if (!o) return null;
        change(o);
        write(KEYS.orders, list);
        return o;
    }

    const forSupplier = id => orders().filter(o => o.supplierId === id).sort((a, b) => b.placedAt - a.placedAt);
    const forCustomer = () => orders().filter(o => o.mine !== false && !o.seed).sort((a, b) => b.placedAt - a.placedAt);

    function log(o, status, by, note = "") {
        o.status = status;
        o.history = o.history || [];
        o.history.push({ status, at: Date.now(), by, note });
    }

    function recalc(o) {
        const t = o.totals;
        t.total = round2((t.designFee || 0) + (t.production || 0) + (t.shipping || 0));
    }

    // Supplier: confirm at the estimated price; the customer agreed to it when sending the request
    function acceptAtEstimate(id) {
        return update(id, o => {
            if (o.status !== "Pending Request") return;
            o.quote = { production: o.totals.production, shipping: o.totals.shipping, leadDays: (o.item.pricing || {}).leadDays || 3, message: "Confirmed at the estimated price.", at: Date.now(), by: "supplier" };
            o.paidAt = Date.now();
            log(o, "Quote Accepted", "supplier", "Accepted at the estimated price");
        });
    }

    function sendQuote(id, { production, shipping, leadDays, message }) {
        return update(id, o => {
            if (o.status !== "Pending Request" && o.status !== "Quote Sent") return;
            o.quote = { production: round2(production), shipping: round2(shipping), leadDays: Math.round(leadDays), message: message || "", at: Date.now(), by: "supplier" };
            log(o, "Quote Sent", "supplier", `Quote: ${Modura.money(round2((o.totals.designFee || 0) + production + shipping))}`);
        });
    }

    function decline(id, reason) {
        return update(id, o => {
            if (["Delivered", "Cancelled"].includes(o.status)) return;
            o.cancelReason = reason ? `Declined: ${reason}` : "Declined by the maker";
            if (o.paidAt) o.refundedAt = Date.now();
            log(o, "Cancelled", "supplier", o.cancelReason);
        });
    }

    // Customer: accept the maker's quote; the platform holds the (demo) payment
    function acceptQuote(id) {
        return update(id, o => {
            if (o.status !== "Quote Sent" || !o.quote) return;
            o.totals.production = o.quote.production;
            o.totals.shipping = o.quote.shipping;
            recalc(o);
            o.paidAt = Date.now();
            log(o, "Quote Accepted", "customer");
        });
    }

    function customerCancel(id, reason = "Cancelled by the customer") {
        return update(id, o => {
            if (!["Pending Request", "Quote Sent"].includes(o.status)) return;
            o.cancelReason = reason;
            log(o, "Cancelled", "customer", reason);
        });
    }

    function setStatus(id, status, note = "") {
        return update(id, o => {
            const allowed = (NEXT[o.status] || []).concat(["Delivered", "Cancelled"].includes(o.status) ? [] : ["Cancelled"]);
            if (!allowed.includes(status)) return;
            if (status === "Cancelled") {
                o.cancelReason = note || "Cancelled by the maker";
                if (o.paidAt) o.refundedAt = Date.now();
            }
            if (status === "Delivered") o.releasedAt = Date.now();
            log(o, status, "supplier", note);
        });
    }

    // Who gets what: design fee to the platform, production minus commission plus shipping to the maker
    const rateOf = o => o.commissionRate ?? rateFor(o.supplierId);

    function finance(o) {
        const t = o.totals || {};
        if (o.type === "digital") {
            return { amount: t.total || 0, designFee: t.total || 0, production: 0, shipping: 0, commission: 0, payout: 0, platform: t.total || 0, rate: 0 };
        }
        const production = t.production || 0;
        const rate = rateOf(o);
        const commission = round2(production * rate);
        return {
            rate,
            amount: t.total || 0, designFee: t.designFee || 0, production, shipping: t.shipping || 0,
            commission, payout: round2(production - commission + (t.shipping || 0)),
            platform: round2((t.designFee || 0) + commission)
        };
    }

    function paymentStatus(o) {
        if (o.type === "digital") return "Paid (demo), kept by DreamBrixy";
        if (o.status === "Cancelled") return o.refundedAt ? "Refunded (demo)" : "Not charged";
        if (o.status === "Delivered") return "Paid out to maker (demo)";
        if (o.paidAt) return "Held by platform (demo)";
        return "Awaiting quote";
    }

    const counts = o => o.status !== "Cancelled" && o.status !== "Pending Request" && o.status !== "Quote Sent";

    function stats(id) {
        const list = forSupplier(id);
        const sum = (rows, f) => round2(rows.reduce((s, o) => s + f(o), 0));
        const sold = list.filter(counts);
        return {
            total: list.length,
            pending: list.filter(o => o.status === "Pending Request" || o.status === "Quote Sent").length,
            active: list.filter(o => ACTIVE.includes(o.status)).length,
            completed: list.filter(o => o.status === "Delivered").length,
            cancelled: list.filter(o => o.status === "Cancelled").length,
            volume: sum(sold, o => finance(o).amount),
            commission: sum(sold, o => finance(o).commission),
            payout: sum(sold, o => finance(o).payout),
            designFees: sum(sold, o => finance(o).designFee),
            list
        };
    }

    // Change listener: fires when another tab or page changes the shared data
    function onChange(callback) {
        window.addEventListener("storage", event => {
            if (!event.key || (event.key.startsWith("modura") && event.key !== "moduraTheme")) callback(event.key);
        });
    }

    // ---------- Part pictures (drawn, so every part has one) ----------
    function partImage(part, hex = "#D9363E") {
        if (part.image) return part.image;
        const w = Math.min(part.w, 8), d = Math.min(part.d, 8);
        const unit = 72 / Math.max(w + d * 0.5, 3);
        const hgt = part.category === "Wheel" ? 0 : (part.h || 3) * unit * 0.4;
        const ox = 12, oy = 18 + d * unit * 0.35;
        const sx = w * unit, dx = d * unit * 0.5, dy = d * unit * 0.35;
        const shade = (c, k) => {
            const n = parseInt(c.slice(1), 16);
            const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
            return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
        };
        let svg;
        if (part.category === "Wheel") {
            svg = `<circle cx="50" cy="50" r="30" fill="#1B1B22"/><circle cx="50" cy="50" r="15" fill="#C3C8D2"/><circle cx="50" cy="50" r="4" fill="#5A5E6B"/>`;
        } else {
            const top = `${ox},${oy} ${ox + sx},${oy} ${ox + sx + dx},${oy - dy} ${ox + dx},${oy - dy}`;
            const front = `${ox},${oy} ${ox + sx},${oy} ${ox + sx},${oy + hgt} ${ox},${oy + hgt}`;
            const side = `${ox + sx},${oy} ${ox + sx + dx},${oy - dy} ${ox + sx + dx},${oy - dy + hgt} ${ox + sx},${oy + hgt}`;
            let studs = "";
            if (part.category !== "Tile") {
                for (let j = d - 1; j >= 0; j--) for (let i = 0; i < w; i++) {
                    const cx = ox + (i + 0.5) * unit + (j + 0.5) * unit * 0.5;
                    const cy = oy - (j + 0.5) * unit * 0.35;
                    if (part.category === "Slope" && j < d - 1) continue;
                    studs += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy - 2).toFixed(1)}" rx="${(unit * 0.28).toFixed(1)}" ry="${(unit * 0.14).toFixed(1)}" fill="${shade(hex, 1.15)}"/>`;
                }
            }
            svg = `<polygon points="${front}" fill="${shade(hex, 0.85)}"/><polygon points="${side}" fill="${shade(hex, 0.65)}"/><polygon points="${top}" fill="${hex}"/>${studs}`;
        }
        return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${svg}</svg>`);
    }

    init();

    return {
        PLATFORM, PLANS, CATEGORIES, STATUSES, FLOW, ACTIVE, NEXT, DEMO_ID, ALL_COLORS, PROCESS,
        label, categoryOf, reset, settings, saveSettings, rateFor, isActive, isSample, setApproval, makersFor,
        suppliers, supplier, saveSupplier, supplierFor, setRouting,
        session, signIn, signOut, signInWithEmail, signInDemo, register,
        catalog, saveCatalog, catalogTemplate, modularSettings, saveModularSettings, estimateBricks, kindOf, matchPart,
        printSettings, savePrintSettings, estimatePrint,
        orders, order, forSupplier, forCustomer, clearMine,
        acceptAtEstimate, sendQuote, decline, acceptQuote, customerCancel, setStatus,
        finance, paymentStatus, stats, onChange, partImage
    };
})();
