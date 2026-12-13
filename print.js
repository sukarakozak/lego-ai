/*
 * DreamBrixy Print studio: text and photo request.
 * With AI (Claude preview, see ai.js) Claude designs an object to print from the words and/or photo.
 * Without AI the words are matched to seven prepared print categories (English and Turkish).
 */

const printCategories = {
    figurine: {
        title: "Custom Figurine",
        objectType: "Figurine",
        description: "A detailed standing figure on a round base, printed in fine resin so small details stay sharp.",
        use: "A desk or shelf display piece, or a gift.",
        colors: [["Stone gray", "#8D93A0"]],
        features: ["Round base", "Fine surface details", "Stands on its own"],
        material: "Resin",
        heightCm: 12,
        keywords: ["figure", "figurine", "statue", "character", "animal", "cat", "dog", "dragon", "bird", "bust", "toy",
            "figur", "heykel", "karakter", "hayvan", "kedi", "kopek", "ejderha", "kus", "oyuncak"]
    },
    vase: {
        title: "Spiral Vase",
        objectType: "Vase",
        description: "A tall vase with a gentle twisted spiral, printed with a smooth matte finish.",
        use: "For dried flowers, or watertight with a liner for fresh ones.",
        colors: [["Sand", "#D9B98C"]],
        features: ["Twisted spiral walls", "Wide stable base", "Narrow neck"],
        material: "PLA",
        heightCm: 20,
        keywords: ["vase", "flower", "flowers", "bouquet", "vazo", "cicek", "cicekler", "buket"]
    },
    lamp: {
        title: "Twisted Lamp Shade",
        objectType: "Lamp shade",
        description: "A faceted lamp shade with a gentle twist and thin walls that glow warmly around a small bulb.",
        use: "Fits a small LED bulb holder for a bedside or desk light.",
        colors: [["Warm white", "#F4EFE6"]],
        features: ["Twisted facets", "Thin walls that let light through", "Opening for a bulb holder"],
        material: "PLA",
        heightCm: 18,
        keywords: ["lamp", "light", "shade", "lantern", "night", "bulb", "lamba", "abajur", "isik", "fener", "gece"]
    },
    stand: {
        title: "Phone Stand",
        objectType: "Phone stand",
        description: "A sturdy angled stand that holds a phone upright or sideways, with a slot for the charging cable.",
        use: "On a desk or bedside table, for calls, videos and charging.",
        colors: [["Charcoal", "#3A3D45"]],
        features: ["60° viewing angle", "Cable slot", "Rubber-like feet"],
        material: "PETG",
        heightCm: 10,
        keywords: ["phone", "stand", "holder", "tablet", "dock", "desk", "telefon", "stand", "tutucu", "tablet", "masa"]
    },
    planter: {
        title: "Geometric Planter",
        objectType: "Planter",
        description: "A faceted low-poly planter with a drainage hole and a matching saucer.",
        use: "For succulents and small houseplants on a windowsill.",
        colors: [["Terracotta", "#C8643B"]],
        features: ["Low-poly facets", "Drainage hole", "Matching saucer"],
        material: "PETG",
        heightCm: 12,
        keywords: ["planter", "pot", "plant", "succulent", "cactus", "garden", "saksi", "bitki", "sukulent", "kaktus", "bahce"]
    },
    keychain: {
        title: "Name Keychain",
        objectType: "Keychain",
        description: "A flat keychain with a raised name or logo and a strong ring hole, printed in two colors.",
        use: "On keys or a bag, or as a small personal gift.",
        colors: [["White", "#F2F3F5"], ["Blue", "#2F6FED"]],
        features: ["Raised name or logo", "Two colors", "Reinforced ring hole"],
        material: "PLA",
        heightCm: 5,
        keywords: ["keychain", "keyring", "key", "tag", "name", "letters", "anahtarlik", "anahtar", "isim", "etiket", "harf"]
    },
    building: {
        title: "Miniature Building",
        objectType: "Miniature building",
        description: "A small-scale model of a building with windows, doors and roof details.",
        use: "A keepsake of a favorite place, or a piece for a diorama.",
        colors: [["Light gray", "#C3C8D2"]],
        features: ["Window and door details", "Roof tiles", "Flat base"],
        material: "Resin",
        heightCm: 15,
        keywords: ["house", "building", "tower", "home", "church", "mosque", "castle", "bridge",
            "ev", "bina", "kule", "evimiz", "kilise", "cami", "kale", "kopru"]
    }
};

const PRINT_COLOR_WORDS = {
    red: ["Red", "#D9363E"], kirmizi: ["Red", "#D9363E"], blue: ["Blue", "#2F6FED"], mavi: ["Blue", "#2F6FED"],
    green: ["Green", "#2EAD5B"], yesil: ["Green", "#2EAD5B"], yellow: ["Yellow", "#F5C518"], sari: ["Yellow", "#F5C518"],
    orange: ["Orange", "#FF8A1F"], turuncu: ["Orange", "#FF8A1F"], purple: ["Purple", "#7B3FE4"], mor: ["Purple", "#7B3FE4"],
    pink: ["Pink", "#FF5DA2"], pembe: ["Pink", "#FF5DA2"], black: ["Black", "#1B1B22"], siyah: ["Black", "#1B1B22"],
    white: ["White", "#F2F3F5"], beyaz: ["White", "#F2F3F5"], gray: ["Gray", "#9AA0B0"], grey: ["Gray", "#9AA0B0"], gri: ["Gray", "#9AA0B0"],
    gold: ["Gold", "#D4A72C"], altin: ["Gold", "#D4A72C"], silver: ["Silver", "#C3C8D2"], gumus: ["Silver", "#C3C8D2"],
    brown: ["Brown", "#8B5A3C"], kahverengi: ["Brown", "#8B5A3C"], turquoise: ["Turquoise", "#22C7D6"], turkuaz: ["Turquoise", "#22C7D6"]
};

const PRINT_EXAMPLES = [
    "A small sleeping cat figurine for my desk",
    "A twisted vase in sand color for dried flowers",
    "A lamp shade with a star pattern for a night light",
    "Telefon standı, siyah, şarj kablosu için delikli",
    "Evimizin minyatür bir modeli"
];

function printNormalize(text) {
    return text.toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function printTokens(text) {
    return text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
        .map(original => ({ original, plain: printNormalize(original).replace(/[^a-z0-9]/g, "") }))
        .filter(t => t.plain);
}

const printWordMatches = (word, keyword) => keyword.length < 4 ? word === keyword : word.startsWith(keyword);

function readPrintRequest(text) {
    const list = printTokens(text);
    let best = null, bestScore = 0;
    const picked = {};
    for (const [key, cat] of Object.entries(printCategories)) {
        let score = 0;
        for (const keyword of new Set(cat.keywords)) {
            const hit = list.find(t => printWordMatches(t.plain, keyword));
            if (hit) {
                score++;
                (picked[key] = picked[key] || []).push(hit.original.toLocaleLowerCase());
            }
        }
        if (score > bestScore) { best = key; bestScore = score; }
    }
    const colors = [];
    for (const t of list) {
        for (const [word, value] of Object.entries(PRINT_COLOR_WORDS)) {
            if (printWordMatches(t.plain, word) && !colors.some(c => c[0] === value[0])) colors.push(value);
        }
    }
    return { key: best, colors: colors.slice(0, 3), words: best ? [...new Set(picked[best])].slice(0, 6) : [] };
}

{
    const $ = id => document.getElementById(id);
    const input = $("request");
    const MAX_LENGTH = 300;
    const AI_TIMEOUT = 120000;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = ms => new Promise(resolve => setTimeout(resolve, reduceMotion ? 0 : ms));
    let aiReady = false, aiOn = false, aiSeesPhotos = false, aiAnsweredOnce = false;
    let busy = false, activeController = null, cancelled = false;
    let current = null;   // the shown design

    // ---------- 3D preview ----------
    let viewer = null;
    let buildToken = 0;
    let buildController = null;

    function clearViewer() {
        if (viewer) viewer.dispose();
        viewer = null;
        $("modelStage").hidden = true;
        $("modelBar").hidden = true;
        $("spinBar").hidden = true;
        $("viewPresets").hidden = true;
        $("customize").hidden = true;
        $("printPlaceholder").hidden = false;
    }

    // ---------- Customize: size and colors ----------
    // Materials: what they are good at (1-5), how they look in the 3D view, and the printer they need (build volume in cm)
    const DESKTOP = { w: 25, d: 25, h: 30 };
    const MATERIAL_INFO = {
        "PLA": {
            blurb: "Easy, matte plastic with fine layer lines. Good for most decorative prints.",
            ratings: { Detail: 3, Strength: 3, Flexibility: 1, Outdoors: 2 },
            finish: "Matte, fine layer lines", best: "Decor, figurines and planters for indoors",
            look: { roughness: 0.55, bump: 0.015 }, printer: DESKTOP
        },
        "PETG": {
            blurb: "Tougher and a little glossy. Handles water, sun and daily use better than PLA.",
            ratings: { Detail: 3, Strength: 4, Flexibility: 2, Outdoors: 4 },
            finish: "Satin gloss", best: "Phone stands, planters and things used every day",
            look: { roughness: 0.28, bump: 0.012 }, printer: DESKTOP
        },
        "Resin": {
            blurb: "Liquid resin hardened by light. The finest details and a smooth surface, but more brittle.",
            ratings: { Detail: 5, Strength: 2, Flexibility: 1, Outdoors: 1 },
            finish: "Smooth, no layer lines", best: "Figurines, miniatures and small detailed models",
            look: { roughness: 0.32, bump: 0 }, printer: { w: 20, d: 12, h: 20 }
        },
        "TPU": {
            blurb: "Soft, rubber-like plastic that bends and springs back.",
            ratings: { Detail: 2, Strength: 4, Flexibility: 5, Outdoors: 3 },
            finish: "Soft and matte", best: "Keychains, grips, bumpers and cases",
            look: { roughness: 0.85, bump: 0.01 }, printer: DESKTOP
        },
        "ABS": {
            blurb: "Tough plastic that takes heat and knocks, the same family as many toys and car parts.",
            ratings: { Detail: 3, Strength: 4, Flexibility: 2, Outdoors: 3 },
            finish: "Matte, fine layer lines", best: "Parts that get warm or get handled a lot",
            look: { roughness: 0.5, bump: 0.014 }, printer: DESKTOP
        },
        "Nylon PA12": {
            blurb: "Nylon powder fused by a laser. Strong and slightly flexible, with no supports needed.",
            ratings: { Detail: 4, Strength: 5, Flexibility: 3, Outdoors: 4 },
            finish: "Fine-grained matte", best: "Functional parts, hinges and complex shapes",
            look: { roughness: 0.8, bump: 0.02 }, printer: { w: 30, d: 30, h: 30 }
        },
        "Wood-fill PLA": {
            blurb: "PLA mixed with fine wood fibers. Looks and feels like light wood, in natural wood tones only.",
            ratings: { Detail: 2, Strength: 2, Flexibility: 1, Outdoors: 1 },
            finish: "Wood grain, matte", best: "Vases, lamp bases and home decor",
            look: { roughness: 0.9, bump: 0.03 }, printer: DESKTOP,
            palette: [["Light wood", "#C9A27A"], ["Walnut", "#7A5234"], ["Birch", "#E2C9A0"]]
        }
    };
    const materialOf = () => MATERIAL_INFO[custom.material] || MATERIAL_INFO.PLA;

    // What the maker who prints for DreamBrixy offers right now (set in their partner panel, Demo Mode)
    const maker = () => ModuraMarket.supplierFor("printing");
    const makerSettings = () => ModuraMarket.printSettings(maker().id);
    function offered() {
        const st = makerSettings();
        return st.materials.filter(m => m.enabled && st.technologies[m.tech] && st.technologies[m.tech].enabled && MATERIAL_INFO[m.name]);
    }
    const offerOf = name => offered().find(m => m.name === name) || null;
    function printerOf(name) {
        const m = offerOf(name);
        return m ? { ...makerSettings().technologies[m.tech].build, tech: m.tech } : { ...(MATERIAL_INFO[name] || MATERIAL_INFO.PLA).printer, tech: "FDM" };
    }
    // Colors the maker stocks in this material; wood-fill keeps its own wood tones
    function paletteOf(name) {
        const info = MATERIAL_INFO[name] || MATERIAL_INFO.PLA;
        if (info.palette) return info.palette;
        const m = offerOf(name);
        const list = m ? FILAMENTS.filter(f => m.colors.includes(f[0])) : FILAMENTS;
        return list.length ? list : FILAMENTS;
    }
    const FILAMENTS = [
        ["White", "#F2F3F5"], ["Black", "#1B1B22"], ["Gray", "#8D93A0"], ["Silver", "#C3C8D2"],
        ["Red", "#D9363E"], ["Orange", "#FF8A1F"], ["Yellow", "#F5C518"], ["Green", "#2EAD5B"],
        ["Teal", "#159A8C"], ["Blue", "#2F6FED"], ["Navy", "#22307A"], ["Purple", "#7B3FE4"],
        ["Pink", "#FF5DA2"], ["Sand", "#D9B98C"], ["Terracotta", "#C8643B"], ["Wood brown", "#8B5A3C"]
    ];
    const COMPARE = [[5, "a matchbox"], [10, "a coffee mug"], [16, "a smartphone"], [24, "a water bottle"], [32, "a sheet of A4 paper"], [99, "a bowling pin"]];
    const COMPARE_FLAT = [[5, "a matchbox"], [9, "a credit card"], [16, "a smartphone"], [20, "a pencil"], [32, "a sheet of A4 paper"], [99, "a ruler"]];
    let custom = null;     // { base: {w, d, h}, longest, colorMap, material }
    let openSlot = null;

    const longestOf = b => Math.max(b.w, b.d, b.h);
    const round1 = n => Math.round(n * 10) / 10;

    function filamentName(hex) {
        const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
        const [r, g, b] = rgb(hex);
        const all = FILAMENTS.concat(MATERIAL_INFO["Wood-fill PLA"].palette);
        let best = all[0], dist = Infinity;
        for (const f of all) {
            const [r2, g2, b2] = rgb(f[1]);
            const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
            if (d < dist) { dist = d; best = f; }
        }
        return best[0];
    }

    function scaledSize() {
        const k = custom.longest / longestOf(custom.base);
        return { w: custom.base.w * k, d: custom.base.d * k, h: custom.base.h * k };
    }

    // Largest size that fits the printer; the object may be turned on the bed, so the two flat sides can swap
    function maxLongest() {
        const b = custom.base, L = longestOf(b), P = printerOf(custom.material);
        const flat = [Math.max(b.w, b.d), Math.min(b.w, b.d)];
        const bed = [Math.max(P.w, P.d), Math.min(P.w, P.d)];
        const k = Math.min(bed[0] / Math.max(flat[0], 0.1), bed[1] / Math.max(flat[1], 0.1), P.h / Math.max(b.h, 0.1));
        return Math.max(3, Math.min(40, Math.floor(L * k * 2) / 2));
    }

    function updateSizeLimit() {
        const slider = $("sizeSlider");
        slider.min = "2";
        slider.step = "0.5";
        slider.max = String(maxLongest());
        custom.longest = Math.min(custom.longest, +slider.max);
        slider.value = String(custom.longest);
    }

    function setMaterial(name) {
        const before = materialOf();
        const choices = offered().map(m => m.name);
        custom.material = choices.includes(name) ? name : (choices.includes("PLA") ? "PLA" : choices[0] || "PLA");
        const info = materialOf();
        viewer.setFinish(info.look);
        if (info.palette) {
            // wood-fill only comes in wood tones
            for (const hex of viewer.colors()) {
                const now = custom.colorMap[hex] || hex;
                if (!info.palette.some(p => p[1].toLowerCase() === now)) custom.colorMap[hex] = info.palette[0][1].toLowerCase();
            }
        } else if (before.palette) {
            custom.colorMap = {};
        }
        viewer.recolor(custom.colorMap);
        openSlot = null;
        updateSizeLimit();
        renderCustomize();
    }

    function startCustomize() {
        custom = { base: viewer.bounds, longest: round1(longestOf(viewer.bounds)), colorMap: {}, material: "PLA", suggested: current && current.material };
        openSlot = null;
        setMaterial(custom.suggested || "PLA");
    }

    function renderMaterial() {
        const info = materialOf();
        const names = offered().map(m => m.name);
        $("materialChoices").innerHTML = (names.length ? names : ["PLA"]).map(name => `
            <button type="button" class="material-choice" data-material="${name}" aria-pressed="${name === custom.material}">
                <b>${name}</b>${name === custom.suggested ? '<small>Suggested</small>' : ""}
            </button>`).join("");
        $("materialBlurb").textContent = info.blurb;
        $("materialRatings").innerHTML = Object.entries(info.ratings).map(([label, n]) => `
            <div class="rating"><span>${label}</span><span class="dots" aria-label="${n} out of 5">${"<i class=on></i>".repeat(n)}${"<i></i>".repeat(5 - n)}</span></div>`).join("");
        const tech = printerOf(custom.material).tech;
        $("materialFacts").textContent = `${info.finish}. Best for: ${info.best.toLowerCase()}. Printed with ${tech} by ${maker().company}.`;
    }

    function renderCustomize() {
        $("customize").hidden = !custom || !viewer;
        if (!custom || !viewer) return;

        const size = scaledSize();
        const dims = `${round1(size.w)} × ${round1(size.d)} × ${round1(size.h)} cm`;
        $("sizeValue").textContent = `${custom.longest} cm`;
        const longest = Math.max(size.w, size.d, size.h);
        const flat = size.h < longest * 0.4;
        const like = (flat ? COMPARE_FLAT : COMPARE).find(([cmMax]) => (flat ? longest : size.h) <= cmMax)[1];
        $("sizeInfo").textContent = `${dims} (width × depth × height), about as ${flat ? "long" : "tall"} as ${like}. Up to ${$("sizeSlider").max} cm fits ${maker().company}'s ${printerOf(custom.material).tech} printer.`;
        $("sizeChip").textContent = dims;
        $("readSize").textContent = `About ${dims} (width × depth × height)`;

        renderMaterial();
        const palette = paletteOf(custom.material);
        const slots = viewer.colors();
        if (openSlot && !slots.includes(openSlot)) openSlot = null;
        $("colorSlots").innerHTML = slots.map(hex => {
            const now = custom.colorMap[hex] || hex;
            return `<button type="button" class="color-slot" data-hex="${hex}" aria-expanded="${openSlot === hex}" title="${filamentName(now)}" aria-label="Change ${filamentName(now)}"><i style="background:${now}"></i></button>`;
        }).join("");
        $("colorPalette").hidden = !openSlot;
        if (openSlot) {
            const nowColor = custom.colorMap[openSlot] || openSlot;
            $("colorPalette").innerHTML = palette.map(([name, hex]) =>
                `<button type="button" class="palette-chip" data-new="${hex}" title="${name}" aria-label="${name}" aria-pressed="${hex.toLowerCase() === nowColor}"><i style="background:${hex}"></i></button>`
            ).join("");
        }
        $("colorsReset").hidden = Object.keys(custom.colorMap).length === 0;
        renderPrice();
        $("colorsHint").textContent = (materialOf().palette ? "Wood-fill comes in natural wood tones. " : `The colors ${maker().company} has in ${custom.material}. `)
            + (slots.length > 1 ? `${slots.length} colors. Pick one, then choose a new one.` : "One color. Pick it, then choose a new one.");
    }

    // ---------- Price estimate ----------
    // Priced with the maker's own settings (Demo Mode): price per gram of the material, printer hour,
    // finishing, painting per extra color, minimum fee and shipping. The digital design fee is DreamBrixy's.
    // The weight comes from the model's shape: a solid outer wall and a light infill (resin is hollowed).

    function hoursText(h) {
        const total = Math.round(h * 60);
        const hh = Math.floor(total / 60), mm = total % 60;
        return hh ? `${hh} h ${mm} min` : `${mm} min`;
    }

    function estimatePrint() {
        const k = custom.longest / longestOf(custom.base);
        const colorCount = new Set(viewer.colors().map(h => custom.colorMap[h] || h)).size;
        const e = ModuraMarket.estimatePrint({
            material: custom.material,
            volume: viewer.volume * k ** 3,
            area: viewer.area * k ** 2,
            heightCm: custom.base.h * k,
            colorCount,
            mode: current && current.mode
        });
        e.colorCount = colorCount;
        return e;
    }

    function renderPrice() {
        const e = estimatePrint();
        const money = Modura.money;
        const extra = Math.max(0, e.colorCount - 1);
        $("priceTotal").textContent = money(e.total);
        $("priceNote").textContent = `About ${Math.round(e.grams)} g of ${e.material} and ${hoursText(e.hours)} of ${e.tech} printing, with ${e.supplierName}'s prices.`;
        const parts = [`${e.material} ${money(e.materialCost)}`, `printer time ${money(e.machine)}`, `finishing ${money(e.finishing)}`];
        if (extra) parts.push(`painting ${extra} extra color${extra > 1 ? "s" : ""} ${money(e.painting)}`);
        $("priceRows").innerHTML = [
            ["Digital design fee", `DreamBrixy: the ${current && current.mode === "ai" ? "AI design" : "matched design"} and 3D model`, e.designFee],
            ["Estimated production cost", `${e.supplierName}: ${parts.join(", ")}${e.minFeeApplied ? `. Minimum production fee ${money(e.minFee)} applies` : ""}`, e.production],
            ["Shipping fee", `${e.supplierName}, to your door`, e.shipping]
        ].map(([label, note, value]) => `<tr><td>${label}<small>${Modura.escape(note)}</small></td><td class="qty-col">${money(value)}</td></tr>`).join("")
            + `<tr class="price-sum"><td>Total estimated price</td><td class="qty-col">${money(e.total)}</td></tr>`;
        custom.estimate = e;
        $("requestNote").textContent = `Ready to ship in about ${e.leadDays} working days after ${e.supplierName} accepts. You can follow every step under My orders.`;
    }

    // ---------- Print request ----------
    let editingId = null;   // the My designs entry this design was opened from or saved to

    function printItem() {
        if (!current || !viewer || !custom) return null;
        const e = estimatePrint();
        const size = scaledSize();
        const k = custom.longest / longestOf(custom.base);
        const colors = [...new Set(viewer.colors().map(h => custom.colorMap[h] || h))].map(filamentName);
        let image;
        try { image = viewer.snapshot(); } catch (err) { image = "assets/studio-print.svg"; }
        const money = Modura.money;
        return {
            designId: editingId,
            geometry: {
                volume: viewer.volume * k ** 3, area: viewer.area * k ** 2, heightCm: custom.base.h * k,
                colorCount: e.colorCount, colors, size: { w: size.w, d: size.d, h: size.h }
            },
            studio: "print",
            title: current.title,
            image,
            description: current.description,
            details: [
                { label: "Your request", value: current.request },
                { label: "Photo", value: current.photo ? "Used by Claude for the design" : "" },
                { label: "Designed by", value: current.mode === "ai" ? "Claude (AI)" : "Demo matching" },
                { label: "Object", value: current.objectType },
                { label: "Material", value: custom.material },
                { label: "Size", value: `${round1(size.w)} × ${round1(size.d)} × ${round1(size.h)} cm` },
                { label: "Colors", value: colors.join(", ") },
                { label: "Estimated weight", value: `about ${Math.round(e.grams)} g` },
                { label: "Printing time", value: `about ${hoursText(e.hours)} per piece` },
                { label: "Price estimate", value: `design fee ${money(e.designFee)}, production ${money(e.production)}, shipping ${money(e.shipping)}` },
                { label: "Maker", value: `${e.supplierName} (Demo Mode)` }
            ],
            price: e.total,
            printHours: e.hours,
            pricing: {
                category: "printing", supplierId: e.supplierId, designFee: e.designFee,
                production: e.production, shipping: e.shipping, leadDays: e.leadDays, exact: true
            },
            model: shown.sample
                ? { kind: "print", sample: shown.sample, colors: current.colors, colorMap: { ...custom.colorMap }, material: custom.material, scale: custom.longest / longestOf(custom.base) }
                : { kind: "print", model: shown.model, colorMap: { ...custom.colorMap }, material: custom.material, scale: custom.longest / longestOf(custom.base) }
        };
    }

    function requestPrint() {
        const item = printItem();
        if (item) Modura.startOrder(item, "compare.html");
    }

    function printState() {
        const { images, ...rest } = current;
        return JSON.parse(JSON.stringify({
            current: rest, sample: shown.sample, model: shown.sample ? null : shown.model,
            custom: { material: custom.material, longest: custom.longest, colorMap: custom.colorMap }
        }));
    }

    // Reopen a saved design from My designs (print.html#design=<id>)
    function restoreSaved() {
        const id = new URLSearchParams(location.hash.slice(1)).get("design");
        const saved = id ? ModuraPlatform.design(id) : null;
        if (!saved || !saved.state || !saved.state.current) return;
        stopBuild();
        editingId = saved.id;
        $("request").value = saved.state.current.request || "";
        updateCount();
        render({ ...saved.state.current, restored: saved.state });
        $("saveNote").innerHTML = `Editing ${Modura.escape(saved.name)} from My designs. Save to keep your changes.`;
    }

    function restoreModel(d, r) {
        const model = r.model || ModuraPrintSamples.get(r.sample, d.colors);
        mountModel(model, "Your saved design. Drag to turn it, scroll or pinch to zoom.", r.sample || null).then(() => {
            if (!custom || !viewer) return;
            setMaterial(r.custom.material);
            custom.colorMap = { ...r.custom.colorMap };
            custom.longest = r.custom.longest;
            updateSizeLimit();
            viewer.recolor(custom.colorMap);
            renderCustomize();
        });
    }

    // ---------- 360° view ----------
    let sliding = false;
    function onView(view) {
        if (!sliding) $("angleSlider").value = String(view.azimuth % 360);
        $("angleValue").textContent = `${view.azimuth % 360}°`;
        $("spinToggle").setAttribute("aria-pressed", String(view.spinning));
        $("spinToggle").setAttribute("aria-label", view.spinning ? "Stop turning" : "Turn automatically");
        for (const b of $("viewPresets").querySelectorAll("button")) {
            const az = +b.dataset.az, el = +b.dataset.el;
            const top = el > 80;
            const match = !view.spinning && (top
                ? view.elevation >= 80
                : view.elevation < 60 && Math.abs(((view.azimuth - az + 540) % 360) - 180) <= 3);
            b.setAttribute("aria-pressed", String(match));
        }
    }

    const cm = n => (Math.round(n * 10) / 10).toString();

    let shown = { model: null, sample: null };   // what the 3D view shows, sent with the print request
    function mountModel(model, note, sample = null) {
        const token = buildToken;
        return ModuraModel.load().then(() => {
            if (token !== buildToken) return;
            clearViewer();
            shown = { model, sample };
            $("modelStage").hidden = false;
            viewer = ModuraPrintView.mount($("modelStage"), model, { reduceMotion, onView });
            $("printPlaceholder").hidden = true;
            $("modelBar").hidden = false;
            $("spinBar").hidden = false;
            $("viewPresets").hidden = false;
            const b = viewer.bounds;
            const dims = `${cm(b.w)} × ${cm(b.d)} × ${cm(b.h)} cm`;
            $("sizeChip").textContent = dims;
            $("readSize").textContent = `About ${dims} (width × depth × height)`;
            $("imageNote").textContent = note;
            $("imageNote").hidden = false;
            startCustomize();
        }).catch(error => {
            if (token !== buildToken) return;
            clearViewer();
            $("imageNote").textContent = error && error.code === "no_webgl" ? "This browser can't show 3D." : "The 3D viewer couldn't load.";
            $("imageNote").hidden = false;
        });
    }

    function stopBuild() {
        buildToken++;
        if (buildController) buildController.abort();
        buildController = null;
        $("drawStatus").hidden = true;
        clearViewer();
        $("imageNote").hidden = true;
    }

    async function startBuild(text, ai, images) {
        const token = buildToken;
        const controller = new AbortController();
        buildController = controller;
        const timer = setTimeout(() => controller.abort(), 180000);
        const started = Date.now();
        const tick = () => {
            $("drawStatusText").textContent = `Claude is building your print in 3D (${Math.round((Date.now() - started) / 1000)} s)…`;
        };
        $("drawStatus").hidden = false;
        tick();
        const ticker = setInterval(tick, 1000);
        try {
            const [model] = await Promise.all([
                ModuraAI.buildPrint({ request: text, design: ai, images, signal: controller.signal }),
                ModuraModel.load()
            ]);
            if (token !== buildToken || !model) return;
            await mountModel(model, "3D model built by Claude. Drag to turn it, scroll or pinch to zoom.");
        } catch (error) {
            if (token !== buildToken) return;
            const reason = error && error.code === "no_webgl" ? "This browser can't show 3D."
                : error && error.code === "load_failed" ? "The 3D viewer couldn't load."
                : "Claude couldn't finish the 3D model this time.";
            $("imageNote").textContent = reason + (viewer ? " Showing the closest example instead." : "");
            $("imageNote").hidden = false;
        } finally {
            clearTimeout(timer);
            clearInterval(ticker);
            if (token === buildToken) {
                $("drawStatus").hidden = true;
                buildController = null;
            }
        }
    }

    function showState(name) {
        for (const state of ["stateEmpty", "stateLoading", "stateResult", "stateNoMatch"]) $(state).hidden = state !== name;
    }

    function setMode(on, note) {
        aiOn = on;
        $("modeBadge").className = "mode-badge " + (on ? "ai" : "demo");
        $("modeBadge").textContent = on ? "AI design: Claude" : "Demo mode";
        $("modeNote").textContent = note || (on
            ? "Claude reads your idea or photo and designs an object to print."
            : aiReady
                ? "Keyword matching against seven prepared print designs."
                : "Keyword matching against seven prepared print designs. AI design works in the Claude preview.");
        $("modeSwitch").hidden = !aiReady;
        $("modeSwitch").textContent = on ? "Try demo mode" : "Use Claude";
        photoNote();
    }

    const photo = ModuraPhoto.attach({
        input: $("photoInput"), zone: $("dropZone"), preview: $("photoPreview"),
        thumb: $("photoThumb"), name: $("photoName"), info: $("photoInfo"), remove: $("photoRemove")
    }, {
        onChange: () => { $("requestError").hidden = true; photoNote(); },
        onError: message => { $("requestError").textContent = message; $("requestError").hidden = false; }
    });

    function photoNote() {
        const note = $("photoNote");
        if (!photo || !photo.get()) { note.hidden = true; return; }
        note.hidden = false;
        note.textContent = !aiOn
            ? "The demo can't read photos. Add a few words too, so it can match a design."
            : aiSeesPhotos ? "Claude will look at your photo. Words are optional."
            : "Claude can't see photos in this view. Describe it in words too.";
    }

    function swatches(colors) {
        return colors.map(([name, hex]) =>
            `<span class="swatch-chip"><i style="background:${/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#999"}"></i>${Modura.escape(name)}</span>`
        ).join("");
    }

    function render(d) {
        current = d;
        $("resultTitle").textContent = d.title;
        $("echoWrap").textContent = d.photoOnly ? d.request : `“${d.request}”`;
        $("resultPhoto").hidden = !d.photo;
        $("resultPhoto").src = d.photo || "";
        $("readHeading").textContent = d.mode === "ai" ? "How Claude read your idea" : "How we read your idea";
        $("readObject").textContent = d.objectType;
        $("readColors").innerHTML = swatches(d.colors);
        $("readColorsNote").textContent = d.colorsNote;
        $("readFeatures").innerHTML = d.features.map(f => `<span class="word-chip">${Modura.escape(f)}</span>`).join("") || "–";
        $("readMaterial").textContent = d.material;
        $("readSize").textContent = `About ${d.heightCm} cm tall`;
        $("readWordsRow").hidden = !d.words.length;
        $("readWords").innerHTML = d.words.map(w => `<span class="word-chip">${Modura.escape(w)}</span>`).join("");
        $("description").textContent = d.description;
        $("use").textContent = d.use;
        showState("stateResult");

        const hasSample = d.category && ModuraPrintSamples.has(d.category);
        if (d.restored) {
            restoreModel(d, d.restored);
        } else if (d.mode === "demo") {
            if (hasSample) mountModel(ModuraPrintSamples.get(d.category, d.colors), "Sample 3D model of this design. Drag to turn it, scroll or pinch to zoom.", d.category);
        } else {
            if (hasSample) mountModel(ModuraPrintSamples.get(d.category, d.colors), "Closest example, shown until Claude's 3D model is ready.", d.category);
            startBuild(d.buildText, d.design, d.images);
        }
    }

    function fromCategory(text, reading) {
        const c = printCategories[reading.key];
        return {
            mode: "demo", request: text, category: reading.key,
            title: c.title, objectType: c.objectType, description: c.description, use: c.use,
            colors: reading.colors.length ? reading.colors : c.colors,
            colorsNote: reading.colors.length ? "From your request" : "Suggested colors, since you didn't name any",
            features: c.features, material: c.material, heightCm: c.heightCm, words: reading.words
        };
    }

    function fromAI(text, ai) {
        return {
            mode: "ai", request: text, category: ai.closestCategory,
            title: ai.title, objectType: ai.objectType || "Object", description: ai.description, use: ai.use,
            colors: ai.colors.length ? ai.colors : [["White", "#F2F3F5"]], colorsNote: "Chosen by Claude",
            features: ai.features, material: ai.material, heightCm: ai.heightCm, words: []
        };
    }

    function noMatch(message) {
        current = null;
        $("noMatchText").textContent = message;
        showState("stateNoMatch");
    }

    const DEMO_NO_MATCH = "This demo can design figurines, vases, lamp shades, phone stands, planters, keychains and miniature buildings. Add one of those to your idea, or try an example.";

    async function design(event) {
        event.preventDefault();
        if (busy) return;
        const text = input.value.trim();
        const shot = photo.get();
        const photoUsable = !!shot && aiOn && aiSeesPhotos;
        const images = photoUsable ? [shot.blob] : [];

        if (text.length < 3 && !photoUsable) {
            $("requestError").textContent = !shot
                ? "Describe what you want printed in a few words, or add a photo."
                : aiOn ? "Claude can't see photos in this view. Describe it in a few words too."
                : "The demo can't read photos. Describe it in a few words too.";
            $("requestError").hidden = false;
            input.focus();
            return;
        }

        $("requestError").hidden = true;
        stopBuild();
        busy = true;
        $("designButton").disabled = true;
        showState("stateLoading");

        try {
            if (aiOn) {
                const controller = new AbortController();
                activeController = controller;
                cancelled = false;
                let timedOut = false;
                const started = Date.now();
                $("loadingNote").hidden = false;
                $("cancelButton").hidden = false;
                $("permissionHint").hidden = aiAnsweredOnce;
                const tick = () => {
                    $("loadingNote").textContent = `Claude is designing your print (${Math.round((Date.now() - started) / 1000)} s). This usually takes 10–30 seconds.`;
                };
                tick();
                const ticker = setInterval(tick, 1000);
                const timer = setTimeout(() => { timedOut = true; controller.abort(); }, AI_TIMEOUT);
                try {
                    const ai = await ModuraAI.designPrint({ request: text, categories: printCategories, images, signal: controller.signal });
                    if (ai) aiAnsweredOnce = true;
                    if (ai && !ai.understood) {
                        noMatch(ai.reply || "Claude couldn't turn that into a print. Try describing an object.");
                        return;
                    }
                    if (ai) {
                        setMode(true);
                        const d = fromAI(text || "Designed from your photo", ai);
                        d.design = ai;
                        d.buildText = text;
                        d.images = images;
                        d.photo = photoUsable ? shot.thumb : null;
                        d.photoOnly = !text;
                        render(d);
                        return;
                    }
                } catch (error) {
                    if (cancelled) { showState("stateEmpty"); return; }
                    const code = error && (error.code || error.name);
                    if (code === "bad_answer") aiAnsweredOnce = true;
                    if (code === "not_granted") {
                        setMode(false, "Claude wasn't allowed for this page, so the demo uses keyword matching. Reload the page and choose “Allow use of Claude” to turn AI design on.");
                    } else if (code === "rate_limited") {
                        $("modeNote").textContent = "Claude is busy right now, so this design used keyword matching. Try again in a minute.";
                    } else if (timedOut && !aiAnsweredOnce) {
                        $("modeNote").textContent = "Claude didn't answer, so this design used keyword matching. If you saw a “Give this artifact access?” window, choose “Allow use of Claude” and try again.";
                    } else {
                        $("modeNote").textContent = "Claude couldn't answer this time, so this design used keyword matching.";
                    }
                } finally {
                    clearTimeout(timer);
                    clearInterval(ticker);
                    activeController = null;
                    $("loadingNote").hidden = true;
                    $("cancelButton").hidden = true;
                    $("permissionHint").hidden = true;
                }
            }

            const reading = readPrintRequest(text);
            await wait(900);
            if (!reading.key) noMatch(DEMO_NO_MATCH);
            else render(fromCategory(text, reading));
        } finally {
            busy = false;
            $("designButton").disabled = false;
        }
    }

    $("examples").innerHTML = PRINT_EXAMPLES.map(e => `<button type="button" class="example">${Modura.escape(e)}</button>`).join("");
    $("examples").addEventListener("click", event => {
        const button = event.target.closest(".example");
        if (!button) return;
        input.value = button.textContent;
        updateCount();
        input.focus();
    });

    function updateCount() {
        $("charCount").textContent = `${input.value.length} / ${MAX_LENGTH}`;
    }

    input.maxLength = MAX_LENGTH;
    input.addEventListener("input", () => { updateCount(); $("requestError").hidden = true; });
    $("requestForm").addEventListener("submit", design);
    $("cancelButton").addEventListener("click", () => {
        if (!activeController) return;
        cancelled = true;
        activeController.abort();
    });
    $("modeSwitch").addEventListener("click", () => setMode(!aiOn && aiReady));
    $("resetView").addEventListener("click", () => viewer && viewer.reset());
    $("spinToggle").addEventListener("click", () => viewer && viewer.setAutoRotate(!viewer.spinning()));
    $("angleSlider").addEventListener("pointerdown", () => { sliding = true; });
    window.addEventListener("pointerup", () => { sliding = false; });
    $("angleSlider").addEventListener("input", () => {
        if (!viewer) return;
        viewer.setView(+$("angleSlider").value, null, false);
    });
    $("sizeSlider").addEventListener("input", () => {
        if (!custom) return;
        custom.longest = +$("sizeSlider").value;
        renderCustomize();
    });
    $("colorSlots").addEventListener("click", event => {
        const slot = event.target.closest(".color-slot");
        if (!slot) return;
        openSlot = openSlot === slot.dataset.hex ? null : slot.dataset.hex;
        renderCustomize();
    });
    $("colorPalette").addEventListener("click", event => {
        const chip = event.target.closest(".palette-chip");
        if (!chip || !custom || !openSlot) return;
        const next = chip.dataset.new.toLowerCase();
        if (next === openSlot) delete custom.colorMap[openSlot];
        else custom.colorMap[openSlot] = next;
        openSlot = null;
        if (viewer) viewer.recolor(custom.colorMap);
        renderCustomize();
    });
    $("requestButton").addEventListener("click", requestPrint);

    $("saveDesign").addEventListener("click", async () => {
        const item = printItem();
        if (!item) return;
        $("saveNote").textContent = "Saving…";
        item.image = await ModuraPlatform.shrinkImage(item.image);
        const result = ModuraPlatform.saveDesign({ id: editingId || undefined, item, state: printState() });
        if (!result.ok) {
            $("saveNote").textContent = result.error;
            return;
        }
        editingId = result.id;
        $("saveNote").innerHTML = `Saved as ${Modura.escape(result.design.name)}. <a href="designs.html">Open My designs</a>`;
    });

    $("checkDesign").addEventListener("click", () => {
        const item = printItem();
        if (!item) return;
        Modura.saveDraft(item);
        location.href = "check.html#draft";
    });

    $("materialChoices").addEventListener("click", event => {
        const b = event.target.closest("[data-material]");
        if (b && custom && viewer) setMaterial(b.dataset.material);
    });
    $("colorsReset").addEventListener("click", () => {
        if (!custom) return;
        custom.colorMap = {};
        if (materialOf().palette) {
            for (const hex of viewer.colors()) custom.colorMap[hex] = materialOf().palette[0][1].toLowerCase();
        }
        openSlot = null;
        if (viewer) viewer.recolor({});
        renderCustomize();
    });

    $("viewPresets").addEventListener("click", event => {
        const b = event.target.closest("button[data-az]");
        if (b && viewer) viewer.setView(+b.dataset.az, +b.dataset.el);
    });

    updateCount();
    showState("stateEmpty");
    setMode(false, "Checking whether AI design is available…");
    ModuraAI.available().then(async on => {
        aiReady = on;
        setMode(on);
        aiSeesPhotos = on && await ModuraAI.canReadImages();
        photoNote();
    });

    restoreSaved();
    window.addEventListener("hashchange", restoreSaved);

    // A maker changed materials, colors or prices in the partner panel (another tab): update the estimate
    ModuraMarket.onChange(() => {
        if (custom && viewer) setMaterial(custom.material);
    });

    // for later steps of the Print studio
    window.ModuraPrint = { current: () => current, viewer: () => viewer, custom: () => custom };
}
