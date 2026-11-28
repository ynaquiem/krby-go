import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Time between steps at 1x speed (ms).
export const DEFAULT_BASE_DELAY_MS = 1000;
export const MIN_PLAYBACK_SPEED = 0.25;
export const MAX_PLAYBACK_SPEED = 8;

function sanitizeSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 0) return 1;
  return Math.min(MAX_PLAYBACK_SPEED, Math.max(MIN_PLAYBACK_SPEED, speed));
}

// Steps through a list of snapshots: play, pause, step, change speed.
export function useVisualizerPlayer<TStep>(
  steps: readonly TStep[],
  initialSpeed = 1,
  baseDelayMs = DEFAULT_BASE_DELAY_MS
) {
  const totalSteps = steps.length;
  const lastIndex = Math.max(0, totalSteps - 1);

  const [rawStep, setRawStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(() => sanitizeSpeed(initialSpeed));

  // Holds the latest step so the timer never reads old state.
  const stepRef = useRef(0);

  // Keeps the step inside the list, even if the list is empty or shrinks.
  const currentStep = Math.min(rawStep, lastIndex);

  const applyStep = useCallback(
    (next: number) => {
      const clamped = Number.isFinite(next) ? Math.min(lastIndex, Math.max(0, Math.trunc(next))) : 0;
      stepRef.current = clamped;
      setRawStep(clamped);
    },
    [lastIndex]
  );

  // Autoplay timer. Runs only while playing.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const next = Math.min(stepRef.current, lastIndex) + 1;
      if (next >= lastIndex) {
        applyStep(lastIndex);
        setPlaying(false);
      } else {
        applyStep(next);
      }
    }, baseDelayMs / playbackSpeed);
    return () => window.clearInterval(id);
  }, [playing, playbackSpeed, baseDelayMs, lastIndex, applyStep]);

  const play = useCallback(() => {
    if (lastIndex <= 0) return;
    // Play on a finished run starts over.
    if (Math.min(stepRef.current, lastIndex) >= lastIndex) applyStep(0);
    setPlaying(true);
  }, [lastIndex, applyStep]);

  const pause = useCallback(() => setPlaying(false), []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
    } else {
      play();
    }
  }, [playing, play]);

  const stepForward = useCallback(() => {
    setPlaying(false);
    applyStep(Math.min(stepRef.current, lastIndex) + 1);
  }, [lastIndex, applyStep]);

  const stepBackward = useCallback(() => {
    setPlaying(false);
    applyStep(Math.min(stepRef.current, lastIndex) - 1);
  }, [lastIndex, applyStep]);

  const goToStep = useCallback(
    (index: number) => {
      setPlaying(false);
      applyStep(index);
    },
    [applyStep]
  );

  const setSpeed = useCallback((speed: number) => {
    setPlaybackSpeed(sanitizeSpeed(speed));
  }, []);

  const reset = useCallback(() => {
    setPlaying(false);
    applyStep(0);
  }, [applyStep]);

  const activeStep: TStep | null = totalSteps > 0 ? steps[currentStep] : null;
  const canStepBack = currentStep > 0;
  const canStepForward = currentStep < lastIndex;
  const isComplete = totalSteps > 0 && currentStep >= lastIndex;
  const isPlaying = playing && canStepForward;

  return useMemo(
    () => ({
      // state
      activeStep,
      currentStep,
      totalSteps,
      isPlaying,
      playbackSpeed,
      canStepBack,
      canStepForward,
      isComplete,
      // controls
      play,
      pause,
      togglePlay,
      stepForward,
      stepBackward,
      goToStep,
      setSpeed,
      reset,
    }),
    [
      activeStep,
      currentStep,
      totalSteps,
      isPlaying,
      playbackSpeed,
      canStepBack,
      canStepForward,
      isComplete,
      play,
      pause,
      togglePlay,
      stepForward,
      stepBackward,
      goToStep,
      setSpeed,
      reset,
    ]
  );
}
