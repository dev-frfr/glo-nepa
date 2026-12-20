# Glo Nepa Live Preview: Source Guide

## Language Count

This project uses **5 source languages**:

| Language | Dedicated source file | Main purpose |
| --- | --- | --- |
| HTML | `glonepa_nepolive_live_preview.html` | Page structure, content, forms, navigation, and accessible interaction hooks |
| CSS | `glonepa_nepolive_live_preview.css` | Visual system, layout, animation, and responsive behavior |
| JavaScript | `glonepa_nepolive_live_preview.js` | Routing, interactions, state, rendering, and canvas/WebGL setup |
| SVG | `glonepa_brand_assets.svg` plus inline SVG in HTML/JavaScript | Brand symbols, diagrams, icons, and vector illustrations |
| GLSL | Shader strings in `glonepa_nepolive_live_preview.js` | Fragment-shader effect used by the Three.js globe |

HTML, CSS, and JavaScript have separate source files. The reusable brand SVG symbols are also in a separate SVG file. The page still contains inline SVG for section-specific graphics and icon marks. GLSL is embedded as JavaScript template strings because Three.js accepts shader source as strings, and loading standalone shader files would require a local HTTP server; keeping it embedded preserves the current ability to open the HTML directly using `file://`.

## File Map

### `glonepa_nepolive_live_preview.html`

The document is the semantic structure and content layer. It loads the local stylesheet and application script, Google Fonts, and Three.js r128 from CDNs. The viewport metadata enables device-width rendering.

It defines five routed views:

- **Home:** company introduction, Kathmandu/global network hero, capabilities, selected work, studio principles, team preview, booking form, and contact/footer.
- **NepoLive:** product presentation, interactive phone-style walkthrough, feature scenes, and store buttons.
- **Team:** team directory, profile details, projects, and engineering practices.
- **Blog:** featured and archive articles, article dialogs, subscriptions, reader questions, and replies.
- **Admin:** team sign-in gate and dashboard for meetings, team meetings, blog questions, subscribers, and blog posts.

The shared navigation uses `data-route` and `data-scroll` attributes as routing instructions for JavaScript. IDs on sections and controls are stable connection points for styles, event listeners, and accessibility labels. Forms use native HTML controls and labels; buttons declare `type="button"` where they must not submit a form.

Inline SVG has two roles. Reusable brand artwork (GN mark, full logo lockup, and circular seal) lives in `glonepa_brand_assets.svg` and is referenced with SVG `<use>` elements. One-off SVGs remain near their associated content, including the globe fallback, service-map lines, logistics/payment illustrations, diagrams, and small interface icons; keeping these local makes each section's graphic structure discoverable alongside its content.

Canvas elements are placeholders for JavaScript-rendered backgrounds and the Three.js globe. A static SVG globe is present as a fallback if WebGL or Three.js is unavailable.

### `glonepa_nepolive_live_preview.css`

The stylesheet owns the complete visual system:

- CSS custom properties in `:root` define the palette, typography, spacing, widths, radii, easing, and shadows.
- Shared rules style navigation, buttons, page shells, typography, dialogs, forms, and reveal behavior.
- Page-specific sections style the home, NepoLive, team, blog, and admin views.
- CSS Grid and Flexbox define the desktop layouts; the responsive breakpoint section rearranges columns, navigation, forms, cards, and controls for tablet and phone widths.
- Keyframes provide transitions for the preloader, scene changes, product visuals, and network graphics. A reduced-motion media query limits animation for users who request reduced motion.
- Classes such as `.is-active`, `.open`, `.is-loaded`, `.has-webgl`, and `.reveal.in` are state hooks shared with JavaScript.

CSS controls appearance and layout; application decisions such as selecting a route or saving a question stay in JavaScript.

### `glonepa_nepolive_live_preview.js`

The script is a single deferred browser application wrapped in an IIFE. It uses plain JavaScript and browser APIs rather than a framework or build system. Its main responsibilities are:

- **Boot and shared state:** finds the page elements, defines demo data and route labels, safely reads/writes JSON arrays in `localStorage`, and initializes each feature.
- **Navigation:** switches among the five views, updates the URL hash/title/active links, handles the mobile menu, closes it when appropriate, and scrolls to requested sections.
- **Home interactions:** updates the Kathmandu clock and scroll progress, animates/reveals content, handles the capability map and accordion, booking form, contact map, and store buttons.
- **NepoLive walkthrough:** changes scenes from controls/cards and supports touch/pointer interaction for the product presentation.
- **Blog:** renders articles and reader Q&A, opens article dialogs, handles subscription/question forms, and persists supported demo content locally.
- **Admin/team tools:** renders the dashboard and demo meeting, attendee, follow-up, subscriber, Q&A, and blog-post interfaces.
- **Canvas visuals:** draws the topographic home background and network/ambient visuals for the product, team, and blog views.
- **Three.js globe:** creates the globe, point field, orbital rings, route arcs, hub markers, and projected hub labels; handles resize and pointer-drag orbit. Its small shader program is passed to `THREE.ShaderMaterial` as JavaScript template strings. If Three.js/WebGL setup fails, the HTML's SVG fallback remains available.
- **Resilience and accessibility:** checks for optional elements before binding behavior, uses status text for some interactive states, updates menu ARIA attributes, and honors `prefers-reduced-motion`.

JavaScript reads and updates the DOM created by HTML, toggles CSS state classes, and uses `localStorage` for browser-local persistence. It does not provide a server API or shared database.

### `glonepa_brand_assets.svg`

This is a standalone SVG sprite containing three reusable symbols:

- `glonepa-gn-mark`: the GN monogram.
- `glonepa-logo`: the horizontal logo lockup.
- `glonepa-stamp`: the circular company seal.

The logo and stamp compose the monogram and internal text paths through SVG references. The containing HTML applies sizing and color, so the symbols use `currentColor` where appropriate. Keep this file beside the HTML because its relative URL is used by external SVG `<use>` references.

## How The Languages Work Together

1. The browser parses the HTML and constructs the page views and controls.
2. The HTML loads the CSS and deferred JavaScript using relative paths. It also loads Poppins/DM Mono and Three.js from external CDNs.
3. CSS styles the initial document and responsive layouts. JavaScript runs after HTML parsing, finds elements by IDs/classes/data attributes, and binds event handlers.
4. User actions update JavaScript state and DOM classes/content; CSS renders those state changes and transitions.
5. SVG supplies scalable brand artwork and vector fallbacks. Canvas and Three.js provide animated/interactive scenes; GLSL supplies the globe's fragment-shader effect.
6. `localStorage` keeps selected demo content in the current browser profile. It does not synchronize between browsers or users.

## Running And Dependencies

This is a static preview with no package manager, transpiler, or build command. Keep the HTML, CSS, JavaScript, and SVG asset together in the same directory, then open `glonepa_nepolive_live_preview.html` in a browser. An HTTP static server also works.

An internet connection is needed for the hosted Google Fonts and Three.js files. If those resources fail, the fallback font stack and SVG globe are intended to keep the page usable. Some browser features, especially external SVG references and local storage, can have stricter policies when a browser or extension disables local-file access; use a local static server if a particular browser blocks local assets.

The booking form, store buttons, team verification, and admin workflows are front-end preview interactions. Treat displayed records and client-side checks as demonstration data, not as production authentication, payments, scheduling, or backend persistence.

## Editing Guidance

- Put page structure and copy in the HTML; put reusable brand marks in the SVG sprite.
- Put appearance, responsive rules, and animation in the CSS.
- Put event handling, route/state updates, data rendering, and canvas/WebGL behavior in the JavaScript.
- Keep unique section illustrations inline with their section unless they need reuse or an independent asset lifecycle.
- Keep the GLSL strings beside the Three.js material that consumes them while direct `file://` opening remains a requirement. If the project later adopts a local development server/build step, the shader sources can be moved into `.glsl` files and loaded as assets.
- When changing an ID, class, route key, or `data-*` attribute, check its corresponding HTML, CSS, and JavaScript references because these files intentionally communicate through those hooks.