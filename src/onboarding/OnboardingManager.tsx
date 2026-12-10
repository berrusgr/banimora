import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MAIN_TOUR_STEPS } from './tourConfig';
import { loadTourState, saveTourState } from './storage';
import { WelcomeModal } from './WelcomeModal';
import { SpotlightOverlay } from './SpotlightOverlay';
import { HelpCenterMenu } from './HelpCenterMenu';
import type {
  FeatureGuideConfig,
  StudioUiBridge,
  StudioUiSnapshot,
  TourLeftTab,
  TourPersistedState,
  TourRightTab,
  TourStepConfig,
} from './types';

interface UseStudioOnboardingOptions {
  isStudioActive: boolean;
  isDemoMode: boolean;
  userId?: string | null;
  hasExistingProjects: boolean;
  uiBridge: StudioUiBridge;
}

export function useStudioOnboarding({
  isStudioActive,
  isDemoMode,
  userId,
  hasExistingProjects,
  uiBridge,
}: UseStudioOnboardingOptions) {
  const scope = useMemo(
    () => ({ isDemoMode, userId: userId ?? null }),
    [isDemoMode, userId]
  );

  const [tourState, setTourState] = useState<TourPersistedState>(() =>
    loadTourState(scope)
  );
  const [showWelcome, setShowWelcome] = useState(false);
  const [activeSteps, setActiveSteps] = useState<TourStepConfig[] | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isSingleGuide, setIsSingleGuide] = useState(false);

  const uiSnapshotRef = useRef<StudioUiSnapshot | null>(null);
  const autoShownForScopeRef = useRef<string | null>(null);

  // Sync persisted state whenever user/demo scope changes
  useEffect(() => {
    setTourState(loadTourState(scope));
  }, [scope]);

  // Auto-show welcome card ~1s after Studio loads for first-time Demo or first-time New User
  useEffect(() => {
    if (!isStudioActive) {
      setShowWelcome(false);
      return;
    }
    const scopeKey = isDemoMode ? 'demo' : `user:${userId ?? 'anon'}`;
    if (autoShownForScopeRef.current === scopeKey) return;

    const current = loadTourState(scope);
    if (current.status !== 'not_started') {
      autoShownForScopeRef.current = scopeKey;
      return;
    }

    // Do not force existing returning users who already have saved projects into onboarding
    if (!isDemoMode && hasExistingProjects) {
      autoShownForScopeRef.current = scopeKey;
      return;
    }

    const timer = window.setTimeout(() => {
      autoShownForScopeRef.current = scopeKey;
      setShowWelcome(true);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [isStudioActive, isDemoMode, userId, hasExistingProjects, scope]);

  const applyStepUiRequirements = useCallback(
    (step: TourStepConfig) => {
      if (step.requiredPanel) {
        uiBridge.ensurePanelOpen(step.requiredPanel);
      }
      if (step.requiredTab) {
        if (step.requiredTab === 'design' || step.requiredTab === 'animate') {
          uiBridge.activateRightTab(step.requiredTab as TourRightTab);
        } else {
          uiBridge.activateLeftTab(step.requiredTab as TourLeftTab);
        }
      }
      step.onEnter?.();
    },
    [uiBridge]
  );

  const restoreSavedUi = useCallback(() => {
    if (uiSnapshotRef.current) {
      uiBridge.restoreSnapshot(uiSnapshotRef.current);
      uiSnapshotRef.current = null;
    }
  }, [uiBridge]);

  const startMainTour = useCallback(
    (startIndex = 0) => {
      setShowWelcome(false);
      if (!uiSnapshotRef.current) {
        uiSnapshotRef.current = uiBridge.getSnapshot();
      }
      const clampedIdx = Math.max(0, Math.min(MAIN_TOUR_STEPS.length - 1, startIndex));
      setIsSingleGuide(false);
      setActiveSteps(MAIN_TOUR_STEPS);
      setActiveStepIndex(clampedIdx);
      setTourState(
        saveTourState(scope, {
          status: 'in_progress',
          currentStep: clampedIdx,
        })
      );
      applyStepUiRequirements(MAIN_TOUR_STEPS[clampedIdx]);
    },
    [scope, uiBridge, applyStepUiRequirements]
  );

  const startFeatureGuide = useCallback(
    (guide: FeatureGuideConfig) => {
      setShowWelcome(false);
      if (!uiSnapshotRef.current) {
        uiSnapshotRef.current = uiBridge.getSnapshot();
      }
      setIsSingleGuide(true);
      setActiveSteps([guide.step]);
      setActiveStepIndex(0);
      applyStepUiRequirements(guide.step);
    },
    [uiBridge, applyStepUiRequirements]
  );

  const handleDismissWelcome = useCallback(() => {
    setShowWelcome(false);
    setTourState(saveTourState(scope, { status: 'dismissed', currentStep: 0 }));
  }, [scope]);

  const finishAndClose = useCallback(
    (finalStatus?: 'completed' | 'skipped' | 'dismissed') => {
      const currentStep = activeSteps?.[activeStepIndex];
      currentStep?.onLeave?.();
      setActiveSteps(null);
      setActiveStepIndex(0);
      if (!isSingleGuide && finalStatus) {
        setTourState(
          saveTourState(scope, {
            status: finalStatus,
            currentStep: finalStatus === 'completed' ? MAIN_TOUR_STEPS.length - 1 : activeStepIndex,
          })
        );
      }
      setIsSingleGuide(false);
      restoreSavedUi();
    },
    [activeSteps, activeStepIndex, isSingleGuide, scope, restoreSavedUi]
  );

  const handleNext = useCallback(() => {
    if (!activeSteps) return;
    activeSteps[activeStepIndex]?.onLeave?.();
    if (activeStepIndex >= activeSteps.length - 1) {
      finishAndClose(isSingleGuide ? undefined : 'completed');
      return;
    }
    const nextIdx = activeStepIndex + 1;
    setActiveStepIndex(nextIdx);
    if (!isSingleGuide) {
      setTourState(saveTourState(scope, { status: 'in_progress', currentStep: nextIdx }));
    }
    applyStepUiRequirements(activeSteps[nextIdx]);
  }, [activeSteps, activeStepIndex, isSingleGuide, scope, finishAndClose, applyStepUiRequirements]);

  const handlePrev = useCallback(() => {
    if (!activeSteps || activeStepIndex <= 0) return;
    activeSteps[activeStepIndex]?.onLeave?.();
    const prevIdx = activeStepIndex - 1;
    setActiveStepIndex(prevIdx);
    if (!isSingleGuide) {
      setTourState(saveTourState(scope, { status: 'in_progress', currentStep: prevIdx }));
    }
    applyStepUiRequirements(activeSteps[prevIdx]);
  }, [activeSteps, activeStepIndex, isSingleGuide, scope, applyStepUiRequirements]);

  const handleSkip = useCallback(() => {
    finishAndClose('skipped');
  }, [finishAndClose]);

  const handleClose = useCallback(() => {
    finishAndClose(isSingleGuide ? undefined : 'dismissed');
  }, [finishAndClose, isSingleGuide]);

  const helpCenterSlot = useMemo(
    () => (
      <HelpCenterMenu
        tourState={tourState}
        onStartMainTour={startMainTour}
        onStartFeatureGuide={startFeatureGuide}
      />
    ),
    [tourState, startMainTour, startFeatureGuide]
  );

  const onboardingOverlays = useMemo(
    () => (
      <>
        <WelcomeModal
          isOpen={showWelcome}
          isDemoMode={isDemoMode}
          totalSteps={MAIN_TOUR_STEPS.length}
          onStartTour={() => startMainTour(0)}
          onDismiss={handleDismissWelcome}
        />
        <SpotlightOverlay
          isOpen={Boolean(activeSteps)}
          step={activeSteps ? activeSteps[activeStepIndex] ?? null : null}
          stepIndex={activeStepIndex}
          totalSteps={activeSteps?.length ?? 0}
          isDemoMode={isDemoMode}
          isSingleGuide={isSingleGuide}
          onNext={handleNext}
          onPrev={handlePrev}
          onSkip={handleSkip}
          onClose={handleClose}
        />
      </>
    ),
    [
      showWelcome,
      isDemoMode,
      activeSteps,
      activeStepIndex,
      isSingleGuide,
      startMainTour,
      handleDismissWelcome,
      handleNext,
      handlePrev,
      handleSkip,
      handleClose,
    ]
  );

  return {
    isOnboardingOpen: showWelcome || Boolean(activeSteps),
    helpCenterSlot,
    onboardingOverlays,
  };
}
