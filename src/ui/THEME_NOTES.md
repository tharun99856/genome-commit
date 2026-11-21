# Contaminated Bio-Lab Terminal Theme

**Complete CSS-only restyling for Genome Commit (Kiroween 2026, Frankenstein category)**

## Installation

1. **Replace the main stylesheet import** in `src/ui/App.tsx`:
   ```tsx
   // Change this:
   import './App.css';
   
   // To this:
   import './contaminated-lab.css';
   ```

2. **Add the mutation reactivity script** to `index.html` (or import in main.tsx):
   ```html
   <script src="/src/ui/mutation-reactivity.js" type="module"></script>
   ```

3. **Add data-text attribute to main title** in `LabHeader.tsx` for chromatic aberration glitch:
   ```tsx
   <h1 className="main-title" data-text="GENOME COMMIT">
   ```

## Guessed Selectors

The following selectors were inferred from component structure but may need adjustment:

1. **`.verdict-panel`** - Assumed wrapper class for success/failure display
2. **`.verdict-panel.success`** - Success state modifier
3. **`.verdict-panel.failure`** - Failure state modifier  
4. **`.verdict-title`** - Main verdict text (e.g., "BIT-PERFECT")
5. **`.base-healed`** - Class for corrected/consensus bases (add manually if needed)
6. **`.stats-dashboard`** - Stats display component (generic styling provided)
7. **`.constraint-meters`** - Constraint visualization (styled via `.lab-surface`)

## CSS Variables for Mutation Reactivity

The theme exposes these CSS variables on `:root`:

- `--mutation` (0-1) - Scales with substitution error rate
- `--dropout` (0-1) - Scales with strand dropout rate
- `--coverage` (0-1) - Inverted read coverage (higher reads = lower value)

**Effects driven by mutation level:**
- `--infection-hue`: Shifts from green (120deg) to red (80deg)
- `--glitch-intensity`: Increases glitch frequency (0.5 to 2)
- `--spore-brightness`: Brightens floating particles (0.3 to 0.7)
- `--scanline-opacity`: Intensifies scanline noise (0.02 to 0.06)
- `--flicker-speed`: Accelerates title flicker (4s to 2s)

## Typography Stack

```css
/* Title (dripping horror font) */
font-family: 'Nosifer', cursive;

/* Headings, labels, UI */
font-family: 'Chakra Petch', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Data, DNA strings, terminal text */
font-family: 'Share Tech Mono', 'Courier New', monospace;
```

## Color Palette

| Variable      | Hex      | Usage                           |
|---------------|----------|---------------------------------|
| `--void`      | `#05020a` | Deep background                |
| `--necrosis`  | `#12081c` | Secondary dark backgrounds     |
| `--bile`      | `#39ff14` | Healthy/healed signals         |
| `--toxin`     | `#b6ff3b` | Active highlights              |
| `--infection` | `#ff1744` | Mutated/corrupted states       |
| `--spore`     | `#8a2be2` | Viral purple accents           |
| `--flesh`     | `#3a0d1f` | Dark red undertones            |
| `--text`      | `#e8ffe0` | Primary readable text          |
| `--muted`     | `#8fa88a` | Secondary text                 |

## Key Features

### 1. Atmospheric Effects
- **Heartbeat pulse**: 6s looping radial background pulse
- **Floating spores**: 30 layered particles drifting upward (25s cycle)
- **Scanlines + grain**: Fixed overlay with mutation-reactive opacity
- **Heavy vignette**: Radial gradient darkening edges
- **Vein overlay**: SVG data-URI organic lines from corners
- **Dripping ooze**: Top header edge pseudo-element drips

### 2. Interactive Elements

**Sliders (Virus Particle)**
- Spikey conic-gradient thumb with rotating animation
- Track changes from green to red based on value
- Hover: scales to 1.2x with intensified glow
- Active: scales to 1.4x with jitter animation
- Supports both WebKit and Mozilla

**Primary Button (Biohazard)**
- Flesh-to-infection gradient background
- Diagonal hazard stripe overlay
- Pulsing outer glow (2s loop)
- Hover: glitch jitter + ooze drip from bottom
- Active: press-down + red flash
- Disabled: slow contamination pulse

### 3. Panels (Petri Dishes)
- Organic uneven border-radius
- Bio-luminescent pulsing border (4s loop)
- Glowing corner brackets via pseudo-elements
- Faint bubbling texture (radial gradients)
- Hover: slight scale + border flare + micro-shake

### 4. DNA Base Colors
```css
A = #4ade80 (green)
C = #60a5fa (blue)
G = #fbbf24 (yellow)
T = #f87171 (red)
Mutated = #ff1744 (infection red + glitch shake)
Healed = #39ff14 (bile green + healing pulse)
```

### 5. Chromatic Aberration Glitch
Main title splits into red/cyan layers every ~4s:
- Requires `data-text="GENOME COMMIT"` attribute
- Red layer clips top 33% of text
- Cyan layer clips bottom 33% of text
- Offset animations create aberration effect

## Accessibility

- **Minimum font size**: 14px on mobile, 16px desktop
- **Contrast ratios**: All text meets WCAG 4.5:1 minimum
- **Focus indicators**: Visible on all interactive elements
- **Reduced motion**: Full support via `@media (prefers-reduced-motion: reduce)`
- **Keyboard navigation**: All controls accessible via tab

## Responsive Breakpoints

- **Desktop**: 1600px max-width container
- **Tablet**: 768px - single column sliders, stacked buttons
- **Mobile**: 360px - reduced padding, smaller fonts

## Performance

- **Always-running animations**: 5 total (heartbeat, spores, title flicker, panel pulse, indicator pulse)
- **Transform-only animations**: All motion uses GPU-accelerated properties
- **No layout shift**: Animations never trigger reflow
- **Overlay isolation**: `pointer-events: none` on all decorative layers

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile Safari 14+

**Features with fallbacks:**
- `backdrop-filter`: Graceful degradation to solid backgrounds
- `conic-gradient`: Thumb falls back to radial gradient
- `-webkit-background-clip`: Title gradient visible without clip

## Known Limitations

1. **Chromatic aberration** requires manual `data-text` attribute addition
2. **Healed bases** class (`.base-healed`) must be added by JS logic
3. **Verdict panel** assumed structure may need adjustment
4. **Stats dashboard** generic styling only - specific metrics not styled

## Customization

To adjust infection scaling sensitivity:

```css
:root {
  /* Reduce glitch intensity */
  --glitch-intensity: calc(0.5 + (var(--mutation) * 1.0)); /* was 1.5 */
  
  /* Limit hue shift */
  --infection-hue: calc(120 - (var(--mutation) * 30)); /* was 40 */
  
  /* Slow down flicker */
  --flicker-speed: calc(5s - (var(--mutation) * 1.5s)); /* was 4s-2s */
}
```

## Credits

**Concept**: Contaminated bio-lab terminal infected by mutating virus  
**Typography**: Google Fonts (Nosifer, Chakra Petch, Share Tech Mono)  
**Category**: Kiroween 2026 Frankenstein - combining Git + DNA storage  
**Approach**: Pure CSS, no HTML/JS restructuring, decorative elements only
