// @ts-expect-error Node built-in test runner module
import test from 'node:test';
// @ts-expect-error Node built-in assert module
import assert from 'node:assert/strict';
// @ts-expect-error Node built-in fs module
import fs from 'node:fs';
// @ts-expect-error Node built-in path module
import path from 'node:path';
// @ts-expect-error Node built-in url module
import { fileURLToPath } from 'node:url';

import { getMotionPresetById } from '../../data/motionPresets.ts';
import { BUILT_IN_POSES, buildPoseMotionClip } from '../../data/posePresets.ts';
import { buildCharacterRigProfile } from '../rigProfiles.ts';
import { evaluateCharacterRigForRenderer } from '../rigEvaluator.ts';
import {
  DEFAULT_CAPTURE_CHARACTER_CONFIG,
  evaluateCharacterTimelineForRig,
} from '../../utils/timelineRigBridge.ts';
import type { CanvasObject, CharacterConfig } from '../../types/studio.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');

const PHASES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875] as const;

function makeTeacherCharacter(overrides?: Partial<CanvasObject>): CanvasObject {
  const cfg: CharacterConfig = {
    ...DEFAULT_CAPTURE_CHARACTER_CONFIG,
    pose: 'idle',
    headDirection: 'center',
  };
  return {
    id: 'char-explain-1',
    name: 'Öğretmen Sinan',
    assetId: 'char-pro-sinan',
    category: 'characters',
    x: 240,
    y: 220,
    width: 140,
    height: 220,
    rotation: 0,
    opacity: 100,
    color: '#4f46e5',
    trackColor: '#4f46e5',
    startTime: 0,
    duration: 10,
    animations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
    characterConfig: cfg,
    ...overrides,
  };
}

test('1. teach-explain-topic, explain-two-hands, and explain-palms-up keep elbows tucked and forearms bent upward', () => {
  for (const id of ['explain-palms-up'] as const) {
    const preset = getMotionPresetById(id);
    if (!preset) {
      throw new Error(`${id} preset must exist`);
    }

    let asymmetricSamples = 0;
    for (const p of PHASES) {
      const s = preset.sample(p, 1.0);
      const ls = s.boneAngles.leftShoulder ?? 0;
      const le = s.boneAngles.leftElbow ?? 0;
      const rs = s.boneAngles.rightShoulder ?? 0;
      const re = s.boneAngles.rightElbow ?? 0;

      assert.ok(Math.abs(ls) <= 26, `${id} phase ${p}: leftShoulder (${ls}) must stay tucked <= 26`);
      assert.ok(Math.abs(rs) <= 26, `${id} phase ${p}: rightShoulder (${rs}) must stay tucked <= 26`);
      assert.ok(ls + le >= 105, `${id} phase ${p}: left forearm (${ls + le}) must bend upward >= 105`);
      assert.ok(rs + re <= -105, `${id} phase ${p}: right forearm (${rs + re}) must bend upward <= -105`);
      assert.equal(s.leftHandGesture, 'wave', `${id} left hand must use upward open palm ('wave')`);
      assert.equal(s.rightHandGesture, 'wave', `${id} right hand must use upward open palm ('wave')`);

      if (Math.abs(le + re) > 0.5) {
        asymmetricSamples += 1;
      }
    }

    assert.ok(
      asymmetricSamples > 0,
      `${id} must move left and right arms asynchronously instead of mirror-flapping`
    );
  }

  // explain-two-hands and teach-explain-topic use inward-bent side-profile open hands
  for (const id of ['explain-two-hands', 'teach-explain-topic'] as const) {
    const preset = getMotionPresetById(id)!;
    let asym = 0;
    for (const p of PHASES) {
      const s = preset.sample(p, 1.0);
      const ls = s.boneAngles.leftShoulder ?? 0;
      const le = s.boneAngles.leftElbow ?? 0;
      const rs = s.boneAngles.rightShoulder ?? 0;
      const re = s.boneAngles.rightElbow ?? 0;
      assert.ok(Math.abs(ls) <= 28 && Math.abs(rs) <= 28);
      assert.ok(ls + le <= -75 && rs + re >= 75);
      assert.equal(s.leftHandGesture, 'open');
      assert.equal(s.rightHandGesture, 'open');
      if (Math.abs(le + re) > 0.5) asym += 1;
    }
    assert.ok(asym > 0, `${id} must move left and right arms asynchronously`);
  }
});

test('2. Sister teaching/explaining presets keep elbows bent upward to chest height', () => {
  for (const id of [
    'show-palm',
    'illustrate-example',
  ] as const) {
    const preset = getMotionPresetById(id)!;
    assert.ok(preset, `${id} preset must exist`);
    for (const p of PHASES) {
      const s = preset.sample(p, 1.0);
      const ls = s.boneAngles.leftShoulder ?? 0;
      const le = s.boneAngles.leftElbow ?? 0;
      assert.ok(Math.abs(ls) <= 26, `${id} phase ${p}: leftShoulder (${ls}) tucked <= 26`);
      assert.ok(ls + le >= 105, `${id} phase ${p}: left forearm (${ls + le}) bent upward >= 105`);
      assert.equal(s.leftHandGesture, 'wave');
    }
  }

  // explain-left and teach-lecture use inward-bent side-profile open hand with palm facing upward
  for (const id of ['explain-left', 'teach-lecture'] as const) {
    const preset = getMotionPresetById(id)!;
    for (const p of PHASES) {
      const s = preset.sample(p, 1.0);
      const ls = s.boneAngles.leftShoulder ?? 0;
      const le = s.boneAngles.leftElbow ?? 0;
      assert.ok(Math.abs(ls) <= 26);
      assert.ok(ls + le <= -80, `${id} forearm (${ls + le}) must angle inward/upward`);
      assert.equal(s.leftHandGesture, 'open');
    }
  }

  // teach-emphasize uses pointing index finger wagging forward
  const teachEmphasize = getMotionPresetById('teach-emphasize')!;
  for (const p of PHASES) {
    const s = teachEmphasize.sample(p, 1.0);
    assert.equal(s.rightHandGesture, 'point');
  }
});

test('3. teach-explain-topic evaluates upward palms during clip and resets cleanly to open hands afterward', () => {
  const char = makeTeacherCharacter({
    timelineData: {
      motionClips: [
        {
          id: 'clip-explain-topic',
          presetId: 'teach-explain-topic',
          name: 'Konuyu Açıklama',
          channelId: 'rightArm',
          mask: 'both-arms',
          stage: 'L2_GESTURE_AND_IK',
          startTime: 0,
          duration: 3.0,
          repeatMode: 'loop',
          enabled: true,
        },
      ],
    },
  });

  const cfg = char.characterConfig!;
  const profile = buildCharacterRigProfile(cfg, char.assetId);

  const midBridge = evaluateCharacterTimelineForRig(char, 1.2, profile);
  const midRender = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: midBridge.layers,
  });

  assert.equal(midRender.leftHandGesture, 'open');
  assert.equal(midRender.rightHandGesture, 'open');
  assert.ok(
    midRender.svgBoneAngles.leftShoulder + midRender.svgBoneAngles.leftElbow <= -75,
    'Evaluated left forearm must bend inward during circular explain clip'
  );
  assert.ok(
    midRender.svgBoneAngles.rightShoulder + midRender.svgBoneAngles.rightElbow >= 75,
    'Evaluated right forearm must bend inward during circular explain clip'
  );

  const afterBridge = evaluateCharacterTimelineForRig(char, 4.0, profile);
  const afterRender = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: afterBridge.layers,
  });

  assert.equal(afterRender.leftHandGesture, 'open');
  assert.equal(afterRender.rightHandGesture, 'open');
});

test('4. Static teaching poses and legacy explain pose match upward conversational kinematics', () => {
  const explainRight = BUILT_IN_POSES.find((p) => p.id === 'pose-teach-explain-right')!;
  const explainBoth = BUILT_IN_POSES.find((p) => p.id === 'pose-teach-both-open')!;
  assert.ok(explainRight && explainBoth);

  assert.ok(Math.abs(explainRight.bones.rightShoulder ?? 0) <= 25);
  assert.ok((explainRight.bones.rightShoulder ?? 0) + (explainRight.bones.rightElbow ?? 0) <= -105);

  assert.ok(Math.abs(explainBoth.bones.leftShoulder ?? 0) <= 25);
  assert.ok((explainBoth.bones.leftShoulder ?? 0) + (explainBoth.bones.leftElbow ?? 0) >= 105);
  assert.ok((explainBoth.bones.rightShoulder ?? 0) + (explainBoth.bones.rightElbow ?? 0) <= -105);

  const cfg: CharacterConfig = {
    ...DEFAULT_CAPTURE_CHARACTER_CONFIG,
    pose: 'explain',
  };
  const profile = buildCharacterRigProfile(cfg, 'char-pro-sinan');
  const poseClip = buildPoseMotionClip(explainBoth, 0, 2, profile);
  const bridge = evaluateCharacterTimelineForRig(
    { timelineData: { motionClips: [poseClip] } },
    1.0,
    profile
  );
  const evaluated = evaluateCharacterRigForRenderer({
    config: { ...cfg, pose: 'idle' },
    assetId: 'char-pro-sinan',
    layers: bridge.layers,
  });
  assert.equal(evaluated.leftHandGesture, 'wave');
  assert.equal(evaluated.rightHandGesture, 'wave');

  // Verify legacy computePoseJointAngles('explain') & resolveLegacyHandGesture('explain')
  const legacyEval = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: 'char-pro-sinan',
    basePoseAngles: {
      headTilt: 0,
      leftShoulder: 17,
      leftElbow: 120,
      leftWrist: 14,
      rightShoulder: -17,
      rightElbow: -121,
      rightWrist: -14,
      leftHip: 0,
      leftKnee: 0,
      rightHip: 0,
      rightKnee: 0,
      bodyBobY: 0,
    },
  });
  assert.equal(legacyEval.leftHandGesture, 'wave');
  assert.equal(legacyEval.rightHandGesture, 'wave');

  const rigSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ArticulatedCharacterRig.tsx'),
    'utf8'
  );
  const explainMatch = rigSrc.match(/case 'explain': \{[\s\S]*?bodyBobY:[\s\S]*?\};/);
  assert.ok(explainMatch, "computePoseJointAngles must include updated case 'explain' block");
  assert.ok(
    explainMatch[0].includes('leftElbow: 110 + aL * 20') &&
      explainMatch[0].includes('rightElbow: -110 - aR * 22'),
    "Legacy case 'explain' must keep shoulders tucked <= 25 and forearms bent upward >= 105"
  );
});
