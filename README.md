# infinite-scroll

The next page of a list, brought into the page — a shop's products, a
journal's articles. Three ways, chosen with one attribute: on a "Show
more" button, by itself as the scroll comes near, or the numbered pages as
they are. The pages themselves don't change: each keeps its own address,
drawn in full by the server, and the links between them stay in the HTML
— so a search engine, a shared link, a reload and a browser without the
script all see the same pages. As the page scrolls, the address becomes
that of the page being read; back, or a reload, opens it at the card that
was being read. No dependencies.

```sh
npm install @plusguard/infinite-scroll
```

```ts
import { initInfiniteScroll } from "@plusguard/infinite-scroll";
import "@plusguard/infinite-scroll/index.css";

initInfiniteScroll(); // every list on the page, those rendered later too
```

### Without a build step

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/infinite-scroll@1.1.1/index.css" />
<script type="module">
    import { initInfiniteScroll } from "https://cdn.jsdelivr.net/npm/@plusguard/infinite-scroll@1.1.1/dist/index.js";
    initInfiniteScroll();
</script>
```

## The idea: pages first

1. **The site always draws the numbered pages on the server.** `?page=3`
   is a whole page: its cards, its title, its own canonical, the links to
   the pages before and after. It works with no script at all, and it is
   what a search engine reads.
2. **The package is a layer on top, and the site chooses how much of it.**
   - `pages` — the numbered pages only, as Fashion Nova does: the package
     does nothing.
   - `button` (the default) — a "Show more" link brings the next page under
     the list. The numbers stay in the HTML, put away by CSS.
   - `auto` — the next page comes by itself as the scroll nears the end of
     the list.
3. **The address follows the page being read** (`?page=3`) — replaced, not
   added to the history. A reload or a shared link opens that page; back
   from a product returns to the card it was opened from. The addresses a
   search engine sees are the same in all three ways.

So for search engines the three are one: what changes is only what a
person sees.

## Search engines

What makes a list's pages findable isn't pagination as such, nor a
`?page=` parameter — a search engine reads `?page=2` as an address like
any other. It's that **every page has an address, and the HTML has links
to them**. What hides pages is a list that only grows by script (no links
to follow — a search engine doesn't scroll or press buttons), every page's
canonical pointing at the first ("they're all copies of page 1"), or
`noindex`. Google hasn't used `rel="next"` / `rel="prev"` since 2019: the
links in the page are what count.

Pages of a list rarely rank by themselves — their titles and descriptions
are much alike. Their work is to lead a search engine to every product. A
product ranks with its own page (`/products/…`), helped by the sitemap.

### Products move between pages — that's fine

A new product comes in, another sells out, and a product on page 2 is on
page 3 tomorrow. Every shop is like this, and search engines expect it:

- A product is found and ranked by its own page, not by `?page=2`. Moving
  from page 2 to page 3 doesn't change its ranking.
- Pages are crawled again and again. The product is found at its new place
  next time; the sitemap, its category and related products point to it
  too.
- A list's pages aren't indexed as "this product stands here" — they are
  there to show the way.

For a person scrolling, the same moves can show now and then: a product
added while they read pushes the last card of page 1 to page 2, and it
comes twice; one that sells out pulls a card back, and it's never seen.
People are used to it and don't mind; the package doesn't try to mend it.
A steady sort order makes it rarer.

### Sold out: keep the product's page

The real risk is deleting a product's page when it sells out. A page that
answers 404 loses the ranking and the links it had earned. Instead:

| | The list | The product's page |
| --- | --- | --- |
| Sold out for now | Last in the list, or out of it | Stays, says "sold out", in the sitemap; its structured data says `OutOfStock` |
| Gone for good | Out of it | A 301 to the nearest product, or to its category |

Taking a sold-out product out of the list is fine — if its page stays and
the sitemap still has it. A page nothing links to any more is crawled
less and fades over time, so for a product that will be back, last in the
list is better than out of it. Which filtered lists a search engine should
see (`?colour=black&page=2`) is the site's choice — robots and canonicals
— not the package's.

### A page that isn't there any more

Take enough products off a list and its last page empties: there were 4
pages, now there are 3, and `?page=4` is still in a search engine's index,
in someone's bookmarks, in a link shared yesterday. That's the server's to
answer:

- **A page past the last: a 301 to the last page there is** — the nearest
  one. `?page=4` goes to `?page=3`; a person lands on products, and a
  search engine moves what `?page=4` had to `?page=3` and drops it. (A
  404 is correct too — Google accepts either for a page beyond the end —
  but a person would land on nothing.)
- **Never an empty page with a 200** — "no products" at `?page=4` with
  everything fine is a soft 404, a page a search engine keeps asking about.
- **The numbered pages are drawn from the count now** — page 3 doesn't
  link to a page 4 that isn't there, so nothing new leads to it.
- **A category with no products at all** is another matter: its first
  page stays — "nothing here now", its links to other categories — if it
  will fill again; if it's gone for good, a 301 to its parent category.

And a person halfway down the list when it shrank: "Show more" (or the
scroll) asks for `?page=4`, and the server answers 404 or sends on to
`?page=3`. The package takes either — and a page with an empty list — as
the end: the link is put away, the end note shows, nothing is added
twice, and the page isn't left.

## The markup

```html
<div id="shop" data-pg-infinite-scroll="button">
    <!-- on a page past the first -->
    <a href="?page=2" data-pg-infinite-scroll-prev>Show the ones before</a>

    <ul data-pg-infinite-scroll-list>
        <li>…</li>
        <li>…</li>
    </ul>

    <nav aria-label="Pages" data-pg-infinite-scroll-pages>
        <a href="?page=2">‹</a>
        <a href="./">1</a> <a href="?page=2">2</a> <a href="?page=3" aria-current="page">3</a> <a href="?page=4">4</a>
        <a href="?page=4">›</a>
    </nav>

    <p data-pg-infinite-scroll-count>You've seen 24 of 30</p>

    <!-- on a page before the last -->
    <a href="?page=4" data-pg-infinite-scroll-next>Show more</a>
    <p data-pg-infinite-scroll-end>That's all of them.</p>
</div>
```

Every page has the same markup, its own cards and links. The next page is
asked for at the link's address and read as HTML: its cards are the
children of its list — inside the element of the same `id`, or the first
`data-pg-infinite-scroll` — and its links say where the next (or the one
before) is. Its relative links and pictures are rewritten to stay right.

## What it does

### On a button

A click on "Show more" asks for the next page and puts its cards under the
list; the link now points at the page after. On the last page the link is
hidden and `data-pg-infinite-scroll-done` is written: the end note shows.
From the keyboard, the focus moves to the first new card. A click with a
modifier (a new tab) is left to the browser — the link is a link.

### By itself

`data-pg-infinite-scroll="auto"`: the next page is asked for when the
scroll comes within `data-pg-infinite-scroll-margin` (`600px`) of the
link; a page shorter than the screen brings the next at once. The link
stays — a click still works — and waits at the end. A footer comes only
after the last page, so `data-pg-infinite-scroll-limit="2"`: after two
pages by itself, the button again.

### Numbered pages

`data-pg-infinite-scroll="pages"`: the numbers show, "Show more" and "Show
the ones before" don't, and the script does nothing — each number is a new
page.

### Opened past the first

A shared link, a reload, back from a product: `?page=3` opens as page 3.
"Show the ones before" brings page 2 in above, and the card being read
stays where it is on the screen.

Big shops do it this way: ASOS's dresses opened at page 3 —
[asos.com/women/dresses/cat/?cid=8799&page=3](https://www.asos.com/women/dresses/cat/?cid=8799&page=3)
— have "Load previous" above the products and "Load more" below, both
real links to page 2 and page 4, and the page's canonical is page 3
itself. The example shows it ([`media/asos-load-previous.jpg`](examples/static/media/asos-load-previous.jpg)).

### How far down the list

"You've seen 24 of 30" — ASOS's "You've viewed 216 of 14,269 products",
with its bar. The server draws it on each page: how far down the list that
page reaches (page 3 of 8 a page: 24). When the next page comes, the
count's contents become that page's — `value` and `max` too, if the count
is a `<progress>` — so the numbers are always the server's, never worked
out by the script: a list that changed since is told as it is now. The page
before changes nothing; the last card is still the last. In React, where
React brings the pages, React draws the count.

```html
<p data-pg-infinite-scroll-count aria-live="polite">
    You've seen 24 of 30
    <progress value="24" max="30" aria-hidden="true"></progress>
</p>
```

`aria-live="polite"` reads the new count out once the page is in. More than
one count (above and below the list) — each takes the one in its place.

### The address

As the page scrolls, the card being read — the first whose bottom is
below a quarter of the screen — says which page is being read, and the
address becomes it, with `history.replaceState`: back goes where it went
before, not page by page. The title follows, from the page that came. The
cards the script brings carry `data-pg-infinite-scroll-page`, their page's
address. One list on a page writes the address: the first that isn't
`pages`.

### Back to where you were

When the page is left, where the reading was — which card of which page,
and how far down the screen — is kept for the tab (`sessionStorage`).
Back, or a reload, opens the address — now that page — and scrolls to that
card. The browser's own scroll restoring is off while a list brings pages
(`history.scrollRestoration = "manual"`): it would put a long list's
scroll on a short page.

### Before the script

The CSS works from the first paint: on `button` and `auto` the numbers are
put away and "Show more" shows — without the script, it's a link to the
next page.

## CSS

`index.css` puts the numbers away (but on `pages`), "Show more" and "Show
the ones before" away on `pages` and when hidden, and the end note away
until the last page. The list, the cards and the links are the page's: a
CSS grid, flex rows, or `@plusguard/masonry` — its cards that come are
placed like the rest. Give the pictures their box's shape
(`aspect-ratio`), so a page put in above doesn't move as they load.

```css
/* While a page comes. */
[data-pg-infinite-scroll-next][aria-busy="true"] {
    opacity: 0.5;
}
```

## Attributes

| Attribute | On | |
| --- | --- | --- |
| `data-pg-infinite-scroll` | the whole | `button` (default), `auto`, `pages` |
| `data-pg-infinite-scroll-list` | inside it | each child element is a card |
| `data-pg-infinite-scroll-next` | an `<a href>` | the next page |
| `data-pg-infinite-scroll-prev` | an `<a href>` | the page before, on a page past the first |
| `data-pg-infinite-scroll-pages` | the numbers | shown only on `pages` |
| `data-pg-infinite-scroll-end` | anything | shown once there's no next page |
| `data-pg-infinite-scroll-count` | anything | "24 of 30", drawn by the server; becomes the next page's |
| `data-pg-infinite-scroll-limit` | the whole | `auto`: pages by itself before the button |
| `data-pg-infinite-scroll-margin` | the whole | `auto`: how near (`600px`) |
| `data-pg-infinite-scroll-page` | a card | its page's address — written on the cards the script brings |

The script writes:

| Attribute | On | |
| --- | --- | --- |
| `data-pg-infinite-scroll-ready` | the whole | the script has it |
| `data-pg-infinite-scroll-loading` | the whole | `next` or `prev` while a page comes |
| `data-pg-infinite-scroll-done` | the whole | no next page |
| `aria-busy` | the link | while its page comes |

## Events

On the whole, bubbling:

| Event | `detail` | |
| --- | --- | --- |
| `pg-infinite-scroll:request` | `{ url, direction, done }` | cancelable: `preventDefault()` to bring the cards yourself, then `done()` |
| `pg-infinite-scroll:load` | `{ url, direction, cards, last }` | a page is in |
| `pg-infinite-scroll:page` | `{ url }` | the address changed |
| `pg-infinite-scroll:error` | `{ url, direction, error }` | the page couldn't be had; the link is followed then, unless prevented |

## From code

```ts
import { loadInfiniteScroll } from "@plusguard/infinite-scroll";

await loadInfiniteScroll("#shop"); // the next page
await loadInfiniteScroll("#shop", "prev"); // the one before
```

## With Lenis

Lenis scrolls the page itself, so the address follows as it does. Tell it
the new height after each page:

```ts
document.querySelector("#shop").addEventListener("pg-infinite-scroll:load", () => lenis.resize());
```

## With @plusguard/scrollbar

Nothing to connect: the bar follows the page as it grows — each page that
comes in makes the grip shorter, and it moves up to where the reading now
is in the longer page. Dragging it to the end with `auto` brings the next
page, and the end moves away under the pointer — the page is longer now.
With Lenis too, stop a glide on a press on the bar, as its README says.

## React (Next)

```tsx
"use client";

import { useEffect } from "react";
import { initInfiniteScroll } from "@plusguard/infinite-scroll";

export function InfiniteScrollInit() {
    useEffect(() => initInfiniteScroll(), []);
    return null;
}
```

Mount it once, high in the tree. The server draws `?page=N` in full first
— that's the page a search engine, a shared link and a reload see. Then
React brings the next pages itself — the package mustn't put cards into a
list React draws:

```tsx
useEffect(() => {
    const shop = ref.current!;
    const onRequest = (e: Event) => {
        const { url, direction, done } = (e as CustomEvent<InfiniteScrollRequest>).detail;
        e.preventDefault(); // React brings it
        fetchPage(url).then((page) => {
            flushSync(() => addPage(page, direction)); // drawn now…
            done(); // …then the package goes on
        });
    };
    shop.addEventListener("pg-infinite-scroll:request", onRequest);
    return () => shop.removeEventListener("pg-infinite-scroll:request", onRequest);
}, []);
```

Each card says its page — `data-pg-infinite-scroll-page="?page=3"` — so
the address follows; the links' `href` and whether they are there at all
are React's. See [`examples/react/Example.tsx`](examples/react/Example.tsx):
the same page as the static example.

## Example

[`examples/static/`](examples/static/) — a shop's "New in": 30 products, 8
a page, on a button, by itself or numbered pages; the browser's own scroll
or Lenis; the browser's own bar or `@plusguard/scrollbar`'s — all four
together, to see what the growing page does to each; light or dark. The
choices are kept in the browser. Every page is a file of its own
(`index.html`, `page-2.html` …) — what a server would draw at `?page=2`;
open `page-3.html` by its link. A box shows the address and the title as
they go, and can show the numbers kept in the HTML; each page's first card
is labelled; "You've seen 24 of 30" and its bar sit above "Show more". A product opens its own page; back returns to the card. The
pages are written by [`pages.mjs`](examples/static/pages.mjs) — edit it,
then `node pages.mjs`. Open them from a local server: from `file://` a
page can't ask for another. The photos and the products are Fashion
Nova's, used with their permission.

## The name

Infinite scroll is what this has long been called, and the name our team
knows it by. This package has no relation to Metafizzy's Infinite Scroll
library and holds none of its code: it is written from scratch.

## License

MIT
