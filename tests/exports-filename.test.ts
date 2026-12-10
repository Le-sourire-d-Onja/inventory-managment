import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as exportDonations } from "@/app/api/donations/export/route";
import { GET as exportDemands } from "@/app/api/demands/export/route";
import { GET as exportContainers } from "@/app/api/containers/export/route";
import { GET as exportStocks } from "@/app/api/stocks/export/route";
import { GET as exportAssociations } from "@/app/api/associations/export/route";
import { GET as exportArticleTypes } from "@/app/api/article-types/export/route";
import { createExercise, resetDatabase } from "./helpers/db";

type GetHandler = (request: NextRequest) => Promise<Response>;

function exportRequest(handler: GetHandler, path: string, query = "") {
  return handler(new NextRequest(`http://localhost${path}?${query}`));
}

function dispositionOf(response: Response): string {
  return response.headers.get("Content-Disposition") ?? "";
}

const exports: {
  name: string;
  handler: GetHandler;
  path: string;
  query?: string;
  file: (label: string) => string;
}[] = [
  {
    name: "donations",
    handler: exportDonations,
    path: "/api/donations/export",
    file: (label) => `donations-${label}.xlsx`,
  },
  {
    name: "demandes",
    handler: exportDemands,
    path: "/api/demands/export",
    file: (label) => `demandes-${label}.xlsx`,
  },
  {
    name: "contenants",
    handler: exportContainers,
    path: "/api/containers/export",
    file: (label) => `contenants-${label}.xlsx`,
  },
  {
    name: "stock",
    handler: exportStocks,
    path: "/api/stocks/export",
    query: "type=stock",
    file: (label) => `stock-${label}.xlsx`,
  },
  {
    name: "stock empoté",
    handler: exportStocks,
    path: "/api/stocks/export",
    query: "type=container",
    file: (label) => `stock-empote-${label}.xlsx`,
  },
  {
    name: "associations",
    handler: exportAssociations,
    path: "/api/associations/export",
    file: (label) => `associations-${label}.xlsx`,
  },
  {
    name: "types d'article",
    handler: exportArticleTypes,
    path: "/api/article-types/export",
    file: (label) => `types-article-${label}.xlsx`,
  },
];

describe("export file names carry the exercise label", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  for (const entry of exports) {
    it(`names the ${entry.name} export after the selected exercise`, async () => {
      await createExercise("2027");

      const in2026 = await exportRequest(
        entry.handler,
        entry.path,
        `${entry.query ?? ""}${entry.query ? "&" : ""}exercise=2026`,
      );
      const in2027 = await exportRequest(
        entry.handler,
        entry.path,
        `${entry.query ?? ""}${entry.query ? "&" : ""}exercise=2027`,
      );

      expect(in2026.status).toBe(200);
      expect(in2027.status).toBe(200);
      expect(dispositionOf(in2026)).toContain(entry.file("2026"));
      expect(dispositionOf(in2027)).toContain(entry.file("2027"));
    });

    it(`refuses an unknown exercise on the ${entry.name} export`, async () => {
      const response = await exportRequest(
        entry.handler,
        entry.path,
        `${entry.query ?? ""}${entry.query ? "&" : ""}exercise=2099`,
      );

      expect(response.status).toBe(400);
    });
  }
});
