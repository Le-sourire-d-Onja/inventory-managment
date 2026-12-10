import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { Workbook } from "exceljs";
import {
  DELETE as deleteAssociation,
  GET as getAssociations,
} from "@/app/api/associations/route";
import { GET as exportAssociations } from "@/app/api/associations/export/route";
import { prisma } from "@/app/api/prisma";
import {
  createAssociation,
  createDemand,
  createExercise,
  resetDatabase,
  seed,
} from "./helpers/db";

function apiUrl(path: string, params: Record<string, string> = {}) {
  const url = new URL(`http://localhost${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return new NextRequest(url.toString());
}

async function listAssociations(exercise: string) {
  const response = await getAssociations(apiUrl("/api/associations", { exercise }));
  return {
    response,
    body: (await response.json()) as { id: string; demand_count?: number }[],
  };
}

async function loadWorkbook(response: Response): Promise<Workbook> {
  const workbook = new Workbook();
  await workbook.xlsx.load(await response.arrayBuffer());
  return workbook;
}

describe("association figures follow the selected exercise", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("counts the Demands of the selected exercise only", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");

    await createDemand(association.id, { exercise_id: exercise2026.id });
    await createDemand(association.id, { exercise_id: exercise2026.id });
    await createDemand(association.id, { exercise_id: exercise2027.id });

    const in2026 = await listAssociations("2026");
    const in2027 = await listAssociations("2027");

    expect(in2026.body.find((row) => row.id === association.id)?.demand_count).toBe(2);
    expect(in2027.body.find((row) => row.id === association.id)?.demand_count).toBe(1);
  });

  it("keeps the catalogue global: every association is listed for every year", async () => {
    const first = await createAssociation({ name: "Association 2026" });
    await createExercise("2027");
    const second = await createAssociation({ name: "Association 2027" });

    const in2026 = await listAssociations("2026");
    const ids = in2026.body.map((row) => row.id);

    expect(ids).toContain(first.id);
    expect(ids).toContain(second.id);
  });

  it("refuses an unknown exercise", async () => {
    const response = await getAssociations(
      apiUrl("/api/associations", { exercise: "2099" }),
    );
    expect(response.status).toBe(400);
  });

  it("exports only the Demands of the selected exercise for one association", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");
    await createDemand(association.id, { exercise_id: exercise2026.id });
    await createDemand(association.id, { exercise_id: exercise2027.id });

    const response = await exportAssociations(
      apiUrl("/api/associations/export", { id: association.id, exercise: "2026" }),
    );
    const workbook = await loadWorkbook(response);
    const sheet = workbook.getWorksheet("Association");
    if (!sheet) throw new Error("Feuille Association absente");

    let demandCount: unknown;
    sheet.eachRow((row) => {
      if (row.getCell(1).value === "Nombre de demandes") {
        demandCount = row.getCell(2).value;
      }
    });

    expect(demandCount).toBe(1);
    expect(workbook.getWorksheet("Demandes")?.rowCount).toBe(2);
  });
});

describe("association deletion guard", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("deletes an association without any Demand", async () => {
    const association = await createAssociation();

    const response = await deleteAssociation(
      apiUrl("/api/associations", { id: association.id }),
    );

    expect(response.status).toBe(200);
    expect(
      await prisma.association.findUnique({ where: { id: association.id } }),
    ).toBeNull();
  });

  it("refuses deletion when a Demand exists in another exercise", async () => {
    const { association } = await seed();
    const exercise2027 = await createExercise("2027");
    const demand = await createDemand(association.id, {
      exercise_id: exercise2027.id,
    });

    // The caller is looking at 2026; deleting there must not erase 2027.
    const response = await deleteAssociation(
      apiUrl("/api/associations", { id: association.id, exercise: "2026" }),
    );

    expect(response.status).toBe(409);
    const body = (await response.json()) as { message?: string };
    expect(body.message).toMatch(/demande/i);
    expect(
      await prisma.demand.findUnique({ where: { id: demand.id } }),
    ).not.toBeNull();
    expect(
      await prisma.association.findUnique({ where: { id: association.id } }),
    ).not.toBeNull();
  });
});
