import { ExportsService } from "@/app/api/exports/exports.service";
import { NextRequest, NextResponse } from "next/server";
import { DemandDto } from "../dto/demand.dto";
import DemandsService from "../demands.service";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";

export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const demands = await DemandsService.findAll(exercise.id);
    const exportData = demands.map((demand) => DemandDto.exportValues(demand));
    const exportHeaders = DemandDto.exportHeaders();
    const buffer = await ExportsService.export(exportHeaders, exportData);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="demandes-${exercise.label}.xlsx"`,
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
