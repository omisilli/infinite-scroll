export declare const VERSION = "1.1.1";
export type InfiniteScrollMode = "button" | "auto" | "pages";
export type InfiniteScrollDirection = "next" | "prev";
export type InfiniteScrollRequest = {
    url: string;
    direction: InfiniteScrollDirection;
    done: () => void;
};
export type InfiniteScrollLoad = {
    url: string;
    direction: InfiniteScrollDirection;
    cards: HTMLElement[];
    last: boolean;
};
export declare function initInfiniteScroll(): () => void;
export declare function loadInfiniteScroll(target: Element | string, direction?: InfiniteScrollDirection): Promise<void>;
