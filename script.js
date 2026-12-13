/*
 * DreamBrixy Bricks studio: text design request.
 * With AI available (Claude preview, see ai.js) Claude designs an original set from the request.
 * Otherwise the request is read with keyword matching (English and Turkish),
 * mapped to one of five prepared themes, and shown with its colors.
 */

const brickIdeas = {
    gamer: {
        title: "Aesthetic Gamer Room",
        images: ["images/gamer1.jpeg", "images/gamer2.jpeg", "images/gamer3.jpeg"],
        descriptions: [
            "A custom brick-built gamer room with RGB lights, dual monitors, a gaming chair, and colorful wall decorations.",
            "A cozy brick gaming setup with a computer desk, headphones, console, and neon-style details.",
            "A modern brick gamer room designed with shelves, posters, LED lights, and a stylish gaming corner."
        ],
        theme: "Gaming / Digital Lifestyle",
        colors: ["black", "purple", "blue"],
        story: "A young gamer creates their dream room where creativity, games, and technology come together.",
        price: 69.99,
        keywords: [
            "game", "gaming", "gamer", "console", "pc", "computer", "monitor", "rgb", "setup", "esports",
            "keyboard", "headset", "headphone", "streamer", "stream", "bedroom", "desk",
            "oyun", "oyuncu", "bilgisayar", "konsol", "monitor", "yayinci", "klavye", "kulaklik", "oda", "masa"
        ]
    },

    cyberpunk: {
        title: "Cyberpunk Future City",
        images: ["images/cyberpunk1.jpeg", "images/cyberpunk2.jpeg", "images/cyberpunk3.jpeg"],
        descriptions: [
            "A futuristic brick-built cyberpunk city with neon signs, flying vehicles, tall buildings, and glowing streets.",
            "A dark brick-built future city filled with high-tech towers, robots, and colorful cyberpunk lighting.",
            "A brick cyberpunk street scene with futuristic shops, hologram signs, and modern city details."
        ],
        theme: "Futuristic City",
        colors: ["black", "pink", "cyan"],
        story: "In a high-tech future city, builders create their own digital world full of adventure and imagination.",
        price: 129.99,
        keywords: [
            "cyberpunk", "cyber", "neon", "future", "futuristic", "city", "robot", "hologram", "skyscraper",
            "street", "tokyo", "flying", "car", "metropolis", "downtown", "night",
            "gelecek", "futuristik", "sehir", "gokdelen", "sokak", "araba", "hologram", "gece"
        ]
    },

    studio: {
        title: "Dream Artist Studio",
        images: ["images/studio1.jpeg", "images/studio2.jpeg", "images/studio3.jpeg"],
        descriptions: [
            "A colorful brick-built artist studio with paintings, brushes, a desk, shelves, and creative decorations.",
            "A cozy brick art room where an artist designs new ideas with colorful bricks and tools.",
            "A modern brick creative studio with a canvas, art supplies, plants, and bright natural light."
        ],
        theme: "Art / Creativity",
        colors: ["white", "yellow", "pink"],
        story: "An artist builds a creative studio where every brick becomes a new idea.",
        price: 59.99,
        keywords: [
            "art", "artist", "studio", "paint", "painting", "painter", "canvas", "easel", "drawing", "craft",
            "creative", "atelier", "workshop", "brush", "plant", "window",
            "sanat", "sanatci", "atolye", "resim", "ressam", "tuval", "boya", "cizim", "firca", "bitki", "pencere"
        ]
    },

    castle: {
        title: "Fantasy Wizard Castle",
        images: ["images/castle1.jpeg", "images/castle2.jpeg", "images/castle3.jpeg"],
        descriptions: [
            "A magical brick-built wizard castle with tall towers, glowing windows, bridges, and fantasy details.",
            "A mysterious brick castle filled with magic rooms, potions, flags, and hidden stories.",
            "A fantasy brick castle designed with purple roofs, stone walls, and wizard-themed decorations."
        ],
        theme: "Fantasy Adventure",
        colors: ["purple", "gray", "gold"],
        story: "Inside the wizard castle, every builder discovers a magical world made from imagination.",
        price: 119.99,
        keywords: [
            "castle", "wizard", "magic", "magical", "fantasy", "dragon", "knight", "tower", "medieval", "potion",
            "kingdom", "fortress", "spell", "witch", "cliff",
            "kale", "sato", "buyucu", "sihir", "sihirli", "buyu", "ejderha", "sovalye", "ortacag", "kule", "krallik", "iksir"
        ]
    },

    space: {
        title: "Space Explorer Base",
        images: ["images/space1.jpeg", "images/space2.jpeg", "images/space3.jpeg"],
        descriptions: [
            "A brick-built space explorer base with rockets, astronauts, satellite dishes, and moon surface details.",
            "A futuristic brick space station built for exploration, science, and interplanetary missions.",
            "A colorful brick moon base with research rooms, vehicles, landing pads, and space equipment."
        ],
        theme: "Space Exploration",
        colors: ["white", "blue", "orange"],
        story: "A team of explorers builds a space base to discover new planets and create new adventures.",
        price: 99.99,
        keywords: [
            "space", "rocket", "moon", "mars", "planet", "astronaut", "station", "galaxy", "satellite", "alien",
            "rover", "spaceship", "orbit", "lunar", "base",
            "uzay", "roket", "gezegen", "astronot", "istasyon", "galaksi", "uydu", "uzayli", "mars", "ussu", "gemisi"
        ]
    }
};

// Color words people may write (English and Turkish, without accents) → display name and swatch
const COLOR_WORDS = {
    red: ["Red", "#E5484D"], kirmizi: ["Red", "#E5484D"],
    blue: ["Blue", "#3B6CF6"], mavi: ["Blue", "#3B6CF6"],
    navy: ["Navy", "#22307A"], lacivert: ["Navy", "#22307A"],
    green: ["Green", "#2EAD5B"], yesil: ["Green", "#2EAD5B"],
    yellow: ["Yellow", "#F5C518"], sari: ["Yellow", "#F5C518"],
    orange: ["Orange", "#FF8A1F"], turuncu: ["Orange", "#FF8A1F"],
    purple: ["Purple", "#8E4DEB"], mor: ["Purple", "#8E4DEB"],
    pink: ["Pink", "#FF5DA2"], pembe: ["Pink", "#FF5DA2"],
    black: ["Black", "#1B1B22"], siyah: ["Black", "#1B1B22"],
    white: ["White", "#FFFFFF"], beyaz: ["White", "#FFFFFF"],
    gray: ["Gray", "#9AA0B0"], grey: ["Gray", "#9AA0B0"], gri: ["Gray", "#9AA0B0"],
    gold: ["Gold", "#D4A72C"], golden: ["Gold", "#D4A72C"], altin: ["Gold", "#D4A72C"],
    silver: ["Silver", "#C3C8D2"], gumus: ["Silver", "#C3C8D2"],
    brown: ["Brown", "#8B5A3C"], kahverengi: ["Brown", "#8B5A3C"], kahve: ["Brown", "#8B5A3C"],
    cyan: ["Cyan", "#22C7D6"], turquoise: ["Turquoise", "#22C7D6"], turkuaz: ["Turquoise", "#22C7D6"],
    teal: ["Teal", "#159A8C"]
};

const EXAMPLES = [
    "A cozy gaming corner with two monitors and purple RGB lights",
    "A neon cyberpunk street at night with flying cars",
    "A bright artist studio with an easel, plants and big windows",
    "A wizard castle on a cliff with a dragon and gold towers",
    "Ay üssü: roket, astronotlar ve turuncu detaylar"
];

const MAX_LENGTH = 300;
let currentSelectedDesign = null;
const remainingIndexes = {};

// ---------- Reading the request ----------

function normalize(text) {
    return text
        .toLowerCase()
        .replace(/ı/g, "i")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");
}

// Each word as written, plus a plain form used for matching
function tokens(text) {
    return text
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean)
        .map(original => ({ original, plain: normalize(original).replace(/[^a-z0-9]/g, "") }))
        .filter(t => t.plain);
}

// Short keywords must match a whole word; longer ones may carry a suffix (kalesi, rockets).
function wordMatches(word, keyword) {
    return keyword.length < 4 ? word === keyword : word.startsWith(keyword);
}

function readRequest(text) {
    const list = tokens(text);
    const scores = {};
    const picked = [];

    for (const [key, idea] of Object.entries(brickIdeas)) {
        scores[key] = 0;
        for (const keyword of new Set(idea.keywords)) {
            const hit = list.find(t => wordMatches(t.plain, keyword));
            if (hit) {
                scores[key] += 1;
                picked.push({ key, token: hit });
            }
        }
    }

    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    const themeKey = best[1] > 0 ? best[0] : null;

    const colors = [];
    for (const t of list) {
        for (const [colorWord, value] of Object.entries(COLOR_WORDS)) {
            if (wordMatches(t.plain, colorWord) && !colors.some(c => c[0] === value[0])) {
                colors.push(value);
            }
        }
    }

    // Details: words that pointed to the chosen theme, in the order they were written
    const details = themeKey
        ? [...new Set(list
            .filter(t => picked.some(p => p.key === themeKey && p.token === t))
            .map(t => t.original.toLocaleLowerCase()))].slice(0, 6)
        : [];

    return { themeKey, colors, details };
}

function defaultColors(idea) {
    return idea.colors.map(c => COLOR_WORDS[c]);
}

// ---------- Variations ----------

function resetIndexes(ideaKey) {
    remainingIndexes[ideaKey] = brickIdeas[ideaKey].images.map((_, i) => i);
}

function getUniqueRandomIndex(ideaKey) {
    if (!remainingIndexes[ideaKey] || remainingIndexes[ideaKey].length === 0) {
        resetIndexes(ideaKey);
    }
    const position = Math.floor(Math.random() * remainingIndexes[ideaKey].length);
    return remainingIndexes[ideaKey].splice(position, 1)[0];
}

// ---------- Results ----------

const SIZE_PRICES = { small: 49.99, medium: 79.99, large: 119.99 };
const SIZE_NAMES = { small: "Small", medium: "Medium", large: "Large" };

// Keyword demo → one result per prepared image of the matched theme
function resultsFromReading(text, reading) {
    const idea = brickIdeas[reading.themeKey];
    const usedColors = reading.colors.length ? reading.colors : defaultColors(idea);
    const list = idea.images.map((image, index) => ({
        mode: "demo",
        sample: reading.themeKey,
        colorMap: {},
        label: `Variation ${index + 1}`,
        request: text,
        title: idea.title,
        themeLabel: idea.theme,
        colors: usedColors,
        colorsNote: reading.colors.length ? "From your request" : "Theme colors, since you didn't name any",
        chipsLabel: "Picked up",
        chips: reading.details,
        description: idea.descriptions[index],
        story: idea.story,
        size: null,
        image,
        thumb: image,
        imageNote: "",
        variation: "",
        price: idea.price
    }));
    return { list, start: getUniqueRandomIndex(reading.themeKey) };
}

// A stack of bricks in the design's own colors, for designs with no close sample image
function paletteArt(colors) {
    const list = colors.length ? colors.map(c => c[1]) : ["#00B37E", "#2340E0", "#FFFFFF"];
    const rows = [
        [[40, 118], [160, 120]],
        [[64, 94], [160, 96]],
        [[100, 120]],
        [[136, 48]]
    ];
    let k = 0;
    let shapes = '<rect x="20" y="198" width="280" height="12" rx="4" fill="#8D93BE"/>';
    rows.forEach((row, r) => {
        const y = 160 - r * 39;
        row.forEach(([x, w]) => {
            const fill = list[k++ % list.length];
            const studs = Math.max(1, Math.round(w / 24));
            const step = w / studs;
            for (let i = 0; i < studs; i++) {
                shapes += `<rect x="${(x + step * i + step / 2 - 7).toFixed(1)}" y="${y - 7}" width="14" height="8" rx="2" fill="${fill}"/>`;
            }
            shapes += `<rect x="${x}" y="${y}" width="${w}" height="32" rx="4" fill="${fill}"/>`;
            shapes += `<rect x="${x}" y="${y + 26}" width="${w}" height="6" rx="3" fill="#000" fill-opacity=".2"/>`;
            shapes += `<rect x="${x}" y="${y}" width="${w}" height="32" rx="4" fill="none" stroke="#000" stroke-opacity=".15"/>`;
        });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">${shapes}</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

// Claude's variations → one result each
function resultsFromAI(text, ai) {
    return ai.variations.map((v, n) => {
        const idea = v.closestTheme ? brickIdeas[v.closestTheme] : null;
        const index = idea ? n % idea.images.length : null;
        return {
            mode: "ai",
            design: v,
            colorMap: {},
            label: v.label || `Variation ${n + 1}`,
            request: text,
            title: v.title,
            themeLabel: idea ? `Original design, closest to ${idea.title}` : "Original design",
            colors: v.colors,
            colorsNote: "Chosen by Claude",
            chipsLabel: "In the set",
            chips: v.elements,
            description: v.description,
            story: v.story,
            size: v.size,
            image: idea ? idea.images[index] : paletteArt(v.colors),
            thumb: null,
            imageNote: idea
                ? "Closest sample image, shown until Claude's 3D model is ready."
                : "Color preview, shown until Claude's 3D model is ready.",
            variation: "",
            price: idea ? idea.price : SIZE_PRICES[v.size]
        };
    });
}

// ---------- Page ----------

{
    const $ = id => document.getElementById(id);
    const input = $("request");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = ms => new Promise(resolve => setTimeout(resolve, reduceMotion ? 0 : ms));
    let aiOn = false;
    let aiReady = false;      // Claude is reachable from this page
    let preferDemo = false;   // the person switched to demo mode
    let busy = false;
    let activeController = null;
    let cancelled = false;
    const AI_TIMEOUT = 120000;
    let aiAnsweredOnce = false;

    function showState(name) {
        for (const state of ["stateEmpty", "stateLoading", "stateResult", "stateNoMatch"]) {
            $(state).hidden = state !== name;
        }
    }

    function setMode(on, note) {
        aiOn = on;
        if (typeof photoNote === "function" && photo) setTimeout(photoNote);
        $("modeBadge").className = "mode-badge " + (on ? "ai" : "demo");
        $("modeBadge").textContent = on ? "AI design: Claude" : "Demo mode";
        $("modeNote").textContent = note || (on
            ? "Claude reads your idea and designs an original set."
            : aiReady
                ? "Keyword matching against five prepared designs, each with a sample 3D model."
                : "Keyword matching against five prepared designs. AI design works in the Claude preview.");
        $("modeSwitch").hidden = !aiReady;
        $("modeSwitch").textContent = on ? "Try demo mode" : "Use Claude";
    }

    function updateCount() {
        $("charCount").textContent = `${input.value.length} / ${MAX_LENGTH}`;
    }

    function swatches(colors) {
        return colors.map(([name, hex]) =>
            `<span class="swatch-chip"><i style="background:${/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#999"}"></i>${Modura.escape(name)}</span>`
        ).join("");
    }

    function render(r) {
        $("readHeading").textContent = r.mode === "ai" ? "How Claude read your idea" : "How we read your idea";
        $("readTheme").textContent = r.themeLabel;
        $("readColors").innerHTML = swatches(r.colors);
        $("readColorsNote").textContent = r.colorsNote;
        $("readChipsLabel").textContent = r.chipsLabel;
        $("readDetails").innerHTML = r.chips.length
            ? r.chips.map(d => `<span class="word-chip">${Modura.escape(d)}</span>`).join("")
            : "–";
        $("readSizeRow").hidden = !r.size;
        $("readSize").textContent = r.size ? SIZE_NAMES[r.size] : "";

        $("resultTitle").textContent = r.title;
        $("echoWrap").textContent = r.photoOnly ? r.request : `“${r.request}”`;
        $("resultPhoto").hidden = !r.photo;
        $("resultPhoto").src = r.photo || "";
        $("description").textContent = r.description;
        $("story").textContent = r.story;
        $("variationRow").hidden = !r.variation;
        $("variation").textContent = r.variation;
        $("imageNote").textContent = r.imageNote;
        $("imageNote").hidden = !r.imageNote;

        const image = $("previewImage");
        image.src = r.image;
        image.alt = r.description;
        image.classList.toggle("is-art", r.image.startsWith("data:image/svg"));
        image.classList.remove("is-drawing");

        const colorNames = r.colors.map(c => c[0]).join(", ");
        currentSelectedDesign = {
            studio: "bricks",
            title: r.title,
            image: r.image,
            description: r.description,
            details: [
                { label: "Your request", value: r.request },
                { label: "Photo", value: r.photo ? "Used by Claude for the design" : "" },
                { label: "Designed by", value: r.mode === "ai" ? "Claude (AI)" : "Demo matching" },
                { label: "Variation", value: r.label },
                { label: "Theme", value: r.themeLabel },
                { label: "Color palette", value: colorNames },
                { label: "Size", value: r.size ? SIZE_NAMES[r.size] : "" },
                { label: "In the set", value: r.mode === "ai" ? r.chips.join(", ") : "" },
                { label: "Parts", value: r.partCount ? String(r.partCount) : "" }
            ],
            price: r.price
        };

        showState("stateResult");
    }

    // ---------- Variations and 3D models ----------
    // Each AI variation gets its own 3D model, built when it is first shown and then kept.
    let variants = [];
    let active = 0;
    let models = {};        // index → parts
    let building = {};      // index → { started, controller }
    let buildContext = null; // { text, images } of the current request
    let viewer = null;
    let statusTicker = null;
    let demoView = "photo";   // "photo" or "3d", for demo results

    function clearViewer() {
        if (viewer) viewer.dispose();
        viewer = null;
        steps = null;
        $("stepsPanel").hidden = true;
        $("modelStage").hidden = true;
        $("modelBar").hidden = true;
        $("previewImage").hidden = false;
    }

    function updateBuildStatus() {
        const job = building[active];
        $("drawStatus").hidden = !job;
        $("previewImage").classList.toggle("is-waiting", !!job);
        if (job) {
            const seconds = Math.round((Date.now() - job.started) / 1000);
            $("drawStatusText").textContent = `Claude is building “${variants[active].label}” in 3D (${seconds} s)…`;
        }
        const anyBuilding = Object.keys(building).length > 0;
        if (anyBuilding && !statusTicker) statusTicker = setInterval(updateBuildStatus, 1000);
        if (!anyBuilding && statusTicker) {
            clearInterval(statusTicker);
            statusTicker = null;
        }
    }

    function renderStrip() {
        $("variants").hidden = variants.length < 2;
        $("variants").innerHTML = variants.map((v, i) => {
            const art = v.thumb
                ? `<img src="${Modura.escape(v.thumb)}" alt="">`
                : `<span class="mini-swatches">${v.colors.slice(0, 4).map(c => `<i style="background:${c[1]}"></i>`).join("")}</span>`;
            const state = v.mode !== "ai" ? ""
                : models[i] ? "3D ready"
                : building[i] ? "Building 3D…"
                : "";
            return `<button type="button" class="variant-card" data-index="${i}" aria-pressed="${i === active}">
                ${art}
                <span class="variant-text"><b>${Modura.escape(v.label)}</b><span>${Modura.escape(v.title)}</span>${state ? `<small>${state}</small>` : ""}</span>
            </button>`;
        }).join("");
    }

    function mountModel(i) {
        clearViewer();
        $("modelStage").hidden = false;
        viewer = ModuraModel.mount($("modelStage"), models[i], { reduceMotion });
        viewer.recolor(variants[i].colorMap);
        $("previewImage").hidden = true;
        $("modelBar").hidden = false;
        $("partCount").textContent = `${models[i].length} parts`;
        $("stepsButton").hidden = false;
        $("imageNote").textContent = "3D model built by Claude. Drag to turn it, scroll or pinch to zoom.";
        $("imageNote").hidden = false;
        $("variationRow").hidden = true;
        variants[i].partCount = models[i].length;
        renderCustomize();
        if (currentSelectedDesign && active === i) {
            const row = currentSelectedDesign.details.find(d => d.label === "Parts");
            if (row) row.value = String(models[i].length);
            setTimeout(() => {
                if (viewer && active === i && currentSelectedDesign) {
                    try { currentSelectedDesign.image = viewer.snapshot(); } catch (e) { /* keep preview */ }
                }
            }, 600);
        }
    }

    async function buildModel(i) {
        if (models[i] || building[i] || !buildContext) return;
        const context = buildContext;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 180000);
        building[i] = { started: Date.now(), controller };
        updateBuildStatus();
        renderStrip();

        try {
            const [parts] = await Promise.all([
                ModuraAI.buildSet({ request: context.text, design: variants[i].design, images: context.images, signal: controller.signal }),
                ModuraModel.load()
            ]);
            if (context !== buildContext || !parts) return;
            models[i] = parts;
            variants[i].buildError = "";
            if (active === i) mountModel(i);
        } catch (error) {
            if (context !== buildContext) return;
            const code = error && error.code;
            variants[i].buildError = (code === "no_webgl" ? "This browser can't show 3D."
                : code === "load_failed" ? "The 3D viewer couldn't load."
                : "Claude couldn't finish this 3D model.") + " Showing a color preview instead.";
            if (active === i) {
                $("imageNote").textContent = variants[i].buildError;
                $("imageNote").hidden = false;
            }
        } finally {
            clearTimeout(timer);
            if (context === buildContext) {
                delete building[i];
                updateBuildStatus();
                renderStrip();
            }
        }
    }

    // ---------- Customize: size and colors ----------
    const SIZE_FACTOR = { small: 0.75, medium: 1, large: 1.4 };
    const BRICK_COLORS = [
        ["White", "#F2F3F5"], ["Light gray", "#C3C8D2"], ["Dark gray", "#5A5E6B"], ["Black", "#1B1B22"],
        ["Red", "#D9363E"], ["Dark red", "#8E1F2A"], ["Orange", "#FF8A1F"], ["Yellow", "#F5C518"],
        ["Tan", "#D9B98C"], ["Brown", "#8B5A3C"], ["Green", "#2EAD5B"], ["Dark green", "#1E7A3E"],
        ["Light blue", "#9ED8F0"], ["Blue", "#2F6FED"], ["Navy", "#22307A"], ["Cyan", "#22C7D6"],
        ["Purple", "#7B3FE4"], ["Pink", "#FF4FA0"]
    ];
    const sampleCache = {};
    let openSlot = null;

    function partsFor(i) {
        const v = variants[i];
        if (!v) return null;
        if (v.mode === "ai") return models[i] || null;
        if (typeof ModuraSamples !== "object" || !ModuraSamples.has(v.sample)) return null;
        return sampleCache[v.sample] || (sampleCache[v.sample] = ModuraSamples.get(v.sample));
    }

    // Size in studs, the same way the 3D viewer measures it
    function boundsOf(parts) {
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0;
        for (const p of parts) {
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x + p.w);
            minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z + p.d);
            maxY = Math.max(maxY, p.shape === "wheel" ? p.y * 0.4 + p.d : (p.y + p.h) * 0.4);
        }
        return { w: maxX - minX, d: maxZ - minZ, h: maxY };
    }

    function modelColors(parts) {
        const counts = {};
        for (const p of parts) {
            const hex = p.color.toLowerCase();
            counts[hex] = (counts[hex] || 0) + p.w * p.d * p.h;
        }
        return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([hex]) => hex);
    }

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

    const sizeOf = v => v.sizeKey || v.size || "medium";
    const sizeRatio = v => SIZE_FACTOR[sizeOf(v)] / SIZE_FACTOR[v.size || "medium"];
    // ---------- Price estimate ----------
    // Priced by the maker who produces modular sets on DreamBrixy (Demo Mode): every part at the maker's
    // catalog price, plus the maker's kit fee and shipping. The digital design fee is DreamBrixy's.
    // Before the 3D model is ready, a sample model of the same size gives a first estimate.
    const TYPICAL_SAMPLE = { small: "studio", medium: "space", large: "castle" };

    function estimate(v, parts) {
        const exact = !!parts;
        let source = parts;
        let ratio = sizeRatio(v);
        if (!exact) {
            source = ModuraSamples.get(TYPICAL_SAMPLE[sizeOf(v)] || "space");
            ratio = 1;
        }
        const e = ModuraMarket.estimateBricks({ parts: source, mode: v.mode, sizeRatio: ratio });
        e.exact = exact;
        e.count = Math.round(source.length * ratio * ratio);
        return e;
    }

    const priceFor = v => estimate(v, partsFor(active)).total;

    function renderPrice(v, parts) {
        const e = estimate(v, parts);
        const money = Modura.money;
        $("priceTotal").textContent = (e.exact ? "" : "about ") + money(e.total);
        $("priceNote").textContent = e.exact
            ? `Estimated for the ${SIZE_NAMES[sizeOf(v)].toLowerCase()} size with ${e.supplierName}'s prices. Ready in about ${e.leadDays} working day${e.leadDays > 1 ? "s" : ""}.`
            : "A first estimate. It becomes exact for this design when the 3D model is ready.";
        $("priceRows").innerHTML = [
            ["Digital design fee", `DreamBrixy: the ${v.mode === "ai" ? "AI design" : "matched design"}, 3D model and instructions`, e.designFee],
            ["Estimated production cost", `${e.supplierName}: ${e.count} parts ${money(e.partsCost)}, kit and packing ${money(e.kitFee)}`, e.production],
            ["Shipping fee", `${e.supplierName}, to your door`, e.shipping]
        ].map(([label, note, value]) => `<tr><td>${label}<small>${Modura.escape(note)}</small></td><td class="qty-col">${money(value)}</td></tr>`).join("")
            + `<tr class="price-sum"><td>Total estimated price</td><td class="qty-col">${money(e.total)}</td></tr>`;
        $("priceMaker").textContent = e.shortages
            ? `${e.shortages} part type${e.shortages > 1 ? "s are" : " is"} low on stock at ${e.supplierName}, which adds a few days.`
            : "";
        setDetail("Price estimate", `design fee ${money(e.designFee)}, production ${money(e.production)}, shipping ${money(e.shipping)}`);
        setDetail("Maker", `${e.supplierName} (Demo Mode)`);
        if (currentSelectedDesign) {
            currentSelectedDesign.pricing = {
                category: "modular", supplierId: e.supplierId, designFee: e.designFee,
                production: e.production, shipping: e.shipping, leadDays: e.leadDays, exact: e.exact
            };
            currentSelectedDesign.price = e.total;
            currentSelectedDesign.model = v.mode === "ai"
                ? { kind: "bricks", parts: parts || null, colorMap: { ...v.colorMap }, sizeRatio: sizeRatio(v) }
                : { kind: "bricks", sample: v.sample, colorMap: { ...v.colorMap }, sizeRatio: sizeRatio(v) };
        }
    }

    function sizeText(v, parts) {
        if (!parts) return "";
        const b = boundsOf(parts);
        const ratio = sizeRatio(v);
        const cm = n => Math.max(1, Math.round(n * 0.8 * ratio));
        return `about ${cm(b.w)} × ${cm(b.d)} × ${cm(b.h)} cm, around ${Math.round(parts.length * ratio * ratio)} parts`;
    }

    function setDetail(label, value) {
        if (!currentSelectedDesign) return;
        const row = currentSelectedDesign.details.find(d => d.label === label);
        if (row) row.value = value;
        else currentSelectedDesign.details.push({ label, value });
    }

    function syncOrder() {
        const v = variants[active];
        if (!v || !currentSelectedDesign) return;
        const parts = partsFor(active);
        currentSelectedDesign.price = priceFor(v);
        const dims = sizeText(v, parts);
        setDetail("Size", SIZE_NAMES[sizeOf(v)] + (dims ? `, ${dims}` : ""));
        const changes = Object.entries(v.colorMap).map(([from, to]) => `${colorName(from)} → ${colorName(to)}`);
        setDetail("Color changes", changes.join(", "));
    }

    function renderCustomize() {
        const v = variants[active];
        $("customize").hidden = !v;
        if (!v) return;

        for (const button of $("sizeButtons").querySelectorAll("button")) {
            button.setAttribute("aria-pressed", String(button.dataset.size === sizeOf(v)));
        }
        const parts = partsFor(active);
        const dims = sizeText(v, parts);
        $("sizeInfo").textContent = dims
            ? dims.charAt(0).toUpperCase() + dims.slice(1) + "."
            : "Measurements appear when the 3D model is ready.";
        renderPrice(v, parts);

        if (!parts) {
            $("colorSlots").innerHTML = "";
            $("colorPalette").hidden = true;
            $("colorsReset").hidden = true;
            $("colorsHint").textContent = "Colors can be changed once the 3D model is ready.";
        } else {
            const slots = modelColors(parts);
            if (openSlot && !slots.includes(openSlot)) openSlot = null;
            $("colorSlots").innerHTML = slots.map(hex => {
                const now = v.colorMap[hex] || hex;
                return `<button type="button" class="color-slot" data-hex="${hex}" aria-expanded="${openSlot === hex}" title="${colorName(now)}" aria-label="Change ${colorName(now)}"><i style="background:${now}"></i></button>`;
            }).join("");
            $("colorPalette").hidden = !openSlot;
            if (openSlot) {
                const current = v.colorMap[openSlot] || openSlot;
                $("colorPalette").innerHTML = BRICK_COLORS.map(([name, hex]) =>
                    `<button type="button" class="palette-chip" data-new="${hex}" title="${name}" aria-label="${name}" aria-pressed="${hex.toLowerCase() === current}"><i style="background:${hex}"></i></button>`
                ).join("");
            }
            $("colorsReset").hidden = Object.keys(v.colorMap).length === 0;
            $("colorsHint").textContent = v.mode === "demo" && demoView === "photo"
                ? "Pick a color to see it on the 3D model."
                : "Pick a color, then choose a new one. The 3D model updates as you go.";
        }
        syncOrder();
        renderParts();
    }

    // ---------- Parts list ----------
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

    function partsList(parts, colorMap) {
        const rows = {};
        const maker = ModuraMarket.supplierFor("modular");
        const catalog = ModuraMarket.catalog(maker.id);
        for (const p of parts) {
            const hex = (colorMap[p.color.toLowerCase()] || p.color).toLowerCase();
            const name = partName(p);
            const key = name + "|" + hex;
            if (!rows[key]) {
                const m = ModuraMarket.matchPart(catalog, ModuraMarket.kindOf(p));
                rows[key] = {
                    name, hex, color: colorName(hex), qty: 0,
                    code: m ? m.part.code + (m.per > 1 ? ` ×${m.per}` : "") : "–",
                    unit: m ? m.part.price * m.per : 0,
                    low: m ? m.part.stock < 100 : false
                };
            }
            rows[key].qty++;
        }
        return Object.values(rows).sort((a, b) => a.color.localeCompare(b.color) || b.qty - a.qty || a.name.localeCompare(b.name));
    }

    function renderParts() {
        const v = variants[active];
        const parts = v ? partsFor(active) : null;
        $("partsBox").hidden = !parts;
        if (!parts) return;
        const list = partsList(parts, v.colorMap);
        $("partsSummary").textContent = `Parts list: ${parts.length} parts, ${list.length} kinds`;
        $("partsTable").innerHTML = list.map(r => `
            <tr>
                <td><span class="part-color"><i style="background:${r.hex}"></i>${Modura.escape(r.color)}</span></td>
                <td>${Modura.escape(r.name)}<small class="part-code">${Modura.escape(r.code)}${r.low ? ", low stock" : ""}</small></td>
                <td class="qty-col">${r.qty}</td>
                <td class="qty-col">${Modura.money(r.unit)}</td>
                <td class="qty-col">${Modura.money(r.unit * r.qty)}</td>
            </tr>`).join("");
        const ratio = sizeRatio(v);
        const maker = ModuraMarket.supplierFor("modular").company;
        $("partsNote").textContent = (ratio === 1
            ? "This is the list for the model shown above."
            : `This is the list for the model shown above. The ${SIZE_NAMES[sizeOf(v)].toLowerCase()} size uses about ${Math.round(parts.length * ratio * ratio)} parts in the same shapes.`)
            + ` Part codes and prices from ${maker}'s catalog.`;
        setDetail("Parts list", `${parts.length} parts, ${list.length} kinds`);
    }

    function partsAsText() {
        const v = variants[active];
        const parts = v ? partsFor(active) : null;
        if (!parts) return "";
        const lines = partsList(parts, v.colorMap).map(r => `${r.qty} × ${r.name}, ${r.color} (${r.code})`);
        return `${v.title}: parts list (${parts.length} parts)\n` + lines.join("\n");
    }

    // ---------- Building instructions ----------
    let steps = null;      // arrays of part indices, bottom to top
    let stepIndex = 0;

    // Group parts layer by layer into about 8 to 20 steps
    function makeSteps(parts) {
        const order = parts.map((_, i) => i).sort((a, b) =>
            parts[a].y - parts[b].y || parts[a].z - parts[b].z || parts[a].x - parts[b].x);
        const target = Math.max(3, Math.ceil(parts.length / 14));
        const levels = [];
        for (const i of order) {
            const last = levels[levels.length - 1];
            if (!last || last.y !== parts[i].y) levels.push({ y: parts[i].y, items: [i] });
            else last.items.push(i);
        }
        const chunks = [];
        for (const level of levels) {
            for (let k = 0; k < level.items.length; k += target * 2) chunks.push(level.items.slice(k, k + target * 2));
        }
        const result = [];
        let current = [];
        for (const chunk of chunks) {
            current = current.concat(chunk);
            if (current.length >= target) {
                result.push(current);
                current = [];
            }
        }
        if (current.length) {
            if (result.length && current.length < target / 2) result[result.length - 1] = result[result.length - 1].concat(current);
            else result.push(current);
        }
        return result;
    }

    function renderStep() {
        const v = variants[active];
        const parts = partsFor(active);
        if (!steps || !viewer || !parts) return;
        const shown = steps.slice(0, stepIndex + 1).flat();
        viewer.show(shown, steps[stepIndex]);
        const last = stepIndex === steps.length - 1;
        $("stepTitle").textContent = `Step ${stepIndex + 1} of ${steps.length}`;
        $("stepProgress").style.width = `${((stepIndex + 1) / steps.length) * 100}%`;
        $("stepHint").textContent = stepIndex === 0
            ? "Start with the bottom layer. New parts in each step are outlined in yellow."
            : last ? "Last step: add these parts to finish your set." : "Add the parts outlined in yellow.";
        const list = partsList(steps[stepIndex].map(i => parts[i]), v.colorMap);
        $("stepParts").innerHTML = list.map(r =>
            `<li><i style="background:${r.hex}"></i><b>${r.qty} ×</b> ${Modura.escape(r.name)}, ${Modura.escape(r.color)}</li>`
        ).join("");
        $("stepPrev").disabled = stepIndex === 0;
        $("stepNext").textContent = last ? "Finish" : "Next step";
    }

    function enterSteps() {
        const parts = partsFor(active);
        if (!viewer || !parts) return;
        steps = makeSteps(parts);
        stepIndex = 0;
        viewer.setAutoRotate(false);
        $("stepsPanel").hidden = false;
        $("stepsButton").hidden = true;
        renderStep();
        $("stepNext").focus();
    }

    function exitSteps() {
        if (steps && viewer) {
            viewer.showAll();
            viewer.setAutoRotate(true);
        }
        steps = null;
        $("stepsPanel").hidden = true;
        $("stepsButton").hidden = !viewer;
    }

    // Demo results: hand-built sample model of the matched theme
    function setViewButtons() {
        for (const button of $("viewToggle").querySelectorAll("button")) {
            button.setAttribute("aria-pressed", String(button.dataset.view === demoView));
        }
    }

    function showSample(key) {
        const index = active;
        $("imageNote").textContent = "Loading the 3D model…";
        $("imageNote").hidden = false;
        ModuraModel.load().then(() => {
            if (active !== index || demoView !== "3d" || !variants[index]) return;
            clearViewer();
            $("modelStage").hidden = false;
            const parts = partsFor(index);
            viewer = ModuraModel.mount($("modelStage"), parts, { reduceMotion });
            viewer.recolor(variants[index].colorMap);
            $("previewImage").hidden = true;
            $("modelBar").hidden = false;
            $("partCount").textContent = `${parts.length} parts`;
            $("stepsButton").hidden = false;
            $("imageNote").textContent = "Sample 3D model of this theme, built part by part. Drag to turn it, scroll or pinch to zoom.";
            renderCustomize();
        }).catch(error => {
            demoView = "photo";
            setViewButtons();
            clearViewer();
            $("imageNote").textContent = (error && error.code === "no_webgl" ? "This browser can't show 3D." : "The 3D viewer couldn't load.") + " Showing the photo instead.";
        });
    }

    function showVariant(i) {
        active = i;
        render(variants[i]);
        clearViewer();
        const sampleKey = variants[i].mode === "demo" && typeof ModuraSamples === "object" && ModuraSamples.has(variants[i].sample) ? variants[i].sample : null;
        $("viewToggle").hidden = !sampleKey;
        setViewButtons();
        if (sampleKey && demoView === "3d") showSample(sampleKey);
        if (variants[i].mode === "ai") {
            if (models[i]) {
                mountModel(i);
            } else if (variants[i].buildError) {
                $("imageNote").textContent = variants[i].buildError;
                $("imageNote").hidden = false;
            } else {
                buildModel(i);
            }
        }
        openSlot = null;
        renderCustomize();
        updateBuildStatus();
        renderStrip();
    }

    function stopDrawing() {
        for (const job of Object.values(building)) job.controller.abort();
        buildContext = null;
        building = {};
        models = {};
        variants = [];
        openSlot = null;
        updateBuildStatus();
        clearViewer();
        $("customize").hidden = true;
        $("partsBox").hidden = true;
    }

    function noMatch(message) {
        currentSelectedDesign = null;
        $("noMatchText").textContent = message;
        showState("stateNoMatch");
    }

    const DEMO_NO_MATCH = "This demo can design gamer rooms, cyberpunk cities, artist studios, wizard castles and space bases. Add one of those to your idea, or try an example.";

    // ---------- Photo ----------
    const MAX_PHOTO = 10 * 1024 * 1024;
    let photo = null;          // { blob, thumb, name, size }
    let aiSeesPhotos = false;

    function photoNote() {
        const note = $("photoNote");
        if (!photo) {
            note.hidden = true;
            return;
        }
        note.hidden = false;
        note.textContent = !aiOn
            ? "The demo can't read photos. Add a few words too, so it can match a design."
            : aiSeesPhotos
                ? "Claude will look at your photo. Words are optional."
                : "Claude can't see photos in this view. Describe it in words too.";
    }

    function showPhotoError(message) {
        $("requestError").textContent = message;
        $("requestError").hidden = false;
    }

    function loadImage(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => resolve({ img, url });
            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("unreadable"));
            };
            img.src = url;
        });
    }

    // Draw the photo smaller, on white (for transparent PNGs)
    function scaled(img, max) {
        const ratio = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas;
    }

    async function setPhoto(file) {
        $("requestError").hidden = true;
        if (!file) return;
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
            showPhotoError("Use a JPG, PNG or WebP photo. This file type can't be read here.");
            return;
        }
        if (file.size > MAX_PHOTO) {
            showPhotoError("This photo is larger than 10 MB. Choose a smaller one.");
            return;
        }
        try {
            const { img, url } = await loadImage(file);
            const large = scaled(img, 1024);
            const blob = await new Promise(resolve => large.toBlob(resolve, "image/jpeg", 0.85));
            const thumb = scaled(img, 160).toDataURL("image/jpeg", 0.8);
            URL.revokeObjectURL(url);
            if (!blob) throw new Error("no blob");

            photo = { blob, thumb, name: file.name || "Photo", size: `${large.width} × ${large.height}` };
            $("photoThumb").src = thumb;
            $("photoName").textContent = photo.name;
            $("photoInfo").textContent = `Ready, ${photo.size} px`;
            $("photoPreview").hidden = false;
            $("dropZone").hidden = true;
            photoNote();
        } catch (e) {
            showPhotoError("This photo couldn't be opened. Try another one.");
        }
    }

    function clearPhoto() {
        photo = null;
        $("photoInput").value = "";
        $("photoPreview").hidden = true;
        $("dropZone").hidden = false;
        photoNote();
    }

    async function design(event) {
        event.preventDefault();
        if (busy) return;
        const text = input.value.trim();
        const photoUsable = !!photo && aiOn && aiSeesPhotos;
        const images = photoUsable ? [photo.blob] : [];
        const shownText = text || "Designed from your photo";

        if (text.length < 3 && !photoUsable) {
            $("requestError").textContent = !photo
                ? "Describe your set in a few words or add a photo, for example “a castle with a dragon”."
                : aiOn
                    ? "Claude can't see photos in this view. Describe your set in a few words too."
                    : "The demo can't read photos. Describe your set in a few words too.";
            $("requestError").hidden = false;
            input.focus();
            return;
        }

        $("requestError").hidden = true;
        stopDrawing();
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
                    const seconds = Math.round((Date.now() - started) / 1000);
                    $("loadingNote").textContent = `Claude is designing your set (${seconds} s). This usually takes 10–30 seconds.`;
                };
                tick();
                const ticker = setInterval(tick, 1000);
                const timer = setTimeout(() => { timedOut = true; controller.abort(); }, AI_TIMEOUT);
                try {
                    const ai = await ModuraAI.design({ request: text, themes: brickIdeas, images, signal: controller.signal });
                    if (ai && !ai.understood) {
                        noMatch(ai.reply || "Claude couldn't turn that into a brick set. Try describing a place, a scene or an object.");
                        return;
                    }
                    if (ai) aiAnsweredOnce = true;
                    if (ai) {
                        setMode(true);
                        variants = resultsFromAI(shownText, ai);
                        for (const v of variants) {
                            v.photo = photoUsable ? photo.thumb : null;
                            v.photoOnly = !text;
                        }
                        buildContext = { text, images };
                        showVariant(0);
                        return;
                    }
                } catch (error) {
                    if (cancelled) {
                        showState("stateEmpty");
                        return;
                    }
                    const code = error && (error.code || error.name);
                    const detail = error && error.message ? ` (${code || "error"}: ${String(error.message).slice(0, 80)})` : code ? ` (${code})` : "";
                    if (code === "bad_answer") aiAnsweredOnce = true;
                    if (code === "not_granted") {
                        setMode(false, "Claude wasn't allowed for this page, so the demo uses keyword matching. Reload the page and choose “Allow use of Claude” to turn AI design on.");
                    } else if (code === "rate_limited") {
                        $("modeNote").textContent = "Claude is busy right now, so this design used keyword matching. Try again in a minute.";
                    } else if (timedOut) {
                        $("modeNote").textContent = aiAnsweredOnce
                            ? `Claude took longer than ${AI_TIMEOUT / 60000} minutes, so this design used keyword matching. Try again.`
                            : "Claude didn't answer, so this design used keyword matching. If you saw a “Give this artifact access?” window, choose “Allow use of Claude” and try again.";
                    } else {
                        $("modeNote").textContent = "Claude couldn't answer this time, so this design used keyword matching." + detail;
                    }
                } finally {
                    clearTimeout(timer);
                    clearInterval(ticker);
                    activeController = null;
                    $("loadingNote").hidden = true;
                    $("permissionHint").hidden = true;
                    $("cancelButton").hidden = true;
                }
            }

            // Keyword demo
            const reading = readRequest(text);
            await wait(1100);
            if (!reading.themeKey) {
                noMatch(DEMO_NO_MATCH);
            } else {
                const { list, start } = resultsFromReading(text, reading);
                variants = list;
                showVariant(start);
            }
        } finally {
            busy = false;
            $("designButton").disabled = false;
        }
    }

    $("examples").innerHTML = EXAMPLES.map(e =>
        `<button type="button" class="example">${Modura.escape(e)}</button>`
    ).join("");

    $("examples").addEventListener("click", event => {
        const button = event.target.closest(".example");
        if (!button) return;
        input.value = button.textContent;
        updateCount();
        input.focus();
    });

    $("photoInput").addEventListener("change", () => setPhoto($("photoInput").files[0]));
    $("photoRemove").addEventListener("click", clearPhoto);
    const zone = $("dropZone");
    ["dragenter", "dragover"].forEach(type => zone.addEventListener(type, event => {
        event.preventDefault();
        zone.classList.add("is-over");
    }));
    ["dragleave", "drop"].forEach(type => zone.addEventListener(type, () => zone.classList.remove("is-over")));
    zone.addEventListener("drop", event => {
        event.preventDefault();
        setPhoto(event.dataTransfer && event.dataTransfer.files[0]);
    });

    input.maxLength = MAX_LENGTH;
    input.addEventListener("input", () => {
        updateCount();
        $("requestError").hidden = true;
    });

    $("requestForm").addEventListener("submit", design);

    $("resetView").addEventListener("click", () => viewer && viewer.reset());

    $("sizeButtons").addEventListener("click", event => {
        const button = event.target.closest("button[data-size]");
        const v = variants[active];
        if (!button || !v) return;
        v.sizeKey = button.dataset.size;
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
        const v = variants[active];
        if (!chip || !v || !openSlot) return;
        const next = chip.dataset.new.toLowerCase();
        if (next === openSlot) delete v.colorMap[openSlot];
        else v.colorMap[openSlot] = next;
        openSlot = null;
        if (viewer) viewer.recolor(v.colorMap);
        if (v.mode === "demo" && demoView === "photo") {
            demoView = "3d";
            setViewButtons();
            showSample(v.sample);
        }
        renderCustomize();
    });

    $("stepsButton").addEventListener("click", enterSteps);
    $("stepPrev").addEventListener("click", () => {
        if (steps && stepIndex > 0) { stepIndex--; renderStep(); }
    });
    $("stepNext").addEventListener("click", () => {
        if (!steps) return;
        if (stepIndex < steps.length - 1) { stepIndex++; renderStep(); }
        else { exitSteps(); $("stepsButton").focus(); }
    });
    $("stepExit").addEventListener("click", () => { exitSteps(); $("stepsButton").focus(); });
    $("stepsPanel").addEventListener("keydown", event => {
        if (event.key === "ArrowRight") { event.preventDefault(); $("stepNext").click(); }
        if (event.key === "ArrowLeft" && !$("stepPrev").disabled) { event.preventDefault(); $("stepPrev").click(); }
    });

    $("copyParts").addEventListener("click", async () => {
        const text = partsAsText();
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            $("copyParts").textContent = "Copied";
        } catch (e) {
            $("copyParts").textContent = "Couldn't copy";
        }
        setTimeout(() => { $("copyParts").textContent = "Copy list"; }, 2000);
    });

    $("colorsReset").addEventListener("click", () => {
        const v = variants[active];
        if (!v) return;
        v.colorMap = {};
        openSlot = null;
        if (viewer) viewer.recolor({});
        renderCustomize();
    });

    $("viewToggle").addEventListener("click", event => {
        const button = event.target.closest("button[data-view]");
        if (!button || button.dataset.view === demoView) return;
        demoView = button.dataset.view;
        setViewButtons();
        if (demoView === "3d") {
            showSample(variants[active].sample);
        } else {
            clearViewer();
            $("imageNote").hidden = true;
            renderCustomize();
        }
    });

    $("variants").addEventListener("click", event => {
        const card = event.target.closest(".variant-card");
        if (!card) return;
        const i = Number(card.dataset.index);
        if (i !== active && variants[i]) showVariant(i);
    });

    $("cancelButton").addEventListener("click", () => {
        if (!activeController) return;
        cancelled = true;
        activeController.abort();
    });

    // ---------- Save, check and order ----------
    let editingId = null;   // the My designs entry this design was opened from or saved to

    function currentItem() {
        if (!currentSelectedDesign) return null;
        if (steps) exitSteps();
        renderCustomize();
        const changed = variants[active] && Object.keys(variants[active].colorMap || {}).length > 0;
        if (viewer && variants[active] && (variants[active].mode === "ai" || changed)) {
            try { currentSelectedDesign.image = viewer.snapshot(); } catch (e) { /* keep last image */ }
        }
        return JSON.parse(JSON.stringify({ ...currentSelectedDesign, designId: editingId }));
    }

    function currentState() {
        const v = { ...variants[active] };
        return JSON.parse(JSON.stringify({ variant: v, parts: models[active] || null, request: input.value }));
    }

    $("saveDesign").addEventListener("click", async () => {
        const item = currentItem();
        if (!item) return;
        $("saveNote").textContent = "Saving…";
        item.image = await ModuraPlatform.shrinkImage(item.image);
        const result = ModuraPlatform.saveDesign({ id: editingId || undefined, item, state: currentState() });
        if (!result.ok) {
            $("saveNote").textContent = result.error;
            return;
        }
        editingId = result.id;
        $("saveNote").innerHTML = `Saved as ${Modura.escape(result.design.name)}. <a href="designs.html">Open My designs</a>`;
    });

    $("checkDesign").addEventListener("click", () => {
        const item = currentItem();
        if (!item) return;
        Modura.saveDraft(item);
        location.href = "check.html#draft";
    });

    $("orderButton").addEventListener("click", () => {
        const item = currentItem();
        if (!item) return;
        stopDrawing();
        Modura.startOrder(item, "compare.html");
    });

    // Reopen a saved design from My designs (bricks.html#design=<id>)
    function restoreSaved() {
        const id = new URLSearchParams(location.hash.slice(1)).get("design");
        const saved = id ? ModuraPlatform.design(id) : null;
        if (!saved || !saved.state || !saved.state.variant) return;
        stopDrawing();
        editingId = saved.id;
        input.value = saved.state.request || saved.state.variant.request || "";
        updateCount();
        variants = [saved.state.variant];
        models = saved.state.parts ? { 0: saved.state.parts } : {};
        showVariant(0);
        $("saveNote").innerHTML = `Editing ${Modura.escape(saved.name)} from My designs. Save to keep your changes.`;
    }

    updateCount();
    showState("stateEmpty");
    setMode(false, "Checking whether AI design is available…");

    $("modeSwitch").addEventListener("click", () => {
        preferDemo = aiOn;
        setMode(!preferDemo && aiReady);
        photoNote();
    });

    restoreSaved();
    window.addEventListener("hashchange", restoreSaved);

    // A maker changed prices or stock in the partner panel (another tab): update the estimate
    ModuraMarket.onChange(() => {
        if (variants[active] && !$("customize").hidden) renderCustomize();
    });

    ModuraAI.available().then(async on => {
        aiReady = on;
        setMode(on);
        aiSeesPhotos = on && await ModuraAI.canReadImages();
        photoNote();
    });
}
