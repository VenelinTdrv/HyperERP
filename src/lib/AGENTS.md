# Product label printing
- Keep article label metadata and session edits in article-labels.ts, shared by Articles and order-label printing, so printed labels use the current catalog without importing a route.
- Product-label printing uses escaped HTML in a browser print window with one fixed-size label per item unit, so operational orders and stock remain unchanged.
