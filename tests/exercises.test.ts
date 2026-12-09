import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import * as exercisesRoute from "@/app/api/exercises/route";
import * as nextExerciseRoute from "@/app/api/exercises/next/route";
import * as exerciseSummaryRoute from "@/app/api/exercises/summary/route";
import { PackagingType } from "@/lib/generated/prisma";
import { prisma } from "@/app/api/prisma";
import {
  createContainer,
  createDemand,
  createDonationWithArticle,
  createExercise,
  resetDatabase,
  seed,
} from "./helpers/db";
import { jsonRequest } from "./helpers/http";

const NEXT_EXERCISE_URL = "http://localhost/api/exercises/next";

function listExercises() {
  return exercisesRoute.GET();
}

function createNextExercise(expected: string) {
  return nextExerciseRoute.POST(jsonRequest(NEXT_EXERCISE_URL, "POST", { expected }));
}

function getSummary(exercise?: string) {
  const url = new URL("http://localhost/api/exercises/summary");
  if (exercise) url.searchParams.set("exercise", exercise);
  return exerciseSummaryRoute.GET(new NextRequest(url.toString()));
}

describe("GET /api/exercises", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("returns 2026 as the current exercise, newest first", async () => {
    const response = await listExercises();

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.current.label).toBe("2026");
    expect(body.exercises.map((exercise: { label: string }) => exercise.label)).toEqual([
      "2026",
    ]);
    expect(body.current.id).toBe("00000000-0000-0000-0000-000000000026");
  });

  it("sorts every exercise newest first and flags the highest label as current", async () => {
    await createExercise("2027");
    await createExercise("2028");

    const body = await (await listExercises()).json();

    expect(body.current.label).toBe("2028");
    expect(body.exercises.map((exercise: { label: string }) => exercise.label)).toEqual([
      "2028",
      "2027",
      "2026",
    ]);
  });
});

describe("POST /api/exercises/next", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("creates the exercise whose label is the current one plus one", async () => {
    const response = await createNextExercise("2026");

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.created.label).toBe("2027");
    expect(body.current.label).toBe("2027");
    expect(body.exercises.map((exercise: { label: string }) => exercise.label)).toEqual([
      "2027",
      "2026",
    ]);
    expect(await prisma.exercise.count()).toBe(2);
  });

  it("refuses a stale expected label with 409 and creates nothing", async () => {
    await createExercise("2027");

    const response = await createNextExercise("2026");

    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.message).toContain("exercice");
    expect(await prisma.exercise.count()).toBe(2);
    const current = await prisma.exercise.findFirstOrThrow({
      orderBy: { label: "desc" },
    });
    expect(current.label).toBe("2027");
  });

  it("keeps a double click from skipping a year", async () => {
    const first = await createNextExercise("2026");
    const second = await createNextExercise("2026");

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);

    const labels = (
      await prisma.exercise.findMany({ orderBy: { label: "desc" } })
    ).map((exercise) => exercise.label);
    expect(labels).toEqual(["2027", "2026"]);
  });

  it("rejects a label that is not four digits", async () => {
    const response = await createNextExercise("2026-2027");

    expect(response.status).toBe(400);
    expect(await prisma.exercise.count()).toBe(1);
  });

  it("refuses to create a label beyond four digits", async () => {
    await createExercise("9999");

    const response = await createNextExercise("9999");

    expect(response.status).toBe(409);
    expect(((await response.json()) as { message: string }).message).toContain(
      "9999",
    );
    expect(
      await prisma.exercise.findUnique({ where: { label: "10000" } }),
    ).toBeNull();
  });

  it("exposes no delete or rename route", () => {
    const listRoutes = exercisesRoute as Record<string, unknown>;
    const nextRoutes = nextExerciseRoute as Record<string, unknown>;
    expect(listRoutes.DELETE).toBeUndefined();
    expect(listRoutes.PATCH).toBeUndefined();
    expect(nextRoutes.DELETE).toBeUndefined();
    expect(nextRoutes.PATCH).toBeUndefined();
  });
});


describe("GET /api/exercises/summary", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("counts the undistributed containers and the remaining stock of the exercise", async () => {
    const { articleType, association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    await createDonationWithArticle(articleType.id, 100, {
      exercise_id: exercise2026.id,
    });

    const assigned = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      demand: { connect: { id: assigned.id } },
      contents: { create: [{ type_id: articleType.id, quantity: 10 }] },
    });

    const empote = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      demand: { connect: { id: empote.id } },
      containerized_at: new Date(),
      contents: { create: [{ type_id: articleType.id, quantity: 20 }] },
    });

    const distributed = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      demand: { connect: { id: distributed.id } },
      containerized_at: new Date(),
      distributed_at: new Date(),
      contents: { create: [{ type_id: articleType.id, quantity: 5 }] },
    });

    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      contents: { create: [{ type_id: articleType.id, quantity: 7 }] },
    });

    const response = await getSummary("2026");
    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.undistributedContainers).toEqual({
      assigned: 1,
      containerized: 1,
      total: 2,
    });
    expect(body.remainingStock.totals.quantity).toBe(65);
    expect(body.remainingStock.rows[0].type.id).toBe(articleType.id);
  });

  it("starts a new exercise with no leftover", async () => {
    const { articleType } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    await createDonationWithArticle(articleType.id, 100, {
      exercise_id: exercise2026.id,
    });
    await createExercise("2027");

    const response = await getSummary("2027");
    const body = await response.json();

    expect(body.undistributedContainers.total).toBe(0);
    expect(body.remainingStock.totals.quantity).toBe(0);
  });

  it("refuses an unknown exercise", async () => {
    const response = await getSummary("2099");
    expect(response.status).toBe(400);
  });
});
