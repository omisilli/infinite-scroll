// Writes the example's pages: index.html (page 1), page-2.html … and
// product.html — what a shop's server would draw at ?page=2, ?page=3. A
// folder of files has no server, so here each page is a file of its own.
//
//   node pages.mjs
//
// Edit this, not the pages.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const PER_PAGE = 8;
const VERSION = "1.1.0";
const CDN = `https://cdn.jsdelivr.net/npm/@plusguard/infinite-scroll@${VERSION}`;
const BAR = "https://cdn.jsdelivr.net/npm/@plusguard/scrollbar@1.1.4";

const PRODUCTS = [
    { id: "trend", name: "The Original Trendsetter Velour Set", price: "$20.00", was: "$39.99", colours: [["red", "Red"], ["black", "Black"], ["bubblegum", "Bubblegum Pink"], ["chartreuse", "Chartreuse"], ["blue", "Blue"], ["mauve", "Mauve"], ["burgundy", "Burgundy"], ["yellow", "Yellow"], ["charcoal", "Charcoal"], ["olive", "Olive"], ["chocolate", "Chocolate"], ["heather", "Heather Grey"], ["hunter", "Hunter"], ["white", "White"]] },
    { id: "lily", name: "Lily Fleece Lounge Pant", price: "$10.00", was: "$19.99", colours: [["black", "Black"], ["pink", "Pink"], ["hunter", "Hunter"], ["chocolate", "Chocolate"]] },
    { id: "onthego", name: "On The Go Fleece Pant Set", price: "$49.99", colours: [["aqua", "Aqua"], ["charcoal", "Charcoal"], ["burgundy", "Burgundy"], ["blue", "Blue"]] },
    { id: "skull", name: "Ed Hardy Flying Skull Pant Set", price: "$99.99", colours: [["pink", "Pink"], ["royal", "Royal"]] },
    { id: "jamie", name: "Jamie Fleece Lounge Pant", price: "$10.00", was: "$19.99", colours: [["wine", "Wine"], ["heather", "Heather Grey"], ["black", "Black"], ["chocolate", "Chocolate"]] },
    { id: "dreams", name: "Ed Hardy Dreams Pant Set", price: "$99.99", colours: [["white", "White"], ["black", "Black"]] },
];

// One card a colour, the products taken in turn — as a shop's "New in".
const CARDS = [];
for (let i = 0; CARDS.length < PRODUCTS.reduce((n, p) => n + p.colours.length, 0); i++) {
    for (const p of PRODUCTS) {
        const c = p.colours[i];
        if (c) CARDS.push({ ...p, key: `${p.id}-${c[0]}`, colour: c[1] });
    }
}
const PAGES = Math.ceil(CARDS.length / PER_PAGE);
const file = (n) => (n === 1 ? "index.html" : `page-${n}.html`);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const card = (c) => `
                    <li class="card">
                        <a href="product.html?id=${c.key}">
                            <span class="pg-imageGroup photo">
                                <img src="media/${c.key}-1.jpg" alt="" width="600" height="900" loading="lazy" />
                                <img class="back" src="media/${c.key}-2.jpg" alt="" width="600" height="900" loading="lazy" />
                            </span>
                            <span class="name">${esc(c.name)}</span>
                            <span class="colour">${c.colour}</span>
                            <span class="price">${c.price}${c.was ? ` <s>${c.was}</s>` : ""}</span>
                        </a>
                    </li>`;

const nav = (n) => {
    const items = [];
    items.push(n > 1 ? `<a href="${file(n - 1)}" aria-label="Previous page">‹</a>` : `<span aria-hidden="true">‹</span>`);
    for (let i = 1; i <= PAGES; i++) items.push(`<a href="${file(i)}"${i === n ? ' aria-current="page"' : ""}>${i}</a>`);
    items.push(n < PAGES ? `<a href="${file(n + 1)}" aria-label="Next page">›</a>` : `<span aria-hidden="true">›</span>`);
    return items.join("\n                    ");
};

const HEAD = (title, canonical) => `<!doctype html>
<!-- Written by pages.mjs — edit that, then: node pages.mjs. Open by
     double-clicking — or better, from a local server: a page asks for the
     next as a file, and file:// lets no page ask. The package loads from its
     own address on jsDelivr, pinned to a release — @plusguard/scrollbar and
     Lenis too, as the switches say. The photos and the
     products are Fashion Nova's, used with their permission; the prices are
     theirs of December 2026. media/asos-load-previous.jpg is a screenshot
     of ASOS's dresses at page 3, December 2026: their "Load previous". -->
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <link rel="canonical" href="${canonical}" />
        <link rel="stylesheet" href="${CDN}/index.css" />
        <link rel="stylesheet" href="${BAR}/index.css" />
        <script>
            // Light or dark before the first paint: the switch's choice — one for
            // every example — or the system's.
            (() => {
                let choice = "system";
                try {
                    choice = localStorage.getItem("pg-example-scheme") || "system";
                } catch {}
                const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
                document.documentElement.dataset.scheme = dark ? "dark" : "light";
            })();
        </script>
        <style>
            :root {
                --bg: #f6f6f4;
                --surface: #ffffff;
                --fg: #18181b;
                --muted: #6b6b72;
                --line: #e4e4e0;
                --sale: #d4002a;
                color-scheme: light;
            }
            /* Dark: as the switch says — or the system, its default. */
            :root[data-scheme="dark"] {
                --bg: #111113;
                --surface: #1b1b1f;
                --fg: #ededef;
                --muted: #9a9aa3;
                --line: #2c2c31;
                --sale: #ff5c7a;
                color-scheme: dark;
            }
            * {
                box-sizing: border-box;
                margin: 0;
            }
            body {
                font:
                    16px/1.6 system-ui,
                    -apple-system,
                    "Segoe UI",
                    Roboto,
                    sans-serif;
                color: var(--fg);
                background: var(--bg);
            }
            a {
                color: inherit;
            }
            code {
                font:
                    0.85em/1.4 ui-monospace,
                    SFMono-Regular,
                    Menlo,
                    monospace;
                padding: 0.15em 0.4em;
                border-radius: 0.35em;
                background: color-mix(in srgb, var(--fg) 8%, transparent);
            }
            header,
            section,
            footer {
                max-width: 80rem;
                margin: 0 auto;
                padding: 3rem 1.25rem 0;
            }
            h1 {
                font-size: 1.6rem;
                margin-bottom: 0.5rem;
            }
            h2 {
                font-size: 1.2rem;
                margin-bottom: 0.35rem;
            }
            header > p,
            section > p {
                color: var(--muted);
                margin-bottom: 1rem;
                max-width: 46rem;
            }
            .row {
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
                align-items: center;
                margin-bottom: 0.75rem;
            }
            .row > span {
                font-size: 0.8125rem;
                color: var(--muted);
                min-width: 4.5rem;
            }
            .row button {
                font: inherit;
                font-size: 0.85rem;
                padding: 0.35rem 0.8rem;
                border: 1px solid var(--line);
                border-radius: 0.6rem;
                color: var(--fg);
                background: var(--surface);
                cursor: pointer;
            }
            .row [aria-pressed="true"] {
                background: var(--fg);
                color: var(--bg);
                border-color: var(--fg);
            }
            .scheme {
                display: inline-flex;
                width: fit-content;
                gap: 0.25rem;
                margin-top: 0.5rem;
                padding: 0.25rem;
                border: 1px solid var(--line);
                border-radius: 999px;
            }
            .scheme button {
                padding: 0.35rem 0.8rem;
                margin: 0;
                border: 0;
                border-radius: 999px;
                font: inherit;
                font-size: 0.8125rem;
                line-height: 1.2;
                color: var(--muted);
                background: none;
                cursor: pointer;
            }
            .scheme button[aria-pressed="true"] {
                color: var(--bg);
                background: var(--fg);
            }

            /* What a search engine sees: the address, the title, the pages. */
            .seen {
                display: grid;
                gap: 0.5rem;
                padding: 1rem 1.25rem;
                border: 1px solid var(--line);
                border-radius: 0.9rem;
                background: var(--surface);
                font-size: 0.875rem;
            }
            .seen dl {
                display: grid;
                grid-template-columns: max-content 1fr;
                gap: 0.25rem 1rem;
            }
            .seen dt {
                color: var(--muted);
            }
            .seen dd {
                margin: 0;
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                overflow-wrap: anywhere;
            }
            .seen .files {
                display: flex;
                flex-wrap: wrap;
                gap: 0.35rem 0.9rem;
            }
            .seen label {
                display: inline-flex;
                align-items: center;
                gap: 0.4rem;
                color: var(--muted);
                cursor: pointer;
            }

            /* The shop. */
            .grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 1.5rem 0.75rem;
                padding: 0;
                list-style: none;
            }
            @media (min-width: 48rem) {
                .grid {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 2rem 1rem;
                }
            }
            @media (min-width: 64rem) {
                .grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                }
            }
            .card a {
                display: grid;
                gap: 0.15rem;
                text-decoration: none;
            }
            .card .photo {
                position: relative;
                display: block;
                aspect-ratio: 2 / 3;
                overflow: hidden;
                border-radius: 0.5rem;
                background: var(--line);
                margin-bottom: 0.5rem;
            }
            .card .photo img {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            .card .back {
                opacity: 0;
                transition: opacity 0.3s;
            }
            @media (hover: hover) {
                .card a:hover .back {
                    opacity: 1;
                }
            }
            .card .name {
                font-size: 0.875rem;
                line-height: 1.35;
            }
            .card .colour {
                font-size: 0.8125rem;
                color: var(--muted);
            }
            .card .price {
                font-size: 0.9375rem;
                font-weight: 600;
            }
            .card .price:has(s) {
                color: var(--sale);
            }
            .card s {
                margin-left: 0.25rem;
                font-weight: 400;
                color: var(--muted);
            }
            /* Where each page begins: shown, to see the pages are still pages. */
            .card[data-starts]::before {
                content: attr(data-starts);
                position: absolute;
                z-index: 1;
                margin: 0.5rem;
                padding: 0.1rem 0.5rem;
                border-radius: 999px;
                font-size: 0.75rem;
                color: #fff;
                background: rgb(0 0 0 / 0.7);
                pointer-events: none;
            }
            .card {
                position: relative;
            }
            .card[hidden] {
                display: none;
            }

            .more {
                display: block;
                width: fit-content;
                margin: 2rem auto 0;
                padding: 0.75rem 2rem;
                border: 1px solid var(--fg);
                border-radius: 999px;
                font-size: 0.9375rem;
                text-decoration: none;
            }
            .more[data-pg-infinite-scroll-prev] {
                margin: 0 auto 2rem;
            }
            @media (hover: hover) {
                .more:hover {
                    background: var(--fg);
                    color: var(--bg);
                }
            }
            .more[aria-busy="true"] {
                opacity: 0.5;
                pointer-events: none;
            }
            .more[aria-busy="true"]::after {
                content: " …";
            }
            /* By itself: the link waits at the end, as "Loading". */
            [data-pg-infinite-scroll="auto"] .more[data-pg-infinite-scroll-next] {
                border-color: transparent;
                color: var(--muted);
            }
            .pages {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 0.25rem;
                margin-top: 2.5rem;
            }
            .pages > * {
                display: grid;
                place-items: center;
                min-width: 2.5rem;
                height: 2.5rem;
                border-radius: 999px;
                text-decoration: none;
            }
            .pages [aria-current="page"] {
                border: 1px solid var(--fg);
                font-weight: 600;
            }
            .pages span {
                color: var(--muted);
                opacity: 0.4;
            }
            /* "Show the numbered pages": put away for people, there in the HTML. */
            [data-show-pages] [data-pg-infinite-scroll-pages] {
                display: flex !important;
                outline: 2px dashed var(--muted);
                outline-offset: 0.5rem;
                border-radius: 0.5rem;
            }
            /* Seen elsewhere: ASOS's "Load previous" — small, the words under it;
               pressed, the large one. */
            .elsewhere {
                display: grid;
                gap: 0.75rem;
                max-width: 36rem;
                margin: 0 0 2.5rem;
                font-size: 0.875rem;
                color: var(--muted);
            }
            .elsewhere strong,
            .elsewhere a {
                color: var(--fg);
            }
            .elsewhere a {
                overflow-wrap: anywhere;
            }
            .shot {
                display: block;
                width: min(100%, 18rem);
                aspect-ratio: 1400 / 813;
                padding: 0;
                overflow: hidden;
                border: 1px solid var(--line);
                border-radius: 0.5rem;
                background: var(--surface);
                cursor: zoom-in;
            }
            .shot img,
            .shot-view img {
                display: block;
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            .shot img {
                transition: transform 0.4s;
            }
            @media (hover: hover) {
                .shot:hover img {
                    transform: scale(1.12);
                }
            }
            .shot-view {
                width: min(94vw, 87.5rem);
                max-width: none;
                max-height: 94dvh;
                padding: 0;
                border: 0;
                border-radius: 0.75rem;
                overflow: hidden;
                background: #000;
                cursor: zoom-out;
            }
            .shot-view::backdrop {
                background: rgb(0 0 0 / 0.8);
            }
            .shot-view .pg-imageGroup {
                display: block;
                aspect-ratio: 1400 / 813;
                max-height: 94dvh;
            }
            .shot-view .close {
                position: absolute;
                top: 0.5rem;
                right: 0.5rem;
                width: 2.5rem;
                height: 2.5rem;
                border: 0;
                border-radius: 999px;
                font-size: 1.5rem;
                line-height: 1;
                color: #fff;
                background: rgb(0 0 0 / 0.6);
                cursor: pointer;
            }
            /* Open: the page behind doesn't scroll — Lenis is stopped too. */
            html:has(.shot-view[open]) {
                overflow: clip;
            }
            /* "You've seen 24 of 30", and its bar — ASOS's "You've viewed". */
            .count {
                display: grid;
                justify-items: center;
                gap: 0.75rem;
                margin-top: 2.5rem;
                font-size: 0.875rem;
                color: var(--muted);
            }
            .count progress {
                width: min(100%, 14rem);
                height: 2px;
                border: 0;
                appearance: none;
                background: var(--line);
            }
            .count progress::-webkit-progress-bar {
                background: var(--line);
            }
            .count progress::-webkit-progress-value {
                background: var(--fg);
                transition: inline-size 0.4s;
            }
            .count progress::-moz-progress-bar {
                background: var(--fg);
            }
            .count + .more {
                margin-top: 1.25rem;
            }
            .end {
                margin-top: 2rem;
                text-align: center;
                color: var(--muted);
            }
            footer {
                margin-top: 5rem;
                padding-block: 2.5rem 4rem;
                border-top: 1px solid var(--line);
                color: var(--muted);
                font-size: 0.875rem;
            }
            footer nav {
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem 1.5rem;
                margin-bottom: 0.75rem;
                color: var(--fg);
            }
        </style>
    </head>
`;

// The switches: kept in this browser, read before the first paint — the
// bar's strip goes in at the top of the body, so the browser's own bar is
// never there to move the page sideways.
const SWITCHES = `
        <script>
            (() => {
                const read = (key) => {
                    try {
                        return localStorage.getItem(key) || "";
                    } catch {
                        return "";
                    }
                };
                if (read("pg-infinite-scroll-example-bar") === "on") {
                    document.body.insertAdjacentHTML(
                        "afterbegin",
                        '<div data-pg-scrollbar><div data-pg-scrollbar-grip><div data-pg-scrollbar-thumb></div></div></div>',
                    );
                }
            })();
        </script>`;

// @plusguard/scrollbar and Lenis, as the switches say.
const SCROLL = `
            const read = (key) => {
                try {
                    return localStorage.getItem(key) || "";
                } catch {
                    return "";
                }
            };
            const remember = (key, value) => {
                try {
                    localStorage.setItem(key, value);
                } catch {}
                location.reload();
            };
            const lenisOn = read("pg-infinite-scroll-example-lenis") === "on";
            const barOn = read("pg-infinite-scroll-example-bar") === "on";
            document.querySelectorAll("[data-lenis]").forEach((b) => {
                b.setAttribute("aria-pressed", String((b.dataset.lenis === "on") === lenisOn));
                b.addEventListener("click", () => remember("pg-infinite-scroll-example-lenis", b.dataset.lenis));
            });
            document.querySelectorAll("[data-bar]").forEach((b) => {
                b.setAttribute("aria-pressed", String((b.dataset.bar === "on") === barOn));
                b.addEventListener("click", () => remember("pg-infinite-scroll-example-bar", b.dataset.bar));
            });
            let lenis = null;
            if (lenisOn) {
                const { default: Lenis } = await import("https://cdn.jsdelivr.net/npm/lenis@1.3.26/dist/lenis.mjs");
                lenis = new Lenis({ autoRaf: true });
            }
            if (barOn) {
                const { initScrollbar } = await import("${BAR}/dist/index.js");
                initScrollbar();
                // Dragging sets the scroll itself: a Lenis glide stops on the press.
                document.querySelector("[data-pg-scrollbar]").addEventListener("pointerdown", () => lenis?.scrollTo(lenis.scroll, { immediate: true }));
            }`;

const SCHEME = `
        <script>
            // The colour-scheme switch: one choice for every example, kept in this
            // browser — an example open in another tab follows it.
            (() => {
                const key = "pg-example-scheme";
                const root = document.documentElement;
                const system = matchMedia("(prefers-color-scheme: dark)");
                const buttons = document.querySelectorAll("[data-scheme-choice]");
                let choice = "system";
                try {
                    choice = localStorage.getItem(key) || "system";
                } catch {}
                const apply = () => {
                    const dark = choice === "dark" || (choice === "system" && system.matches);
                    root.dataset.scheme = dark ? "dark" : "light";
                    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.schemeChoice === choice)));
                };
                buttons.forEach((b) =>
                    b.addEventListener("click", () => {
                        choice = b.dataset.schemeChoice;
                        try {
                            localStorage.setItem(key, choice);
                        } catch {}
                        apply();
                    }),
                );
                system.addEventListener("change", apply);
                addEventListener("storage", (e) => {
                    if (e.key !== key) return;
                    choice = e.newValue || "system";
                    apply();
                });
                apply();
            })();
        </script>`;

// The count, as a server draws it on each page: how far down the list
// this page reaches. The package swaps it for the next page's.
const count = (seen) =>
    `<p class="count" data-pg-infinite-scroll-count aria-live="polite">You've seen ${seen} of ${CARDS.length}<progress value="${seen}" max="${CARDS.length}" aria-hidden="true"></progress></p>`;

const page = (n) => {
    const cards = CARDS.slice((n - 1) * PER_PAGE, n * PER_PAGE);
    const title = n === 1 ? "New in — infinite-scroll example" : `Page ${n} of New in — infinite-scroll example`;
    return `${HEAD(title, file(n))}
    <body>${SWITCHES}
        <header data-pg-scrollbar-gutter>
            <h1>infinite-scroll</h1>
            <p>
                The next page of a shop's list, brought into the page: on a button, as the scroll comes near, or the
                numbered pages as they are. The pages don't change — each has its own address, drawn in full by the
                server, and the links between them are in the HTML. Choose below, scroll, then open page 3 by its link.
            </p>
            <div class="row" role="group" aria-label="The next page">
                <span>Next page</span>
                <button type="button" data-mode="button">On a button</button>
                <button type="button" data-mode="auto">By itself</button>
                <button type="button" data-mode="pages">Numbered pages</button>
            </div>
            <div class="row" role="group" aria-label="Scroll">
                <span>Scroll</span>
                <button type="button" data-lenis="">The browser's own</button>
                <button type="button" data-lenis="on">With Lenis</button>
            </div>
            <div class="row" role="group" aria-label="Scrollbar">
                <span>Bar</span>
                <button type="button" data-bar="">The browser's own</button>
                <button type="button" data-bar="on">@plusguard/scrollbar</button>
            </div>
            <div class="scheme" role="group" aria-label="Colour scheme">
                <button type="button" data-scheme-choice="system">System</button>
                <button type="button" data-scheme-choice="light">Light</button>
                <button type="button" data-scheme-choice="dark">Dark</button>
            </div>
        </header>

        <section data-pg-scrollbar-gutter>
            <div class="seen" aria-live="polite">
                <dl>
                    <dt>Address</dt>
                    <dd data-said="address"></dd>
                    <dt>Title</dt>
                    <dd data-said="title"></dd>
                </dl>
                <div class="files">
                    <span>Each page by its own link —</span>
                    ${Array.from({ length: PAGES }, (_, i) => `<a href="${file(i + 1)}">${file(i + 1)}</a>`).join("\n                    ")}
                </div>
                <label><input type="checkbox" data-show /> Show the numbered pages — put away for people, still in the HTML</label>
            </div>
        </section>

        <section data-pg-scrollbar-gutter>
            <h2>New in</h2>
            <p>${CARDS.length} products, ${PER_PAGE} a page. On a server: <code>?page=2</code>; here, a file a page.</p>
            <figure class="elsewhere">
                <button type="button" class="pg-imageGroup shot" data-shot aria-label="See ASOS's page larger">
                    <img src="media/asos-load-previous.jpg" alt="ASOS, dresses, page 3: a Load previous button above the products" width="1400" height="813" loading="lazy" />
                </button>
                <figcaption>
                    <strong>"Show the ones before" — seen on ASOS.</strong> A list opened past its first page — a
                    shared link, a reload, back from a product — has a button for the pages before it. ASOS's dresses,
                    opened at page 3:
                    <a href="https://www.asos.com/women/dresses/cat/?cid=8799&amp;page=3" target="_blank" rel="noopener">asos.com/women/dresses/cat/?cid=8799&amp;page=3</a>
                    — "Load previous" above the products, "Load more" below, both real links to page 2 and page 4;
                    the page's canonical is page 3 itself.
                </figcaption>
            </figure>
            <dialog class="shot-view" data-shot-view aria-label="ASOS, dresses, page 3">
                <span class="pg-imageGroup">
                    <img src="media/asos-load-previous.jpg" alt="ASOS, dresses, page 3: a Load previous button above the products" width="1400" height="813" />
                </span>
                <button type="button" class="close" aria-label="Close">×</button>
            </dialog>
            <div id="shop" data-pg-infinite-scroll="button">
                <script>
                    // The switch's choice, before the first paint.
                    (() => {
                        let mode = "button";
                        try {
                            mode = localStorage.getItem("pg-infinite-scroll-example-mode") || "button";
                        } catch {}
                        document.currentScript.parentElement.setAttribute("data-pg-infinite-scroll", mode);
                    })();
                </script>
                ${n > 1 ? `<a class="more" href="${file(n - 1)}" data-pg-infinite-scroll-prev>Show the ones before</a>` : ""}
                <ul class="grid" data-pg-infinite-scroll-list>${cards.map(card).join("")}
                </ul>
                <nav class="pages" aria-label="Pages" data-pg-infinite-scroll-pages>
                    ${nav(n)}
                </nav>
                ${count(Math.min(n * PER_PAGE, CARDS.length))}
                ${n < PAGES ? `<a class="more" href="${file(n + 1)}" data-pg-infinite-scroll-next>Show more</a>` : ""}
                <p class="end" data-pg-infinite-scroll-end>That's all ${CARDS.length}.</p>
            </div>
        </section>

        <footer data-pg-scrollbar-gutter>
            <nav aria-label="Help">
                <a href="#">Contact</a>
                <a href="#">Shipping</a>
                <a href="#">Returns</a>
                <a href="#">Size guide</a>
            </nav>
            <p>The footer. On a button it's always reachable; by itself, the next page comes first.</p>
        </footer>

        <script type="module">
            import { initInfiniteScroll } from "${CDN}/dist/index.js";

            const shop = document.getElementById("shop");
            const here = () => location.pathname.split("/").pop() || "index.html";
            const opened = here();

            // The switch: kept in this browser; the page opens again at the
            // address it shows, in the new way.
            const key = "pg-infinite-scroll-example-mode";
            document.querySelectorAll("[data-mode]").forEach((b) => {
                b.setAttribute("aria-pressed", String(b.dataset.mode === shop.getAttribute("data-pg-infinite-scroll")));
                b.addEventListener("click", () => {
                    try {
                        localStorage.setItem(key, b.dataset.mode);
                    } catch {}
                    location.reload();
                });
            });

            // What a search engine sees: the address and the title, as they go.
            const said = (name, text) => (document.querySelector(\`[data-said="\${name}"]\`).textContent = text);
            const show = () => {
                said("address", here());
                said("title", document.title);
            };
            shop.addEventListener("pg-infinite-scroll:page", show);
            show();
            document.querySelector("[data-show]").addEventListener("change", (e) => shop.toggleAttribute("data-show-pages", e.target.checked));

            // Where each page begins: a label on its first card.
            const files = [${Array.from({ length: PAGES }, (_, i) => `"${file(i + 1)}"`).join(", ")}];
            const mark = () => {
                let last = "";
                shop.querySelectorAll(".card").forEach((c) => {
                    const page = c.getAttribute("data-pg-infinite-scroll-page")?.split("/").pop() || opened;
                    if (page !== last) c.setAttribute("data-starts", \`Page \${files.indexOf(page) + 1}\`);
                    else c.removeAttribute("data-starts");
                    last = page;
                });
            };
            mark();
            shop.addEventListener("pg-infinite-scroll:load", mark);

${SCROLL}
            // Lenis: told the new height after each page.
            shop.addEventListener("pg-infinite-scroll:load", () => lenis?.resize());

            // ASOS's page, large: pressed, it opens; a press anywhere, or Esc, closes.
            const view = document.querySelector("[data-shot-view]");
            const shot = document.querySelector("[data-shot]");
            shot.addEventListener("click", () => {
                view.showModal();
                lenis?.stop();
            });
            view.addEventListener("click", () => view.close());
            view.addEventListener("close", () => {
                lenis?.start();
                shot.focus();
            });

            initInfiniteScroll();
        </script>${SCHEME}
    </body>
</html>
`;
};

const product = () => `${HEAD("A product — infinite-scroll example", "product.html")}
    <body>${SWITCHES}
        <header data-pg-scrollbar-gutter>
            <p><a href="index.html" data-back>← Back to the list</a></p>
        </header>
        <section class="product" data-pg-scrollbar-gutter>
            <div class="grid" data-photos></div>
            <h1 data-name style="margin-top: 1.5rem"></h1>
            <p data-colour></p>
            <p class="price" data-price style="font-weight: 600"></p>
            <p style="margin-top: 1rem; color: var(--muted); max-width: 40rem">
                The product's own page, at its own address — this is what a search engine ranks, not the list. Go
                back: the list opens at the card you came from, its address the page that card is on.
            </p>
            <div class="scheme" role="group" aria-label="Colour scheme">
                <button type="button" data-scheme-choice="system">System</button>
                <button type="button" data-scheme-choice="light">Light</button>
                <button type="button" data-scheme-choice="dark">Dark</button>
            </div>
        </section>
        <script>
            const CARDS = ${JSON.stringify(CARDS.map((c) => ({ key: c.key, name: c.name, colour: c.colour, price: c.price, was: c.was ?? "" })))};
            const c = CARDS.find((x) => x.key === new URLSearchParams(location.search).get("id")) || CARDS[0];
            document.title = \`\${c.name} — \${c.colour} — infinite-scroll example\`;
            document.querySelector("[data-name]").textContent = c.name;
            document.querySelector("[data-colour]").textContent = c.colour;
            document.querySelector("[data-price]").innerHTML = c.price + (c.was ? \` <s>\${c.was}</s>\` : "");
            document.querySelector("[data-photos]").innerHTML = [1, 2]
                .map((i) => \`<span class="pg-imageGroup" style="display:block;aspect-ratio:2/3;border-radius:.5rem;overflow:hidden"><img src="media/\${c.key}-\${i}.jpg" alt="" width="600" height="900" style="width:100%;height:100%;object-fit:cover" /></span>\`)
                .join("");
            // Back as the browser's back, when the list is where we came from.
            const back = document.querySelector("[data-back]");
            if (document.referrer && new URL(document.referrer).origin === location.origin) {
                back.addEventListener("click", (e) => {
                    e.preventDefault();
                    history.back();
                });
            }
        </script>
        <script type="module">${SCROLL}
        </script>${SCHEME}
    </body>
</html>
`;

for (let n = 1; n <= PAGES; n++) writeFileSync(join(here, file(n)), page(n));
writeFileSync(join(here, "product.html"), product());
console.log(`${PAGES} pages of ${PER_PAGE}, ${CARDS.length} cards, and product.html`);
