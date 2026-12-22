# Stephen Curry #30 · 3D Chibi Blind-Box Figurine Showroom

Interactive 360° WebGL showroom built with Three.js (zero external CDN dependencies), featuring a mobile-optimized lightweight GLB export of the Stephen Curry #30 Golden State Warriors chibi blind-box figurine.

## Live Demo

- **GitHub Pages**: https://fu2swat.github.io/curry-3d-figurine/

## Features

- **360° Interactive Orbit**: Single-finger rotate & pinch-zoom on mobile; drag, scroll, right-click pan & `R` shortcut on desktop.
- **3 Lighting Presets**: Blind-Box Softbox Studio, Chase Center Spotlight, and Warm Desktop Display Case.
- **6 Camera Viewpoints**: Front, Back, Left, Right, Top, and Reset with smooth easing transitions.
- **Controls**: Auto-rotate toggle & speed slider, wireframe inspector, and HD PNG screenshot export (current or transparent background).
- **Mobile-First HUD**: Portrait-aware camera framing and collapsible bottom control drawer.

## Asset Optimization

- Character mesh decimated cleanly with UVs & materials preserved for fast mobile loading and reliable WebGL/Safari/WeChat rendering.
- Textures capped at 2048×2048 and exported as embedded JPEG (quality 85) with standard GLB (no Draco WASM decoder required).
