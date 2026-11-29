// js/ui/portraits.js

const PORTRAIT_MAP = {
    reimu_happy:    'images/portraits/reimu_happy.gif',
    reimu_smirk:    'images/portraits/reimu_smirk.gif',
    reimu_serious:  'images/portraits/reimu_serious.gif',
    reimu_annoyed:  'images/portraits/reimu_annoyed.gif',
    reimu_thinking: 'images/portraits/reimu_thinking.gif',

    marisa_happy:   'images/portraits/marisa_happy.gif',
    marisa_smirk:   'images/portraits/marisa_smirk.gif',
    marisa_serious: 'images/portraits/marisa_serious.gif',
    marisa_annoyed: 'images/portraits/marisa_annoyed.gif',
    marisa_thinking:'images/portraits/marisa_thinking.gif',
};

const cache = {};
let loadPromise = null;

export function preloadPortraits() {
    if (loadPromise) return loadPromise;

    const entries = Object.entries(PORTRAIT_MAP);
    loadPromise = Promise.all(entries.map(([key, src]) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                console.log(`[portraits] ✓ ${key} (${img.naturalWidth}x${img.naturalHeight}) from ${src}`);
                cache[key] = { img, ok: true };
                resolve();
            };
            img.onerror = () => {
                console.error(`[portraits] ✗ FAILED ${key} — tried ${src}`);
                cache[key] = { img: null, ok: false, src };
                resolve();
            };
            img.src = src;
        });
    }));
    return loadPromise;
}

export function getPortrait(key) {
    return cache[key]?.img ?? null;
}

// Debug helper: list every key and whether it loaded. Call from console:
//   import('/js/ui/portraits.js').then(m => console.table(m.debugStatus()))
export function debugStatus() {
    return Object.keys(PORTRAIT_MAP).map(key => ({
        key,
        src: PORTRAIT_MAP[key],
        loaded: !!cache[key]?.ok,
        size: cache[key]?.img
            ? `${cache[key].img.naturalWidth}x${cache[key].img.naturalHeight}`
            : '—',
    }));
}