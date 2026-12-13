/*
 * DreamBrixy sample 3D models, one per prepared theme, built part by part.
 * Used by the Bricks studio when there is no AI (for example on GitHub Pages).
 * Units as in model3d.js: x and z in studs, y in plates (3 plates = 1 brick).
 */
const ModuraSamples = (() => {
    const C = {
        black: "#1B1B22", dark: "#2B2E3A", gray: "#8D93A0", light: "#C3C8D2", white: "#F2F3F5",
        purple: "#7B3FE4", violet: "#5B2BB5", blue: "#2F6FED", cyan: "#22C7D6", pink: "#FF4FA0",
        red: "#D9363E", orange: "#FF8A1F", yellow: "#F5C518", gold: "#D4A72C", green: "#2EAD5B",
        darkGreen: "#1E7A3E", tan: "#D9B98C", brown: "#8B5A3C", glass: "#9ED8F0", stone: "#6E7380"
    };

    function model(build) {
        const parts = [];
        const add = (x, y, z, w, d, h, color, shape = "brick", dir = "+z") =>
            parts.push({ x, y, z, w, d, h, color, shape, dir });
        build(add);
        return parts;
    }

    // A wall along x (or z) of running-bond bricks; hole(pos, level) leaves gaps for windows and doors
    function wall(add, { x, z, length, levels, color, axis = "x", y = 0, hole }) {
        for (let level = 0; level < levels; level++) {
            let pos = 0;
            let first = level % 2 ? 2 : 4;
            while (pos < length) {
                const w = Math.min(first, length - pos);
                if (!hole || !hole(pos, level, w)) {
                    if (axis === "x") add(x + pos, y + level * 3, z, w, 1, 3, color);
                    else add(x, y + level * 3, z + pos, 1, w, 3, color);
                }
                pos += w;
                first = 4;
            }
        }
    }

    // Floor of 2x2 tiles in two colors
    function checkerFloor(add, x0, z0, w, d, a, b, y = 0) {
        for (let i = 0; i < w; i += 2) for (let j = 0; j < d; j += 2) {
            add(x0 + i, y, z0 + j, Math.min(2, w - i), Math.min(2, d - j), 1, ((i + j) / 2) % 2 ? a : b, "tile");
        }
    }

    const samples = {
        gamer: () => model(add => {
            add(0, 0, 0, 16, 14, 1, C.dark, "brick");
            checkerFloor(add, 1, 1, 15, 13, C.purple, C.black, 1);
            // walls (back and left), with RGB strip on top
            wall(add, { x: 0, z: 0, length: 16, levels: 5, color: C.black, y: 1 });
            wall(add, { x: 0, z: 1, length: 13, levels: 5, color: C.black, axis: "z", y: 1 });
            add(1, 16, 0, 15, 1, 1, C.pink, "tile");
            add(0, 16, 1, 1, 13, 1, C.cyan, "tile");
            // desk
            add(6, 2, 1, 1, 3, 6, C.dark, "tile");
            add(13, 2, 1, 1, 3, 6, C.dark, "tile");
            add(6, 8, 1, 8, 4, 1, C.black, "tile");
            // two monitors with glowing screens
            add(7, 9, 1, 3, 1, 1, C.dark);
            add(7, 10, 1, 3, 1, 5, C.blue, "tile");
            add(10, 9, 1, 3, 1, 1, C.dark);
            add(10, 10, 1, 3, 1, 5, C.violet, "tile");
            add(8, 9, 3, 3, 1, 1, C.gray, "tile");   // keyboard
            add(12, 9, 3, 1, 1, 1, C.pink, "tile");  // mouse
            // PC tower with lights
            add(14, 2, 1, 2, 3, 9, C.black, "tile");
            add(14, 4, 4, 2, 0 + 1, 3, C.cyan, "tile");
            // gaming chair
            add(9, 2, 6, 3, 3, 3, C.black);
            add(9, 5, 6, 3, 3, 1, C.purple, "tile");
            add(9, 6, 8, 3, 1, 9, C.purple, "tile");
            // bed
            add(1, 2, 8, 5, 6, 3, C.dark);
            add(1, 5, 8, 5, 6, 2, C.purple, "tile");
            add(1, 7, 8, 5, 2, 1, C.white, "tile");
            // shelf with figures
            add(1, 10, 2, 1, 4, 1, C.dark, "tile");
            add(1, 11, 2, 1, 1, 3, C.yellow, "round");
            add(1, 11, 4, 1, 1, 3, C.cyan, "round");
            // poster
            add(3, 9, 0, 3, 1, 6, C.pink, "tile");
        }),

        cyberpunk: () => model(add => {
            add(0, 0, 0, 20, 16, 1, C.dark, "tile");
            add(0, 1, 7, 20, 3, 1, C.black, "tile");               // street
            for (let x = 1; x < 20; x += 4) add(x, 2, 8, 2, 1, 1, C.yellow, "tile");
            const tower = (x, z, w, d, levels, neon) => {
                for (let l = 0; l < levels; l++) {
                    add(x, 1 + l * 3, z, w, d, 3, l % 3 === 2 ? C.black : C.dark, l === levels - 1 ? "brick" : "tile");
                    if (l % 3 === 1) add(x, 1 + l * 3 + 1, z + d, w, 1, 1, neon, "tile"); // neon band on the street side
                }
            };
            tower(0, 0, 4, 4, 10, C.pink);
            tower(5, 1, 3, 3, 14, C.cyan);
            tower(9, 0, 5, 4, 8, C.pink);
            tower(15, 0, 5, 5, 12, C.cyan);
            tower(1, 11, 5, 4, 7, C.cyan);
            tower(8, 11, 3, 4, 12, C.pink);
            tower(13, 11, 6, 5, 9, C.pink);
            // rooftop details
            add(6, 43, 2, 1, 1, 6, C.light, "round");
            add(17, 37, 2, 1, 1, 3, C.pink, "round");
            // hologram signs
            add(4, 10, 4, 1, 1, 6, C.cyan, "tile");
            add(12, 26, 15, 2, 1, 3, C.pink, "tile");
            // flying car on a light pole
            add(10, 1, 8, 1, 1, 18, C.gray, "round");
            add(9, 19, 7, 3, 3, 2, C.pink, "brick");
            add(9, 21, 7, 3, 2, 1, C.glass, "slope", "+z");
        }),

        studio: () => model(add => {
            add(0, 0, 0, 16, 14, 1, C.tan, "brick");
            for (let x = 1; x < 16; x += 3) add(x, 1, 1, 3, 13, 1, (x / 3) % 2 ? C.tan : C.brown, "tile");
            // walls with a big window on the back
            wall(add, { x: 0, z: 0, length: 16, levels: 6, color: C.white, y: 1, hole: (p, l, w) => l >= 2 && l <= 4 && p >= 6 && p + w <= 14 });
            add(6, 7, 0, 8, 1, 9, C.glass, "tile");
            add(6, 16, 0, 8, 1, 1, C.white, "tile");
            wall(add, { x: 0, z: 1, length: 13, levels: 6, color: C.white, axis: "z", y: 1 });
            // easel with a painting
            add(4, 2, 6, 1, 1, 12, C.brown, "tile");
            add(7, 2, 6, 1, 1, 12, C.brown, "tile");
            add(4, 6, 6, 4, 1, 1, C.brown, "tile");
            add(4, 7, 6, 4, 1, 7, C.white, "tile");
            add(5, 9, 5, 1, 1, 1, C.blue, "tile");
            add(6, 11, 5, 1, 1, 1, C.yellow, "tile");
            add(5, 12, 5, 2, 1, 1, C.pink, "tile");
            // desk with paints
            add(10, 2, 2, 1, 3, 6, C.brown, "tile");
            add(15, 2, 2, 1, 3, 6, C.brown, "tile");
            add(10, 8, 2, 6, 4, 1, C.brown, "tile");
            add(11, 9, 3, 1, 1, 2, C.red, "round");
            add(12, 9, 3, 1, 1, 2, C.yellow, "round");
            add(13, 9, 3, 1, 1, 2, C.blue, "round");
            // plants
            const plant = (x, z) => {
                add(x, 2, z, 2, 2, 3, C.orange, "round");
                add(x, 5, z, 2, 2, 3, C.green, "round");
                add(x, 8, z, 2, 2, 3, C.darkGreen, "round");
            };
            plant(1, 1);
            plant(13, 10);
            // stool
            add(9, 2, 9, 2, 2, 5, C.yellow, "round");
            // shelf
            add(1, 12, 4, 1, 6, 1, C.brown, "tile");
            add(1, 13, 4, 1, 2, 4, C.pink, "tile");
            add(1, 13, 7, 1, 2, 3, C.blue, "tile");
        }),

        castle: () => model(add => {
            // rocky hill
            add(0, 0, 0, 20, 18, 3, C.stone);
            add(2, 3, 2, 16, 14, 3, C.gray);
            add(0, 3, 0, 2, 18, 2, C.darkGreen, "slope", "-x");
            add(18, 3, 0, 2, 18, 2, C.darkGreen, "slope", "+x");
            // curtain walls with a gate
            const y0 = 6;
            wall(add, { x: 4, z: 4, length: 12, levels: 4, color: C.light, y: y0 });
            wall(add, { x: 4, z: 13, length: 12, levels: 4, color: C.light, y: y0, hole: (p, l) => l < 3 && p >= 4 && p < 8 });
            add(8, y0 + 9, 13, 4, 1, 3, C.light);
            add(8, y0, 13, 4, 1, 1, C.brown, "tile");
            wall(add, { x: 4, z: 5, length: 8, levels: 4, color: C.light, axis: "z", y: y0 });
            wall(add, { x: 15, z: 5, length: 8, levels: 4, color: C.light, axis: "z", y: y0 });
            // battlements
            for (let x = 4; x < 16; x += 2) { add(x, y0 + 12, 4, 1, 1, 3, C.light); add(x, y0 + 12, 13, 1, 1, 3, C.light); }
            // corner towers with purple roofs
            const tower = (x, z, levels) => {
                for (let l = 0; l < levels; l++) add(x, y0 + l * 3, z, 3, 3, 3, C.light, "round");
                const top = y0 + levels * 3;
                add(x, top, z, 3, 3, 3, C.purple, "round");
                add(x + 1, top + 3, z + 1, 1, 1, 6, C.purple, "round");
                add(x + 1, top + 9, z + 1, 1, 1, 2, C.gold, "round");
            };
            tower(2, 2, 6);
            tower(15, 2, 6);
            tower(2, 12, 5);
            tower(15, 12, 5);
            // keep
            for (let l = 0; l < 7; l++) add(8, y0 + l * 3, 6, 4, 4, 3, l % 2 ? C.light : C.white);
            add(8, y0 + 21, 6, 2, 4, 6, C.violet, "slope", "-x");
            add(10, y0 + 21, 6, 2, 4, 6, C.violet, "slope", "+x");
            add(9, y0 + 9, 10, 2, 1, 3, C.yellow, "tile"); // glowing window
            // flag
            add(16, y0 + 29, 3, 1, 1, 3, C.gold, "tile");
        }),

        space: () => model(add => {
            add(0, 0, 0, 22, 18, 1, C.gray, "brick");
            add(3, 1, 12, 3, 3, 1, C.stone, "round");   // craters
            add(16, 1, 14, 2, 2, 1, C.stone, "round");
            // habitat dome
            const dome = [[8, 0], [8, 0], [6, 1], [4, 2]];
            dome.forEach(([s, o], l) => add(2 + o, 1 + l * 3, 2 + o, s, s, 3, l === 1 ? C.glass : C.white, "round"));
            add(5, 13, 5, 2, 2, 2, C.blue, "round");
            // connecting tube
            add(10, 1, 5, 4, 2, 3, C.white, "tile");
            // lab module
            add(14, 1, 2, 6, 6, 6, C.white);
            add(14, 7, 2, 6, 6, 1, C.blue, "tile");
            add(15, 3, 8, 2, 1, 2, C.glass, "tile");
            // satellite dish
            add(18, 8, 4, 1, 1, 6, C.light, "round");
            add(16, 14, 2, 4, 4, 1, C.white, "round");
            // rocket on a launch pad
            add(10, 1, 11, 5, 5, 1, C.dark, "tile");
            for (let l = 0; l < 6; l++) add(11, 2 + l * 3, 12, 3, 3, 3, l === 2 ? C.orange : C.white, "round");
            add(11, 20, 12, 3, 3, 3, C.orange, "round");
            add(12, 23, 13, 1, 1, 5, C.orange, "round");
            add(10, 2, 13, 1, 1, 6, C.blue, "slope", "-x");
            add(14, 2, 13, 1, 1, 6, C.blue, "slope", "+x");
            // rover
            add(2, 1, 13, 1, 2, 1, C.black, "wheel");
            add(6, 1, 13, 1, 2, 1, C.black, "wheel");
            add(3, 2, 12, 3, 4, 3, C.white);
            add(3, 5, 12, 3, 2, 2, C.orange, "slope", "-z");
            // astronaut
            add(8, 1, 15, 1, 1, 6, C.white, "round");
            add(8, 7, 15, 1, 1, 2, C.gold, "round");
            // solar panels on stands
            for (const x of [1, 6]) {
                add(x + 2, 1, 0, 1, 1, 6, C.light, "round");
                add(x, 7, 0, 5, 2, 1, C.blue, "tile");
            }
            // fuel tanks
            add(19, 1, 10, 2, 2, 9, C.orange, "round");
            add(19, 1, 13, 2, 2, 6, C.white, "round");
            add(19, 10, 10, 2, 2, 1, C.light, "round");
            // landing pad with lights
            add(15, 1, 14, 5, 3, 1, C.dark, "tile");
            add(15, 2, 14, 1, 1, 1, C.yellow, "tile");
            add(19, 2, 16, 1, 1, 1, C.yellow, "tile");
            // antenna tower
            add(0, 1, 7, 2, 2, 3, C.white);
            for (let l = 0; l < 4; l++) add(0, 4 + l * 3, 7, 1, 1, 3, C.light, "round");
            add(0, 16, 7, 1, 1, 1, C.red, "round");
            // supply crates
            add(7, 1, 9, 2, 2, 3, C.orange);
            add(7, 4, 9, 2, 2, 3, C.white);
            add(9, 1, 9, 1, 2, 3, C.blue);
        })
    };

    return {
        has: key => Object.prototype.hasOwnProperty.call(samples, key),
        get: key => samples[key](),
        keys: Object.keys(samples)
    };
})();
