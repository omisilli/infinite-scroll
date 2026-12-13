"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { initInfiniteScroll, type InfiniteScrollMode, type InfiniteScrollRequest } from "@plusguard/infinite-scroll";
import "@plusguard/infinite-scroll/index.css";
import { initScrollbar } from "@plusguard/scrollbar";
import "@plusguard/scrollbar/index.css";

/*
 * Mount once, high in the tree. Here React draws the cards: the package
 * asks for the next page (pg-infinite-scroll:request), React says it will
 * bring it — preventDefault() — gets it (from an API: here, a list in the
 * file and a pause), draws it, and calls done(). Each card says which page
 * it is on (data-pg-infinite-scroll-page): the address follows the page
 * being read. On a Next.js page, the server draws ?page=N in full first —
 * the same page a search engine, a shared link and a reload see.
 */
export function InfiniteScrollInit() {
    useEffect(() => initInfiniteScroll(), []);
    return null;
}

/* With Lenis: told the new height after each page; a press on our bar
   stops a glide — dragging sets the scroll itself; stopped while ASOS's
   page is open large. */
function LenisResize() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const resize = () => lenis.resize();
        const stop = () => lenis.scrollTo(lenis.scroll, { immediate: true });
        const shot = (e: Event) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start());
        const shop = document.getElementById("shop");
        const strip = document.querySelector("[data-pg-scrollbar]");
        shop?.addEventListener("pg-infinite-scroll:load", resize);
        strip?.addEventListener("pointerdown", stop);
        addEventListener("pg-example:shot", shot);
        return () => {
            removeEventListener("pg-example:shot", shot);
            shop?.removeEventListener("pg-infinite-scroll:load", resize);
            strip?.removeEventListener("pointerdown", stop);
        };
    }, [lenis]);
    return null;
}

/* "Show the ones before" seen on ASOS: small, the words under it; pressed,
   the large one in a <dialog> — the page behind doesn't scroll, Lenis is
   told (pg-example:shot). */
function SeenOnAsos() {
    const view = useRef<HTMLDialogElement>(null);
    const shot = useRef<HTMLButtonElement>(null);
    const alt = "ASOS, dresses, page 3: a Load previous button above the products";
    return (
        <>
            <figure className="elsewhere">
                <button
                    ref={shot}
                    type="button"
                    className="pg-imageGroup shot"
                    aria-label="See ASOS's page larger"
                    onClick={() => {
                        view.current?.showModal();
                        dispatchEvent(new CustomEvent("pg-example:shot", { detail: true }));
                    }}
                >
                    <img src="media/asos-load-previous.jpg" alt={alt} width={1400} height={813} loading="lazy" />
                </button>
                <figcaption>
                    <strong>&quot;Show the ones before&quot; — seen on ASOS.</strong> A list opened past its first
                    page — a shared link, a reload, back from a product — has a button for the pages before it.
                    ASOS&apos;s dresses, opened at page 3:{" "}
                    <a href="https://www.asos.com/women/dresses/cat/?cid=8799&page=3" target="_blank" rel="noopener">
                        asos.com/women/dresses/cat/?cid=8799&amp;page=3
                    </a>{" "}
                    — &quot;Load previous&quot; above the products, &quot;Load more&quot; below, both real links to
                    page 2 and page 4; the page&apos;s canonical is page 3 itself.
                </figcaption>
            </figure>
            <dialog
                ref={view}
                className="shot-view"
                aria-label="ASOS, dresses, page 3"
                onClick={() => view.current?.close()}
                onClose={() => {
                    dispatchEvent(new CustomEvent("pg-example:shot", { detail: false }));
                    shot.current?.focus();
                }}
            >
                <span className="pg-imageGroup">
                    <img src="media/asos-load-previous.jpg" alt={alt} width={1400} height={813} />
                </span>
                <button type="button" className="close" aria-label="Close">
                    ×
                </button>
            </dialog>
        </>
    );
}

/* @plusguard/scrollbar: its strip is in the JSX; one call reads it. */
function ScrollbarInit() {
    useEffect(() => initScrollbar(), []);
    return null;
}

const PER_PAGE = 8;

type Card = { key: string; name: string; colour: string; price: string; was?: string };

const PRODUCTS: { id: string; name: string; price: string; was?: string; colours: [string, string][] }[] = [
    { id: "trend", name: "The Original Trendsetter Velour Set", price: "$20.00", was: "$39.99", colours: [["red", "Red"], ["black", "Black"], ["bubblegum", "Bubblegum Pink"], ["chartreuse", "Chartreuse"], ["blue", "Blue"], ["mauve", "Mauve"], ["burgundy", "Burgundy"], ["yellow", "Yellow"], ["charcoal", "Charcoal"], ["olive", "Olive"], ["chocolate", "Chocolate"], ["heather", "Heather Grey"], ["hunter", "Hunter"], ["white", "White"]] },
    { id: "lily", name: "Lily Fleece Lounge Pant", price: "$10.00", was: "$19.99", colours: [["black", "Black"], ["pink", "Pink"], ["hunter", "Hunter"], ["chocolate", "Chocolate"]] },
    { id: "onthego", name: "On The Go Fleece Pant Set", price: "$49.99", colours: [["aqua", "Aqua"], ["charcoal", "Charcoal"], ["burgundy", "Burgundy"], ["blue", "Blue"]] },
    { id: "skull", name: "Ed Hardy Flying Skull Pant Set", price: "$99.99", colours: [["pink", "Pink"], ["royal", "Royal"]] },
    { id: "jamie", name: "Jamie Fleece Lounge Pant", price: "$10.00", was: "$19.99", colours: [["wine", "Wine"], ["heather", "Heather Grey"], ["black", "Black"], ["chocolate", "Chocolate"]] },
    { id: "dreams", name: "Ed Hardy Dreams Pant Set", price: "$99.99", colours: [["white", "White"], ["black", "Black"]] },
];

/* One card a colour, the products taken in turn — as a shop's "New in". */
const CARDS: Card[] = [];
for (let i = 0; i < 14; i++) {
    for (const p of PRODUCTS) {
        const c = p.colours[i];
        if (c) CARDS.push({ key: `${p.id}-${c[0]}`, name: p.name, colour: c[1], price: p.price, was: p.was });
    }
}
const PAGES = Math.ceil(CARDS.length / PER_PAGE);

/* The address of a page: the first without ?page. */
const pageHref = (n: number): string => (n === 1 ? location.pathname : `?page=${n}`);
const pageOf = (href: string): number => Number(new URL(href, location.href).searchParams.get("page")) || 1;
const titleOf = (n: number): string => (n === 1 ? "New in — infinite-scroll example" : `Page ${n} of New in — infinite-scroll example`);

const MODE_KEY = "pg-infinite-scroll-example-mode";
const LENIS_KEY = "pg-infinite-scroll-example-lenis";
const BAR_KEY = "pg-infinite-scroll-example-bar";

function stored(key: string, fallback: string): string {
    try {
        return localStorage.getItem(key) || fallback;
    } catch {
        return fallback;
    }
}

function keep(key: string, value: string): void {
    try {
        localStorage.setItem(key, value);
    } catch {}
    location.reload();
}

function ProductCard({ card, page, starts }: { card: Card; page: number; starts: boolean }) {
    return (
        <li className="card" data-pg-infinite-scroll-page={pageHref(page)} data-starts={starts ? `Page ${page}` : undefined}>
            <a href={`?product=${card.key}`}>
                <span className="pg-imageGroup photo">
                    <img src={`media/${card.key}-1.jpg`} alt="" width={600} height={900} loading="lazy" />
                    <img className="back" src={`media/${card.key}-2.jpg`} alt="" width={600} height={900} loading="lazy" />
                </span>
                <span className="name">{card.name}</span>
                <span className="colour">{card.colour}</span>
                <span className="price">
                    {card.price}
                    {card.was && (
                        <>
                            {" "}
                            <s>{card.was}</s>
                        </>
                    )}
                </span>
            </a>
        </li>
    );
}

function Shop({ mode, opened }: { mode: InfiniteScrollMode; opened: number }) {
    const shop = useRef<HTMLDivElement>(null);
    const [[from, to], setRange] = useState<[number, number]>([opened, opened]);

    // The package asks; React brings the page — after "the API" — and says so.
    useEffect(() => {
        const el = shop.current;
        if (!el) return;
        const onRequest = (e: Event) => {
            const { url, direction, done } = (e as CustomEvent<InfiniteScrollRequest>).detail;
            e.preventDefault();
            const n = pageOf(url);
            setTimeout(() => {
                flushSync(() => setRange(([a, b]) => (direction === "next" ? [a, Math.max(b, n)] : [Math.min(a, n), b])));
                done();
            }, 300);
        };
        el.addEventListener("pg-infinite-scroll:request", onRequest);
        return () => el.removeEventListener("pg-infinite-scroll:request", onRequest);
    }, []);

    const pages: number[] = [];
    for (let n = from; n <= to; n++) pages.push(n);

    return (
        <div id="shop" ref={shop} data-pg-infinite-scroll={mode}>
            {from > 1 && (
                <a className="more" href={pageHref(from - 1)} data-pg-infinite-scroll-prev>
                    Show the ones before
                </a>
            )}
            <ul className="grid" data-pg-infinite-scroll-list>
                {pages.flatMap((n) =>
                    CARDS.slice((n - 1) * PER_PAGE, n * PER_PAGE).map((card, i) => <ProductCard key={card.key} card={card} page={n} starts={i === 0} />),
                )}
            </ul>
            <nav className="pages" aria-label="Pages" data-pg-infinite-scroll-pages>
                {opened > 1 ? (
                    <a href={pageHref(opened - 1)} aria-label="Previous page">
                        ‹
                    </a>
                ) : (
                    <span aria-hidden="true">‹</span>
                )}
                {Array.from({ length: PAGES }, (_, i) => (
                    <a key={i} href={pageHref(i + 1)} aria-current={i + 1 === opened ? "page" : undefined}>
                        {i + 1}
                    </a>
                ))}
                {opened < PAGES ? (
                    <a href={pageHref(opened + 1)} aria-label="Next page">
                        ›
                    </a>
                ) : (
                    <span aria-hidden="true">›</span>
                )}
            </nav>
            {/* The count: how far down the list the last page reaches — here
                React knows it; from a server, each page draws its own. */}
            <p className="count" data-pg-infinite-scroll-count aria-live="polite">
                You&apos;ve seen {Math.min(to * PER_PAGE, CARDS.length)} of {CARDS.length}
                <progress value={Math.min(to * PER_PAGE, CARDS.length)} max={CARDS.length} aria-hidden="true" />
            </p>
            {to < PAGES && (
                <a className="more" href={pageHref(to + 1)} data-pg-infinite-scroll-next>
                    Show more
                </a>
            )}
            <p className="end" data-pg-infinite-scroll-end>
                That&apos;s all {CARDS.length}.
            </p>
        </div>
    );
}

/* What a search engine sees: the address and the title, as they go. */
function Seen() {
    const [address, setAddress] = useState("");
    const [title, setTitle] = useState("");
    useEffect(() => {
        const show = () => {
            const n = pageOf(location.href);
            document.title = titleOf(n);
            setAddress(location.pathname + location.search);
            setTitle(document.title);
        };
        show();
        const shop = document.getElementById("shop");
        shop?.addEventListener("pg-infinite-scroll:page", show);
        return () => shop?.removeEventListener("pg-infinite-scroll:page", show);
    }, []);
    return (
        <div className="seen" aria-live="polite">
            <dl>
                <dt>Address</dt>
                <dd>{address}</dd>
                <dt>Title</dt>
                <dd>{title}</dd>
            </dl>
            <div className="files">
                <span>Each page by its own link —</span>
                {Array.from({ length: PAGES }, (_, i) => (
                    <a key={i} href={pageHref(i + 1)}>
                        {i === 0 ? "page 1" : `?page=${i + 1}`}
                    </a>
                ))}
            </div>
            <label>
                <input type="checkbox" onChange={(e) => document.getElementById("shop")?.toggleAttribute("data-show-pages", e.target.checked)} /> Show
                the numbered pages — put away for people, still in the HTML
            </label>
        </div>
    );
}

/* The product's own page — what a search engine ranks. */
function Product({ id }: { id: string }) {
    const card = CARDS.find((c) => c.key === id) ?? CARDS[0];
    useEffect(() => {
        document.title = `${card.name} — ${card.colour} — infinite-scroll example`;
    }, [card]);
    return (
        <>
            <header data-pg-scrollbar-gutter="">
                <p>
                    <a
                        href={location.pathname}
                        onClick={(e) => {
                            if (document.referrer && new URL(document.referrer).origin === location.origin) {
                                e.preventDefault();
                                history.back();
                            }
                        }}
                    >
                        ← Back to the list
                    </a>
                </p>
            </header>
            <section className="product" data-pg-scrollbar-gutter="">
                <div className="grid">
                    {[1, 2].map((i) => (
                        <span key={i} className="pg-imageGroup" style={{ display: "block", aspectRatio: "2 / 3", borderRadius: ".5rem", overflow: "hidden" }}>
                            <img src={`media/${card.key}-${i}.jpg`} alt="" width={600} height={900} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        </span>
                    ))}
                </div>
                <h1 style={{ marginTop: "1.5rem" }}>{card.name}</h1>
                <p>{card.colour}</p>
                <p className="price" style={{ fontWeight: 600 }}>
                    {card.price} {card.was && <s>{card.was}</s>}
                </p>
                <p style={{ marginTop: "1rem", color: "var(--muted)", maxWidth: "40rem" }}>
                    The product&apos;s own page, at its own address — this is what a search engine ranks, not the list. Go
                    back: the list opens at the card you came from, its address the page that card is on.
                </p>
            </section>
        </>
    );
}

export default function Example() {
    // The page reads its address and the switches once it is drawn.
    const [ready, setReady] = useState<{ mode: InfiniteScrollMode; lenis: boolean; bar: boolean; page: number; product: string | null } | null>(null);
    useEffect(() => {
        const query = new URLSearchParams(location.search);
        const mode = stored(MODE_KEY, "button") as InfiniteScrollMode;
        setReady({
            mode: mode === "auto" || mode === "pages" ? mode : "button",
            lenis: stored(LENIS_KEY, "") === "on",
            bar: stored(BAR_KEY, "") === "on",
            page: Math.min(Math.max(Number(query.get("page")) || 1, 1), PAGES),
            product: query.get("product"),
        });
    }, []);
    if (!ready) return null;
    const strip = ready.bar && (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip>
                <div data-pg-scrollbar-thumb />
            </div>
        </div>
    );
    if (ready.product)
        return (
            <>
                {strip}
                <Product id={ready.product} />
                {ready.bar && <ScrollbarInit />}
            </>
        );

    return (
        <>
            {strip}
            {ready.lenis && (
                <ReactLenis root options={{ autoRaf: true }}>
                    <LenisResize />
                </ReactLenis>
            )}
            <div>
                <header data-pg-scrollbar-gutter="">
                    <h1>infinite-scroll</h1>
                    <p>
                        The next page of a shop&apos;s list, brought into the page: on a button, as the scroll comes near,
                        or the numbered pages as they are. The pages don&apos;t change — each has its own address, drawn in
                        full by the server, and the links between them are in the HTML. Choose below, scroll, then open
                        page 3 by its link.
                    </p>
                    <div className="row" role="group" aria-label="The next page">
                        <span>Next page</span>
                        {(
                            [
                                ["button", "On a button"],
                                ["auto", "By itself"],
                                ["pages", "Numbered pages"],
                            ] as const
                        ).map(([value, label]) => (
                            <button key={value} type="button" aria-pressed={ready.mode === value} onClick={() => keep(MODE_KEY, value)}>
                                {label}
                            </button>
                        ))}
                    </div>
                    <div className="row" role="group" aria-label="Scroll">
                        <span>Scroll</span>
                        <button type="button" aria-pressed={!ready.lenis} onClick={() => keep(LENIS_KEY, "")}>
                            The browser&apos;s own
                        </button>
                        <button type="button" aria-pressed={ready.lenis} onClick={() => keep(LENIS_KEY, "on")}>
                            With Lenis
                        </button>
                    </div>
                    <div className="row" role="group" aria-label="Scrollbar">
                        <span>Bar</span>
                        <button type="button" aria-pressed={!ready.bar} onClick={() => keep(BAR_KEY, "")}>
                            The browser&apos;s own
                        </button>
                        <button type="button" aria-pressed={ready.bar} onClick={() => keep(BAR_KEY, "on")}>
                            @plusguard/scrollbar
                        </button>
                    </div>
                </header>

                <section data-pg-scrollbar-gutter="">
                    <Seen />
                </section>

                <section data-pg-scrollbar-gutter="">
                    <h2>New in</h2>
                    <p>
                        {CARDS.length} products, {PER_PAGE} a page, each at <code>?page=N</code>. React brings the next
                        page; the package asks for it and keeps the address.
                    </p>
                    <SeenOnAsos />
                    <Shop mode={ready.mode} opened={ready.page} />
                </section>

                <footer data-pg-scrollbar-gutter="">
                    <nav aria-label="Help">
                        <a href="#">Contact</a>
                        <a href="#">Shipping</a>
                        <a href="#">Returns</a>
                        <a href="#">Size guide</a>
                    </nav>
                    <p>The footer. On a button it&apos;s always reachable; by itself, the next page comes first.</p>
                </footer>
            </div>
            {/* Last: its effect runs after the shop's listener is on. */}
            <InfiniteScrollInit />
            {ready.bar && <ScrollbarInit />}
        </>
    );
}
