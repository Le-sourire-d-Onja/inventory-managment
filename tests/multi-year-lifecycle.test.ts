import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getDonations, POST as postDonation } from "@/app/api/donations/route";
import { GET as getDemands, POST as postDemand } from "@/app/api/demands/route";
import {
  GET as getContainers,
  PATCH as patchContainer,
} from "@/app/api/containers/route";
import { POST as nextExercise } from "@/app/api/exercises/next/route";
import { GET as exerciseSummary } from "@/app/api/exercises/summary/route";
import { PackagingType } from "@/lib/generated/prisma";
import { resetDatabase, seed } from "./helpers/db";
import { jsonRequest, stockQuantityOf } from "./helpers/http";

type DemandBody = {
  id: string;
  containers: { id: string; state?: { key?: string } }[];
};

function url(path: string, params: Record<string, string> = {}) {
  const value = new URL(`http://localhost${path}`);
  for (const [key, parameter] of Object.entries(params)) {
    value.searchParams.set(key, parameter);
  }
  return value.toString();
}

function demandPayload(associationId: string, quantity: number, typeId: string) {
  return {
    association_id: associationId,
    containers: [
      {
        packaging: PackagingType.CARDBOARD,
        contents: [{ type_id: typeId, quantity }],
      },
    ],
    linkedContainers: [],
  };
}

async function createDemandIn(
  exercise: string,
  associationId: string,
  typeId: string,
  quantity: number,
): Promise<DemandBody> {
  const response = await postDemand(
    jsonRequest(url("/api/demands", { exercise }), "POST", demandPayload(associationId, quantity, typeId)),
  );
  expect(response.status).toBe(200);
  return (await response.json()) as DemandBody;
}

async function listContainers(exercise: string) {
  const response = await getContainers(
    new NextRequest(url("/api/containers", { scope: "all", exercise })),
  );
  return (await response.json()) as { id: string }[];
}

async function transition(exercise: string, id: string, action: string) {
  return patchContainer(
    jsonRequest(url("/api/containers", { exercise }), "PATCH", { id, action }),
  );
}

describe("cycle de vie multi-exercices", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("termine une campagne passée sans toucher à la campagne suivante", async () => {
    const { articleType, association } = await seed();

    // Campagne 2026 : une donation, une demande, un contenant attribué.
    await postDonation(
      jsonRequest(url("/api/donations", { exercise: "2026" }), "POST", {
        description: "Donation 2026",
        articles: [{ type_id: articleType.id, quantity: 100 }],
      }),
    );
    const demand2026 = await createDemandIn("2026", association.id, articleType.id, 10);
    const container2026 = demand2026.containers[0].id;

    expect(await stockQuantityOf(articleType.id, "stock", "2026")).toBe(90);

    // Passage explicite à 2027.
    const next = await nextExercise(
      jsonRequest("http://localhost/api/exercises/next", "POST", {
        expected: "2026",
      }),
    );
    expect(next.status).toBe(200);
    expect(((await next.json()) as { current: { label: string } }).current.label).toBe(
      "2027",
    );

    // Nouvelle campagne, démarrée à zéro, avec ses propres données.
    await postDonation(
      jsonRequest(url("/api/donations", { exercise: "2027" }), "POST", {
        description: "Donation 2027",
        articles: [{ type_id: articleType.id, quantity: 50 }],
      }),
    );
    const demand2027 = await createDemandIn("2027", association.id, articleType.id, 5);

    expect(await stockQuantityOf(articleType.id, "stock", "2026")).toBe(90);
    expect(await stockQuantityOf(articleType.id, "stock", "2027")).toBe(45);
    expect(await stockQuantityOf(articleType.id, "stock")).toBe(45);

    // Retour sur 2026 : le contenant non distribué est toujours visible.
    const containers2026 = await listContainers("2026");
    expect(containers2026.map((container) => container.id)).toContain(container2026);
    const containers2027 = await listContainers("2027");
    expect(containers2027.map((container) => container.id)).not.toContain(
      container2026,
    );

    // Empotage puis distribution d'un contenant 2026, après le passage.
    expect((await transition("2026", container2026, "containerize")).status).toBe(200);
    const distributed = await transition("2026", container2026, "distribute");
    expect(distributed.status).toBe(200);
    expect(((await distributed.json()) as { state: { key: string } }).state.key).toBe(
      "distributed",
    );

    // Les stocks et statuts de 2027 n'ont pas bougé.
    expect(await stockQuantityOf(articleType.id, "stock", "2027")).toBe(45);
    const untouched2027 = (await (
      await getDemands(new NextRequest(url("/api/demands", { exercise: "2027" })))
    ).json()) as DemandBody[];
    expect(untouched2027).toHaveLength(1);
    expect(untouched2027[0].id).toBe(demand2027.id);

    // Annulation de la distribution 2026 : toujours sans effet sur 2027.
    const undone = await transition("2026", container2026, "undistribute");
    expect(undone.status).toBe(200);
    expect(((await undone.json()) as { state: { key: string } }).state.key).toBe(
      "containerized",
    );
    expect(await stockQuantityOf(articleType.id, "stock", "2026")).toBe(90);
    expect(await stockQuantityOf(articleType.id, "stock", "2027")).toBe(45);
  });

  it("garde le contenant 2026 modifiable depuis l'exercice 2027 courant", async () => {
    const { articleType, association } = await seed();
    const demand2026 = await createDemandIn("2026", association.id, articleType.id, 10);
    await nextExercise(
      jsonRequest("http://localhost/api/exercises/next", "POST", {
        expected: "2026",
      }),
    );

    const response = await patchContainer(
      jsonRequest(url("/api/containers", { exercise: "2026" }), "PATCH", {
        id: demand2026.containers[0].id,
        packaging: PackagingType.FILM,
      }),
    );

    expect(response.status).toBe(200);
    expect(((await response.json()) as { packaging: string }).packaging).toBe(
      PackagingType.FILM,
    );
  });

  it("résume ce qui reste dans l'exercice que l'on quitte", async () => {
    const { articleType, association } = await seed();
    await postDonation(
      jsonRequest(url("/api/donations", { exercise: "2026" }), "POST", {
        description: "Donation 2026",
        articles: [{ type_id: articleType.id, quantity: 25 }],
      }),
    );
    await createDemandIn("2026", association.id, articleType.id, 5);

    const summary = await exerciseSummary(
      new NextRequest(url("/api/exercises/summary", { exercise: "2026" })),
    );
    const body = (await summary.json()) as {
      undistributedContainers: { assigned: number; total: number };
      remainingStock: { totals: { quantity: number } };
    };

    expect(body.undistributedContainers.assigned).toBe(1);
    expect(body.undistributedContainers.total).toBe(1);
    expect(body.remainingStock.totals.quantity).toBe(20);
  });

  it("ne mélange jamais les listes de donations entre deux exercices", async () => {
    const { articleType } = await seed();
    await postDonation(
      jsonRequest(url("/api/donations", { exercise: "2026" }), "POST", {
        description: "Donation 2026",
        articles: [{ type_id: articleType.id, quantity: 10 }],
      }),
    );
    await nextExercise(
      jsonRequest("http://localhost/api/exercises/next", "POST", {
        expected: "2026",
      }),
    );
    await postDonation(
      jsonRequest(url("/api/donations", { exercise: "2027" }), "POST", {
        description: "Donation 2027",
        articles: [{ type_id: articleType.id, quantity: 20 }],
      }),
    );

    const in2026 = (await (
      await getDonations(new NextRequest(url("/api/donations", { exercise: "2026" })))
    ).json()) as { description: string }[];
    const in2027 = (await (
      await getDonations(new NextRequest(url("/api/donations", { exercise: "2027" })))
    ).json()) as { description: string }[];

    expect(in2026.map((donation) => donation.description)).toEqual(["Donation 2026"]);
    expect(in2027.map((donation) => donation.description)).toEqual(["Donation 2027"]);
  });
});
