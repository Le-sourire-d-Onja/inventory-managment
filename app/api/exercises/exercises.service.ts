import { prisma } from "../prisma";
import { ExerciseDto } from "./dto/exercise.dto";
import { UnknownExerciseError } from "./exercise.errors";

/**
 * Raised when the expected starting label is no longer the current Exercise:
 * another tab or a double click already advanced the year. The route maps it
 * to a 409 so the caller can refresh instead of skipping a year.
 */
export class StaleExerciseError extends Error {
  constructor(public readonly expected: string, public readonly current: string) {
    super(
      `L'exercice courant a changé (attendu ${expected}, courant ${current}). Rechargez la page avant de passer à l'exercice suivant.`,
    );
    this.name = "StaleExerciseError";
  }
}

export type ExercisesSnapshot = {
  current: ExerciseDto;
  exercises: ExerciseDto[];
};

export type NextExerciseResult = ExercisesSnapshot & {
  created: ExerciseDto;
};

function sortNewestFirst(exercises: ExerciseDto[]): ExerciseDto[] {
  return [...exercises].sort((first, second) => second.label.localeCompare(first.label));
}

function nextLabel(label: string): string {
  return String(Number(label) + 1).padStart(4, "0");
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export default class ExercisesService {
  /**
   * Returns every Exercise, newest first. The current Exercise has no stored
   * flag: it is simply the one with the highest label.
   */
  static async findAll(): Promise<ExerciseDto[]> {
    const exercises = await prisma.exercise.findMany();
    return sortNewestFirst(exercises.map((exercise) => ExerciseDto.parse(exercise)));
  }

  /**
   * Returns the current Exercise, i.e. the highest label.
   */
  static async findCurrent(): Promise<ExerciseDto> {
    const exercise = await prisma.exercise.findFirst({
      orderBy: { label: "desc" },
    });
    if (!exercise) throw new Error("Aucun exercice courant");
    return ExerciseDto.parse(exercise);
  }

  /**
   * Resolves the Exercise requested by a read or a creation.
   *
   * An absent label means the current Exercise. A malformed or unknown label
   * is refused: the UI is allowed to fall back to the current Exercise, but a
   * direct API call must not silently mix two years.
   */
  static async resolve(label?: string | null): Promise<ExerciseDto> {
    if (!label) return ExercisesService.findCurrent();
    if (!/^\d{4}$/.test(label)) throw new UnknownExerciseError(label);

    const exercise = await prisma.exercise.findUnique({ where: { label } });
    if (!exercise) throw new UnknownExerciseError(label);
    return ExerciseDto.parse(exercise);
  }

  /**
   * Creates the Exercise whose label is the current one plus one.
   *
   * The current Exercise is re-read inside the transaction and compared with
   * the caller's expected label. A stale caller gets a 409 instead of a silent
   * extra year, and the unique label constraint is the last line of defence
   * for two concurrent requests.
   */
  static async createNext(expected: string): Promise<NextExerciseResult> {
    try {
      return await prisma.$transaction(async (tx) => {
        const current = await tx.exercise.findFirst({
          orderBy: { label: "desc" },
        });
        if (!current) throw new Error("Aucun exercice courant");

        if (current.label !== expected) {
          throw new StaleExerciseError(expected, current.label);
        }

        const created = await tx.exercise.create({
          data: { label: nextLabel(current.label) },
        });

        const exercises = await tx.exercise.findMany();
        const snapshot = sortNewestFirst(
          exercises.map((exercise) => ExerciseDto.parse(exercise)),
        );

        return {
          created: ExerciseDto.parse(created),
          current: snapshot[0],
          exercises: snapshot,
        };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new StaleExerciseError(expected, expected);
      }
      throw error;
    }
  }
}
