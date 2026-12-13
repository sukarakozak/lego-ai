/*
 * DreamBrixy 3D print viewer.
 * Draws a printable object made of smooth shapes, with fine layer lines like a real 3D print.
 * Uses the same three.js loader as the brick viewer (ModuraModel.load).
 *
 * Units are centimeters, y is up, the print bed is y = 0.
 * Part types:
 *   lathe:    { points: [[radius, y], ...], segments?, twist? (degrees over the height) }
 *   box:      { size: [w, h, d] }
 *   cylinder: { radiusTop, radiusBottom, height, segments? }
 *   cone:     { radius, height, segments? }
 *   sphere:   { radius, scale?: [sx, sy, sz] }
 *   torus:    { radius, tube, arc? (degrees) }
 *   extrude:  { points: [[x, y], ...], depth }   (outline in the x-y plane, pushed out along z)
 * Every part: { type, color: "#rrggbb", pos?: [x, y, z], rot?: [x, y, z] (degrees), role?: "main" | "accent", glow?: true,
 *               notPrinted?: true (shown for context, left out of the measurements) }
 */
const ModuraPrintView = (() => {
    const DEG = Math.PI / 180;
    let layerTexture = null;

    // Fine horizontal lines, used as a bump map so surfaces look printed layer by layer
    function layers(T) {
        if (layerTexture) return layerTexture;
        const canvas = document.createElement("canvas");
        canvas.width = 4;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");
        for (let y = 0; y < 256; y++) {
            const v = 128 + 70 * Math.sin((y / 256) * Math.PI * 2 * 64);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(0, y, 4, 1);
        }
        layerTexture = new T.CanvasTexture(canvas);
        layerTexture.wrapS = layerTexture.wrapT = T.RepeatWrapping;
        return layerTexture;
    }

    function geometryFor(T, p) {
        switch (p.type) {
            case "lathe": {
                const pts = p.points.map(([r, y]) => new T.Vector2(Math.max(0, r), y));
                const geo = new T.LatheGeometry(pts, p.segments || 64);
                if (p.twist) {
                    const pos = geo.attributes.position;
                    const ys = p.points.map(q => q[1]);
                    const y0 = Math.min(...ys), y1 = Math.max(...ys);
                    for (let i = 0; i < pos.count; i++) {
                        const t = (pos.getY(i) - y0) / Math.max(0.001, y1 - y0);
                        const a = t * p.twist * DEG;
                        const x = pos.getX(i), z = pos.getZ(i);
                        pos.setX(i, x * Math.cos(a) - z * Math.sin(a));
                        pos.setZ(i, x * Math.sin(a) + z * Math.cos(a));
                    }
                    geo.computeVertexNormals();
                }
                return geo;
            }
            case "box": return new T.BoxGeometry(...p.size);
            case "cylinder": return new T.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, p.segments || 48);
            case "cone": return new T.ConeGeometry(p.radius, p.height, p.segments || 48);
            case "sphere": return new T.SphereGeometry(p.radius, 48, 32);
            case "torus": return new T.TorusGeometry(p.radius, p.tube, 24, 64, (p.arc || 360) * DEG);
            case "extrude": {
                const shape = new T.Shape(p.points.map(([x, y]) => new T.Vector2(x, y)));
                const geo = new T.ExtrudeGeometry(shape, { depth: p.depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
                geo.translate(0, 0, -p.depth / 2);
                return geo;
            }
            default: return null;
        }
    }

    // Volume (cm³, sum of signed tetrahedra) and surface area (cm²) of a mesh, in its world position and scale
    function measure(T, mesh) {
        const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
        const pos = geo.attributes.position;
        const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
        const ab = new T.Vector3(), ac = new T.Vector3();
        let volume = 0, area = 0;
        for (let i = 0; i < pos.count; i += 3) {
            a.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
            b.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
            c.fromBufferAttribute(pos, i + 2).applyMatrix4(mesh.matrixWorld);
            volume += a.dot(b.clone().cross(c)) / 6;
            area += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2;
        }
        if (geo !== mesh.geometry) geo.dispose();
        return { volume: Math.abs(volume), area };
    }

    function mount(container, model, options = {}) {
        if (!ModuraModel.webglAvailable()) throw { code: "no_webgl", message: "This browser can't show 3D." };
        const T = THREE;
        const parts = model.parts || [];

        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.setClearColor(0x000000, 0);
        container.appendChild(renderer.domElement);

        const scene = new T.Scene();
        scene.add(new T.HemisphereLight(0xffffff, 0x50567a, 0.65));
        const key = new T.DirectionalLight(0xffffff, 1.0);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.bias = -0.0004;
        key.shadow.normalBias = 0.03;
        scene.add(key);
        const rim = new T.DirectionalLight(0xffffff, 0.35);
        scene.add(rim);

        const object = new T.Group();
        scene.add(object);
        const bump = layers(T);
        const materials = [];

        for (const p of parts) {
            const geo = geometryFor(T, p);
            if (!geo) continue;
            const mat = new T.MeshStandardMaterial({
                color: new T.Color(p.color).convertSRGBToLinear(),
                roughness: 0.55,
                metalness: 0.0,
                bumpMap: bump,
                bumpScale: 0.015,
                // faceted shapes (few segments) get flat shading so light and shadows match their faces
                flatShading: (p.type === "lathe" || p.type === "cylinder" || p.type === "cone") && (p.segments || 64) <= 16,
                emissive: p.glow ? new T.Color("#FFD27A").convertSRGBToLinear() : new T.Color(0x000000),
                emissiveIntensity: p.glow ? (p.type === "sphere" ? 0.9 : 0.35) : 0
            });
            mat.userData = {
                color: p.color.toLowerCase(),
                role: p.role || "",
                // printed colors the person can change: not context objects, not light bulbs
                choosable: !p.notPrinted && !(p.glow && p.type === "sphere")
            };
            materials.push(mat);
            const mesh = new T.Mesh(geo, mat);
            const [x, y, z] = p.pos || [0, 0, 0];
            const [rx, ry, rz] = p.rot || [0, 0, 0];
            mesh.position.set(x, y, z);
            mesh.rotation.set(rx * DEG, ry * DEG, rz * DEG);
            if (p.type === "sphere" && p.scale) mesh.scale.set(...p.scale);
            mesh.castShadow = true;
            // hollow turned shapes would shade themselves through their own walls; they still cast on the bed
            mesh.receiveShadow = p.type !== "lathe";
            mesh.userData.notPrinted = !!p.notPrinted;
            object.add(mesh);
        }

        // Center on the bed; measure only what gets printed
        const box = new T.Box3();
        object.updateMatrixWorld(true);
        for (const mesh of object.children) if (!mesh.userData.notPrinted) box.expandByObject(mesh);
        if (box.isEmpty()) box.setFromObject(object);
        const size = box.getSize(new T.Vector3());
        const center = box.getCenter(new T.Vector3());
        object.position.set(-center.x, -box.min.y, -center.z);
        const radius = Math.max(size.length() / 2, 2);

        // Solid volume of everything that gets printed (overlapping parts count twice; fine for an estimate)
        object.updateMatrixWorld(true);
        let volume = 0, area = 0;
        for (const mesh of object.children) {
            if (mesh.userData.notPrinted || !mesh.material.userData.choosable) continue;
            const m = measure(T, mesh);
            volume += m.volume;
            area += m.area;
        }

        // Print bed: a round plate with a soft shadow
        const bedRadius = Math.max(size.x, size.z) * 0.72 + 1;
        const bed = new T.Mesh(
            new T.CylinderGeometry(bedRadius, bedRadius, 0.4, 64),
            new T.MeshStandardMaterial({ color: new T.Color("#4A4E63").convertSRGBToLinear(), roughness: 0.8 })
        );
        bed.position.y = -0.2;
        bed.receiveShadow = true;
        scene.add(bed);

        key.position.set(radius * 1.5, radius * 3, radius * 2);
        key.shadow.camera.left = key.shadow.camera.bottom = -radius * 2;
        key.shadow.camera.right = key.shadow.camera.top = radius * 2;
        key.shadow.camera.far = radius * 10;
        rim.position.set(-radius * 2, radius, -radius * 2);

        const camera = new T.PerspectiveCamera(30, 1.5, 0.1, radius * 40);
        const target = new T.Vector3(0, size.y * 0.45, 0);
        const home = () => {
            const dist = radius / Math.sin((camera.fov * Math.PI) / 360) * 1.1;
            camera.position.copy(target).add(new T.Vector3(1, 0.55, 1.3).normalize().multiplyScalar(dist));
            camera.lookAt(target);
        };
        home();

        const controls = new T.OrbitControls(camera, renderer.domElement);
        controls.target.copy(target);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.minDistance = radius * 1.3;
        controls.maxDistance = radius * 6;
        controls.maxPolarAngle = Math.PI * 0.52;
        controls.minPolarAngle = 0.02;
        controls.autoRotate = !options.reduceMotion;
        controls.autoRotateSpeed = -1.4;   // turns so the angle counts up
        controls.addEventListener("start", () => { controls.autoRotate = false; tween = null; });

        // Camera position around the target: azimuth (0 = front) and elevation (0 = level, 90 = top), in radians
        let tween = null;
        function orbit() {
            const off = camera.position.clone().sub(controls.target);
            const r = off.length();
            return { r, az: Math.atan2(off.x, off.z), el: Math.asin(Math.max(-1, Math.min(1, off.y / r))) };
        }
        function place(az, el, r) {
            camera.position.set(
                controls.target.x + r * Math.cos(el) * Math.sin(az),
                controls.target.y + r * Math.sin(el),
                controls.target.z + r * Math.cos(el) * Math.cos(az)
            );
            controls.update();
        }
        let lastReport = "";
        function report() {
            if (!options.onView) return;
            const o = orbit();
            const view = {
                azimuth: Math.round(((o.az / DEG) % 360 + 360) % 360),
                elevation: Math.round(o.el / DEG),
                spinning: controls.autoRotate
            };
            const key = `${view.azimuth}|${view.elevation}|${view.spinning}`;
            if (key !== lastReport) {
                lastReport = key;
                options.onView(view);
            }
        }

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

        let frame = 0, running = true;
        const loop = () => {
            if (!running) return;
            if (tween) {
                const t = Math.min(1, (performance.now() - tween.start) / tween.ms);
                const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
                place(tween.az0 + (tween.az1 - tween.az0) * ease, tween.el0 + (tween.el1 - tween.el0) * ease, tween.r);
                if (t === 1) tween = null;
            }
            controls.update();
            report();
            renderer.render(scene, camera);
            frame = requestAnimationFrame(loop);
        };
        loop();

        return {
            // finished size in centimeters, solid volume in cm³, outside surface in cm²
            bounds: { w: size.x, h: size.y, d: size.z },
            volume,
            area,
            // printed colors, most used first
            colors() {
                const count = {};
                for (const m of materials) {
                    if (!m.userData.choosable) continue;
                    count[m.userData.color] = (count[m.userData.color] || 0) + 1;
                }
                return Object.keys(count).sort((a, b) => count[b] - count[a]);
            },
            // surface of the printed parts: { roughness, bump, metalness? }
            setFinish(finish) {
                for (const m of materials) {
                    if (!m.userData.choosable || m.emissiveIntensity > 0) continue;
                    m.roughness = finish.roughness;
                    m.metalness = finish.metalness || 0;
                    m.bumpScale = finish.bump;
                }
            },
            // map: { "#original": "#new" }
            recolor(map = {}) {
                for (const m of materials) m.color.set(map[m.userData.color] || m.userData.color).convertSRGBToLinear();
            },
            reset() {
                tween = null;
                home();
                controls.target.copy(target);
                controls.update();
            },
            setAutoRotate(on) {
                controls.autoRotate = !!on;
                if (on) tween = null;
            },
            // Look from an angle: azimuth 0 = front, 90 = right side; elevation 0 = level, 90 = top (degrees)
            setView(azimuthDeg, elevationDeg, animate = true) {
                controls.autoRotate = false;
                const o = orbit();
                const el = Math.max(0.02, Math.min(89.5, elevationDeg ?? o.el / DEG)) * DEG;
                let az = azimuthDeg * DEG;
                while (az - o.az > Math.PI) az -= Math.PI * 2;
                while (az - o.az < -Math.PI) az += Math.PI * 2;
                if (!animate || options.reduceMotion) {
                    tween = null;
                    place(az, el, o.r);
                } else {
                    tween = { az0: o.az, el0: o.el, az1: az, el1: el, r: o.r, start: performance.now(), ms: 450 };
                }
            },
            spinning: () => controls.autoRotate,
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
                scene.traverse(o => {
                    if (o.geometry) o.geometry.dispose();
                    if (o.material) o.material.dispose();
                });
                renderer.dispose();
                renderer.domElement.remove();
            }
        };
    }

    // Build the model's meshes without drawing them, placed on the bed like the viewer does (needs THREE)
    function build(model) {
        const T = THREE;
        const object = new T.Group();
        (model.parts || []).forEach((p, index) => {
            const geo = geometryFor(T, p);
            if (!geo) return;
            const mesh = new T.Mesh(geo);
            const [x, y, z] = p.pos || [0, 0, 0];
            const [rx, ry, rz] = p.rot || [0, 0, 0];
            mesh.position.set(x, y, z);
            mesh.rotation.set(rx * DEG, ry * DEG, rz * DEG);
            if (p.type === "sphere" && p.scale) mesh.scale.set(...p.scale);
            mesh.userData = { index, part: p, printed: !p.notPrinted && !(p.glow && p.type === "sphere") };
            object.add(mesh);
        });
        object.updateMatrixWorld(true);
        const box = new T.Box3();
        for (const mesh of object.children) if (mesh.userData.printed) box.expandByObject(mesh);
        if (box.isEmpty()) box.setFromObject(object);
        const center = box.getCenter(new T.Vector3());
        object.position.set(-center.x, -box.min.y, -center.z);
        object.updateMatrixWorld(true);
        return { T, object, size: box.getSize(new T.Vector3()) };
    }

    function dispose(object) {
        object.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }

    // Measurements for the printability check: each part's place on the bed, size and volume (cm)
    function analyze(model) {
        const { T, object, size } = build(model);
        const parts = [];
        let volume = 0, area = 0;
        for (const mesh of object.children) {
            const b = new T.Box3().setFromObject(mesh);
            const m = mesh.userData.printed ? measure(T, mesh) : { volume: 0, area: 0 };
            volume += m.volume;
            area += m.area;
            parts.push({
                index: mesh.userData.index, part: mesh.userData.part, printed: mesh.userData.printed,
                min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z], volume: m.volume
            });
        }
        dispose(object);
        return { size: { w: size.x, h: size.y, d: size.z }, volume, area, parts };
    }

    // Binary STL of the printed parts, in millimeters, at the chosen scale
    function toSTL(model, scale = 1) {
        const { T, object } = build(model);
        const tris = [];
        const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), e1 = new T.Vector3();
        for (const mesh of object.children) {
            if (!mesh.userData.printed) continue;
            const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
            const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i += 3) {
                a.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
                b.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
                c.fromBufferAttribute(pos, i + 2).applyMatrix4(mesh.matrixWorld);
                n.subVectors(c, b).cross(e1.subVectors(a, b)).normalize();
                tris.push([n.x, n.y, n.z, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]);
            }
            if (geo !== mesh.geometry) geo.dispose();
        }
        dispose(object);
        const buffer = new ArrayBuffer(84 + tris.length * 50);
        const view = new DataView(buffer);
        const header = "DreamBrixy demo model, millimeters, Y up";
        for (let i = 0; i < header.length; i++) view.setUint8(i, header.charCodeAt(i));
        view.setUint32(80, tris.length, true);
        const k = 10 * scale;
        let o = 84;
        for (const t of tris) {
            for (let j = 0; j < 12; j++) {
                view.setFloat32(o, j < 3 ? t[j] : t[j] * k, true);
                o += 4;
            }
            view.setUint16(o, 0, true);
            o += 2;
        }
        return new Blob([buffer], { type: "model/stl" });
    }

    return { mount, analyze, toSTL };
})();
