export type TourStatus =
  | 'not_started'
  | 'in_progress'
  | 'dismissed'
  | 'skipped'
  | 'completed';

export interface TourPersistedState {
  status: TourStatus;
  currentStep: number;
  tourVersion: string;
  completedAt?: string;
  updatedAt: string;
}

export type TourPlacement = 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'center';

export type TourPanelTarget = 'left' | 'right' | 'timeline';

export type TourLeftTab =
  | 'characters'
  | 'objects'
  | 'objects:3d-models'
  | 'objects:tech-frames'
  | 'elements'
  | 'charts'
  | 'text'
  | 'backgrounds'
  | 'audio';

export type TourRightTab = 'design' | 'animate';

export interface TourStepContext {
  isDemoMode: boolean;
  isAuthenticated: boolean;
  hasSelectedObject: boolean;
}

export interface TourStepConfig {
  id: string;
  title: string;
  description: string;
  demoDescription?: string;
  icon:
    | 'sparkles'
    | 'library'
    | 'palette'
    | 'stage'
    | 'sliders'
    | 'wand'
    | 'timeline'
    | 'save'
    | 'video'
    | 'box'
    | 'search'
    | 'monitor'
    | 'bone'
    | 'camera'
    | 'volume'
    | 'layers'
    | 'film';
  /** Primary data-tour-id selector (null/undefined renders centered card) */
  target?: string;
  /** Additional data-tour-id elements highlighted simultaneously */
  additionalTargets?: string[];
  placement?: TourPlacement;
  requiredPanel?: TourPanelTarget;
  requiredTab?: TourLeftTab | TourRightTab;
  tip?: string;
  ctaLabel?: string;
  visibilityConditions?: (ctx: TourStepContext) => boolean;
  onEnter?: () => void;
  onLeave?: () => void;
}

export interface FeatureGuideConfig {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  step: TourStepConfig;
}

export interface WhatsNewItem {
  id: string;
  title: string;
  description: string;
  version: string;
  icon: TourStepConfig['icon'];
  featureGuideId?: string;
}

export interface StudioUiSnapshot {
  leftCollapsed: boolean;
  rightCollapsed: boolean;
  leftCategory?: string;
  leftMathTopic?: string;
  rightTab?: 'design' | 'animate';
  selectedObjectId: string | null;
}

export interface StudioUiBridge {
  getSnapshot: () => StudioUiSnapshot;
  restoreSnapshot: (snapshot: StudioUiSnapshot) => void;
  ensurePanelOpen: (panel: TourPanelTarget) => void;
  activateLeftTab: (tab: TourLeftTab) => void;
  activateRightTab: (tab: TourRightTab) => void;
  ensureAnyObjectSelectedReadOnly?: () => void;
}
