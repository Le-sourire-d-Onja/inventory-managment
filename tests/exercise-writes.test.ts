import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as patchDemand, POST as postDemand } from "@/app/api/demands/route";
import { PATCH as patchContainer, POST as postContainer } from "@/app/api/containers/route";
import { POST as postDonation } from "@/app/api/donations/route";
import { prisma } from "@/app/api/prisma";
import { PackagingType } from "@/lib/generated/prisma";
import {
  createContainer,
  createDemand,
  createExercise,
  resetDatabase,
  seed,
} from "./helpers/db";
import { jsonRequest } from "./helpers/http";

const CONTAINERS_URL = "http://localhost/api/containers";
const DEMANDS_URL = "http://localhost/api/demands";

function containerBody() {
  return {
    packaging: PackagingType.CARDBOARD,
    contents: [],
  };
}

function demandPayload(
  associationId: string,
  containers: unknown[] = [],
  linkedContainers: { id: string }[] = [],
) {
  return {
    association_id: associationId,
    containers,
    linkedContainers,
  };
}

describe("tagging new writes with the current Exercise", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("attaches a new donation to the current exercise", async () => {
    const exercise = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });

    const response = await postDonation(
      jsonRequest("http://localhost/api/donations", "POST", {
        description: "Donation 2026",
        articles: [],
      }),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    const stored = await prisma.donation.findUniqueOrThrow({ where: { id: body.id } });
    expect(stored.exercise_id).toBe(exercise.id);
  });

  it("attaches a new demand and its containers to the current exercise", async () => {
    const { association } = await seed();
    const exercise = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });

    const response = await postDemand(
      jsonRequest(DEMANDS_URL, "POST", demandPayload(association.id, [containerBody()])),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    const stored = await prisma.demand.findUniqueOrThrow({
      where: { id: body.id },
      include: { containers: true },
    });
    expect(stored.exercise_id).toBe(exercise.id);
    expect(stored.containers).toHaveLength(1);
    expect(stored.containers[0].exercise_id).toBe(exercise.id);
  });

  it("attaches a new free container to the current exercise", async () => {
    const exercise = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });
    await seed();

    const response = await postContainer(jsonRequest(CONTAINERS_URL, "POST", containerBody()));

    expect(response.status).toBe(200);
    const body = await response.json();
    const stored = await prisma.container.findUniqueOrThrow({ where: { id: body.id } });
    expect(stored.exercise_id).toBe(exercise.id);
  });

  it("uses the new exercise after a passage to the following year", async () => {
    const association = await prisma.association.create({
      data: {
        name: "Association 2027",
        type: "ASSOCIATION",
        person_in_charge: "Responsable",
        address: "1 rue",
        email: "a@example.com",
        phone: "0102030405",
        description: "Test",
      },
    });
    const exercise2027 = await createExercise("2027");

    const response = await postDemand(
      jsonRequest(DEMANDS_URL, "POST", demandPayload(association.id, [containerBody()])),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    const stored = await prisma.demand.findUniqueOrThrow({
      where: { id: body.id },
      include: { containers: true },
    });
    expect(stored.exercise_id).toBe(exercise2027.id);
    expect(stored.containers[0].exercise_id).toBe(exercise2027.id);
  });
});

describe("container numbering per exercise", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("uses the exercise's last two digits and restarts its sequence", async () => {
    await seed();

    const first = await (
      await postContainer(jsonRequest(CONTAINERS_URL, "POST", containerBody()))
    ).json();
    expect(first.id).toBe("260001");

    await createExercise("2027");

    const second = await (
      await postContainer(jsonRequest(CONTAINERS_URL, "POST", containerBody()))
    ).json();
    expect(second.id).toBe("270001");
  });

  it("continues a single exercise's sequence across nested containers", async () => {
    const { association } = await seed();
    const exercise2027 = await createExercise("2027");

    const response = await postDemand(
      jsonRequest(
        DEMANDS_URL,
        "POST",
        demandPayload(association.id, [containerBody(), containerBody()]),
      ),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(
      body.containers
        .map((container: { id: string }) => container.id)
        .sort(),
    ).toEqual(["270001", "270002"]);
    expect(
      await prisma.container.count({ where: { exercise_id: exercise2027.id } }),
    ).toBe(2);
  });

  it("keeps ids globally unique when two exercises share the same two-digit code", async () => {
    await seed();

    const first = await (
      await postContainer(jsonRequest(CONTAINERS_URL, "POST", containerBody()))
    ).json();
    expect(first.id).toBe("260001");

    // 2126 has the same `26` code as 2026 but a different Exercise.
    await createExercise("2126");

    const second = await (
      await postContainer(jsonRequest(CONTAINERS_URL, "POST", containerBody()))
    ).json();
    expect(second.id).toBe("260002");
  });
});

describe("cross-exercise attachment guards", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("refuses to link a free container of another exercise when creating a demand", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });
    const free2026 = await createContainer({ exercise_id: exercise2026.id });
    await createExercise("2027");

    const response = await postDemand(
      jsonRequest(
        DEMANDS_URL,
        "POST",
        demandPayload(association.id, [], [{ id: free2026.id }]),
      ),
    );

    expect(response.status).toBe(409);
    expect((await response.json()).message).toContain("exercice");
    const stored = await prisma.container.findUniqueOrThrow({ where: { id: free2026.id } });
    expect(stored.demand_id).toBeNull();
  });

  it("refuses to detach a demand's container onto a demand of another exercise", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });
    const container2026 = await createContainer({ exercise_id: exercise2026.id });
    const exercise2027 = await createExercise("2027");
    const demand2027 = await createDemand(association.id, { exercise_id: exercise2027.id });

    const response = await patchDemand(
      jsonRequest(DEMANDS_URL, "PATCH", {
        id: demand2027.id,
        association_id: association.id,
        containers: [],
        linkedContainers: [{ id: container2026.id }],
      }),
    );

    expect(response.status).toBe(409);
    const stored = await prisma.container.findUniqueOrThrow({
      where: { id: container2026.id },
    });
    expect(stored.demand_id).toBeNull();
    expect(stored.exercise_id).toBe(exercise2026.id);
  });

  it("refuses to attach an existing container of another exercise on demand update", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });
    const container2026 = await createContainer({ exercise_id: exercise2026.id });
    const exercise2027 = await createExercise("2027");
    const demand2027 = await createDemand(association.id, { exercise_id: exercise2027.id });

    const response = await patchDemand(
      jsonRequest(DEMANDS_URL, "PATCH", {
        id: demand2027.id,
        association_id: association.id,
        containers: [{ id: container2026.id, packaging: PackagingType.CARDBOARD, contents: [] }],
        linkedContainers: [],
      }),
    );

    expect(response.status).toBe(409);
    const stored = await prisma.container.findUniqueOrThrow({ where: { id: container2026.id } });
    expect(stored.demand_id).toBeNull();
  });

  it("refuses to link a container to a demand of another exercise on container update", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({ where: { label: "2026" } });
    const container2026 = await createContainer({ exercise_id: exercise2026.id });
    const exercise2027 = await createExercise("2027");
    const demand2027 = await createDemand(association.id, { exercise_id: exercise2027.id });

    const response = await patchContainer(
      jsonRequest(CONTAINERS_URL, "PATCH", {
        id: container2026.id,
        demand_id: demand2027.id,
      }),
    );

    expect(response.status).toBe(409);
    const stored = await prisma.container.findUniqueOrThrow({ where: { id: container2026.id } });
    expect(stored.demand_id).toBeNull();
    expect(stored.exercise_id).toBe(exercise2026.id);
  });

  it("never moves an existing container to another exercise when a request carries one", async () => {
    await seed();
    const exercise2027 = await createExercise("2027");
    const container = await createContainer();

    const response = await patchContainer(
      jsonRequest(CONTAINERS_URL, "PATCH", {
        id: container.id,
        packaging: PackagingType.FILM,
        exercise_id: exercise2027.id,
        contents: [],
      }),
    );

    expect(response.status).toBe(200);
    const stored = await prisma.container.findUniqueOrThrow({ where: { id: container.id } });
    expect(stored.exercise_id).not.toBe(exercise2027.id);
    expect(stored.packaging).toBe(PackagingType.FILM);
  });
});
