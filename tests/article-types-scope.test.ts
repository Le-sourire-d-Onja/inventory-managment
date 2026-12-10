import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  DELETE as deleteArticleType,
  GET as getArticleTypes,
  PATCH as patchArticleType,
} from "@/app/api/article-types/route";
import { prisma } from "@/app/api/prisma";
import { PackagingType } from "@/lib/generated/prisma";
import {
  createArticleType,
  createContainer,
  createDemand,
  createDonationWithArticle,
  createExercise,
  resetDatabase,
  seed,
} from "./helpers/db";
import { jsonRequest } from "./helpers/http";

type ArticleTypeRow = {
  id: string;
  quantity?: number;
  total_weight?: number;
  total_volume?: number;
  total_value?: number;
};

function listUrl(exercise: string) {
  return new NextRequest(
    `http://localhost/api/article-types?exercise=${exercise}`,
  );
}

async function list(exercise: string): Promise<ArticleTypeRow[]> {
  const response = await getArticleTypes(listUrl(exercise));
  return (await response.json()) as ArticleTypeRow[];
}

describe("article type figures follow the selected exercise", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("computes the stock quantity and value per exercise", async () => {
    const { articleType, association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");

    await createDonationWithArticle(articleType.id, 100, {
      exercise_id: exercise2026.id,
    });
    const demand = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      demand: { connect: { id: demand.id } },
      contents: { create: [{ type_id: articleType.id, quantity: 30 }] },
    });

    await createDonationWithArticle(articleType.id, 50, {
      exercise_id: exercise2027.id,
    });

    const in2026 = (await list("2026")).find((row) => row.id === articleType.id);
    const in2027 = (await list("2027")).find((row) => row.id === articleType.id);

    expect(in2026?.quantity).toBe(70);
    expect(in2026?.total_weight).toBe(70);
    expect(in2026?.total_value).toBe(175);
    expect(in2027?.quantity).toBe(50);
    expect(in2027?.total_value).toBe(125);
  });

  it("shows zero for a type with no data in the selected year", async () => {
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const type2026 = await createArticleType({ name: "Type 2026" });
    await createDonationWithArticle(type2026.id, 10, {
      exercise_id: exercise2026.id,
    });
    const type2027 = await createArticleType({ name: "Type 2027" });
    const exercise2027 = await createExercise("2027");
    await createDonationWithArticle(type2027.id, 20, {
      exercise_id: exercise2027.id,
    });

    const rows = await list("2026");
    expect(rows.find((row) => row.id === type2027.id)?.quantity).toBe(0);
    expect(rows.find((row) => row.id === type2026.id)?.quantity).toBe(10);
  });

  it("keeps the catalogue global and refuses an unknown exercise", async () => {
    const type = await createArticleType({ name: "Catalogue global" });
    await createExercise("2027");

    expect((await list("2026")).map((row) => row.id)).toContain(type.id);

    const response = await getArticleTypes(listUrl("2099"));
    expect(response.status).toBe(400);
  });

  it("recomputes the aggregates of a past exercise after an article type update", async () => {
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const type = await createArticleType({
      name: "Type à recalculer",
      weight: 1,
      volume: 0.001,
      value: 2,
    });
    const { association } = await seed();
    const demand = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    const container = await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2026.id,
      demand: { connect: { id: demand.id } },
      contents: { create: [{ type_id: type.id, quantity: 5 }] },
    });
    await createExercise("2027");

    const response = await patchArticleType(
      jsonRequest("http://localhost/api/article-types", "PATCH", {
        id: type.id,
        name: "Type à recalculer",
        weight: 3,
        volume: 0.002,
        value: 4,
      }),
    );
    expect(response.status).toBe(200);

    const updated = await prisma.container.findUniqueOrThrow({
      where: { id: container.id },
    });
    expect(updated.weight).toBe(15);
    expect(updated.value).toBe(20);
  });

  it("refuses to delete a type used by a Demand of another exercise", async () => {
    const { association } = await seed();
    const type = await createArticleType({ name: "Utilisé en 2027" });
    const exercise2027 = await createExercise("2027");
    const demand = await createDemand(association.id, {
      exercise_id: exercise2027.id,
    });
    await createContainer({
      packaging: PackagingType.CARDBOARD,
      exercise_id: exercise2027.id,
      demand: { connect: { id: demand.id } },
      contents: { create: [{ type_id: type.id, quantity: 1 }] },
    });

    const response = await deleteArticleType(
      new NextRequest(
        `http://localhost/api/article-types?id=${type.id}&exercise=2026`,
      ),
    );

    expect(response.status).toBe(409);
    expect(
      await prisma.articleType.findUnique({ where: { id: type.id } }),
    ).not.toBeNull();
  });
});
