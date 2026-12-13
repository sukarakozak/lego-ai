/*
 * DreamBrixy design checks (Demo Mode).
 * Simple sample checks on the design's own geometry, to show what an automatic review could look at.
 * They are not engineering validation: a maker still reviews every design before production.
 *
 * Bricks: parts { x, y, z, w, d, h, shape } in studs (x, z) and plates (y, 3 plates = 1 brick).
 * Prints: ModuraPrintView.analyze(model) output, in centimeters.
 */
const ModuraChecks = (() => {
    const PLATE_CM = 0.32, STUD_CM = 0.8;
    const EPS = 1e-6;
    const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
    const worst = list => list.some(c => c.status === "fail") ? "fail" : list.some(c => c.status === "warn") ? "warn" : "pass";
    const HEADLINES = {
        pass: "No problems found in this demo check",
        warn: "Worth a look before ordering",
        fail: "Needs changes before it can be made"
    };

    // ---------- Bricks ----------
    function boxOf(p) {
        const tall = p.shape === "wheel" ? p.d / 0.4 : p.h;
        return { x0: p.x, x1: p.x + p.w, y0: p.y, y1: p.y + tall, z0: p.z, z1: p.z + p.d };
    }
    const span = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
    // what the top of a part offers to the part above it
    const topOf = p => p.shape === "wheel" ? "none" : p.shape === "tile" ? "smooth" : p.shape === "slope" ? "angled" : "studs";

    function bricks(parts) {
        const n = parts.length;
        const boxes = parts.map(boxOf);
        const parent = parts.map((_, i) => i);
        const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
        const join = (a, b) => { parent[find(a)] = find(b); };
        const GROUND = n;
        parent.push(GROUND);

        const collisions = [];
        const smoothOnly = new Set();
        const single = [];
        let studJoints = 0, axleJoints = 0, smoothContacts = 0, angledContacts = 0, sideContacts = 0;
        const sideTouch = new Set();
        const connected = new Array(n).fill(false);
        const anyContact = new Array(n).fill(false);
        const supportArea = new Array(n).fill(0);

        boxes.forEach((b, i) => {
            if (b.y0 <= EPS) { connected[i] = true; anyContact[i] = true; join(i, GROUND); }
        });

        for (let i = 0; i < n; i++) {
            const a = boxes[i];
            for (let j = i + 1; j < n; j++) {
                const b = boxes[j];
                const ox = span(a.x0, a.x1, b.x0, b.x1), oz = span(a.z0, a.z1, b.z0, b.z1), oy = span(a.y0, a.y1, b.y0, b.y1);
                if (ox > EPS && oz > EPS && oy > EPS) {
                    collisions.push([i, j]);
                    continue;
                }
                // stacked: one sits right on top of the other
                if (ox > EPS && oz > EPS && Math.abs(oy) <= EPS) {
                    const [low, high] = a.y1 <= b.y0 + EPS ? [i, j] : [j, i];
                    const area = ox * oz;
                    anyContact[low] = anyContact[high] = true;
                    const top = topOf(parts[low]);
                    const grips = parts[high].shape !== "wheel" && (top === "studs" || top === "angled");
                    if (top === "smooth") smoothContacts++;
                    if (top === "angled") angledContacts++;
                    if (grips) {
                        studJoints++;
                        connected[low] = connected[high] = true;
                        supportArea[high] += area;
                        join(low, high);
                        if (area <= 1 + EPS && parts[low].w * parts[low].d > 1 && parts[high].w * parts[high].d > 1) single.push(high);
                    } else {
                        // resting on a smooth or rounded top: it stays in place only with glue or the parts around it
                        if (top === "smooth") smoothOnly.add(high);
                        join(low, high);
                    }
                    continue;
                }
                // side by side: wheels clip onto the part next to them
                const touchX = Math.abs(a.x1 - b.x0) <= EPS || Math.abs(b.x1 - a.x0) <= EPS;
                const touchZ = Math.abs(a.z1 - b.z0) <= EPS || Math.abs(b.z1 - a.z0) <= EPS;
                const wheel = parts[i].shape === "wheel" || parts[j].shape === "wheel";
                if (oy > EPS && ((touchX && oz > EPS) || (touchZ && ox > EPS))) {
                    anyContact[i] = anyContact[j] = true;
                    join(i, j);
                    if (wheel) {
                        axleJoints++;
                        connected[i] = connected[j] = true;
                    } else {
                        sideContacts++;
                        sideTouch.add(i);
                        sideTouch.add(j);
                    }
                }
            }
        }

        const floating = parts.map((_, i) => i).filter(i => !anyContact[i]);
        const slipping = [...new Set([...smoothOnly, ...sideTouch])].filter(i => !connected[i] && anyContact[i]);
        const loose = parts.map((_, i) => i).filter(i => find(i) !== find(GROUND));
        const looseGroups = new Set(loose.map(find)).size;
        const overhangs = parts.map((p, i) => i).filter(i => {
            const p = parts[i], b = boxes[i];
            const area = p.w * p.d;
            return b.y0 > EPS && p.shape !== "wheel" && area >= 4 && supportArea[i] > 0 && supportArea[i] / area < 0.25;
        });

        // balance: center of mass against the footprint of the parts on the ground
        let mass = 0, cx = 0, cz = 0, top = 0;
        boxes.forEach((b, i) => {
            const v = (b.x1 - b.x0) * (b.z1 - b.z0) * (b.y1 - b.y0) * (parts[i].shape === "wheel" ? 0.6 : 1);
            mass += v;
            cx += v * (b.x0 + b.x1) / 2;
            cz += v * (b.z0 + b.z1) / 2;
            top = Math.max(top, b.y1);
        });
        cx /= mass || 1;
        cz /= mass || 1;
        const ground = boxes.filter(b => b.y0 <= EPS);
        const foot = ground.length
            ? { x0: Math.min(...ground.map(b => b.x0)), x1: Math.max(...ground.map(b => b.x1)), z0: Math.min(...ground.map(b => b.z0)), z1: Math.max(...ground.map(b => b.z1)) }
            : null;
        let balance, balanceText;
        if (!foot) {
            balance = "fail";
            balanceText = "No part touches the ground, so the model has nothing to stand on.";
        } else {
            const inside = cx >= foot.x0 && cx <= foot.x1 && cz >= foot.z0 && cz <= foot.z1;
            const margin = Math.min(cx - foot.x0, foot.x1 - cx, cz - foot.z0, foot.z1 - cz) / Math.max(0.5, Math.min(foot.x1 - foot.x0, foot.z1 - foot.z0));
            const heightCm = top * PLATE_CM, baseCm = Math.min(foot.x1 - foot.x0, foot.z1 - foot.z0) * STUD_CM;
            const slender = heightCm / Math.max(0.8, baseCm);
            if (!inside) {
                balance = "fail";
                balanceText = "The center of weight falls outside the base, so the model would tip over.";
            } else if (margin < 0.12 || slender > 3) {
                balance = "warn";
                balanceText = slender > 3
                    ? `Tall and narrow: about ${heightCm.toFixed(0)} cm high on a ${baseCm.toFixed(0)} cm base. A wider base would make it steadier.`
                    : "The center of weight is close to the edge of the base. It stands, but a knock could tip it.";
            } else {
                balance = "pass";
                balanceText = `The center of weight sits well inside the ${((foot.x1 - foot.x0) * STUD_CM).toFixed(0)} × ${((foot.z1 - foot.z0) * STUD_CM).toFixed(0)} cm base.`;
            }
        }

        const collisionParts = [...new Set(collisions.flat())];
        const checks = [
            {
                id: "connections", title: "Connection compatibility",
                status: floating.length ? "fail" : slipping.length ? "warn" : "pass",
                summary: floating.length
                    ? `${plural(floating.length, "part")} ${floating.length === 1 ? "isn't" : "aren't"} connected to anything.`
                    : slipping.length
                        ? `${plural(slipping.length, "part")} only ${slipping.length === 1 ? "rests" : "rest"} on a smooth top or ${slipping.length === 1 ? "sits" : "sit"} against a side, so ${slipping.length === 1 ? "it needs" : "they need"} glue or a side bracket.`
                        : "Every part clips onto studs or an axle.",
                detail: `${plural(studJoints, "stud joint")}, ${plural(axleJoints, "wheel axle")}, ${plural(smoothContacts, "contact")} on smooth tops, ${plural(angledContacts, "contact")} on slopes, ${plural(sideContacts, "side contact")}.`,
                parts: floating.concat(slipping)
            },
            {
                id: "collisions", title: "Part collisions",
                status: collisions.length ? (collisions.length > 3 ? "fail" : "warn") : "pass",
                summary: collisions.length
                    ? `${plural(collisions.length, "pair")} of parts take up the same space, which can't be built.`
                    : "No two parts take up the same space.",
                detail: collisions.length ? "Highlighted parts overlap. Move or shorten one of each pair." : `Checked ${n * (n - 1) / 2} part pairs.`,
                parts: collisionParts
            },
            {
                id: "structure", title: "Structure",
                status: looseGroups ? "fail" : (overhangs.length || single.length > 2) ? "warn" : "pass",
                summary: looseGroups
                    ? `${plural(looseGroups, "section")} ${looseGroups === 1 ? "isn't" : "aren't"} joined to the base (${plural(loose.length, "part")}).`
                    : overhangs.length
                        ? `${plural(overhangs.length, "part")} ${overhangs.length === 1 ? "sticks" : "stick"} far out over a small joint.`
                        : single.length > 2
                            ? `${plural(single.length, "joint")} hold on by a single stud.`
                            : "All parts join up into one solid build.",
                detail: "Follows the contacts from the base up. Long overhangs and single-stud joints can bend or snap off.",
                parts: [...new Set(loose.concat(overhangs, single))]
            },
            { id: "balance", title: "Balance", status: balance, summary: balanceText, detail: "Estimated from the size of every part, all parts weighted the same per stud.", parts: [] }
        ];
        const verdict = worst(checks);
        return { kind: "bricks", verdict, headline: HEADLINES[verdict], checks, stats: { parts: n, studJoints, axleJoints } };
    }

    // ---------- 3D prints ----------
    const MIN_WALL = { FDM: [0.12, 0.08], SLA: [0.06, 0.04], SLS: [0.08, 0.06] };   // [comfortable, smallest] in cm

    // thinnest wall of a turned shape: closest approach of two stretches of the outline that are far apart along it
    function latheWall(points) {
        const pts = points.map(([r, y]) => [Math.max(0, r), y]);
        const along = [0];
        for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        let best = Infinity;
        for (let i = 0; i < pts.length; i++) {
            for (let j = 0; j < pts.length - 1; j++) {
                if (j === i || j + 1 === i) continue;
                const [ax, ay] = pts[j], [bx, by] = pts[j + 1], [px, py] = pts[i];
                if (pts[i][0] < 0.01 && ax < 0.01 && bx < 0.01) continue;
                const dx = bx - ax, dy = by - ay;
                const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
                const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
                const gap = Math.min(Math.abs(along[i] - along[j]), Math.abs(along[i] - along[j + 1]));
                if (gap > 2.5 * d && d < best) best = d;
            }
        }
        return best;
    }

    function thickness(p) {
        switch (p.type) {
            case "box": return Math.min(...p.size);
            case "cylinder": return Math.min(2 * Math.max(p.radiusTop, p.radiusBottom), p.height);
            case "cone": return Math.min(2 * p.radius, p.height);
            case "sphere": return 2 * p.radius * Math.min(...(p.scale || [1, 1, 1]));
            case "torus": return 2 * p.tube;
            case "extrude": return p.depth + 0.16;
            case "lathe": return latheWall(p.points);
            default: return Infinity;
        }
    }

    // An outline that doesn't close or come back to the axis is a single surface with no wall at all
    function openSurface(p) {
        if (p.type !== "lathe") return false;
        const first = p.points[0], last = p.points[p.points.length - 1];
        const onAxis = q => q[0] < 0.01;
        // a ring outline (out and back again) counts as closed when its ends are a wall's width apart
        const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 1;
        return !closed && !(onAxis(first) && onAxis(last));
    }

    // makers: [{ company, build: {w, d, h}, tech }] that offer the material
    function print(analysis, { material = "PLA", tech = "FDM", scale = 1, makers = [] } = {}) {
        const k = scale;
        const parts = analysis.parts.filter(p => p.printed);
        const size = { w: analysis.size.w * k, d: analysis.size.d * k, h: analysis.size.h * k };
        const mm = cm => `${(cm * 10).toFixed(1)} mm`;
        const checks = [];

        // fits the printers of the makers who offer the material
        const fits = m => {
            const flat = [Math.max(size.w, size.d), Math.min(size.w, size.d)];
            const bed = [Math.max(m.build.w, m.build.d), Math.min(m.build.w, m.build.d)];
            return flat[0] <= bed[0] && flat[1] <= bed[1] && size.h <= m.build.h;
        };
        const fitting = makers.filter(fits);
        checks.push({
            id: "size", title: "Fits the printer",
            status: !makers.length ? "warn" : fitting.length ? "pass" : "fail",
            summary: !makers.length
                ? `No approved maker offers ${material} right now.`
                : fitting.length === makers.length
                    ? `At ${size.w.toFixed(1)} × ${size.d.toFixed(1)} × ${size.h.toFixed(1)} cm it fits every maker's ${tech} printer.`
                    : fitting.length
                        ? `Fits ${plural(fitting.length, "maker")} of ${makers.length}: ${fitting.map(m => m.company).join(", ")}.`
                        : "Too big for every maker's printer at this size. Make it smaller or print it in parts.",
            detail: makers.map(m => `${m.company}: ${m.build.w} × ${m.build.d} × ${m.build.h} cm`).join("; "),
            parts: []
        });

        // wall thickness
        const [ok, min] = MIN_WALL[tech] || MIN_WALL.FDM;
        const thin = [], tooThin = [], open = [];
        let thinnest = Infinity;
        for (const p of parts) {
            if (openSurface(p.part)) { open.push(p.index); continue; }
            const t = thickness(p.part) * k;
            thinnest = Math.min(thinnest, t);
            if (t < min) tooThin.push(p.index);
            else if (t < ok) thin.push(p.index);
        }
        checks.push({
            id: "walls", title: "Wall thickness",
            status: open.length || tooThin.length ? "fail" : thin.length ? "warn" : "pass",
            summary: open.length
                ? `${plural(open.length, "part")} ${open.length === 1 ? "is" : "are"} a single surface with no wall, which can't be printed.`
                : tooThin.length
                    ? `${plural(tooThin.length, "part")} ${tooThin.length === 1 ? "is" : "are"} thinner than ${mm(min)}, too thin for ${tech}.`
                    : thin.length
                        ? `${plural(thin.length, "part")} ${thin.length === 1 ? "is" : "are"} under ${mm(ok)}. They print, but break easily.`
                        : `Thinnest wall about ${mm(thinnest)}, enough for ${tech}.`,
            detail: `${tech} prints walls from about ${mm(min)}; ${mm(ok)} or more is sturdier.`,
            parts: open.concat(tooThin, thin)
        });

        // parts that start in mid-air need supports
        const lift = 0.05 / k;
        const midAir = parts.filter(p => {
            if (p.min[1] <= lift) return false;
            return !parts.some(q => q !== p &&
                span(p.min[0], p.max[0], q.min[0], q.max[0]) > 0 && span(p.min[2], p.max[2], q.min[2], q.max[2]) > 0 &&
                q.min[1] < p.min[1] - 1e-3 && q.max[1] >= p.min[1] - lift);
        });
        const roundBottom = parts.filter(p => p.min[1] <= lift && (p.part.type === "sphere" || p.part.type === "torus"));
        checks.push({
            id: "supports", title: "Overhangs and supports",
            status: midAir.length ? "warn" : "pass",
            summary: midAir.length
                ? `${plural(midAir.length, "part")} ${midAir.length === 1 ? "starts" : "start"} in mid-air and ${midAir.length === 1 ? "needs" : "need"} support material underneath.`
                : tech === "SLA" ? "Resin prints always get thin supports; nothing here needs extra." : "Every part grows from the bed or from a part below it.",
            detail: tech === "SLS" ? "SLS prints in powder and needs no supports." : "Supports leave small marks that are sanded off in finishing.",
            parts: midAir.map(p => p.index)
        });

        // contact with the bed
        let contact = 0;
        for (const p of parts) {
            if (p.min[1] > lift) continue;
            const w = (p.max[0] - p.min[0]) * k, d = (p.max[2] - p.min[2]) * k;
            const round = ["cylinder", "cone", "lathe"].includes(p.part.type) ? 0.78 : 1;
            contact += roundBottom.includes(p) ? Math.min(w, d) * 0.15 * Math.min(w, d) * 0.15 : w * d * round;
        }
        const slender = size.h / Math.max(0.3, Math.sqrt(contact));
        checks.push({
            id: "bed", title: "Stands on the bed",
            status: contact < 1 || slender > 8 ? "warn" : "pass",
            summary: contact < 1
                ? `Only about ${contact.toFixed(1)} cm² touches the bed. A flat base or a brim helps it stay put while printing.`
                : slender > 8
                    ? "Tall on a small footprint: it may wobble during printing. A wider base or a brim helps."
                    : `About ${contact.toFixed(0)} cm² flat on the bed, a steady start.`,
            detail: "Estimated from the parts that touch the bed.",
            parts: roundBottom.map(p => p.index)
        });

        // separate pieces
        const parent = parts.map((_, i) => i);
        const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
        const tol = 0.05 / k;
        for (let i = 0; i < parts.length; i++) {
            for (let j = i + 1; j < parts.length; j++) {
                const a = parts[i], b = parts[j];
                if ([0, 1, 2].every(ax => span(a.min[ax], a.max[ax], b.min[ax], b.max[ax]) > -tol)) parent[find(i)] = find(j);
            }
        }
        const pieces = new Set(parts.map((_, i) => find(i))).size;
        checks.push({
            id: "pieces", title: "One piece or several",
            status: pieces > 1 ? "warn" : "pass",
            summary: pieces > 1 ? `Prints as ${pieces} separate pieces that are glued or fitted together afterwards.` : "Prints as one piece.",
            detail: "Parts that touch or overlap count as one piece.",
            parts: []
        });

        if (tech === "SLA") {
            const vol = analysis.volume * k ** 3;
            checks.push({
                id: "resin", title: "Resin hollowing",
                status: vol > 40 ? "warn" : "pass",
                summary: vol > 40 ? `About ${Math.round(vol)} cm³ solid: the maker hollows it and adds small drain holes.` : "Small enough to print solid.",
                detail: "Hollow resin prints need drain holes so liquid resin doesn't get trapped inside.",
                parts: []
            });
        }
        const verdict = worst(checks);
        return { kind: "print", verdict, headline: HEADLINES[verdict], checks, stats: { size, parts: parts.length, notPrinted: analysis.parts.length - parts.length } };
    }

    const summary = r => ({
        verdict: r.verdict, headline: r.headline,
        fails: r.checks.filter(c => c.status === "fail").length,
        warns: r.checks.filter(c => c.status === "warn").length
    });

    return { bricks, print, summary, HEADLINES };
})();
