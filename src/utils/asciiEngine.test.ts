import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASCII_RAMP,
  applyTonalCurve,
  buildParticlesFromPixels,
  computeCropRect,
  computePortraitMask,
  computeStageLayout,
  luminanceToChar,
  stepParticle,
  type AsciiParticle,
} from './asciiEngine';

test('computeCropRect isolates centered square in portrait and circle modes and preserves full image in full mode', () => {
  const portraitCrop = computeCropRect(1124, 797, 'portrait');
  assert.equal(portraitCrop.sw, portraitCrop.sh);
  assert.ok(portraitCrop.sw < 797 && portraitCrop.sw > 650);

  const circleCrop = computeCropRect(1124, 797, 'circle');
  assert.equal(circleCrop.sw, circleCrop.sh);
  assert.ok(Math.abs(circleCrop.sw - 797 * 0.915) < 0.01);

  const fullCrop = computeCropRect(1124, 797, 'full');
  assert.deepEqual(fullCrop, { sx: 0, sy: 0, sw: 1124, sh: 797 });
});

test('computePortraitMask preserves central face and torso while suppressing upper background corners', () => {
  // Face center should be fully preserved
  assert.ok(computePortraitMask(0.5, 0.28) > 0.95);
  // Chest / shoulders / bouquet center should be preserved
  assert.ok(computePortraitMask(0.45, 0.65) > 0.95);
  // Upper-left and upper-right wallpaper corners should melt to zero
  assert.equal(computePortraitMask(0.08, 0.12), 0);
  assert.equal(computePortraitMask(0.92, 0.12), 0);
  // Far-right edge pillow / sofa corner should melt to zero
  assert.equal(computePortraitMask(0.95, 0.7), 0);
});

test('applyTonalCurve maps extremes cleanly and increases chiaroscuro separation with higher contrast', () => {
  assert.equal(applyTonalCurve(0, 0, 0, 1.55), 0);
  assert.equal(applyTonalCurve(255, 255, 255, 1.55), 1);

  const lowContrastHigh = applyTonalCurve(185, 185, 185, 0.95);
  const highContrastHigh = applyTonalCurve(185, 185, 185, 1.65);
  assert.ok(highContrastHigh > lowContrastHigh);

  const lowContrastLow = applyTonalCurve(55, 55, 55, 0.95);
  const highContrastLow = applyTonalCurve(55, 55, 55, 1.65);
  assert.ok(highContrastLow < lowContrastLow);
});

test('luminanceToChar maps dark-to-bright across ASCII_RAMP', () => {
  assert.equal(luminanceToChar(0), ASCII_RAMP[0]);
  assert.equal(luminanceToChar(1), ASCII_RAMP[ASCII_RAMP.length - 1]);
  assert.equal(luminanceToChar(0.99), '@');
});

test('buildParticlesFromPixels applies portrait/circle masking and blooms top-down', () => {
  const layout = computeStageLayout(1440, 900, 1, 48, 'portrait');
  const totalPixels = layout.cols * layout.rows;
  const rgba = new Uint8ClampedArray(totalPixels * 4);

  for (let i = 0; i < totalPixels; i++) {
    rgba[i * 4] = 235;
    rgba[i * 4 + 1] = 235;
    rgba[i * 4 + 2] = 235;
    rgba[i * 4 + 3] = 255;
  }

  const portraitParticles = buildParticlesFromPixels(rgba, layout, {
    contrast: 1.5,
    framing: 'portrait',
    seed: 100,
  });
  const circleParticles = buildParticlesFromPixels(rgba, layout, {
    contrast: 1.5,
    framing: 'circle',
    seed: 100,
  });
  const fullParticles = buildParticlesFromPixels(rgba, layout, {
    contrast: 1.5,
    framing: 'full',
    seed: 100,
  });

  // Portrait mask trims upper background more tightly than circle, and circle trims more than full
  assert.ok(portraitParticles.length > 0);
  assert.ok(portraitParticles.length < circleParticles.length);
  assert.ok(circleParticles.length < fullParticles.length);

  // Top-center crown resolves earlier than bottom edge
  const topParticles = portraitParticles.filter((p) => p.ty < layout.offsetY + layout.renderH * 0.25);
  const bottomParticles = portraitParticles.filter((p) => p.ty > layout.offsetY + layout.renderH * 0.8);
  assert.ok(topParticles.length > 0 && bottomParticles.length > 0);
  const avgTopDelay = topParticles.reduce((acc, p) => acc + p.delay, 0) / topParticles.length;
  const avgBottomDelay = bottomParticles.reduce((acc, p) => acc + p.delay, 0) / bottomParticles.length;
  assert.ok(avgTopDelay < avgBottomDelay, 'Top crown should bloom earlier than bottom edge');
});

test('stepParticle hides before delay, repels away from active pointer, and springs back', () => {
  const particle: AsciiParticle = {
    x: 200,
    y: 200,
    tx: 200,
    ty: 200,
    vx: 0,
    vy: 0,
    char: '@',
    charIndex: ASCII_RAMP.length - 1,
    lum: 0.9,
    delay: 300,
    phase: 0,
    shimmerSpeed: 0.003,
  };

  const early = stepParticle(particle, 0, 100, 100, { x: -999, y: -999, active: false }, 95, false);
  assert.equal(early.visible, false);

  const repelled = stepParticle(
    particle,
    0,
    1800,
    1800,
    { x: 180, y: 200, active: true },
    95,
    false,
  );
  assert.equal(repelled.visible, true);
  assert.ok(particle.x > 200);

  const peakX = particle.x;
  for (let step = 0; step < 30; step++) {
    stepParticle(
      particle,
      0,
      1800 + step * 16,
      1800 + step * 16,
      { x: 180, y: 200, active: false },
      95,
      false,
    );
  }
  assert.ok(Math.abs(particle.x - 200) < Math.abs(peakX - 200));
});
