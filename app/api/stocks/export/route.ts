import { ExportsService } from "@/app/api/exports/exports.service";
import { NextRequest, NextResponse } from "next/server";
import StocksService from "../stocks.service";
import { StockDto } from "../dto/stock.dto";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get('type') ?? 'stock';
  if (!['stock', 'container'].includes(type)) {
    return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 });
  }
  try {
    const exercise = await ExercisesService.resolve(searchParams.get("exercise"));
    const stocksStock = await StocksService.findAll(
      type as "stock" | "container",
      exercise.id,
    );
    const exportData = stocksStock.map((stock) => StockDto.exportValues(stock));
    const exportHeaders = StockDto.exportHeaders();
    const buffer = await ExportsService.export(exportHeaders, exportData);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${type === "container" ? "stock-empote" : "stock"}-${exercise.label}.xlsx"`,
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
