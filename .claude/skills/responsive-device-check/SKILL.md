---
name: responsive-device-check
description: Test and fix a web UI's responsiveness across a fixed real-device width list (foldable phones 316px through 2560px monitors) using Playwright screenshots. Use whenever building or changing any page/component, or when asked to check responsiveness on mobile, tablet, foldable or desktop.
---

# Responsive device check

Run this on every UI change, in any project, without being asked.

## Width list (CSS px)

| Group | Widths |
|---|---|
| Small / folded phones | 316 (Galaxy Z Flip folded, narrowest), 320, 360, 375 |
| Phones | 384, 390, 393, 402, 407, 410, 412, 416, 420, 430, 440, 448 |
| Foldables / large phones unfolded | 466, 791, 890, 902, 979 |
| Tablets | 533, 744, 768, 800, 820, 834, 924, 1024, 1032, 1114 |
| Laptops | 1152, 1204, 1280, 1366, 1440, 1470, 1512, 1536 |
| Desktops / monitors | 1728, 1736, 1920, 2048, 2560 |

Minimum screenshot set per change (representative of each band):
316, 360, 390, 412, 440, 533, 744, 820, 890, 1024, 1114, 1280, 1366, 1512, 1920, 2560.
Run the full list for shared layout components (header, footer, containers, grids).

## Pass criteria

- No horizontal overflow: `document.documentElement.scrollWidth <= window.innerWidth` at every width.
- No clipped or empty text/chips/pills; long labels wrap or truncate deliberately.
- Touch targets >= 44px on <= 1024px.
- 316px: still fully usable (nothing cut off, buttons not overlapping).
- 790-980px (unfolded foldables) sits between tablet and laptop layouts: check the breakpoint seams (e.g. `sm`/`md`/`lg`) do not produce a cramped 3-column grid or a hidden nav.
- 2560px: wide containers cap their max-width (about 2400px) and stay centred; no stretched images.
- Fixed/sticky rails and overlays must not cover content on phones.
- Grids reflow (1 -> 2 -> 3/4 columns); carousels swipeable; filters become bottom sheets/collapsibles on phones.
- No console errors. Respect `prefers-reduced-motion`.

## How to run

1. Start the dev server. Scroll slowly down each page so scroll-reveal animations trigger before the screenshot.
2. Use Playwright (`playwright-core`) with `viewport: {width, height: 900}`; for each width: `goto`, scroll in steps, wait ~400ms, record overflow, take a full-page screenshot into a scratch folder.
3. Use relative scratch paths on Windows (Git Bash `/tmp` differs from node's).
4. Open the screenshots, look at them, fix problems, re-run. Only then say done.

Minimal overflow probe:

```js
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 0) console.log(`OVERFLOW ${overflow}px at ${width}`);
```
