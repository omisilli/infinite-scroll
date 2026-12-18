/*
 * infinite-scroll — the next page of a list, brought into the page, on a
 * button or as the scroll comes near. The pages themselves stay what they
 * are: each one its own address the server draws in full, the links
 * between them in the HTML — so a search engine, a shared link, a reload
 * and a page without the script all see the same pages.
 *
 *   <div data-pg-infinite-scroll="button">
 *       <a href="?page=2" data-pg-infinite-scroll-prev>Show the ones before</a>
 *       <ul data-pg-infinite-scroll-list>
 *           <li>…</li>
 *           <li>…</li>
 *       </ul>
 *       <nav data-pg-infinite-scroll-pages>
 *           <a href="?page=1">1</a> <a href="?page=2">2</a> <a href="?page=3" aria-current="page">3</a> …
 *       </nav>
 *       <p data-pg-infinite-scroll-count>You've seen 24 of 30</p>
 *       <a href="?page=4" data-pg-infinite-scroll-next>Show more</a>
 *       <p data-pg-infinite-scroll-end>That's all of them.</p>
 *   </div>
 *
 *   data-pg-infinite-scroll         the whole of it; how the next page comes:
 *                                   "button" (the default) — on the link
 *                                   "auto" — as the scroll comes near
 *                                   "pages" — it doesn't: the numbered
 *                                   pages, and nothing of the script's
 *   data-pg-infinite-scroll-list    inside it: each child element is a card
 *   data-pg-infinite-scroll-next    an <a href> to the next page
 *   data-pg-infinite-scroll-prev    an <a href> to the page before, on a page
 *                                   opened past the first
 *   data-pg-infinite-scroll-pages   the numbered pages: put away (CSS) but
 *                                   for "pages" — still in the HTML
 *   data-pg-infinite-scroll-end     shown once there is no next page
 *   data-pg-infinite-scroll-count   "24 of 30", as the server draws it on
 *                                   each page: when the next page comes,
 *                                   its contents (and value / max, for a
 *                                   <progress>) become that page's
 *   data-pg-infinite-scroll-limit   "auto": after this many pages by itself,
 *                                   the button again — the footer reachable
 *   data-pg-infinite-scroll-margin  "auto": how near the end of the list the
 *                                   scroll comes before the next page is
 *                                   asked for ("600px")
 *   data-pg-infinite-scroll-page    a card: the address of its page — the
 *                                   script writes it on the cards it brings;
 *                                   a page that brings its own cards (React)
 *                                   writes it
 *
 * The next page is asked for at the link's address and read as HTML: its
 * cards are the children of its list — the list of the same id, or the
 * first — and its links say where the next (or the one before) is. A page
 * that isn't there any more — 404 or 410, a redirect to another page, a
 * list with no cards — ends the list where it is. A page
 * that brings its cards itself (from an API, in React) answers the
 * pg-infinite-scroll:request event: preventDefault(), the cards in, then
 * detail.done().
 *
 * As the page scrolls, the address becomes that of the page whose cards
 * are being read — replaced, not added: back goes to the page before this
 * one, as with any page. The title follows. Come back to it, or reload,
 * and the page opens at the card that was being read.
 *
 * The script writes on the whole data-pg-infinite-scroll-ready,
 * data-pg-infinite-scroll-loading ("next" | "prev") while a page comes,
 * data-pg-infinite-scroll-done when there's no next page; on the link
 * aria-busy.
 *
 * Events, on the whole, bubbling:
 *   pg-infinite-scroll:request  cancelable — { url, direction, done }
 *   pg-infinite-scroll:load     { url, direction, cards, last }
 *   pg-infinite-scroll:page     the address changed — { url }
 *   pg-infinite-scroll:error    { url, direction, error } — then the link
 *                               is followed, unless prevented
 *
 * initInfiniteScroll() once — lists rendered later answer too; it returns
 * a function that stops it all.
 */

export const VERSION = "1.1.1";

const ROOT = "data-pg-infinite-scroll";
const LIST = "data-pg-infinite-scroll-list";
const NEXT = "data-pg-infinite-scroll-next";
const PREV = "data-pg-infinite-scroll-prev";
const LIMIT = "data-pg-infinite-scroll-limit";
const MARGIN = "data-pg-infinite-scroll-margin";
const PAGE = "data-pg-infinite-scroll-page";
const COUNT = "data-pg-infinite-scroll-count";

const READY = "data-pg-infinite-scroll-ready";
const LOADING = "data-pg-infinite-scroll-loading";
const DONE = "data-pg-infinite-scroll-done";

const NOT_CARDS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK"]);
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
const KEEP = "pg-infinite-scroll:";

export type InfiniteScrollMode = "button" | "auto" | "pages";
export type InfiniteScrollDirection = "next" | "prev";

export type InfiniteScrollRequest = {
    url: string;
    direction: InfiniteScrollDirection;
    /* Call when the cards are in — after preventDefault(). */
    done: () => void;
};

export type InfiniteScrollLoad = {
    url: string;
    direction: InfiniteScrollDirection;
    cards: HTMLElement[];
    /* No page further this way. */
    last: boolean;
};

type List = {
    root: HTMLElement;
    titles: Map<string, string>;
    loading: InfiniteScrollDirection | null;
    auto: number;
    io: IntersectionObserver | null;
    watched: Element | null;
    margin: string;
};

const lists = new Map<HTMLElement, List>();
let start = "";
let loadNow: ((root: HTMLElement, direction: InfiniteScrollDirection) => Promise<void>) | null = null;

/* An address without its #part: what the page is. */
const bare = (href: string): string => href.split("#")[0];
const abs = (href: string, base: string = location.href): string => bare(new URL(href, base).href);

const modeOf = (root: HTMLElement): InfiniteScrollMode => {
    const v = root.getAttribute(ROOT);
    return v === "auto" || v === "pages" ? v : "button";
};

const listOf = (root: HTMLElement): HTMLElement | null => root.querySelector<HTMLElement>(`[${LIST}]`);

const isCard = (el: Element): el is HTMLElement => el instanceof HTMLElement && !NOT_CARDS.has(el.tagName);

const cardsOf = (root: HTMLElement): HTMLElement[] => [...(listOf(root)?.children ?? [])].filter(isCard);

/* The link this way — the root's own, not a list's inside it. */
function linkOf(root: HTMLElement, direction: InfiniteScrollDirection): HTMLAnchorElement | null {
    const attr = direction === "next" ? NEXT : PREV;
    return [...root.querySelectorAll<HTMLAnchorElement>(`a[${attr}]`)].find((a) => a.closest(`[${ROOT}]`) === root) ?? null;
}

const open = (a: HTMLAnchorElement | null): a is HTMLAnchorElement => !!a && !a.hidden && !!a.getAttribute("href");

const pageOf = (card: HTMLElement): string => {
    const own = card.getAttribute(PAGE);
    return own ? abs(own) : start;
};

/* The card being read: the first whose bottom is below a quarter of the
   screen — the last, once the list is all above. */
function reading(root: HTMLElement): HTMLElement | null {
    const cards = cardsOf(root);
    const line = innerHeight * 0.25;
    for (const c of cards) {
        const r = c.getBoundingClientRect();
        if (r.height && r.bottom > line) return c;
    }
    return cards[cards.length - 1] ?? null;
}

/* Cards from another address: their relative links as they were there. */
function rebase(card: HTMLElement, base: string): void {
    const here = location.href;
    const fix = (v: string): string => {
        if (!v || v.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
        const there = new URL(v, base).href;
        return there === new URL(v, here).href ? v : there;
    };
    [card, ...card.querySelectorAll("*")].forEach((el) => {
        for (const name of ["href", "src", "poster"]) {
            const v = el.getAttribute(name);
            if (v !== null) el.setAttribute(name, fix(v));
        }
        const set = el.getAttribute("srcset");
        if (set !== null) {
            el.setAttribute(
                "srcset",
                set
                    .split(/,\s+/)
                    .map((part) => {
                        const [url, ...rest] = part.trim().split(/\s+/);
                        return [fix(url), ...rest].join(" ");
                    })
                    .join(", "),
            );
        }
    });
}

function emit<T>(root: HTMLElement, name: string, detail: T, cancelable = false): boolean {
    return root.dispatchEvent(new CustomEvent(KEEP + name, { detail, bubbles: true, cancelable }));
}

/* The list whose address the page shows: the first that brings pages. */
const writer = (): List | undefined => [...lists.values()].find((l) => modeOf(l.root) !== "pages");

/* The address and the title: the page being read. */
function track(): void {
    const l = writer();
    if (!l) return;
    const card = reading(l.root);
    if (!card) return;
    const url = pageOf(card);
    if (url === bare(location.href)) return;
    history.replaceState(history.state, "", url);
    const title = l.titles.get(url);
    if (title) document.title = title;
    emit(l.root, "page", { url });
}

/* Where the reading was — for back, and for a reload. */
function remember(): void {
    const l = writer();
    if (!l) return;
    const card = reading(l.root);
    if (!card) return;
    const url = pageOf(card);
    const index = cardsOf(l.root)
        .filter((c) => pageOf(c) === url)
        .indexOf(card);
    try {
        sessionStorage.setItem(KEEP + url, JSON.stringify({ index, top: card.getBoundingClientRect().top }));
    } catch {}
}

function restore(): void {
    const l = writer();
    if (!l) return;
    const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
    let saved: { index: number; top: number } | null = null;
    try {
        saved = JSON.parse(sessionStorage.getItem(KEEP + bare(location.href)) ?? "null");
    } catch {}
    if (!saved || (kind !== "back_forward" && kind !== "reload")) return;
    const card = cardsOf(l.root)[saved.index];
    if (card) scrollTo(0, scrollY + card.getBoundingClientRect().top - saved.top);
}

function setup(l: List): void {
    const { root } = l;
    const mode = modeOf(root);
    const next = linkOf(root, "next");
    const last = !open(next);
    root.toggleAttribute(DONE, last);

    const limit = parseInt(root.getAttribute(LIMIT) ?? "", 10);
    const margin = root.getAttribute(MARGIN) || "600px";
    const want = mode === "auto" && !last && !(limit > 0 && l.auto >= limit) ? next : null;
    if (margin !== l.margin) {
        l.io?.disconnect();
        l.io = null;
        l.watched = null;
        l.margin = margin;
    }
    if (want === l.watched) return;
    l.io?.disconnect();
    l.watched = want;
    if (!want) return;
    l.io ??= new IntersectionObserver(
        (entries) => {
            if (entries.some((e) => e.isIntersecting) && !l.loading) void load(l, "next", { auto: true });
        },
        { rootMargin: `0px 0px ${margin} 0px` },
    );
    l.io.observe(want);
}

/* Look again: a page short of the screen asks for the next at once. */
function rewatch(l: List): void {
    l.watched = null;
    l.io?.disconnect();
    setup(l);
}

async function load(l: List, direction: InfiniteScrollDirection, how: { auto?: boolean; keyboard?: boolean } = {}): Promise<void> {
    const { root } = l;
    const link = linkOf(root, direction);
    if (l.loading || !open(link)) return;
    const url = abs(link.getAttribute("href")!);

    l.loading = direction;
    root.setAttribute(LOADING, direction);
    link.setAttribute("aria-busy", "true");
    const before = new Set(cardsOf(root));

    // The page before goes in above: what is being read stays where it is.
    const anchor = direction === "prev" ? reading(root) : null;
    const top = anchor?.getBoundingClientRect().top ?? 0;
    const html = document.documentElement;
    const anchoring = html.style.overflowAnchor;
    if (anchor) html.style.overflowAnchor = "none";

    let finished = false;
    const finish = (): void => {
        if (finished) return;
        finished = true;
        if (anchor?.isConnected) {
            const moved = anchor.getBoundingClientRect().top - top;
            if (Math.abs(moved) > 0.5) scrollBy(0, moved);
        }
        if (anchor) requestAnimationFrame(() => (html.style.overflowAnchor = anchoring));
        l.loading = null;
        root.removeAttribute(LOADING);
        link.removeAttribute("aria-busy");
        if (how.auto) l.auto++;
        const cards = cardsOf(root).filter((c) => !before.has(c));
        if (how.keyboard && cards[0]) {
            const to = cards[0].matches(FOCUSABLE) ? cards[0] : cards[0].querySelector<HTMLElement>(FOCUSABLE);
            to?.focus();
        }
        rewatch(l);
        emit<InfiniteScrollLoad>(root, "load", { url, direction, cards, last: !open(linkOf(root, direction)) });
        track();
    };

    const theirs = !emit<InfiniteScrollRequest>(root, "request", { url, direction, done: finish }, true);
    if (theirs) return;

    try {
        // A page that's no longer there — products taken off the list since
        // this one was drawn: the server answers 404 (or 410), or sends on to
        // the nearest page that is (a redirect). Either way the list ends here.
        const gone = (): void => {
            link.hidden = true;
            finish();
        };
        const res = await fetch(url, { credentials: "same-origin", headers: { accept: "text/html" } });
        if (res.status === 404 || res.status === 410) return gone();
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        if (res.redirected && bare(res.url) !== url) return gone();
        const doc = new DOMParser().parseFromString(await res.text(), "text/html");
        const there = (root.id && doc.getElementById(root.id)) || doc.querySelector<HTMLElement>(`[${ROOT}]`);
        const list = there?.querySelector(`[${LIST}]`);
        const own = listOf(root);
        if (!there || !list || !own) throw new Error("No list on the page");
        if (![...list.children].some(isCard)) return gone();

        const cards = [...list.children].filter(isCard).map((c) => {
            const card = document.importNode(c, true) as HTMLElement;
            rebase(card, url);
            card.setAttribute(PAGE, url);
            return card;
        });
        if (direction === "next") own.append(...cards);
        else own.prepend(...cards);

        // Where the page that came says the next one (or the one before) is.
        const further = [...there.querySelectorAll<HTMLAnchorElement>(`a[${direction === "next" ? NEXT : PREV}]`)].find(
            (a) => a.closest(`[${ROOT}]`) === there,
        );
        const href = further?.getAttribute("href");
        if (href) link.setAttribute("href", abs(href, url));
        else link.hidden = true;

        // The count — "24 of 30" — as the page that came draws it: the
        // numbers are the server's, never the script's. The one before
        // changes nothing: the last card is still the last.
        if (direction === "next") {
            const counts = (r: ParentNode, of: Element) =>
                [...r.querySelectorAll<HTMLElement>(`[${COUNT}]`)].filter((c) => c.closest(`[${ROOT}]`) === of);
            const fresh = counts(there, there);
            counts(root, root).forEach((count, i) => {
                const from = fresh[i];
                if (!from) return;
                const copy = document.importNode(from, true) as HTMLElement;
                rebase(copy, url);
                count.replaceChildren(...copy.childNodes);
                for (const name of ["value", "max"]) {
                    const v = from.getAttribute(name);
                    if (v !== null) count.setAttribute(name, v);
                }
            });
        }
        if (doc.title) l.titles.set(url, doc.title);
        finish();
    } catch (error) {
        l.loading = null;
        root.removeAttribute(LOADING);
        link.removeAttribute("aria-busy");
        if (anchor) html.style.overflowAnchor = anchoring;
        if (emit(root, "error", { url, direction, error }, true)) location.assign(url);
    }
}

function forget(l: List): void {
    l.io?.disconnect();
    l.root.removeAttribute(READY);
    l.root.removeAttribute(LOADING);
    l.root.removeAttribute(DONE);
}

let live: object | null = null;

export function initInfiniteScroll(): () => void {
    if (typeof document === "undefined" || live) return () => {};
    const self = {};
    live = self;
    start ||= bare(location.href);

    let pending = 0;
    const update = (): void => {
        pending = 0;
        lists.forEach((l, root) => {
            if (root.isConnected && root.hasAttribute(ROOT)) return;
            forget(l);
            lists.delete(root);
        });
        document.querySelectorAll<HTMLElement>(`[${ROOT}]`).forEach((root) => {
            let l = lists.get(root);
            if (!l) {
                l = { root, titles: new Map([[start, document.title]]), loading: null, auto: 0, io: null, watched: null, margin: "" };
                lists.set(root, l);
                root.setAttribute(READY, "");
            }
            setup(l);
        });
        if ("scrollRestoration" in history) history.scrollRestoration = writer() ? "manual" : "auto";
    };
    const schedule = (): void => {
        pending ||= requestAnimationFrame(update);
    };

    const tree = new MutationObserver(schedule);
    tree.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [ROOT, LIMIT, MARGIN, NEXT, PREV, "href", "hidden"],
    });

    const onClick = (e: MouseEvent): void => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>(`a[${NEXT}], a[${PREV}]`);
        const root = a?.closest<HTMLElement>(`[${ROOT}]`);
        const l = root && lists.get(root);
        if (!a || !l || modeOf(l.root) === "pages") return;
        e.preventDefault();
        void load(l, a.hasAttribute(NEXT) ? "next" : "prev", { keyboard: e.detail === 0 });
    };
    document.addEventListener("click", onClick);

    let frame = 0;
    const onScroll = (): void => {
        frame ||= requestAnimationFrame(() => {
            frame = 0;
            track();
        });
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pagehide", remember);

    loadNow = async (root, direction) => {
        const l = lists.get(root);
        if (l) await load(l, direction);
    };

    update();
    tree.takeRecords();
    restore();

    return () => {
        if (live !== self) return;
        live = null;
        loadNow = null;
        cancelAnimationFrame(pending);
        cancelAnimationFrame(frame);
        tree.disconnect();
        document.removeEventListener("click", onClick);
        removeEventListener("scroll", onScroll);
        removeEventListener("pagehide", remember);
        lists.forEach(forget);
        lists.clear();
        if ("scrollRestoration" in history) history.scrollRestoration = "auto";
    };
}

/* The next page (or the one before) from code: a list, or its selector. */
export async function loadInfiniteScroll(target: Element | string, direction: InfiniteScrollDirection = "next"): Promise<void> {
    if (typeof document === "undefined" || !loadNow) return;
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (root instanceof HTMLElement) await loadNow(root, direction);
}
