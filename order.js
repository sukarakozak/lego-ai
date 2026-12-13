/*
 * DreamBrixy shared demo order system.
 * Both studios hand a design to startOrder(); order.html and orders.html read it from here.
 * Everything is stored in this browser only (localStorage). No real orders or payments.
 *
 * Item shape a studio passes to startOrder():
 * {
 *   studio: "bricks" | "print",
 *   title: "Space Explorer Base",
 *   image: "images/space2.jpeg",
 *   description: "...",
 *   details: [{ label: "Theme", value: "Space Exploration" }, ...],
 *   price: 99.99,             // estimated total for one piece in USD, a number
 *   pricing: { category, supplierId, designFee, production, shipping, leadDays },  // from market.js
 *   model: { kind: "bricks" | "print", ... }   // what the maker needs to see and produce
 * }
 * With pricing, the order becomes a production request to that maker (see market.js).
 */
const Modura = (() => {
    const DRAFT_KEY = "moduraOrder";
    const LIST_KEY = "moduraOrders";

    const STUDIOS = {
        bricks: { name: "Bricks studio", page: "bricks.html", code: "B" },
        print: { name: "Print studio", page: "print.html", code: "P" }
    };

    const SHIPPING = {
        standard: { name: "Standard", time: "5–7 business days", price: 6.99, freeFrom: 100, marketTime: "3–5 business days after production" },
        express: { name: "Express", time: "2–3 business days", price: 14.99, marketTime: "1–2 business days after production" }
    };
    const expressExtra = () => (typeof ModuraMarket === "object" ? ModuraMarket.PLATFORM.expressExtra : 9);

    const PAYMENT = {
        card: "Demo card payment",
        delivery: "Pay on delivery"
    };
    const round2 = n => Math.round(n * 100) / 100;

    // Demo status timeline per studio: each step starts this many minutes after the order is placed.
    const STATUS_STEPS = [
        { name: "Received", after: 0 },
        { name: "In production", after: 2 },
        { name: "Shipped", after: 5 },
        { name: "Delivered", after: 10 }
    ];
    const PRINT_STEPS = [
        { name: "Received", after: 0 },
        { name: "Preparing file", after: 1 },
        { name: "Printing", after: 3 },
        { name: "Finishing", after: 6 },
        { name: "Shipped", after: 10 }
    ];
    const stepsFor = order => (order && order.item && order.item.studio === "print") ? PRINT_STEPS : STATUS_STEPS;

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

    function money(n) {
        return "$" + n.toFixed(2);
    }

    // Studios hand the design over here; the customer picks a maker or the design files on compare.html
    function startOrder(item, page = "order.html") {
        if (!write(DRAFT_KEY, item)) {
            // storage full: keep the order without the large picture
            write(DRAFT_KEY, { ...item, image: item.studio === "print" ? "assets/studio-print.svg" : "assets/studio-bricks.svg" });
        }
        window.location.href = page;
    }

    function saveDraft(item) {
        return write(DRAFT_KEY, item);
    }

    function getDraft() {
        let d = read(DRAFT_KEY, null);
        if (!d) return null;

        // Draft saved by the earlier version of the Bricks page
        if (!d.studio && d.title) {
            d = {
                studio: "bricks",
                title: d.title,
                image: d.image,
                description: d.description,
                details: [
                    { label: "Theme", value: d.theme },
                    { label: "Color palette", value: d.colors },
                    { label: "Variation", value: d.variation }
                ],
                price: parseFloat(String(d.price).replace(/[^0-9.]/g, ""))
            };
        }

        if (!STUDIOS[d.studio] || !(d.price > 0)) return null;
        return d;
    }

    function quote(item, quantity, shippingKey) {
        const qty = Math.max(1, Math.min(10, parseInt(quantity, 10) || 1));
        if (item.purchase === "digital" && item.digital) {
            // Design files only: no maker, no production, no shipping
            return { qty: 1, designFee: item.digital.price, production: 0, shipping: 0, subtotal: item.digital.price, total: item.digital.price, digital: true };
        }
        if (item.pricing) {
            // Marketplace estimate: one design fee, production per piece, one shipment
            const p = item.pricing;
            const production = round2(p.production * qty);
            const shipping = round2(p.shipping + (shippingKey === "express" ? expressExtra() : 0));
            return {
                qty, designFee: p.designFee, production, shipping,
                subtotal: round2(p.designFee + production), total: round2(p.designFee + production + shipping), marketplace: true
            };
        }
        const subtotal = item.price * qty;
        const method = SHIPPING[shippingKey] || SHIPPING.standard;
        const shipping = method.freeFrom && subtotal >= method.freeFrom ? 0 : method.price;
        return { qty, subtotal, shipping, total: subtotal + shipping };
    }

    function newOrderId(studio) {
        const n = Math.floor(10000 + Math.random() * 90000);
        return "MOD-" + STUDIOS[studio].code + "-" + n;
    }

    function placeOrder(item, form) {
        const totals = quote(item, form.quantity, form.shipping);
        const order = {
            id: newOrderId(item.studio),
            placedAt: Date.now(),
            item,
            customer: { name: form.name, email: form.email, address: form.address },
            notes: form.notes,
            shipping: SHIPPING[form.shipping] ? form.shipping : "standard",
            payment: PAYMENT[form.payment] ? form.payment : "card",
            totals
        };
        if (totals.digital) {
            // Digital design pack: paid to DreamBrixy (demo), files unlock in My Designs right away
            Object.assign(order, {
                type: "digital", category: item.pricing ? item.pricing.category : (item.studio === "print" ? "printing" : "modular"),
                supplierId: null, mine: true, seed: false, status: "Delivered",
                history: [{ status: "Delivered", at: order.placedAt, by: "customer", note: "Digital design pack unlocked in My Designs" }],
                quote: null, paidAt: order.placedAt, shipping: "none",
                totals: { qty: 1, designFee: totals.total, production: 0, shipping: 0, total: totals.total }
            });
        } else if (totals.marketplace) {
            // A production request to the maker; the maker answers in the partner panel
            Object.assign(order, {
                category: item.pricing.category, supplierId: item.pricing.supplierId,
                mine: true, seed: false, status: "Pending Request",
                history: [{ status: "Pending Request", at: order.placedAt, by: "customer" }],
                quote: null, paidAt: null,
                commissionRate: typeof ModuraMarket === "object" ? ModuraMarket.rateFor(item.pricing.supplierId) : 0.10,
                totals: { qty: totals.qty, designFee: totals.designFee, production: totals.production, shipping: totals.shipping, total: totals.total }
            });
        }

        const list = read(LIST_KEY, []);
        list.unshift(order);
        write(LIST_KEY, list);

        try {
            localStorage.removeItem(DRAFT_KEY);
        } catch (e) { /* ignore */ }

        return order;
    }

    function listOrders() {
        const list = read(LIST_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    function clearOrders() {
        write(LIST_KEY, []);
    }

    function statusIndex(order, now = Date.now()) {
        const minutes = (now - order.placedAt) / 60000;
        let index = 0;
        stepsFor(order).forEach((step, i) => {
            if (minutes >= step.after) index = i;
        });
        return index;
    }

    function escape(value) {
        return String(value ?? "").replace(/[&<>"']/g, c => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        }[c]));
    }

    return {
        STUDIOS, SHIPPING, PAYMENT, STATUS_STEPS, PRINT_STEPS, stepsFor,
        money, startOrder, saveDraft, getDraft, quote, placeOrder, listOrders, clearOrders, statusIndex, escape
    };
})();
