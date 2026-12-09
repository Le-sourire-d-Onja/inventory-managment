import { prisma } from "@/app/api/prisma";
import { AssociationType, PackagingType, Prisma } from "@/lib/generated/prisma";

/** Fixed id of the Exercise seeded by the migration and recreated by the reset. */
export const EXERCISE_2026_ID = "00000000-0000-0000-0000-000000000026";

/**
 * Removes every row from the test database in foreign-key-safe order so every
 * test starts from a deterministic, empty state. Called from `beforeEach`.
 *
 * The first Exercise is part of that baseline: the application always needs a
 * current Exercise (the highest label), so the reset reinstates 2026 with the
 * same fixed id the migration uses.
 */
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Content", "Article", "Container", "Demand", "Association", "ArticleType", "Donation", "Exercise" RESTART IDENTITY CASCADE',
  );
  await prisma.exercise.create({
    data: { id: EXERCISE_2026_ID, label: "2026" },
  });
}

let sequence = 0;
function uniq(prefix: string): string {
  sequence += 1;
  return `${prefix}-${sequence}`;
}

/**
 * Creates an Exercise with an arbitrary four-digit label. Used by multi-year
 * scenarios; the newest label automatically becomes the current Exercise.
 */
export async function createExercise(label: string) {
  return prisma.exercise.create({ data: { label } });
}

/** Resolves a factory's Exercise, defaulting to the baseline 2026. */
async function resolveExerciseId(exerciseId?: string): Promise<string> {
  if (exerciseId) return exerciseId;
  const exercise = await prisma.exercise.findUnique({ where: { label: "2026" } });
  if (!exercise) {
    throw new Error("Exercise 2026 is missing; call resetDatabase first");
  }
  return exercise.id;
}

type ExerciseOverride = { exercise_id?: string };

export async function createArticleType(
  overrides: Partial<Prisma.ArticleTypeCreateInput> = {},
) {
  return prisma.articleType.create({
    data: {
      name: uniq("Article"),
      weight: 1,
      volume: 0.001,
      value: 1,
      ...overrides,
    },
  });
}

export async function createAssociation(
  overrides: Partial<Prisma.AssociationCreateInput> = {},
) {
  return prisma.association.create({
    data: {
      name: uniq("Association"),
      type: AssociationType.ASSOCIATION,
      person_in_charge: "Responsable Test",
      address: "1 rue des Tests",
      email: "test@example.com",
      phone: "0102030405",
      description: "Association de test",
      ...overrides,
    },
  });
}

export async function createDemand(
  associationId: string,
  overrides: Partial<Omit<Prisma.DemandCreateInput, "association" | "exercise">> &
    ExerciseOverride = {},
) {
  const { exercise_id, ...data } = overrides;
  const exerciseId = await resolveExerciseId(exercise_id);
  return prisma.demand.create({
    data: {
      association: { connect: { id: associationId } },
      exercise: { connect: { id: exerciseId } },
      ...data,
    },
  });
}

export async function createDonationWithArticle(
  articleTypeId: string,
  quantity: number,
  overrides: Partial<Omit<Prisma.DonationCreateInput, "articles" | "exercise">> &
    ExerciseOverride = {},
) {
  const { exercise_id, ...data } = overrides;
  const exerciseId = await resolveExerciseId(exercise_id);
  return prisma.donation.create({
    data: {
      description: uniq("Donation"),
      articles: {
        create: [{ type: { connect: { id: articleTypeId } }, quantity }],
      },
      exercise: { connect: { id: exerciseId } },
      ...data,
    },
  });
}

export async function createContainer(
  overrides: Partial<Prisma.ContainerCreateInput> & ExerciseOverride = {},
) {
  const { exercise_id, ...data } = overrides;
  const exerciseId = await resolveExerciseId(exercise_id);
  return prisma.container.create({
    data: {
      id: uniq("24"),
      weight: 0,
      volume: 0,
      value: 0,
      packaging: PackagingType.CARDBOARD,
      exercise: { connect: { id: exerciseId } },
      ...data,
    },
  });
}

/**
 * Seeds a minimal baseline that later tickets can build on: one article type
 * and one association. Returns both so tests can reference their ids.
 */
export async function seed() {
  const articleType = await createArticleType({
    name: "Riz",
    weight: 1,
    volume: 0.001,
    value: 2.5,
  });
  const association = await createAssociation({ name: "Association Test" });
  return { articleType, association };
}
