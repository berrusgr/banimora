// @ts-expect-error Node built-in test runner module
import test from 'node:test';
// @ts-expect-error Node built-in assert module
import assert from 'node:assert/strict';

import {
  computeAdditiveLifeLayer,
  computeContinuousBlinkAmount,
  computeDicebearHeadParallax,
  computeParametricBrowOffset,
  computeSpeechVisemeEnergy,
  isEnhancedRigPilot,
} from '../enhancedRigPilot.ts';
import {
  buildSmoothBentArmPath,
  buildSmoothBentLegPath,
  computeHandPalmScaleX,
  computeSecondaryMotionSway,
} from '../smoothLimbDeformer.ts';

test('1. Feature flag enables enhanced rig for supported characters and excludes unsupported robot', () => {
  assert.equal(isEnhancedRigPilot('char-pro-sinan'), true);
  assert.equal(isEnhancedRigPilot('char-pro-elvan'), true);
  assert.equal(isEnhancedRigPilot(undefined), true);
  assert.equal(isEnhancedRigPilot('char-robot-mira'), false);
});

test('2. Faz 1 additive life layer is strictly zero at t=0 and produces subtle breathing + overlap when animating', () => {
  const atZero = computeAdditiveLifeLayer(0, false, 0);
  assert.equal(atZero.bodyBobY, 0);
  assert.equal(atZero.neckDeg, 0);
  assert.equal(atZero.headDeg, 0);
  assert.equal(atZero.leftShoulderDeg, 0);

  const mid = computeAdditiveLifeLayer(1.2, false, 0);
  assert.ok(Math.abs(mid.bodyBobY) > 0 && Math.abs(mid.bodyBobY) <= 2.0);
  assert.ok(Math.abs(mid.leftShoulderDeg) > 0 && Math.abs(mid.leftShoulderDeg) <= 2.0);
  assert.equal(mid.leftShoulderDeg, -mid.rightShoulderDeg);

  const speaking = computeAdditiveLifeLayer(1.2, true, 1.0);
  assert.ok(speaking.headDeg > mid.headDeg, 'Speech energy should add subtle head emphasis');
});

test('3. Faz 2 continuous Dicebear head parallax shifts nose > eyes > brows and foreshortens far eye', () => {
  const center = computeDicebearHeadParallax('center');
  assert.equal(center.noseShiftX, 0);
  assert.equal(center.leftEyeScaleX, 1);
  assert.equal(center.rightEyeScaleX, 1);

  const right = computeDicebearHeadParallax('right');
  assert.ok(right.noseShiftX > right.eyesShiftX, 'Nose must shift more than eyes for 3/4 parallax');
  assert.ok(right.eyesShiftX > right.browShiftX, 'Eyes must shift slightly more than brows');
  assert.ok(right.rightEyeScaleX < 1, 'Far (right) eye must slightly foreshorten when looking right');
  assert.equal(right.leftEyeScaleX, 1);
  assert.ok(right.gazeLeadX > 0, 'Pupils should lead the head turn');

  const halfLeft = computeDicebearHeadParallax('center', -0.5);
  assert.ok(halfLeft.noseShiftX < 0 && Math.abs(halfLeft.noseShiftX) < Math.abs(right.noseShiftX));
  assert.ok(halfLeft.leftEyeScaleX < 1 && halfLeft.leftEyeScaleX > right.rightEyeScaleX);
});

test('4. Faz 3 smooth asymmetric blink curve and viseme-driven brow lift', () => {
  assert.equal(computeContinuousBlinkAmount(0), 0);
  assert.equal(computeContinuousBlinkAmount(1.0), 0);
  // During close phase (3.38..3.435)
  const closing = computeContinuousBlinkAmount(3.41);
  assert.ok(closing > 0 && closing < 1, `Expected intermediate closing blink, got ${closing}`);
  // During hold (3.435..3.46)
  assert.equal(computeContinuousBlinkAmount(3.445), 1);
  // During open phase (3.46..3.555)
  const opening = computeContinuousBlinkAmount(3.50);
  assert.ok(opening > 0 && opening < 1, `Expected intermediate opening blink, got ${opening}`);
  // After blink completes
  assert.equal(computeContinuousBlinkAmount(3.57), 0);

  const wideEnergy = computeSpeechVisemeEnergy('open_wide');
  const closedEnergy = computeSpeechVisemeEnergy('closed');
  assert.ok(wideEnergy > closedEnergy);

  const neutralQuiet = computeParametricBrowOffset('neutral', closedEnergy);
  const neutralSpeaking = computeParametricBrowOffset('neutral', wideEnergy);
  assert.ok(
    neutralSpeaking.offsetY < neutralQuiet.offsetY,
    'Speaking viseme energy should lift eyebrows upward (negative Y)'
  );
});

test('5. Faz 4 & 5 smooth bent arm path stays continuous across straight and 120-deg bends', () => {
  const straight = buildSmoothBentArmPath({
    shoulderX: 131,
    shoulderY: 80,
    elbowX: 133.5,
    elbowY: 118,
    forearmLen: 41,
    elbowAngleDeg: 0,
  });
  assert.ok(straight.sleevePath.startsWith('M') && straight.sleevePath.endsWith('Z'));
  assert.equal(straight.wristX, 133.5);
  assert.equal(straight.wristY, 159);

  const bent = buildSmoothBentArmPath({
    shoulderX: 131,
    shoulderY: 80,
    elbowX: 133.5,
    elbowY: 118,
    forearmLen: 41,
    elbowAngleDeg: -120,
  });
  assert.ok(bent.sleevePath.includes('Q'), 'Bent arm must use smooth quadratic joint curves');
  assert.ok(
    bent.creaseOpacity > straight.creaseOpacity,
    'Elbow fabric crease opacity must increase as bend deepens'
  );
  assert.ok(bent.wristY < 118, 'Upward -120 deg bend must place wrist above elbow');
  assert.ok(bent.wristX > 133.5, 'Upward -120 deg bend must place wrist on right side');
});

test('6. Faz 7 palm rotation foreshortening stays bounded in [0.85, 1.0]', () => {
  assert.equal(computeHandPalmScaleX(0, 0), 1);
  const twisted = computeHandPalmScaleX(28, 125);
  assert.ok(twisted >= 0.85 && twisted < 1, `Expected subtle foreshortening, got ${twisted}`);
});

test('7. Wave 3 smooth bent leg path and deterministic secondary motion sway', () => {
  const bentLeg = buildSmoothBentLegPath({
    hipX: 89,
    hipY: 168,
    kneeX: 89,
    kneeY: 246,
    shinLen: 68,
    kneeAngleDeg: 65,
  });
  assert.ok(bentLeg.sleevePath.includes('Q'));
  assert.ok(bentLeg.creaseOpacity > 0.25);

  assert.equal(computeSecondaryMotionSway(0, 0), 0);
  const swayA = computeSecondaryMotionSway(1.5, -2.0);
  const swayB = computeSecondaryMotionSway(1.5, -2.0);
  assert.equal(swayA, swayB, 'Secondary motion must be 100% deterministic for scrubbing & export');
  assert.ok(Math.abs(swayA) <= 4.0);
});
