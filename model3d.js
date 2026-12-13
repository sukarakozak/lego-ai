/*
 * DreamBrixy 3D brick viewer.
 * Draws a list of parts (from Claude, see ai.js) as a turnable 3D brick model with three.js.
 *
 * Units: x and z in studs, y in plates (3 plates = 1 brick).
 * Part: { x, y, z, w, d, h, color: "#rrggbb", shape: "brick" | "tile" | "slope" | "round" | "wheel", dir: "+x" | "-x" | "+z" | "-z" }
 */
const ModuraModel = (() => {
    // three.js r128 ships with the site (assets/vendor, MIT license) so the demo works without internet;
    // the CDN copy is only a fallback
    const THREE_URLS = ["assets/vendor/three/three.min.js", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
    const ORBIT_URLS = ["assets/vendor/three/OrbitControls.js", "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"];
    const PLATE = 0.4;      // plate height in stud widths
    const GAP = 0.03;       // seam between parts
    let loading = null;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const tag = document.createElement("script");
            tag.src = src;
            tag.onload = resolve;
            tag.onerror = () => reject({ code: "load_failed", message: "The 3D viewer could not load." });
            document.head.appendChild(tag);
        });
    }

    // the first source that loads wins
    const loadFirst = urls => urls.slice(1).reduce((p, url) => p.catch(() => loadScript(url)), loadScript(urls[0]));

    function load() {
        if (window.THREE && window.THREE.OrbitControls) return Promise.resolve();
        if (!loading) {
            loading = (window.THREE ? Promise.resolve() : loadFirst(THREE_URLS))
                .then(() => window.THREE.OrbitControls ? null : loadFirst(ORBIT_URLS))
                .catch(error => {
                    loading = null;
                    throw error;
                });
        }
        return loading;
    }

    function webglAvailable() {
        try {
            const canvas = document.createElement("canvas");
            return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
        } catch (e) {
            return false;
        }
    }

    // Box whose top slopes down to one plate high on the "dir" side
    function slopeGeometry(w, h, d, dir) {
        const geo = new THREE.BoxGeometry(w, h, d);
        const pos = geo.attributes.position;
        const low = -h / 2 + Math.min(h, PLATE);
        for (let i = 0; i < pos.count; i++) {
            if (pos.getY(i) <= 0) continue;
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const front =
                (dir === "+x" && x > 0) || (dir === "-x" && x < 0) ||
                (dir === "+z" && z > 0) || (dir === "-z" && z < 0);
            if (front) pos.setY(i, low);
        }
        geo.computeVertexNormals();
        return geo;
    }

    function mount(container, parts, options = {}) {
        if (!webglAvailable()) throw { code: "no_webgl", message: "This browser can't show 3D." };
        const T = THREE;

        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.setClearColor(0x000000, 0);
        container.appendChild(renderer.domElement);

        const scene = new T.Scene();
        scene.add(new T.HemisphereLight(0xffffff, 0x50567a, 0.7));
        const sun = new T.DirectionalLight(0xffffff, 1.1);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.bias = -0.0005;
        scene.add(sun);
        const fill = new T.DirectionalLight(0xffffff, 0.25);
        scene.add(fill);

        const model = new T.Group();
        scene.add(model);

        const materials = {};
        const material = hex => {
            const key = hex.toLowerCase();
            return materials[key] || (materials[key] = new T.MeshStandardMaterial({ color: new T.Color(key).convertSRGBToLinear(), roughness: 0.35, metalness: 0.0 }));
        };
        const studGeo = new T.CylinderGeometry(0.3, 0.3, 0.17, 20);
        const edgeMaterial = new T.LineBasicMaterial({ color: 0xffd54f });
        const plateColor = "#6E7488";

        // Size of the whole model, used for the baseplate and the camera in every step
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0;
        for (const p of parts) {
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x + p.w);
            minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z + p.d);
            maxY = Math.max(maxY, p.shape === "wheel" ? p.y * PLATE + p.d : (p.y + p.h) * PLATE);
        }

        // (Re)build the shown parts; parts in `highlight` get a yellow outline
        function build(indices, highlight = new Set()) {
            for (const child of [...model.children]) {
                model.remove(child);
                if (child.geometry && child.geometry !== studGeo) child.geometry.dispose();
            }
            const studs = {};
            const addStud = (hex, x, y, z) => (studs[hex] = studs[hex] || []).push([x, y, z]);
            const outline = mesh => {
                const lines = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 30), edgeMaterial);
                lines.position.copy(mesh.position);
                lines.rotation.copy(mesh.rotation);
                lines.scale.setScalar(1.02);
                model.add(lines);
            };

            for (const index of indices) {
                const p = parts[index];
                const lit = highlight.has(index);
                const w = p.w, d = p.d, h = p.h * PLATE;
                const x0 = p.x, z0 = p.z, y0 = p.y * PLATE;
                let mesh;

                if (p.shape === "wheel") {
                    const r = d / 2;
                    const tire = new T.Mesh(new T.CylinderGeometry(r - GAP, r - GAP, w - GAP, 28), material(p.color));
                    tire.rotation.z = Math.PI / 2;
                    tire.position.set(x0 + w / 2, y0 + r, z0 + d / 2);
                    const hub = new T.Mesh(new T.CylinderGeometry(r * 0.5, r * 0.5, w + 0.04, 20), material("#C3C8D2"));
                    hub.rotation.z = Math.PI / 2;
                    hub.position.copy(tire.position);
                    for (const m of [tire, hub]) { m.castShadow = m.receiveShadow = true; model.add(m); }
                    if (lit) outline(tire);
                    continue;
                }

                if (p.shape === "round") {
                    const r = Math.min(w, d) / 2 - GAP;
                    mesh = new T.Mesh(new T.CylinderGeometry(r, r, h - GAP, 28), material(p.color));
                } else if (p.shape === "slope") {
                    mesh = new T.Mesh(slopeGeometry(w - GAP, h - GAP, d - GAP, p.dir), material(p.color));
                } else {
                    mesh = new T.Mesh(new T.BoxGeometry(w - GAP, h - GAP, d - GAP), material(p.color));
                }
                mesh.position.set(x0 + w / 2, y0 + h / 2, z0 + d / 2);
                mesh.castShadow = mesh.receiveShadow = true;
                model.add(mesh);
                if (lit) outline(mesh);

                const top = y0 + h + 0.085;
                if (p.shape === "brick") {
                    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) addStud(p.color, x0 + i + 0.5, top, z0 + j + 0.5);
                } else if (p.shape === "round") {
                    addStud(p.color, x0 + w / 2, top, z0 + d / 2);
                } else if (p.shape === "slope") {
                    // studs only on the high back row
                    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
                        const back =
                            (p.dir === "+x" && i === 0) || (p.dir === "-x" && i === w - 1) ||
                            (p.dir === "+z" && j === 0) || (p.dir === "-z" && j === d - 1);
                        if (back && (p.dir.endsWith("x") ? w > 1 : d > 1)) addStud(p.color, x0 + i + 0.5, top, z0 + j + 0.5);
                    }
                }
            }

            // Baseplate
            const margin = 2;
            const bx0 = Math.floor(minX) - margin, bx1 = Math.ceil(maxX) + margin;
            const bz0 = Math.floor(minZ) - margin, bz1 = Math.ceil(maxZ) + margin;
            const base = new T.Mesh(new T.BoxGeometry(bx1 - bx0, PLATE * 0.8, bz1 - bz0), material(plateColor));
            base.position.set((bx0 + bx1) / 2, -PLATE * 0.4, (bz0 + bz1) / 2);
            base.receiveShadow = true;
            model.add(base);
            for (let i = bx0; i < bx1; i++) for (let j = bz0; j < bz1; j++) addStud(plateColor, i + 0.5, 0.085, j + 0.5);

            const dummy = new T.Object3D();
            for (const [hex, list] of Object.entries(studs)) {
                const inst = new T.InstancedMesh(studGeo, material(hex), list.length);
                list.forEach(([x, y, z], i) => {
                    dummy.position.set(x, y, z);
                    dummy.updateMatrix();
                    inst.setMatrixAt(i, dummy.matrix);
                });
                inst.castShadow = true;
                inst.receiveShadow = true;
                model.add(inst);
            }
        }

        const allIndices = parts.map((_, i) => i);
        build(allIndices);

        // Center the model on the origin
        const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
        model.position.set(-cx, 0, -cz);
        const size = Math.max(maxX - minX, maxZ - minZ, maxY, 4);
        const radius = Math.sqrt((maxX - minX) ** 2 + (maxZ - minZ) ** 2 + maxY ** 2) / 2 + 1;

        sun.position.set(size * 0.8, size * 1.6, size * 1.1);
        sun.shadow.camera.left = sun.shadow.camera.bottom = -size * 1.2;
        sun.shadow.camera.right = sun.shadow.camera.top = size * 1.2;
        sun.shadow.camera.far = size * 6;
        fill.position.set(-size, size * 0.5, -size);

        const camera = new T.PerspectiveCamera(32, 1.5, 0.1, size * 30);
        const target = new T.Vector3(0, maxY * 0.4, 0);
        const home = () => {
            const dist = radius / Math.sin((camera.fov * Math.PI) / 360) * 1.05;
            camera.position.copy(target).add(new T.Vector3(1, 0.75, 1.25).normalize().multiplyScalar(dist));
            camera.lookAt(target);
        };
        home();

        const controls = new T.OrbitControls(camera, renderer.domElement);
        controls.target.copy(target);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.minDistance = radius * 1.2;
        controls.maxDistance = radius * 6;
        controls.maxPolarAngle = Math.PI * 0.49;
        controls.autoRotate = !options.reduceMotion;
        controls.autoRotateSpeed = 1.2;
        controls.addEventListener("start", () => { controls.autoRotate = false; });

        function resize() {
            const w = container.clientWidth, h = container.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        const ro = new ResizeObserver(resize);
        ro.observe(container);
        resize();

        let frame = 0;
        let running = true;
        const loop = () => {
            if (!running) return;
            controls.update();
            renderer.render(scene, camera);
            frame = requestAnimationFrame(loop);
        };
        loop();

        return {
            partCount: parts.length,
            // size of the model in studs (1 stud = 8 mm)
            bounds: { w: maxX - minX, d: maxZ - minZ, h: maxY },
            // Show only some parts (by index), outlining the ones in `highlight`; for building instructions
            show(indices, highlight = []) {
                build(indices, new Set(highlight));
            },
            showAll() {
                build(allIndices);
            },
            setAutoRotate(on) {
                controls.autoRotate = !!on && !options.reduceMotion;
            },
            // map: { "#original": "#new" }; colors not in the map go back to their original
            recolor(map = {}) {
                for (const [hex, m] of Object.entries(materials)) {
                    const next = map[hex] || hex;
                    m.color.set(next).convertSRGBToLinear();
                }
            },
            reset() {
                home();
                controls.target.copy(target);
                controls.update();
            },
            snapshot() {
                renderer.setClearColor(0xeef1f7, 1);
                renderer.render(scene, camera);
                const url = renderer.domElement.toDataURL("image/jpeg", 0.85);
                renderer.setClearColor(0x000000, 0);
                renderer.render(scene, camera);
                return url;
            },
            dispose() {
                running = false;
                cancelAnimationFrame(frame);
                ro.disconnect();
                controls.dispose();
                scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
                edgeMaterial.dispose();
                Object.values(materials).forEach(m => m.dispose());
                renderer.dispose();
                renderer.domElement.remove();
            }
        };
    }

    return { load, mount, webglAvailable };
})();
