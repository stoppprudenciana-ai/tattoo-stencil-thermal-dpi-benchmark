# Tattoo Thermal Stencil DPI, Line-Width & Multi-Sheet Overlap Benchmark

**203 DPI (Phomemo / OZER) vs. 300 DPI (Brother PocketJet PJ-883) vs. 600+ DPI Piezo Inkjet (Epson EcoTank Stencil Ink)**

An engineering benchmark, mathematical specification, and zero-dependency Node.js / Browser calculator for converting client reference photos into smear-free thermal tattoo stencils and true-to-size (`1×1` to `5×5`) multi-sheet tiled PDFs.

> **Interactive Web Tools (Zero Login Required):**
> - **Free 1:1 Multi-Sheet & Dimension Calculator:** [tattoostencilmakerai.com/tattoo-size-calculator](https://www.tattoostencilmakerai.com/tattoo-size-calculator)
> - **Photo-to-Stencil Converter (Outline · Standard · 4K Micro-Hatching):** [tattoostencilmakerai.com/photo-to-tattoo-stencil](https://www.tattoostencilmakerai.com/photo-to-tattoo-stencil)
> - **Stencora AI Web Studio:** [tattoostencilmakerai.com](https://www.tattoostencilmakerai.com)

---

## 1. Why Standard Edge Filters Fail on Spirit Thermal Transfer Paper

Consumer "photo-to-sketch" filters treat tattoo stencils like grayscale screen illustrations. When fed into a direct-thermal stencil printer loaded with **Spirit Classic Thermal** (purple hectograph carbon wax carrier), three physical failure modes occur:

1. **Thermal Wax Bloom ($\Delta_{\text{bloom}}$):** Thermal printheads heat discrete ceramic resistors arranged at $203\text{ DPI}$ ($8\text{ dots/mm}$) or $300\text{ DPI}$ ($11.81\text{ dots/mm}$). Residual heat spreads laterally by $0.06\text{–}0.11\text{ mm}$ into adjacent wax, causing parallel shading lines spaced closer than $0.34\text{ mm}$ ($300\text{ DPI}$) or $0.50\text{ mm}$ ($203\text{ DPI}$) to fuse into an unreadable purple puddle when pressed onto skin coated with stencil gel (*Stencil Stuff* / *Electrum*).
2. **Solid-Black Resistor Overheating:** Contiguous black fills wider than $1.8\text{–}2.2\text{ mm}$ keep thermal heating elements energized across consecutive scanlines. This over-liquefies the purple carbon layer, wrinkling the tissue carrier and smearing carbon across surrounding fine contours.
3. **Greyscale Threshold Collapse:** Direct thermal hardware is physically **1-bit binary** (wax transfers or does not transfer; intermediate voltages produce unstable, patchy transfers that wipe off after the first green-soap pass). Smooth portrait shadows must therefore be encoded structurally via **directional micro-hatching** rather than mid-grey washes.

---

## 2. Studio Hardware Benchmark: 203 DPI vs. 300 DPI vs. EcoTank Stencil Ink

Measured across identical portrait, wildlife fur, and fine-line botanical test plates on genuine **Spirit Classic Thermal** ($8.5 \times 11\text{ in}$) and **Pacon Tracing Paper**:

| Metric / Physical Parameter | 203 DPI Cordless Thermal (`Phomemo M08F / TP31`, `OZER`) | 300 DPI Pro Thermal (`Brother PocketJet PJ-773 / PJ-883`) | Piezo Stencil Inkjet (`Epson EcoTank ET-2850` + Methyl Violet Ink) |
| :--- | :--- | :--- | :--- |
| **Native Dot Pitch ($p = 25.4 / \text{DPI}$)** | `0.1251 mm / px` | `0.0847 mm / px` | `0.0423 mm / px` (at `600 DPI` raster) |
| **Lateral Wax / Ink Bloom ($\Delta_{\text{bloom}}$)** | `±0.09 mm` on Spirit paper | `±0.06 mm` on Spirit paper | `±0.02 mm` on Pacon tracing sheet |
| **Min Reliable Contour Stroke** | `3 px` (`0.38 mm` · `5RL` standard) | `3 px` (`0.25 mm` · `3RL` tight bugpin) | `4 px @ 600 DPI` (`0.17 mm` · `1RL` micro-realism) |
| **Min Smear-Free Inter-Line Gap** | `4 px` (`0.50 mm`) | `4 px` (`0.34 mm`) | `4 px @ 600 DPI` (`0.17 mm`) |
| **Max Contiguous Black Fill Before Smear** | `1.8 mm` (must hollow interior) | `2.2 mm` (must hollow interior) | `6.0 mm` (damp paper curl above `6 mm`) |
| **Optimal Stencil Mode** | `Outline` (`1024px`) or `Standard` (`2048px`) | `Standard` (`2048px`) or `Hatching` (`2048px / 4K`) | `4K Hatching` (`4096px`) |

### Needle Grouping to Pixel Stroke Lookup Table

| Needle Grouping | Typical Soldered Diameter | Recommended Stroke (`203 DPI`) | Recommended Stroke (`300 DPI`) | Min Parallel Hatching Pitch (`300 DPI`) |
| :--- | :--- | :--- | :--- | :--- |
| **1RL / 3RL Bugpin (`#08` / `0.25mm`)** | `0.25 – 0.35 mm` | *Not recommended (aliased)* | `3 px` (`0.25 mm`) | `7 px` center-to-center (`0.59 mm`) |
| **3RL / 5RL Standard (`#10` / `0.30mm`)** | `0.40 – 0.55 mm` | `3 – 4 px` (`0.38 – 0.50 mm`) | `4 – 5 px` (`0.34 – 0.42 mm`) | `9 px` center-to-center (`0.76 mm`) |
| **7RL / 9RL Traditional (`#12` / `0.35mm`)** | `0.65 – 0.85 mm` | `6 px` (`0.75 mm`) | `8 – 9 px` (`0.68 – 0.76 mm`) | `13 px` center-to-center (`1.10 mm`) |
| **7M1 / 9CM Soft-Edge Whip Shading** | Tonal zone boundary | Dashed contour (`4 px` dash / `5 px` gap) | Micro-hatching (`3 px` line / `5 px` gap) | `8 px` directional cross-hatch (`0.68 mm`) |

---

## 3. Morphological Solid-Black Fill Hollowing

When converting high-contrast photographs (e.g., black clothing, pupils, dense animal shadows, neo-traditional fills), raw luminance thresholding creates large contiguous dark regions $B \subset \mathbb{Z}^2$.

To prevent thermal printhead overheating while preserving exact outer anatomical boundaries for the artist's liner needle, we apply **morphological boundary extraction** (1-tap black-fill hollowing in [Stencora AI](https://www.tattoostencilmakerai.com)):

$$\text{Hollow}(B) = \bigl(B \setminus (B \ominus K_r)\bigr) \cup \bigl(\mathcal{H}_{\theta,\lambda}(B \ominus K_{r + \delta})\bigr)$$

Where:
- $B \ominus K_r$ is binary morphological erosion with a disk structuring element $K_r$ of radius $r = \lceil w_{\text{contour}} / p \rceil$ (e.g. $r = 4\text{ px} \approx 0.34\text{ mm}$ at $300\text{ DPI}$), leaving a crisp outer boundary ring $B \setminus (B \ominus K_r)$.
- $\delta$ is a clean breathing buffer ($4\text{–}6\text{ px}$) inside the contour ring so the artist can clearly distinguish the primary structural outline from interior fill markers.
- $\mathcal{H}_{\theta,\lambda}$ is an optional sparse interior indicator (either completely white hollow space with a subtle `"X"` fill marker or sparse $\lambda = 12\text{ px}$ pitch hatching) that drops thermal duty cycle below $18\%$ while keeping dark zones unmistakable on skin.

---

## 4. Exact 1:1 Multi-Sheet Tiling Math (`1×1` to `5×5` with `10mm` Overlap Seams)

A single `A4` (`210 × 297 mm`) or `US Letter` (`215.9 × 279.4 mm`) thermal sheet cannot fit full-arm sleeves, back pieces, or thigh wraps in one pass. Simply scaling the image to "Fit to Page" destroys physical centimeter calibration, while zero-overlap edge slicing causes misalignment gaps when taping curved stencil sheets around an arm or ribcage.

### Mathematical Formulation

Given target physical tattoo dimensions $(W_{\text{mm}}, H_{\text{mm}})$, paper size $(P_w, P_h)$, printer hardware safe margin $m$ (default `6 mm`), and seam overlap $s$ (default `10 mm`):

1. **Effective Printable Sheet Span:**
   $$P_{w,\text{eff}} = P_w - 2m, \qquad P_{h,\text{eff}} = P_h - 2m$$
   *(For ISO A4 with $m = 6\text{ mm}$: $P_{w,\text{eff}} = 198\text{ mm}$, $P_{h,\text{eff}} = 285\text{ mm}$.)*

2. **Net Advance Step per Additional Sheet:**
   $$\Delta_x = P_{w,\text{eff}} - s, \qquad \Delta_y = P_{h,\text{eff}} - s$$
   *(With $s = 10\text{ mm}$ overlap: $\Delta_x = 188\text{ mm}$, $\Delta_y = 275\text{ mm}$.)*

3. **Required Tile Grid $(N_x \times N_y)$:**
   $$N_x = \begin{cases} 1 & \text{if } W_{\text{mm}} \le P_{w,\text{eff}} \\ \left\lceil \dfrac{W_{\text{mm}} - s}{P_{w,\text{eff}} - s} \right\rceil & \text{otherwise} \end{cases}, \qquad N_y = \begin{cases} 1 & \text{if } H_{\text{mm}} \le P_{h,\text{eff}} \\ \left\lceil \dfrac{H_{\text{mm}} - s}{P_{h,\text{eff}} - s} \right\rceil & \text{otherwise} \end{cases}$$

4. **Exact Crop Window for Tile $(i, j)$ ($i \in [0, N_x-1],\ j \in [0, N_y-1]$):**
   $$x_0(i) = i \cdot \Delta_x, \quad x_1(i) = \min\bigl(W_{\text{mm}},\ x_0(i) + P_{w,\text{eff}}\bigr)$$
   $$y_0(j) = j \cdot \Delta_y, \quad y_1(j) = \min\bigl(H_{\text{mm}},\ y_0(j) + P_{h,\text{eff}}\bigr)$$

Every shared seam $[x_0(i+1),\, x_1(i)]$ has an exact width of $10.00\text{ mm}$ (`118 px` at `300 DPI`), providing room for corner `+` registration crosshairs and surgical tape alignment before applying the stencil to skin.

### Studio Placement Pixel & Multi-Sheet Lookup Table (`300 DPI`, ISO A4, `6mm` Margin, `10mm` Overlap)

| Anatomical Placement | Physical Size (`cm`) | Physical Size (`in`) | Exact `300 DPI` Matrix (`px`) |Exact `203 DPI` Matrix (`px`) | A4 Grid (`10mm` Overlap) | Total Sheets |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| **Fine-Line Wrist / Ankle** | `6 × 8 cm` | `2.4 × 3.1 in` | `709 × 945 px` | `480 × 639 px` | `1×1` | `1` |
| **Outer Forearm / Calf Panel** | `14 × 26 cm` | `5.5 × 10.2 in` | `1654 × 3071 px` | `1119 × 2078 px` | `1×1` | `1` |
| **Half Sleeve / Deltoid Cap** | `19 × 28 cm` | `7.5 × 11.0 in` | `2244 × 3307 px` | `1519 × 2238 px` | `1×1` | `1` |
| **Outer Thigh Statement Piece** | `22 × 36 cm` | `8.7 × 14.2 in` | `2598 × 4252 px` | `1758 × 2877 px` | `2×2` | `4` |
| **Full Arm Sleeve (Tapered Wrap)** | `24 × 52 cm` | `9.4 × 20.5 in` | `2835 × 6142 px` | `1918 × 4156 px` | `2×2` | `4` |
| **Full Leg Sleeve** | `32 × 74 cm` | `12.6 × 29.1 in` | `3780 × 8740 px` | `2557 × 5914 px` | `2×3` | `6` |
| **Full Back Torso Masterpiece** | `42 × 62 cm` | `16.5 × 24.4 in` | `4961 × 7323 px` | `3357 × 4955 px` | `3×3` | `9` |

*(You can compute custom dimensions interactively in the browser with the [Tattoo Size & Multi-Sheet Calculator](https://www.tattoostencilmakerai.com/tattoo-size-calculator) or run the CLI utility included in this repository.)*

---

## 5. Quick Start — `stencil-dpi-calculator.js` (CLI & ESM Library)

Zero dependencies. Runs in Node.js `>= 18` and modern browsers.

### CLI Usage

```bash
# Run built-in mathematical verification assertions
node stencil-dpi-calculator.js --self-test

# Calculate a 24 × 52 cm full-sleeve stencil at 300 DPI on A4 with 10mm overlap seams
node stencil-dpi-calculator.js --width 24 --height 52 --unit cm --paper A4 --dpi 300 --overlap 10
```

### Programmatic ESM Usage

```js
import { calculateStencilPlan } from './stencil-dpi-calculator.js';

const plan = calculateStencilPlan({
  width: 16.5,
  height: 24.4,
  unit: 'inch',
  dpi: 300,
  paper: 'LETTER',
  marginMm: 6,
  overlapMm: 10,
});

console.log(plan.canvasPixels); // { dpi: 300, widthPx: 4950, heightPx: 7320, megapixels: 36.23 }
console.log(plan.grid);         // { columns: 3, rows: 3, label: '3x3', totalSheets: 9, ... }
console.log(plan.tiles[0]);     // Sheet A1 exact millimeter & pixel crop coordinates + overlap edges
```

---

## 6. Production Web Workflow

If you prefer an interactive browser studio rather than scripting your own image pipeline, [Stencora AI](https://www.tattoostencilmakerai.com) implements this full thermal calibration stack directly on the web (no App Store install required):

- **[Photo-to-Tattoo-Stencil Engine](https://www.tattoostencilmakerai.com/photo-to-tattoo-stencil):** `Outline` (`1024px`), `Standard` (`2048px`), and `4K Micro-Hatching` (`4096px`) modes with 1:1 locked facial/anatomical geometry.
- **Retouch Studio:** Apple Pencil pressure brush/eraser with primary-outline protection and **1-tap solid-black fill hollowing**.
- **True-to-Size PDF & `4×4` Body-Curve Warp:** Automatic horizontal mirror flip, cylindrical forearm/calf taper compensation, and `1×1` to `5×5` multi-sheet `300 DPI` PDF export with `10mm` overlap seams and registration crosshairs.

## License

MIT © [Stencora AI](https://www.tattoostencilmakerai.com)
