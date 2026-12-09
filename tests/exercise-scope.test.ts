import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getDonations, POST as postDonation } from "@/app/api/donations/route";
import { GET as getDemands, POST as postDemand } from "@/app/api/demands/route";
import { GET as getContainers, PATCH as patchContainer, POST as postContainer } from "@/app/api/containers/route";
import { prisma } from "@/app/api/prisma";
import { PackagingType } from "@/lib/generated/prisma";
import {
  createContainer,
  createDemand,
  createDonationWithArticle,
  createExercise,
  resetDatabase,
  seed,
} from "./helpers/db";
import { jsonRequest } from "./helpers/http";

type GetHandler = (request: NextRequest) => Promise<Response>;

function apiUrl(path: string, exercise?: string) {
  const url = new URL(`http://localhost${path}`);
  if (exercise !== undefined) url.searchParams.set("exercise", exercise);
  return url.toString();
}

async function read(handler: GetHandler, path: string, exercise?: string) {
  const response = await handler(new NextRequest(apiUrl(path, exercise)));
  return { response, body: await response.json() };
}

function containerBody() {
  return { packaging: PackagingType.CARDBOARD, contents: [] };
}

function demandBody(associationId: string) {
  return { association_id: associationId, containers: [], linkedContainers: [] };
}

describe("exercise scope on operational lists", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("defaults to the current exercise when no label is supplied", async () => {
    const { articleType, association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");
    await createDonationWithArticle(articleType.id, 1, {
      exercise_id: exercise2026.id,
    });
    await createDonationWithArticle(articleType.id, 2, {
      exercise_id: exercise2027.id,
    });
    await createDemand(association.id, { exercise_id: exercise2026.id });
    await createDemand(association.id, { exercise_id: exercise2027.id });

    const donations = await read(getDonations, "/api/donations");
    const demands = await read(getDemands, "/api/demands");

    expect(donations.body).toHaveLength(1);
    expect(donations.body[0].articles[0].quantity).toBe(2);
    expect(demands.body).toHaveLength(1);
    expect(
      await prisma.demand.count({ where: { exercise_id: exercise2027.id } }),
    ).toBe(1);
  });

  it("lists only the explicitly selected exercise", async () => {
    const { articleType, association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");
    await createDonationWithArticle(articleType.id, 1, {
      exercise_id: exercise2026.id,
    });
    await createDonationWithArticle(articleType.id, 2, {
      exercise_id: exercise2027.id,
    });
    await createDemand(association.id, { exercise_id: exercise2026.id });
    await createDemand(association.id, { exercise_id: exercise2027.id });

    const donations = await read(getDonations, "/api/donations", "2026");
    const demands = await read(getDemands, "/api/demands", "2026");

    expect(donations.body).toHaveLength(1);
    expect(donations.body[0].articles[0].quantity).toBe(1);
    expect(demands.body).toHaveLength(1);
  });

  it("filters containers in both the full and free scopes", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const exercise2027 = await createExercise("2027");
    const demand2026 = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    await createContainer({
      exercise_id: exercise2026.id,
      demand: { connect: { id: demand2026.id } },
    });
    await createContainer({ exercise_id: exercise2026.id });
    await createContainer({ exercise_id: exercise2027.id });

    const all2026 = await read(getContainers, "/api/containers?scope=all", "2026");
    const free2026 = await read(getContainers, "/api/containers", "2026");
    const free2027 = await read(getContainers, "/api/containers", "2027");

    expect(all2026.body).toHaveLength(2);
    expect(free2026.body).toHaveLength(1);
    expect(free2027.body).toHaveLength(1);
  });

  it("refuses an unknown or non-numeric exercise label", async () => {
    for (const [path, handler] of [
      ["/api/donations", getDonations],
      ["/api/demands", getDemands],
      ["/api/containers", getContainers],
    ] as const) {
      for (const label of ["2099", "all", "vingt-six"]) {
        const { response, body } = await read(handler, path, label);
        expect(response.status).toBe(400);
        expect(body.message).toContain("Exercice inconnu");
      }
    }
  });

  it("does not expose an all-years option", async () => {
    const { response } = await read(getDemands, "/api/demands", "all");
    expect(response.status).toBe(400);
  });
});

describe("exercise scope on creations", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("tags donations, demands and containers with the selected exercise", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    await createExercise("2027");

    const donationResponse = await postDonation(
      jsonRequest(apiUrl("/api/donations", "2026"), "POST", {
        description: "Donation 2026",
        articles: [],
      }),
    );
    const demandResponse = await postDemand(
      jsonRequest(apiUrl("/api/demands", "2026"), "POST", demandBody(association.id)),
    );
    const containerResponse = await postContainer(
      jsonRequest(apiUrl("/api/containers", "2026"), "POST", containerBody()),
    );

    expect(donationResponse.status).toBe(200);
    expect(demandResponse.status).toBe(200);
    expect(containerResponse.status).toBe(200);

    const donation = await donationResponse.json();
    const demand = await demandResponse.json();
    const container = await containerResponse.json();

    expect(
      (await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } }))
        .exercise_id,
    ).toBe(exercise2026.id);
    expect(
      (await prisma.demand.findUniqueOrThrow({ where: { id: demand.id } }))
        .exercise_id,
    ).toBe(exercise2026.id);
    expect(
      (await prisma.container.findUniqueOrThrow({ where: { id: container.id } }))
        .exercise_id,
    ).toBe(exercise2026.id);
  });

  it("defaults creations to the current exercise", async () => {
    const { association } = await seed();
    const exercise2027 = await createExercise("2027");

    const response = await postDemand(
      jsonRequest(apiUrl("/api/demands"), "POST", demandBody(association.id)),
    );
    const demand = await response.json();

    expect(
      (await prisma.demand.findUniqueOrThrow({ where: { id: demand.id } }))
        .exercise_id,
    ).toBe(exercise2027.id);
  });

  it("refuses an unknown exercise label on creation", async () => {
    const { association } = await seed();

    const response = await postDemand(
      jsonRequest(apiUrl("/api/demands", "2099"), "POST", demandBody(association.id)),
    );

    expect(response.status).toBe(400);
    expect(await prisma.demand.count()).toBe(0);
  });
});

describe("editing a past exercise", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("can still containerize, distribute and cancel a past exercise's container", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    const demand2026 = await createDemand(association.id, {
      exercise_id: exercise2026.id,
    });
    const container2026 = await createContainer({
      exercise_id: exercise2026.id,
      demand: { connect: { id: demand2026.id } },
    });
    await createExercise("2027");

    for (const action of [
      "containerize",
      "distribute",
      "undistribute",
      "uncontainerize",
    ]) {
      const response = await patchContainer(
        jsonRequest(apiUrl("/api/containers", "2026"), "PATCH", {
          id: container2026.id,
          action,
        }),
      );
      expect(response.status).toBe(200);
    }

    const stored = await prisma.container.findUniqueOrThrow({
      where: { id: container2026.id },
    });
    expect(stored.containerized_at).toBeNull();
    expect(stored.distributed_at).toBeNull();
    expect(stored.exercise_id).toBe(exercise2026.id);
  });

  it("can create a donation, demand and container in a past exercise", async () => {
    const { association } = await seed();
    const exercise2026 = await prisma.exercise.findUniqueOrThrow({
      where: { label: "2026" },
    });
    await createExercise("2027");

    const donationResponse = await postDonation(
      jsonRequest(apiUrl("/api/donations", "2026"), "POST", {
        description: "Rattrapage 2026",
        articles: [],
      }),
    );
    const demandResponse = await postDemand(
      jsonRequest(apiUrl("/api/demands", "2026"), "POST", demandBody(association.id)),
    );
    const containerResponse = await postContainer(
      jsonRequest(apiUrl("/api/containers", "2026"), "POST", containerBody()),
    );

    expect(donationResponse.status).toBe(200);
    expect(demandResponse.status).toBe(200);
    expect(containerResponse.status).toBe(200);
    expect(
      await prisma.demand.count({ where: { exercise_id: exercise2026.id } }),
    ).toBe(1);
  });
});
