# Living ASCII Portrait (`Portrait-maker`)

An interactive **Living ASCII / Pixel Portrait** web experience that transforms portrait images into a high-contrast, animated monospace character grid on a pure black (`#000000`) canvas.

## Features

* **Luminance-to-ASCII Sampling:** Samples source images onto an offscreen HTML5 `<canvas>` and maps pixel brightness to a character ramp (` .:-=+*#%@`) with scramble glyphs during transition.
* **Sweep-In Reveal & Living Shimmer:** Characters cascade into place and gently pulse/shimmer over time using `requestAnimationFrame`.
* **Interactive Cursor Physics:** Moving the pointer across the portrait repels and scrambles nearby characters before they spring back into position.
* **Live Controls & Export:**
  * Upload or drag-and-drop custom portrait images
  * Replay animation on demand
  * Adjust character **Density** and **Contrast** sliders
  * Toggle **Circle Crop** for circular portrait framing
  * Switch color tints (**White**, **Amber**, **Matrix**)
  * Export snapshots as **PNG**

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/DIVYANSH327/Portrait-maker.git](https://github.com/DIVYANSH327/Portrait-maker.git)
   cd Portrait-maker
