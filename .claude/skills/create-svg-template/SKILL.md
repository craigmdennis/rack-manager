---
name: create-svg-template
description: Use when adding a new rack device SVG template, creating device visualizations, or when the user mentions a new hardware product that needs a front-panel illustration for the rack manager app
---

# Create SVG Device Template

Generate product-accurate front-panel SVG templates for rack-mounted devices in the rack manager app.

## Process

```dot
digraph svg_template {
  rankdir=TB;
  node [shape=box];

  ask [label="1. Ask for reference image\nand product details"];
  study [label="2. Study reference image\nIdentify visual elements"];
  read [label="3. Read existing templates\nfor conventions"];
  create [label="4. Create template file\nin templates/ directory"];
  register [label="5. Register in\ntemplates/index.ts"];
  verify [label="6. Verify in browser"];

  ask -> study;
  study -> read;
  read -> create;
  create -> register;
  register -> verify;
}
```

### Step 1: Gather Reference

Ask the user:
- "Paste a photo or reference image of the device's front panel"
- Confirm product name, brand, and U-size

### Step 2: Study the Image

Identify visual elements from the reference photo:
- Port layouts (RJ45, SFP+, USB, etc.)
- Drive bays, ventilation patterns
- LED indicators, displays, buttons
- Branding, logos, labels
- Material/color (silver chassis vs dark steel vs plastic)

### Step 3: Read Existing Conventions

Before writing, read these files for current patterns:
- `rack-manager/src/components/SVG/templates/shared.tsx` -- shared components and port constants
- `rack-manager/src/components/Rack/rack-constants.ts` -- SVG_W (400), U_H (40.5), contentHeight()
- `rack-manager/src/components/SVG/templates/index.ts` -- the `BUILT_IN_TEMPLATES` table
- `rack-manager/src/components/SVG/matcher.ts` -- product-name patterns that suggest a template
- One or two existing templates similar to the target device

### Step 4: Create Template File

Create `rack-manager/src/components/SVG/templates/{device-name}.tsx`

**Template skeleton:**

```tsx
interface Props {
  width: number;   // Always 400 (SVG_W)
  height: number;  // From contentHeight(uSize)
  name: string;    // Device instance name
}

export function MyDeviceSVG({ width, height, name }: Props) {
  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={name}
    >
      <title>{name}</title>
      {/* chassis background */}
      <rect x={0} y={0} width={width} height={height} rx={2} fill="#1a1a1a" />
      {/* device-specific content */}
    </svg>
  );
}
```

**Rules:**
- Front panel only -- never draw rack ears, side panels, or rear views
- All dimensions in SVG coordinate space (400 wide, height from props)
- Hardcoded hex colors -- no CSS variables
- Scale internal elements proportionally using `height` prop
- Import PORT_W/PORT_H/PORT_GAP_X/PORT_GAP_Y from `shared.tsx` if drawing RJ45 ports
- Import UnifiDisplay from `shared.tsx` if drawing Ubiquiti-style LED screens
- Use `useId()` for SVG pattern defs to avoid ID collisions
- Include `role="img"`, `aria-label={name}`, and `<title>{name}</title>`
- Only accept `productName` prop if the template needs to vary behavior by model

**Color conventions:**
- Dark chassis: #1a1a1a, #1e1e1e, #222, #252525, #2a2a2a
- Silver/light chassis: #d4d4d4, #e0e0e0, #e8e8e8
- Ports: #222 fill, #333-#444 stroke
- Active LEDs: #4a4 / #5a5 (green), #4488ff (blue), #e8a020 (amber)
- USB 3.0 borders: #2266cc
- Text: #777 (primary), #555-#999 (secondary)

### Step 5: Register the Template

**5a. templates/index.ts** -- Import the component and add one line to `BUILT_IN_TEMPLATES`:
```typescript
import { MyDeviceSVG } from './my-device';

'my-device': { label: 'My Device', Component: MyDeviceSVG },
```
The key is the template id stored in `device.templateId`. The label appears in the device form's Front Panel picker. Every template receives `width`, `height`, `name` and `productName`.

**5b. matcher.ts** (optional) -- Add a pattern so the device form suggests the template from a product name. Position by specificity: specific models before generic brands.
```typescript
[/my-brand.*my-model/i, 'my-device'],
```

### Step 6: Verify

Ask the user to check the device in the browser. Common issues:
- Elements overflowing the viewBox (check height calculations)
- Ports too small or too large (compare with existing templates)
- Colors too similar, low contrast between adjacent elements

## Quick Reference

| Constant | Value | Source |
|----------|-------|--------|
| SVG width | 400 | rack-constants.ts SVG_W |
| Height per U | 40.5 (no gap) | rack-constants.ts U_H |
| Content height | uSize * 40.5 | contentHeight() |
| RJ45 port | 8 x 6 | shared.tsx PORT_W/PORT_H |
| Port gap | 2 x 2 | shared.tsx PORT_GAP_X/PORT_GAP_Y |

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Drawing rack ears or mounting flanges | Front panel only, always |
| Using CSS custom properties for colors | Use hardcoded hex values |
| Hardcoding height instead of using prop | All vertical dimensions must scale with `height` |
| Forgetting aria-label and title | Every template needs both for accessibility |
| Adding productName prop unnecessarily | Only pass it if the template varies behavior by model |
| Placing pattern too low in matcher priority | Specific models go before generic brand matches |

## In-app generation

The device form's "Generate with Claude" button produces a one-off SVG stored as data (`server/generate-svg.mjs`). Use this skill instead when the drawing should be a reviewed, reusable built-in template that scales to any U size.
