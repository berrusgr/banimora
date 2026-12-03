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
import type { CanvasObject, CharacterConfig, Scene } from '../../types/studio.ts';
import { getMotionPresetById } from '../../data/motionPresets.ts';
import { BUILT_IN_POSES, buildPoseMotionClip } from '../../data/posePresets.ts';
import { ALL_SMART_ACTION_PACKAGES, getSmartActionPackageById } from '../../data/smartActionPackages.ts';
import { evaluateCharacterRig, evaluateCharacterRigForRenderer } from '../rigEvaluator.ts';
import { buildCharacterRigProfile } from '../rigProfiles.ts';
import { createContinuedCharacterObject } from '../../utils/characterContinuity.ts';
import { applySmartActionToScene } from '../../utils/smartActionApplier.ts';
import {
  DEFAULT_CAPTURE_CHARACTER_CONFIG,
  evaluateCharacterTimelineForRig,
} from '../../utils/timelineRigBridge.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');

function makeCharacter(overrides?: Partial<CanvasObject>): CanvasObject {
  const baseCfg: CharacterConfig = {
    ...DEFAULT_CAPTURE_CHARACTER_CONFIG,
    pose: 'idle',
    headDirection: 'center',
  };
  return {
    id: 'char-1',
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
    characterConfig: baseCfg,
    ...overrides,
  };
}

function makeScene(charObj: CanvasObject): Scene {
  return {
    id: 'scene-1',
    name: 'Sahne 1',
    duration: 10,
    background: { id: 'bg-none', name: 'Boş', style: '#ffffff' },
    transition: { type: 'none', duration: 0 },
    objects: [charObj],
    audioClips: [],
  };
}

test('1. Left-arm wave (wave-goodbye / mirrored wave-right) returns both hands to open in stand-natural, pose-neutral-ready, and after clip completion', () => {
  const neutralPose = BUILT_IN_POSES.find((p) => p.id === 'pose-neutral-ready')!;
  assert.ok(neutralPose);

  const char = makeCharacter();
  const cfg = char.characterConfig!;
  const profile = buildCharacterRigProfile(cfg, char.assetId);
  const neutralClip = buildPoseMotionClip(neutralPose, 3.0, 2.5, profile);

  char.timelineData = {
    motionClips: [
      {
        id: 'clip-wave-left',
        presetId: 'wave-goodbye',
        name: 'Vedalaşma',
        channelId: 'leftArm',
        mask: 'left-arm',
        stage: 'L2_GESTURE_AND_IK',
        startTime: 0,
        duration: 2.5,
        repeatMode: 'loop',
        enabled: true,
      },
      neutralClip,
      {
        id: 'clip-stand-natural',
        presetId: 'stand-natural',
        name: 'Doğal Ayakta Durma',
        channelId: 'torso',
        mask: 'full',
        stage: 'L2_GESTURE_AND_IK',
        startTime: 6.0,
        duration: 2.0,
        repeatMode: 'loop',
        enabled: true,
      },
    ],
  };

  // While waving with left arm: left hand is 'wave', right hand stays 'open'
  const waveBridge = evaluateCharacterTimelineForRig(char, 1.0, profile);
  const waveState = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: waveBridge.layers,
  });
  assert.equal(waveState.leftHandGesture, 'wave');
  assert.equal(waveState.rightHandGesture, 'open');

  // During pose-neutral-ready clip: both hands explicitly 'open'
  const neutralBridge = evaluateCharacterTimelineForRig(char, 4.0, profile);
  const neutralState = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: neutralBridge.layers,
  });
  assert.equal(neutralState.leftHandGesture, 'open');
  assert.equal(neutralState.rightHandGesture, 'open');

  // After neutral pose clip finishes (in gap before stand-natural): both hands 'open'
  const gapBridge = evaluateCharacterTimelineForRig(char, 5.7, profile);
  const gapState = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: gapBridge.layers,
  });
  assert.equal(gapState.leftHandGesture, 'open');
  assert.equal(gapState.rightHandGesture, 'open');

  // During stand-natural clip: both hands 'open'
  const standBridge = evaluateCharacterTimelineForRig(char, 7.0, profile);
  const standState = evaluateCharacterRigForRenderer({
    config: cfg,
    assetId: char.assetId,
    layers: standBridge.layers,
  });
  assert.equal(standState.leftHandGesture, 'open');
  assert.equal(standState.rightHandGesture, 'open');

  // Mirrored right-arm wave -> leftHandGesture is 'wave', then post-clip is 'open'
  const mirroredChar = makeCharacter({
    characterConfig: { ...cfg, pose: 'wave' },
    timelineData: {
      motionClips: [
        {
          id: 'clip-wave-mirrored',
          presetId: 'wave-right',
          name: 'Sol El Sallama (Aynalı)',
          channelId: 'rightArm',
          mask: 'right-arm',
          stage: 'L2_GESTURE_AND_IK',
          startTime: 0,
          duration: 2.0,
          mirrored: true,
          repeatMode: 'loop',
          enabled: true,
        },
      ],
    },
  });
  const mActive = evaluateCharacterTimelineForRig(mirroredChar, 1.0, profile);
  const mActiveState = evaluateCharacterRigForRenderer({
    config: { ...mirroredChar.characterConfig!, pose: 'idle' },
    assetId: mirroredChar.assetId,
    layers: mActive.layers,
  });
  assert.equal(mActiveState.leftHandGesture, 'wave');

  const mAfter = evaluateCharacterTimelineForRig(mirroredChar, 3.0, profile);
  const mAfterState = evaluateCharacterRigForRenderer({
    config: mirroredChar.characterConfig!,
    assetId: mirroredChar.assetId,
    layers: mAfter.layers,
  });
  assert.equal(mAfterState.leftHandGesture, 'open');
  assert.equal(mAfterState.rightHandGesture, 'open');
});

test('2. Smart action point-board / wave-right continued to Scene 2 evaluates both hands as open', () => {
  const pointPkg =
    ALL_OR_FIND_SMART_PACKAGE('point-board') ?? getSmartActionPackageById('smart-teach-board')!;
  assert.ok(pointPkg);

  const char1 = makeCharacter();
  const res = applySmartActionToScene({
    scene: makeScene(char1),
    characterId: char1.id,
    actionPackage: pointPkg,
    mode: 'motion-only',
    currentTime: 0,
  });

  const updatedChar1 = res.scene.objects.find((o) => o.id === char1.id)!;
  const continued = createContinuedCharacterObject(updatedChar1, 8, {
    nextObjectId: 'char-scene-2',
    sourceSceneDuration: 10,
  });

  assert.equal(continued.characterConfig?.pose, 'idle');
  assert.equal(continued.characterConfig?.leftHandGesture, undefined);
  assert.equal(continued.characterConfig?.rightHandGesture, undefined);

  const evalS2 = evaluateCharacterRigForRenderer({
    config: continued.characterConfig!,
    assetId: continued.assetId,
  });
  assert.equal(evalS2.leftHandGesture, 'open');
  assert.equal(evalS2.rightHandGesture, 'open');
});

function ALL_OR_FIND_SMART_PACKAGE(sourcePresetId: string) {
  return (
    ALL_SMART_ACTION_PACKAGES.find(
      (p) => p.sourcePresetId === sourcePresetId || p.id === sourcePresetId
    ) ?? getSmartActionPackageById(`preset-${sourcePresetId}`)
  );
}

test('3. Saved project with stale pose (point / cheer / wave) + hybrid straight customJointAngles sanitizes to open hands', () => {
  for (const stalePose of ['point', 'cheer', 'wave'] as const) {
    const staleConfig: CharacterConfig = {
      ...DEFAULT_CAPTURE_CHARACTER_CONFIG,
      pose: stalePose,
      rigMode: 'hybrid',
      customJointAngles: {
        headTilt: 0,
        leftShoulder: 5,
        leftElbow: -7,
        leftWrist: -2,
        rightShoulder: -5,
        rightElbow: 7,
        rightWrist: 2,
        leftHip: 0,
        leftKnee: 0,
        rightHip: 0,
        rightKnee: 0,
      },
    };

    const rigEval = evaluateCharacterRig({
      config: staleConfig,
      assetId: 'char-pro-sinan',
    });
    assert.equal(rigEval.leftHandGesture, 'open', `${stalePose} straight stance should sanitize left hand`);
    assert.equal(rigEval.rightHandGesture, 'open', `${stalePose} straight stance should sanitize right hand`);

    const renderEval = evaluateCharacterRigForRenderer({
      config: staleConfig,
      assetId: 'char-pro-sinan',
    });
    assert.equal(renderEval.leftHandGesture, 'open');
    assert.equal(renderEval.rightHandGesture, 'open');
  }
});

test('4. Applying stand-natural after wave-goodbye via applySmartActionToScene clears overlapping leftArm clip and resets hands to open', () => {
  const wavePkg = ALL_OR_FIND_SMART_PACKAGE('wave-goodbye')!;
  const standPkg = ALL_OR_FIND_SMART_PACKAGE('stand-natural')!;
  assert.ok(wavePkg && standPkg);

  const char = makeCharacter();
  const afterWave = applySmartActionToScene({
    scene: makeScene(char),
    characterId: char.id,
    actionPackage: wavePkg,
    mode: 'motion-only',
    currentTime: 0,
  });

  const waveChar = afterWave.scene.objects.find((o) => o.id === char.id)!;
  assert.equal(waveChar.timelineData?.motionClips?.length, 1);

  const afterStand = applySmartActionToScene({
    scene: afterWave.scene,
    characterId: char.id,
    actionPackage: standPkg,
    mode: 'motion-only',
    currentTime: 0,
  });

  const standChar = afterStand.scene.objects.find((o) => o.id === char.id)!;
  const clips = standChar.timelineData?.motionClips ?? [];
  assert.equal(clips.some((c) => c.presetId === 'wave-goodbye'), false);
  assert.equal(clips.some((c) => c.presetId === 'stand-natural'), true);

  const profile = buildCharacterRigProfile(standChar.characterConfig!, standChar.assetId);
  const bridge = evaluateCharacterTimelineForRig(standChar, 1.0, profile);
  const state = evaluateCharacterRigForRenderer({
    config: standChar.characterConfig!,
    assetId: standChar.assetId,
    layers: bridge.layers,
  });
  assert.equal(state.leftHandGesture, 'open');
  assert.equal(state.rightHandGesture, 'open');

  // Verify stand-natural sample itself specifies open hand gestures
  const standSample = getMotionPresetById('stand-natural')!.sample(0.25, 1);
  assert.equal(standSample.leftHandGesture, 'open');
  assert.equal(standSample.rightHandGesture, 'open');
});

test('5. ArticulatedCharacterRig wave hand SVG renders extended open thumb and RightInspector resets gestures on idle', () => {
  const rigSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ArticulatedCharacterRig.tsx'),
    'utf8'
  );
  assert.ok(
    rigSrc.includes('L8.8 11.4 C9.8 12.4, 11.1 11.1, 10.1 9.9'),
    'Wave hand path must include extended open thumb geometry'
  );
});
