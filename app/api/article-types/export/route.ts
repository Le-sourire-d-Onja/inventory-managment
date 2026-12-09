import { ExportsService } from "@/app/api/exports/exports.service";
import ArticleTypesService from "../article-types.service";
import StocksService from "../../stocks/stocks.service";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";
import { NextRequest, NextResponse } from "next/server";
import { ArticleTypeDto } from "../dto/article-types.dto";

export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const [articleTypes, stocks] = await Promise.all([
      ArticleTypesService.findAll(),
      StocksService.findAll("stock", exercise.id),
    ]);
    const figuresByType = new Map(
      stocks.map((stock) => [
        stock.type.id,
        {
          quantity: stock.quantity,
          total_weight: stock.weight,
          total_volume: stock.volume,
          total_value: stock.value,
        },
      ]),
    );
    const rows = articleTypes.map((articleType) =>
      ArticleTypesService.withFigures(
        articleType,
        figuresByType.get(articleType.id),
      ),
    );
    const exportData = rows.map((articleType) =>
      ArticleTypeDto.exportValues(articleType),
    );
    const exportHeaders = ArticleTypeDto.exportHeaders();
    const buffer = await ExportsService.export(exportHeaders, exportData);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="types-article-${exercise.label}.xlsx"`,
      },
    });
  } catch (error) {
    if (error instanceof UnknownExerciseError) {
      return NextResponse.json(
        { message: `Exercice inconnu : ${error.label}` },
        { status: 400 },
      );
    }
    throw error;
  }
}
