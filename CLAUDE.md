# GSWNY Hub iOS Prototype

Single-file React + Vite prototype of the Girl Scouts of Western New York volunteer/admin hub.
Rendered inside a simulated iPhone `PhoneFrame`. All screens live in `src/app/App.tsx`.

## Source of truth

**`guidelines/GSWNY-Hub-Spec.md`** is the authoritative product & design spec. Conform all
changes to it — brand palette, the strict directory-pill visibility rules, the full-page
Add/Edit School flows, and the volunteer Request-New-School notes field.

## Conventions

- Inline `style={{}}` objects using the `C` brand-token map at the top of `App.tsx`; no CSS modules.
- Card radius 16px, `CARD_SHADOW` for elevation. **Zero emojis** in functional data modules; use `lucide-react` icons.
- Run `npm run dev` to preview, `npm run build` to type-check + bundle.
