/*
 * DreamBrixy AI design layer.
 * Inside the Claude preview, the page can ask Claude to design a set (window.claude, "sample" capability).
 * Anywhere else (for example GitHub Pages) this resolves to "not available" and the studio
 * falls back to its keyword demo. To use another AI provider on the public site later,
 * replace design() with a call to your own server; keep the same result shape.
 */
const ModuraAI = (() => {
    let samplePromise = null;
    let disabled = false;

    function getSample() {
        if (disabled) return Promise.resolve(null);
        if (!samplePromise) {
            const hasClaude = typeof window.claude === "object" && window.claude && typeof window.claude.use === "function";
            samplePromise = hasClaude
                ? window.claude.use("sample").catch(() => null)
                : Promise.resolve(null);
        }
        return samplePromise;
    }

    async function available() {
        return !!(await getSample());
    }

    async function canReadImages() {
        const sample = await getSample();
        if (!sample || typeof sample.limits !== "function") return false;
        try {
            return !!(await sample.limits()).images;
        } catch (e) {
            return false;
        }
    }

    function buildPrompt(request, themes, hasImage) {
        const themeList = Object.entries(themes)
            .map(([key, t]) => `- ${key}: ${t.title} (${t.theme})`)
            .join("\n");

        return `You are the design assistant of DreamBrixy Bricks, a studio that turns people's ideas into custom toy brick sets.

Design three different variations of an original brick set from the customer's request${hasImage ? " and the attached photo" : ""}.
The variations take the same idea in clearly different directions, for example a classic version, a bolder or more detailed version, and a smaller or playful version. Each has its own title, colors and contents.
${hasImage ? "The photo shows what the customer wants as a brick set. Base the design on its subject, shape and colors; the customer's words add details. If the words are empty, design from the photo alone.\n" : ""}
Rules:
- Write label, title, description, story, elements and reply in the same language as the request (Turkish request → Turkish answer). If the request is empty, use English.
- Never name a toy brand, a trademark or a copyrighted character. If the request names one, design an original take on the idea and don't repeat the name.
- If the request is not something that can be built as a family-friendly toy brick set, set "understood" to false and use "reply" to say, in one short sentence, what the person could ask for instead.
- Colors are the main brick colors of your design, as real hex codes. Use the colors the customer asked for, if any.
- "closestTheme" is the sample image that looks most like that variation. Pick one of these keys, or null if none is close:
${themeList}

Customer request:
"""${request}"""

Answer with JSON only, in exactly this shape, with three items in "variations":
{
  "understood": true,
  "reply": "",
  "variations": [
    {
      "label": "2 or 3 words naming the direction, like Classic or Night racer",
      "title": "set name, at most 5 words",
      "description": "two sentences describing the finished set",
      "story": "one sentence of play story",
      "colors": [{"name": "Purple", "hex": "#7B3FE4"}],
      "elements": ["3 to 6 short names of things in the set"],
      "size": "small | medium | large",
      "closestTheme": "castle"
    }
  ]
}`;
    }

    function clean(value, max) {
        return typeof value === "string" ? value.trim().slice(0, max) : "";
    }

    function validateOne(raw, themes) {
        if (!raw || typeof raw !== "object") return null;

        const colors = (Array.isArray(raw.colors) ? raw.colors : [])
            .filter(c => c && /^#[0-9a-f]{6}$/i.test(c.hex))
            .slice(0, 5)
            .map(c => [clean(c.name, 24) || c.hex, c.hex]);

        const elements = (Array.isArray(raw.elements) ? raw.elements : [])
            .map(e => clean(e, 40))
            .filter(Boolean)
            .slice(0, 6);

        const size = ["small", "medium", "large"].includes(raw.size) ? raw.size : "medium";
        const closestTheme = Object.prototype.hasOwnProperty.call(themes, raw.closestTheme) ? raw.closestTheme : null;
        const title = clean(raw.title, 60);
        if (!title) return null;

        return {
            label: clean(raw.label, 30),
            title,
            description: clean(raw.description, 400),
            story: clean(raw.story, 240),
            colors,
            elements,
            size,
            closestTheme
        };
    }

    function validate(raw, themes) {
        if (!raw || typeof raw !== "object") throw { code: "bad_answer", message: "Claude's answer could not be read." };

        if (raw.understood === false) {
            return { understood: false, reply: clean(raw.reply, 240) };
        }

        const list = Array.isArray(raw.variations) ? raw.variations : [raw];
        const variations = list.map(v => validateOne(v, themes)).filter(Boolean).slice(0, 3);
        if (!variations.length) throw { code: "bad_answer", message: "Claude's answer was missing a title." };

        return { understood: true, variations };
    }

    async function design({ request, themes, images = [], signal }) {
        const sample = await getSample();
        if (!sample) return null;

        const usable = images.length && await canReadImages() ? images : [];
        const options = { modelTier: "default", signal };
        if (usable.length) options.images = usable;

        try {
            const call = sample.json(buildPrompt(request, themes, usable.length > 0), options);
            // Stop waiting as soon as the page aborts, even if the call itself keeps going
            const stop = new Promise((_, reject) => {
                if (!signal) return;
                if (signal.aborted) reject({ code: "aborted", message: "Stopped" });
                signal.addEventListener("abort", () => reject({ code: "aborted", message: "Stopped" }), { once: true });
            });
            const raw = await Promise.race([call, stop]);
            return validate(raw, themes);
        } catch (error) {
            if (error && error.code === "not_granted") disabled = true;
            throw error;
        }
    }

    function modelPrompt(request, d, hasImage) {
        const palette = d.colors.map(([name, hex]) => `${name} ${hex}`).join(", ") || "your choice";
        return `Build this toy brick set as a 3D model, part by part.

The set: ${d.title}
What it is: ${d.description}
Things in it: ${d.elements.join(", ")}
Main colors: ${palette}
Customer's words: """${request}"""
${hasImage ? "The attached photo shows what the customer wants. Match its overall shape, proportions and colors.\n" : ""}
Coordinates:
- x runs left to right and z runs back to front, both counted in studs (1 stud = one brick knob width).
- y runs up, counted in plates. 3 plates = the height of 1 brick. The ground is y = 0.
- A part fills x..x+w, z..z+d and y..y+h.

Each part: {"x": int, "y": int, "z": int, "w": int, "d": int, "h": int, "color": "#rrggbb", "shape": "...", "dir": "..."}
- w = size along x in studs (1-16), d = size along z in studs (1-16), h = height in plates (1 = plate, 3 = brick, up to 9).
- shape "brick": block with studs on top. "tile": block with a smooth top. "slope": block whose top slopes down toward "dir" ("+x", "-x", "+z" or "-z"), for roofs, hoods and noses. "round": cylinder (w = d). "wheel": tire with its axle along x; d = diameter in studs (2-4), w = thickness (1-2), h is ignored.

Rules:
- 60 to 250 parts. Make it clearly recognizable as "${d.title}", with believable proportions, like a real buildable brick set.
- Every part rests on the ground or on another part. Parts must not overlap.
- Stay within x and z from 0 to 32 and y from 0 to 45.
- Use the main colors above for most parts; add small details (windows, lights, trim) in fitting colors. Wheels are dark gray or black.
- Use slopes and tiles for smooth shapes such as car bodies and roofs.

Answer with JSON only: {"parts": [ ... ]}`;
    }

    const SHAPES = ["brick", "tile", "slope", "round", "wheel"];
    const DIRS = ["+x", "-x", "+z", "-z"];
    const int = (v, min, max) => Number.isFinite(+v) ? Math.max(min, Math.min(max, Math.round(+v))) : null;

    function validateParts(raw) {
        const list = raw && Array.isArray(raw.parts) ? raw.parts : Array.isArray(raw) ? raw : [];
        const parts = [];
        for (const p of list.slice(0, 400)) {
            if (!p || typeof p !== "object") continue;
            const part = {
                x: int(p.x, -8, 40), y: int(p.y, 0, 60), z: int(p.z, -8, 40),
                w: int(p.w, 1, 16), d: int(p.d, 1, 16), h: int(p.h ?? 3, 1, 9),
                color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#9AA0B0",
                shape: SHAPES.includes(p.shape) ? p.shape : "brick",
                dir: DIRS.includes(p.dir) ? p.dir : "+z"
            };
            if ([part.x, part.y, part.z, part.w, part.d, part.h].some(v => v === null)) continue;
            if (part.shape === "round") part.d = part.w;
            if (part.shape === "wheel") { part.d = Math.max(2, Math.min(4, part.d)); part.w = Math.min(2, part.w); }
            parts.push(part);
        }
        if (parts.length < 5) throw { code: "bad_model", message: "Claude's model had too few parts." };
        return parts;
    }

    async function buildSet({ request, design: d, images = [], signal }) {
        const sample = await getSample();
        if (!sample) return null;
        const usable = images.length && await canReadImages() ? images : [];
        const options = { modelTier: "complex", signal };
        if (usable.length) options.images = usable;
        const call = sample.json(modelPrompt(request, d, usable.length > 0), options);
        const stop = new Promise((_, reject) => {
            if (!signal) return;
            if (signal.aborted) reject({ code: "aborted", message: "Stopped" });
            signal.addEventListener("abort", () => reject({ code: "aborted", message: "Stopped" }), { once: true });
        });
        return validateParts(await Promise.race([call, stop]));
    }

    // ---------- Print studio ----------
    const MATERIALS = ["PLA", "PETG", "Resin", "TPU", "Wood-fill PLA"];

    function printPrompt(request, categories, hasImage) {
        const list = Object.entries(categories).map(([key, c]) => `- ${key}: ${c.title}`).join("\n");
        return `You are the design assistant of DreamBrixy Print, a studio that 3D prints one-off objects from people's ideas.

Design one original object to 3D print from the customer's request${hasImage ? " and the attached photo" : ""}.
${hasImage ? "The photo shows what the customer wants printed. Base the design on its subject, shape and colors; the words add details. If the words are empty, design from the photo alone.\n" : ""}
Rules:
- Write title, description, use, features and reply in the same language as the request (Turkish request → Turkish answer). If the request is empty, use English.
- Never name a brand, a trademark or a copyrighted character. If the request names one, design an original take and don't repeat the name.
- The object must be printable in one piece or a few pieces, and safe for a home: no weapons, no parts of weapons, nothing that only works as a dangerous tool. If the request is not something like that, set "understood" to false and use "reply" to say, in one short sentence, what the person could ask for instead.
- "objectType" is a short name for the kind of object (figurine, vase, lamp shade, phone stand, planter, keychain, miniature building, or another simple object).
- "colors" are 1 to 3 filament colors, as real hex codes. Use the colors the customer asked for, if any.
- "material" is the best fit of: ${MATERIALS.join(", ")}.
- "heightCm" is a sensible finished height in centimeters (2 to 40).
- "closestCategory" is the prepared example most like your design. Pick one of these keys, or null:
${list}

Customer request:
"""${request}"""

Answer with JSON only, in exactly this shape:
{
  "understood": true,
  "reply": "",
  "title": "object name, at most 5 words",
  "objectType": "vase",
  "description": "two sentences describing the finished print",
  "use": "one sentence on where or how it is used",
  "colors": [{"name": "Coral", "hex": "#FF6F59"}],
  "features": ["3 to 6 short features of the shape"],
  "material": "PLA",
  "heightCm": 18,
  "closestCategory": "vase"
}`;
    }

    function validatePrint(raw, categories) {
        if (!raw || typeof raw !== "object") throw { code: "bad_answer", message: "Claude's answer could not be read." };
        if (raw.understood === false) return { understood: false, reply: clean(raw.reply, 240) };

        const title = clean(raw.title, 60);
        if (!title) throw { code: "bad_answer", message: "Claude's answer was missing a title." };
        const colors = (Array.isArray(raw.colors) ? raw.colors : [])
            .filter(c => c && /^#[0-9a-f]{6}$/i.test(c.hex))
            .slice(0, 3)
            .map(c => [clean(c.name, 24) || c.hex, c.hex]);
        const height = Number(raw.heightCm);

        return {
            understood: true,
            title,
            objectType: clean(raw.objectType, 40),
            description: clean(raw.description, 400),
            use: clean(raw.use, 200),
            colors,
            features: (Array.isArray(raw.features) ? raw.features : []).map(f => clean(f, 50)).filter(Boolean).slice(0, 6),
            material: MATERIALS.includes(raw.material) ? raw.material : "PLA",
            heightCm: Number.isFinite(height) ? Math.max(2, Math.min(40, Math.round(height))) : 12,
            closestCategory: Object.prototype.hasOwnProperty.call(categories, raw.closestCategory) ? raw.closestCategory : null
        };
    }

    async function designPrint({ request, categories, images = [], signal }) {
        const sample = await getSample();
        if (!sample) return null;
        const usable = images.length && await canReadImages() ? images : [];
        const options = { modelTier: "default", signal };
        if (usable.length) options.images = usable;
        const call = sample.json(printPrompt(request, categories, usable.length > 0), options);
        const stop = new Promise((_, reject) => {
            if (!signal) return;
            if (signal.aborted) reject({ code: "aborted", message: "Stopped" });
            signal.addEventListener("abort", () => reject({ code: "aborted", message: "Stopped" }), { once: true });
        });
        try {
            return validatePrint(await Promise.race([call, stop]), categories);
        } catch (error) {
            if (error && error.code === "not_granted") disabled = true;
            throw error;
        }
    }

    function printModelPrompt(request, d, hasImage) {
        const palette = d.colors.map(([name, hex]) => `${name} ${hex}`).join(", ") || "your choice";
        return `Build this object as a 3D model for a 3D printing preview, from simple smooth shapes.

The object: ${d.title} (${d.objectType})
What it is: ${d.description}
Shape features: ${d.features.join(", ")}
Colors: ${palette}
Finished height: about ${d.heightCm} cm
Customer's words: """${request}"""
${hasImage ? "The attached photo shows what the customer wants. Match its overall shape, proportions and colors.\n" : ""}
Units are centimeters. y points up and the print bed is y = 0. x is left to right, z is back to front.

Part types (every part also has "color": "#rrggbb", and optional "pos": [x, y, z] and "rot": [x, y, z] in degrees):
- {"type": "lathe", "points": [[radius, y], ...], "segments": 64, "twist": 0}: a shape turned around the y axis, like a vase or a lamp shade. List the outside profile from bottom to top; for a hollow object go back down the inside. "segments" 3-96 (low numbers give facets), "twist" in degrees twists it over its height.
- {"type": "box", "size": [w, h, d]} (centered on pos)
- {"type": "cylinder", "radiusTop": r1, "radiusBottom": r2, "height": h, "segments": 48} (centered on pos)
- {"type": "cone", "radius": r, "height": h} (centered on pos)
- {"type": "sphere", "radius": r, "scale": [sx, sy, sz]} (centered on pos; scale makes ovals)
- {"type": "torus", "radius": r, "tube": t, "arc": 360} (a ring in the x-y plane; rotate [90, 0, 0] to lay it flat)
- {"type": "extrude", "points": [[x, y], ...], "depth": d}: a flat outline in the x-y plane, pushed out along z by depth, centered on z.
- Add "glow": true only for parts that give light, like a bulb.

Rules:
- 3 to 40 parts. Make it clearly recognizable as "${d.title}" and close to the finished height.
- It must be printable: every part touches the bed or another part. Nothing floats.
- Use the colors above.

Answer with JSON only: {"parts": [ ... ]}`;
    }

    const PRINT_TYPES = ["lathe", "box", "cylinder", "cone", "sphere", "torus", "extrude"];
    const num = (v, min, max, fallback) => Number.isFinite(+v) ? Math.max(min, Math.min(max, +v)) : fallback;
    const vec = (v, min, max, fallback) => Array.isArray(v) && v.length === 3 ? v.map(n => num(n, min, max, 0)) : fallback;
    const pairs = (list, max) => (Array.isArray(list) ? list : [])
        .filter(p => Array.isArray(p) && p.length >= 2)
        .slice(0, max)
        .map(([a, b]) => [num(a, -60, 60, 0), num(b, -60, 60, 0)]);

    function validatePrintModel(raw) {
        const list = raw && Array.isArray(raw.parts) ? raw.parts : [];
        const parts = [];
        for (const p of list.slice(0, 60)) {
            if (!p || !PRINT_TYPES.includes(p.type)) continue;
            const part = {
                type: p.type,
                color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#C3C8D2",
                pos: vec(p.pos, -60, 60, [0, 0, 0]),
                rot: vec(p.rot, -360, 360, [0, 0, 0])
            };
            if (p.glow === true) part.glow = true;
            if (p.type === "lathe") {
                part.points = pairs(p.points, 60).map(([r, y]) => [Math.max(0, r), y]);
                if (part.points.length < 2) continue;
                part.segments = Math.round(num(p.segments, 3, 96, 64));
                part.twist = num(p.twist, -720, 720, 0);
            } else if (p.type === "extrude") {
                part.points = pairs(p.points, 60);
                if (part.points.length < 3) continue;
                part.depth = num(p.depth, 0.1, 60, 1);
            } else if (p.type === "box") {
                part.size = vec(p.size, 0.05, 60, null);
                if (!part.size) continue;
            } else if (p.type === "cylinder") {
                part.radiusTop = num(p.radiusTop, 0, 40, 1);
                part.radiusBottom = num(p.radiusBottom, 0, 40, 1);
                part.height = num(p.height, 0.05, 60, 1);
                part.segments = Math.round(num(p.segments, 3, 96, 48));
            } else if (p.type === "cone") {
                part.radius = num(p.radius, 0.05, 40, 1);
                part.height = num(p.height, 0.05, 60, 1);
            } else if (p.type === "sphere") {
                part.radius = num(p.radius, 0.05, 40, 1);
                part.scale = vec(p.scale, 0.05, 10, [1, 1, 1]);
            } else if (p.type === "torus") {
                part.radius = num(p.radius, 0.05, 40, 1);
                part.tube = num(p.tube, 0.02, 20, 0.2);
                part.arc = num(p.arc, 10, 360, 360);
            }
            parts.push(part);
        }
        if (!parts.length) throw { code: "bad_model", message: "Claude's model had no usable shapes." };
        return { parts };
    }

    async function buildPrint({ request, design: d, images = [], signal }) {
        const sample = await getSample();
        if (!sample) return null;
        const usable = images.length && await canReadImages() ? images : [];
        const options = { modelTier: "complex", signal };
        if (usable.length) options.images = usable;
        const call = sample.json(printModelPrompt(request, d, usable.length > 0), options);
        const stop = new Promise((_, reject) => {
            if (!signal) return;
            if (signal.aborted) reject({ code: "aborted", message: "Stopped" });
            signal.addEventListener("abort", () => reject({ code: "aborted", message: "Stopped" }), { once: true });
        });
        return validatePrintModel(await Promise.race([call, stop]));
    }

    return { available, canReadImages, design, buildSet, validateParts, designPrint, buildPrint, validatePrintModel, MATERIALS };
})();
