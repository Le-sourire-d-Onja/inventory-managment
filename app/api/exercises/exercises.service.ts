import { prisma } from "../prisma";
import StocksService from "../stocks/stocks.service";
import { StockDto } from "../stocks/dto/stock.dto";
import { ExerciseDto } from "./dto/exercise.dto";
import { UnknownExerciseError } from "./exercise.errors";
import { isPrismaErrorCode } from "@/lib/prisma-errors";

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

/**
 * Raised when the current label is 9999: the next Exercise would leave the
 * four-digit contract. The route maps it to a 409 instead of creating 10000.
 */
export class ExerciseOverflowError extends Error {
  constructor(public readonly current: string) {
    super(
      `Impossible de créer l'exercice suivant : ${current} est le dernier libellé à quatre chiffres.`,
    );
    this.name = "ExerciseOverflowError";
  }
}

export type ExercisesSnapshot = {
  current: ExerciseDto;
  exercises: ExerciseDto[];
};

export type NextExerciseResult = ExercisesSnapshot & {
  created: ExerciseDto;
};

export type ExerciseSummary = {
  exercise: ExerciseDto;
  undistributedContainers: {
    assigned: number;
    containerized: number;
    total: number;
  };
  remainingStock: {
    rows: StockDto[];
    totals: {
      quantity: number;
      weight: number;
      volume: number;
      value: number;
    };
  };
};

function sortNewestFirst(exercises: ExerciseDto[]): ExerciseDto[] {
  return [...exercises].sort((first, second) => second.label.localeCompare(first.label));
}

function nextLabel(label: string): string {
  const next = Number(label) + 1;
  if (next > 9999) throw new ExerciseOverflowError(label);
  return String(next).padStart(4, "0");
}

function isUniqueViolation(error: unknown): boolean {
  return isPrismaErrorCode(error, "P2002");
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
   * Summarises what stays behind when leaving an Exercise: the Containers that
   * are attributed (Assigned or Empoté) but not distributed, and the Stock
   * still available. Nothing is moved: the settings page only needs to show
   * this snapshot before confirming the passage to the next Exercise.
   */
  static async summary(label?: string | null): Promise<ExerciseSummary> {
    const exercise = await ExercisesService.resolve(label);

    const [assigned, containerized, rows] = await Promise.all([
      prisma.container.count({
        where: {
          exercise_id: exercise.id,
          demand_id: { not: null },
          containerized_at: null,
          distributed_at: null,
        },
      }),
      prisma.container.count({
        where: {
          exercise_id: exercise.id,
          demand_id: { not: null },
          containerized_at: { not: null },
          distributed_at: null,
        },
      }),
      StocksService.findAll("stock", exercise.id),
    ]);

    const totals = rows.reduce(
      (accumulator, row) => ({
        quantity: accumulator.quantity + row.quantity,
        weight: accumulator.weight + row.weight,
        volume: accumulator.volume + row.volume,
        value: accumulator.value + row.value,
      }),
      { quantity: 0, weight: 0, volume: 0, value: 0 },
    );

    return {
      exercise,
      undistributedContainers: {
        assigned,
        containerized,
        total: assigned + containerized,
      },
      remainingStock: { rows, totals },
    };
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
        // Re-read the current Exercise so the message states the truth instead
        // of pretending the caller's expected label is still current.
        const current = await prisma.exercise.findFirst({
          orderBy: { label: "desc" },
        });
        throw new StaleExerciseError(expected, current?.label ?? expected);
      }
      throw error;
    }
  }
}
