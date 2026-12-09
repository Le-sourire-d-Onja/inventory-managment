import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as patchDemand, POST as postDemand } from "@/app/api/demands/route";
import { PackagingType } from "@/lib/generated/prisma";
import {
  createAssociation,
  createContainer,
  createDemand,
  createExercise,
  resetDatabase,
} from "./helpers/db";
import { jsonRequest } from "./helpers/http";

describe("container numbering", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("starts a new exercise's sequence at 0001 instead of reusing another year's number", async () => {
    const association = await createAssociation();

    // A 2025 Exercise already holds a container numbered 250002. The explicit
    // attachment, not the calendar year, now decides the numbering scope.
    const exercise2025 = await createExercise("2025");
    const oldDemand = await createDemand(association.id, {
      exercise_id: exercise2025.id,
    });
    await createContainer({
      id: "250002",
      exercise_id: exercise2025.id,
      packaging: PackagingType.CARDBOARD,
      demand: { connect: { id: oldDemand.id } },
    });

    // 2026 remains the current Exercise (the highest label).
    const created = await postDemand(
      jsonRequest("http://localhost/api/demands", "POST", {
        association_id: association.id,
        containers: [{ packaging: PackagingType.CARDBOARD, contents: [] }],
        linkedContainers: [],
      }),
    );
    expect(created.status).toBe(200);
    const demand = await created.json();
    expect(demand.containers[0].id).toBe("260001");

    const response = await patchDemand(
      jsonRequest("http://localhost/api/demands", "PATCH", {
        id: demand.id,
        association_id: association.id,
        containers: [
          { id: demand.containers[0].id, packaging: PackagingType.CARDBOARD, contents: [] },
          { packaging: PackagingType.CARDBOARD, contents: [] },
        ],
        linkedContainers: [],
      }),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    const ids = body.containers
      .map((container: { id: string }) => container.id)
      .sort();
    expect(ids).toEqual(["260001", "260002"]);
    expect(ids).not.toContain("250002");
  });
});
