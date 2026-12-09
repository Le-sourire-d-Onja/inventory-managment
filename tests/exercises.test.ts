import { beforeEach, describe, expect, it } from "vitest";
import * as exercisesRoute from "@/app/api/exercises/route";
import * as nextExerciseRoute from "@/app/api/exercises/next/route";
import { prisma } from "@/app/api/prisma";
import { createExercise, resetDatabase } from "./helpers/db";
import { jsonRequest } from "./helpers/http";

const NEXT_EXERCISE_URL = "http://localhost/api/exercises/next";

function listExercises() {
  return exercisesRoute.GET();
}

function createNextExercise(expected: string) {
  return nextExerciseRoute.POST(jsonRequest(NEXT_EXERCISE_URL, "POST", { expected }));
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

  it("exposes no delete or rename route", () => {
    const listRoutes = exercisesRoute as Record<string, unknown>;
    const nextRoutes = nextExerciseRoute as Record<string, unknown>;
    expect(listRoutes.DELETE).toBeUndefined();
    expect(listRoutes.PATCH).toBeUndefined();
    expect(nextRoutes.DELETE).toBeUndefined();
    expect(nextRoutes.PATCH).toBeUndefined();
  });
});
