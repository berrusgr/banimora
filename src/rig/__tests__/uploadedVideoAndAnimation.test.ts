// @ts-expect-error Node built-in assert module
import assert from 'node:assert/strict';
// @ts-expect-error Node built-in fs module
import fs from 'node:fs';
// @ts-expect-error Node built-in path module
import path from 'node:path';
// @ts-expect-error Node built-in url module
import { fileURLToPath } from 'node:url';
// @ts-expect-error Node built-in test runner module
import test from 'node:test';
import {
  computeDefaultUploadedMediaDimensions,
  computeVideoPlaybackTargetTime,
  detectUploadedFileMediaKind,
  isAnimationMediaItem,
  isVideoMediaUrl,
} from '../../utils/uploadedMediaHelpers.ts';
import { buildV2ProjectFromStudioState } from '../../utils/localProjectRepository.ts';
import { isAllowedMimeType } from '../../../workers/banimora-media-worker/src/validation.ts';
import type { LibraryAssetItem, Scene } from '../../types/studio.ts';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('1. detectUploadedFileMediaKind, isVideoMediaUrl, and isAnimationMediaItem classify video, animation, and image accurately', () => {
  assert.equal(detectUploadedFileMediaKind({ type: 'video/mp4', name: 'intro.mp4' }), 'video');
  assert.equal(detectUploadedFileMediaKind({ type: '', name: 'overlay.WEBM' }), 'video');
  assert.equal(detectUploadedFileMediaKind({ type: 'video/quicktime', name: 'clip.mov' }), 'video');
  assert.equal(detectUploadedFileMediaKind({ type: 'image/gif', name: 'sparkle.gif' }), 'animation');
  assert.equal(detectUploadedFileMediaKind({ type: 'image/apng', name: 'bounce.png' }), 'animation');
  assert.equal(detectUploadedFileMediaKind({ type: '', name: 'anim.apng' }), 'animation');
  assert.equal(detectUploadedFileMediaKind({ type: 'image/png', name: 'photo.png' }), 'image');

  assert.equal(isVideoMediaUrl('data:video/mp4;base64,AAAA'), true);
  assert.equal(isVideoMediaUrl('data:video/webm;codecs=vp9;base64,AAAA'), true);
  assert.equal(isVideoMediaUrl('https://cdn.example.com/clip.mov?v=1'), true);
  assert.equal(isVideoMediaUrl('data:image/png;base64,AAAA', 'video'), true);
  assert.equal(isVideoMediaUrl('data:image/png;base64,AAAA'), false);

  assert.equal(isAnimationMediaItem('data:image/gif;base64,R0lGODlh'), true);
  assert.equal(isAnimationMediaItem('data:image/apng;base64,AAAA'), true);
  assert.equal(isAnimationMediaItem('https://cdn.example.com/anim.gif'), true);
  assert.equal(isAnimationMediaItem('data:image/png;base64,AAAA'), false);
});

test('2. computeVideoPlaybackTargetTime and computeDefaultUploadedMediaDimensions compute bounded values', () => {
  assert.equal(computeVideoPlaybackTargetTime(1.5, 4.0, true), 1.5);
  assert.ok(Math.abs(computeVideoPlaybackTargetTime(5.2, 4.0, true) - 1.2) < 1e-9);
  assert.equal(computeVideoPlaybackTargetTime(-2, 4.0, true), 0);
  assert.equal(computeVideoPlaybackTargetTime(6.0, 4.0, false), 3.98);
  assert.equal(computeVideoPlaybackTargetTime(1.0, 0, true), 0);

  const landscapeVid = computeDefaultUploadedMediaDimensions(1920, 1080, 'video');
  assert.ok(landscapeVid.width >= 160 && landscapeVid.width <= 380);
  assert.ok(landscapeVid.height >= 100 && landscapeVid.height <= 300);

  const animDims = computeDefaultUploadedMediaDimensions(400, 400, 'animation');
  assert.equal(animDims.width, 190);
  assert.equal(animDims.height, 190);
});

test('3. buildV2ProjectFromStudioState preserves video/animation fields and records accurate MIME types in assetManifest', () => {
  const mp4Url = 'data:video/mp4;base64,AAAAIGZ0eXBpc29t';
  const gifUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  const webmUrl = 'data:video/webm;base64,GkXfo59ChoEB';

  const uploadedMp4: LibraryAssetItem = {
    id: 'obj-uploaded-image',
    customKey: 'upload-obj-vid-1',
    name: 'Deney Videosu',
    subtitle: 'Yüklenen Video (4.5 sn)',
    category: 'objects',
    defaultWidth: 320,
    defaultHeight: 180,
    defaultColor: '#6366f1',
    trackColor: '#f59e0b',
    imageUrl: mp4Url,
    mediaKind: 'video',
    mediaDuration: 4.5,
    videoLoop: true,
    videoMuted: false,
  };

  const uploadedGif: LibraryAssetItem = {
    id: 'obj-uploaded-image',
    customKey: 'upload-obj-gif-1',
    name: 'Ok Animasyonu',
    subtitle: 'Yüklenen Animasyon',
    category: 'objects',
    defaultWidth: 190,
    defaultHeight: 190,
    defaultColor: '#6366f1',
    trackColor: '#6366f1',
    imageUrl: gifUrl,
    mediaKind: 'animation',
  };

  const scene: Scene = {
    id: 'scene-1',
    name: 'Sahne 1',
    duration: 10,
    background: { id: 'bg-none', name: 'Boş', style: '#ffffff' },
    transition: { type: 'none', duration: 0 },
    audioClips: [],
    objects: [
      {
        id: 'obj-vid-scene',
        name: 'Deney Videosu',
        assetId: 'obj-uploaded-image',
        category: 'objects',
        x: 100,
        y: 120,
        width: 320,
        height: 180,
        rotation: 0,
        opacity: 100,
        color: '#6366f1',
        trackColor: '#f59e0b',
        imageUrl: mp4Url,
        mediaKind: 'video',
        mediaDuration: 4.5,
        videoLoop: false,
        videoMuted: true,
        startTime: 1,
        duration: 4.5,
        animations: {
          enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
          emphasis: { type: 'none', duration: 2, delay: 0, easing: 'ease-in-out' },
          exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
        },
      },
      {
        id: 'obj-webm-scene',
        name: 'Alpha WebM',
        assetId: 'obj-uploaded-image',
        category: 'objects',
        x: 450,
        y: 120,
        width: 240,
        height: 180,
        rotation: 0,
        opacity: 100,
        color: '#6366f1',
        trackColor: '#f59e0b',
        imageUrl: webmUrl,
        mediaKind: 'video',
        startTime: 0,
        duration: 6,
        animations: {
          enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
          emphasis: { type: 'none', duration: 2, delay: 0, easing: 'ease-in-out' },
          exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
        },
      },
    ],
  };

  const v2 = buildV2ProjectFromStudioState({
    projectName: 'Video Test',
    scenes: [scene],
    activeSceneId: 'scene-1',
    customCharacters: [],
    uploadedObjects: [uploadedMp4, uploadedGif],
    customBackgrounds: [],
    customAudioClips: [],
  });

  const savedSceneObj = v2.scenes[0].objects[0];
  assert.equal(savedSceneObj.mediaKind, 'video');
  assert.equal(savedSceneObj.mediaDuration, 4.5);
  assert.equal(savedSceneObj.videoLoop, false);
  assert.equal(savedSceneObj.videoMuted, true);

  assert.equal(v2.assetManifest?.entries['upload-obj-vid-1']?.mimeType, 'video/mp4');
  assert.equal(v2.assetManifest?.entries['upload-obj-gif-1']?.mimeType, 'image/gif');
  assert.equal(v2.assetManifest?.entries['obj-webm-scene']?.mimeType, 'video/webm');
});

test('4. Media worker allowlist and Supabase migration accept video & APNG formats while still rejecting disallowed types', () => {
  assert.equal(isAllowedMimeType('video/mp4'), true);
  assert.equal(isAllowedMimeType('video/webm'), true);
  assert.equal(isAllowedMimeType('video/quicktime'), true);
  assert.equal(isAllowedMimeType('video/ogg'), true);
  assert.equal(isAllowedMimeType('image/apng'), true);
  assert.equal(isAllowedMimeType('application/javascript'), false);

  const migrationSql = fs.readFileSync(
    path.join(ROOT_DIR, 'supabase/migrations/20261116000004_allow_video_media_assets.sql'),
    'utf8'
  );
  assert.ok(migrationSql.includes("'video/mp4'"));
  assert.ok(migrationSql.includes("'video/webm'"));
  assert.ok(migrationSql.includes("'image/apng'"));
  assert.ok(migrationSql.includes('52428800'));
});

test('5. LeftLibraryPanel, RightInspector, and ExportModal wire video upload UI, controls, and MP4 video rendering', () => {
  const leftPanelSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/LeftLibraryPanel.tsx'),
    'utf8'
  );
  const inspectorSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/RightInspector.tsx'),
    'utf8'
  );
  const exportSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/ExportModal.tsx'),
    'utf8'
  );

  assert.ok(leftPanelSrc.includes('upload-video-animation-btn'));
  assert.ok(leftPanelSrc.includes('Dışarıdan Video & Animasyon Yükle'));
  assert.ok(inspectorSrc.includes('videoLoop'));
  assert.ok(inspectorSrc.includes('videoMuted'));
  assert.ok(exportSrc.includes('videoElements'));
  assert.ok(exportSrc.includes('loadVideoForExport'));
});
