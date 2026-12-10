"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ExerciseDto } from "@/app/api/exercises/dto/exercise.dto";

type ExercisesSnapshot = {
  current: ExerciseDto | null;
  exercises: ExerciseDto[];
};

type ExerciseContextValue = {
  exercises: ExerciseDto[];
  current: ExerciseDto | null;
  /** Label currently displayed. Null until the first snapshot is loaded. */
  selected: string | null;
  isReady: boolean;
  /** Adds the selected exercise to an API or page URL. */
  withExercise: (path: string) => string;
  selectExercise: (label: string) => void;
  /**
   * Re-reads the Exercise list. The settings page calls it after creating the
   * next Exercise, otherwise the stale snapshot would treat the new label as
   * unknown and bounce the URL back to the previous year.
   */
  refreshExercises: () => Promise<void>;
};

const ExerciseContext = createContext<ExerciseContextValue | null>(null);

/**
 * Holds the Exercise displayed by the whole application. The selection lives
 * in the `exercise` query parameter; an absent or unknown value falls back to
 * the current Exercise (the highest label).
 */
export function ExerciseProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requested = searchParams.get("exercise");

  const [snapshot, setSnapshot] = useState<ExercisesSnapshot>({
    current: null,
    exercises: [],
  });
  const [isReady, setIsReady] = useState(false);

  const refreshExercises = useCallback(async () => {
    const response = await fetch("/api/exercises");
    if (!response.ok) throw new Error("Échec du chargement des exercices");
    setSnapshot((await response.json()) as ExercisesSnapshot);
    setIsReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/exercises")
      .then((response) => {
        if (!response.ok) throw new Error("Échec du chargement des exercices");
        return response.json();
      })
      .then((data: ExercisesSnapshot) => {
        if (!cancelled) setSnapshot(data);
      })
      .catch((error) => console.log(error))
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedExercise =
    snapshot.exercises.find((exercise) => exercise.label === requested) ??
    snapshot.current ??
    null;

  // An unknown label must not leave the user on an unusable page: replace it
  // with the current Exercise, as the UI contract requires. The API still
  // refuses unknown labels on direct calls.
  useEffect(() => {
    if (!isReady || !requested || !snapshot.current) return;
    const known = snapshot.exercises.some(
      (exercise) => exercise.label === requested,
    );
    if (known) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("exercise", snapshot.current.label);
    router.replace(`${pathname}?${params.toString()}`);
  }, [
    isReady,
    requested,
    pathname,
    router,
    searchParams,
    snapshot.current,
    snapshot.exercises,
  ]);

  const withExercise = useMemo(() => {
    return (path: string) => {
      if (!selectedExercise) return path;

      const hashIndex = path.indexOf("#");
      const beforeHash = hashIndex === -1 ? path : path.slice(0, hashIndex);
      const hash = hashIndex === -1 ? "" : path.slice(hashIndex);
      const separator = beforeHash.includes("?") ? "&" : "?";
      return `${beforeHash}${separator}exercise=${selectedExercise.label}${hash}`;
    };
  }, [selectedExercise]);

  function selectExercise(label: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("exercise", label);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <ExerciseContext.Provider
      value={{
        exercises: snapshot.exercises,
        current: snapshot.current,
        selected: selectedExercise?.label ?? null,
        isReady,
        withExercise,
        selectExercise,
        refreshExercises,
      }}
    >
      {children}
    </ExerciseContext.Provider>
  );
}

export function useExercise(): ExerciseContextValue {
  const context = useContext(ExerciseContext);
  if (!context) {
    throw new Error("useExercise must be used inside ExerciseProvider");
  }
  return context;
}
