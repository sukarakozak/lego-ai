/*
 * DreamBrixy photo picker, shared by the studios.
 * Takes a photo from a file input or a drop, shrinks it in the browser (max 1024 px, JPEG)
 * and keeps it in memory. Nothing is uploaded; the studio decides where it goes (only to Claude).
 */
const ModuraPhoto = (() => {
    const MAX_BYTES = 10 * 1024 * 1024;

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

    // els: { input, zone, preview, thumb, name, info, remove }; onChange(photo | null); onError(message)
    function attach(els, { onChange = () => {}, onError = () => {} } = {}) {
        let photo = null;

        async function set(file) {
            if (!file) return;
            if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
                onError("Use a JPG, PNG or WebP photo. This file type can't be read here.");
                return;
            }
            if (file.size > MAX_BYTES) {
                onError("This photo is larger than 10 MB. Choose a smaller one.");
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
                els.thumb.src = thumb;
                els.name.textContent = photo.name;
                els.info.textContent = `Ready, ${photo.size} px`;
                els.preview.hidden = false;
                els.zone.hidden = true;
                onChange(photo);
            } catch (e) {
                onError("This photo couldn't be opened. Try another one.");
            }
        }

        function clear() {
            photo = null;
            els.input.value = "";
            els.preview.hidden = true;
            els.zone.hidden = false;
            onChange(null);
        }

        els.input.addEventListener("change", () => set(els.input.files[0]));
        els.remove.addEventListener("click", clear);
        ["dragenter", "dragover"].forEach(type => els.zone.addEventListener(type, event => {
            event.preventDefault();
            els.zone.classList.add("is-over");
        }));
        ["dragleave", "drop"].forEach(type => els.zone.addEventListener(type, () => els.zone.classList.remove("is-over")));
        els.zone.addEventListener("drop", event => {
            event.preventDefault();
            set(event.dataTransfer && event.dataTransfer.files[0]);
        });

        return { get: () => photo, clear };
    }

    return { attach };
})();
