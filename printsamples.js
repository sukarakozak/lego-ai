/*
 * DreamBrixy Print sample models, one per prepared category (see print.js).
 * Shapes as in printview.js; units are centimeters.
 * role "main" takes the first chosen color, role "accent" the second (if there is one).
 */
const ModuraPrintSamples = (() => {
    const samples = {
        figurine: (main = "#8D93A0", accent = "#D9B98C") => ({
            parts: [
                { type: "cylinder", radiusTop: 4.6, radiusBottom: 5, height: 0.8, pos: [0, 0.4, 0], color: accent, role: "accent" },
                // curled-up body
                { type: "sphere", radius: 3, scale: [1.35, 0.72, 1], pos: [0, 2.8, 0], color: main, role: "main" },
                // head resting on the paws
                { type: "sphere", radius: 1.55, pos: [2.9, 2.6, 0.9], color: main, role: "main" },
                { type: "cone", radius: 0.55, height: 1.1, pos: [2.6, 4.1, 0.3], rot: [-10, 0, 12], color: main, role: "main" },
                { type: "cone", radius: 0.55, height: 1.1, pos: [3.3, 4.0, 1.5], rot: [10, 0, -8], color: main, role: "main" },
                // paws
                { type: "sphere", radius: 0.6, scale: [1.6, 0.7, 1], pos: [3.2, 1.45, 2.1], color: main, role: "main" },
                { type: "sphere", radius: 0.6, scale: [1.6, 0.7, 1], pos: [1.9, 1.45, 2.4], color: main, role: "main" },
                // tail wrapped around the body
                { type: "torus", radius: 3.4, tube: 0.55, arc: 200, pos: [0, 1.7, 0], rot: [90, 0, 120], color: main, role: "main" },
                // closed eyes
                { type: "box", size: [0.45, 0.08, 0.1], pos: [3.9, 2.9, 1.6], rot: [0, -40, 0], color: "#1B1B22" },
                { type: "box", size: [0.45, 0.08, 0.1], pos: [4.25, 2.9, 0.75], rot: [0, -40, 0], color: "#1B1B22" }
            ]
        }),

        vase: (main = "#D9B98C") => ({
            parts: [
                {
                    type: "lathe", segments: 10, twist: 120, color: main, role: "main",
                    points: [[0, 0], [4.2, 0], [5.4, 3], [6, 7], [5.2, 12], [3.4, 16], [2.6, 18.5], [3.1, 20], [2.8, 20], [2.3, 18.5], [3.1, 16], [4.9, 12], [5.65, 7], [5.05, 3], [3.9, 0.6], [0, 0.6]]
                }
            ]
        }),

        lamp: (main = "#F4EFE6", accent = "#4A4E63") => ({
            parts: [
                { type: "cylinder", radiusTop: 2.4, radiusBottom: 3.4, height: 1.6, pos: [0, 0.8, 0], color: accent, role: "accent" },
                { type: "cylinder", radiusTop: 0.45, radiusBottom: 0.45, height: 6.5, pos: [0, 4.8, 0], color: accent, role: "accent" },
                { type: "sphere", radius: 1.5, pos: [0, 9.4, 0], color: "#FFF4D6", glow: true },
                // open shade, lit from inside
                {
                    type: "lathe", segments: 10, twist: 36, color: main, role: "main", glow: true,
                    points: [[7.4, 6], [6.6, 10], [5.2, 14.2], [4.4, 16], [4.1, 16], [4.9, 14.1], [6.3, 10], [7.1, 6]]
                },
                { type: "torus", radius: 7.25, tube: 0.2, pos: [0, 6, 0], rot: [90, 0, 0], color: accent, role: "accent" },
                { type: "torus", radius: 4.25, tube: 0.2, pos: [0, 16, 0], rot: [90, 0, 0], color: accent, role: "accent" }
            ]
        }),

        stand: (main = "#3A3D45", accent = "#22C7D6") => ({
            parts: [
                // side profile: base, back rest and front lip, pushed out to 8 cm wide
                {
                    type: "extrude", depth: 8, color: main, role: "main",
                    points: [[0, 0], [9, 0], [9, 0.8], [3.2, 0.8], [3.2, 2.2], [2.4, 2.2], [2.4, 1.4], [1.6, 1.4], [6.2, 9.6], [5.4, 10], [0.5, 1.6], [0, 1.2]]
                },
                // grip strips
                { type: "box", size: [0.25, 0.12, 7.4], pos: [8.4, 0.85, 0], color: accent, role: "accent" },
                { type: "box", size: [0.25, 0.12, 7.4], pos: [0.4, -0.02, 0], color: accent, role: "accent" },
                // a phone resting on the stand (not printed)
                { type: "box", size: [0.8, 15, 7], pos: [6.3, 8.3, 0], rot: [0, 0, -29.3], color: "#1B1B22", notPrinted: true },
                { type: "box", size: [0.05, 13.6, 6.2], pos: [6.72, 8.1, 0], rot: [0, 0, -29.3], color: "#2F6FED", notPrinted: true }
            ]
        }),

        planter: (main = "#C8643B", accent = "#2EAD5B") => ({
            parts: [
                { type: "cylinder", radiusTop: 6.2, radiusBottom: 5.6, height: 0.9, segments: 6, pos: [0, 0.45, 0], color: main, role: "main" },
                {
                    type: "lathe", segments: 6, twist: 30, color: main, role: "main",
                    points: [[0, 1], [4.2, 1], [5.6, 6], [6.2, 11.5], [5.8, 11.5], [5.25, 6.2], [3.9, 1.5], [0, 1.5]]
                },
                { type: "cylinder", radiusTop: 5.5, radiusBottom: 5.5, height: 0.6, pos: [0, 10.9, 0], color: "#5B3A28" },
                // succulent
                { type: "cone", radius: 1.4, height: 3.2, pos: [0, 12.8, 0], color: accent, role: "accent" },
                { type: "cone", radius: 1, height: 3, pos: [1.4, 12.4, 0.4], rot: [0, 0, -35], color: accent, role: "accent" },
                { type: "cone", radius: 1, height: 3, pos: [-1.3, 12.4, 0.5], rot: [0, 0, 35], color: accent, role: "accent" },
                { type: "cone", radius: 1, height: 3, pos: [0.2, 12.4, -1.4], rot: [-35, 0, 0], color: accent, role: "accent" },
                { type: "cone", radius: 1, height: 3, pos: [0, 12.4, 1.4], rot: [35, 0, 0], color: accent, role: "accent" }
            ]
        }),

        keychain: (main = "#F2F3F5", accent = "#2F6FED") => ({
            parts: [
                // tag lying flat on the bed, with a round end for the ring
                {
                    type: "extrude", depth: 0.4, rot: [90, 0, 0], pos: [0, 0.2, 0], color: main, role: "main",
                    points: [[-4, -1.4], [3, -1.4], [3.8, -1], [4.2, 0], [3.8, 1], [3, 1.4], [-4, 1.4], [-4.3, 1.1], [-4.4, 0], [-4.3, -1.1]]
                },
                { type: "torus", radius: 0.55, tube: 0.18, pos: [3.4, 0.22, 0], rot: [90, 0, 0], color: accent, role: "accent" },
                { type: "torus", radius: 1.1, tube: 0.12, pos: [5.1, 0.12, 0], rot: [90, 0, 0], color: "#C3C8D2", notPrinted: true },   // metal key ring
                // raised logo: four rounded squares
                { type: "box", size: [1.2, 0.3, 1.0], pos: [-2.6, 0.55, -0.6], color: accent, role: "accent" },
                { type: "box", size: [1.2, 0.3, 1.0], pos: [-1.2, 0.55, -0.6], color: accent, role: "accent" },
                { type: "box", size: [1.2, 0.3, 1.0], pos: [-2.6, 0.55, 0.6], color: accent, role: "accent" },
                { type: "box", size: [1.2, 0.3, 1.0], pos: [-1.2, 0.55, 0.6], color: accent, role: "accent" },
                { type: "box", size: [2.2, 0.3, 0.35], pos: [1.0, 0.55, -0.5], color: accent, role: "accent" },
                { type: "box", size: [1.6, 0.3, 0.35], pos: [0.7, 0.55, 0.3], color: accent, role: "accent" }
            ]
        }),

        building: (main = "#C3C8D2", accent = "#D9363E") => ({
            parts: [
                { type: "box", size: [14, 0.6, 11], pos: [0, 0.3, 0], color: "#8D93A0" },
                { type: "box", size: [9, 7, 7], pos: [0, 4.1, 0], color: main, role: "main" },
                // pitched roof
                { type: "extrude", depth: 8, pos: [0, 7.6, 0], color: accent, role: "accent", points: [[-5.3, 0], [5.3, 0], [0, 4.2]] },
                { type: "box", size: [1.2, 2.6, 1.2], pos: [2.6, 10.6, -1.5], color: main, role: "main" },
                // door and windows
                { type: "box", size: [1.6, 3, 0.2], pos: [0, 2.1, 3.55], color: "#8B5A3C" },
                { type: "box", size: [1.6, 1.6, 0.2], pos: [-2.9, 4.8, 3.55], color: "#9ED8F0" },
                { type: "box", size: [1.6, 1.6, 0.2], pos: [2.9, 4.8, 3.55], color: "#9ED8F0" },
                { type: "box", size: [0.2, 1.6, 1.6], pos: [4.55, 4.8, 0], color: "#9ED8F0" },
                // garden
                { type: "sphere", radius: 1.1, pos: [-5.2, 1.5, 3.2], color: "#2EAD5B" },
                { type: "sphere", radius: 0.9, pos: [5.4, 1.4, 3.4], color: "#2EAD5B" },
                { type: "cylinder", radiusTop: 0.15, radiusBottom: 0.15, height: 3, pos: [-5.6, 2.1, -3.6], color: "#8B5A3C" },
                { type: "sphere", radius: 1.4, pos: [-5.6, 4.2, -3.6], color: "#1E7A3E" }
            ]
        })
    };

    return {
        has: key => Object.prototype.hasOwnProperty.call(samples, key),
        // colors: [[name, hex], ...] chosen for the design; the first goes to "main", the second to "accent"
        get(key, colors = []) {
            const main = colors[0] && colors[0][1];
            const accent = colors[1] && colors[1][1];
            const args = [main, accent].filter(Boolean);
            return samples[key](...args);
        }
    };
})();
