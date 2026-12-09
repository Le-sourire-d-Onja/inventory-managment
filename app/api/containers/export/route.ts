import { ExportsService } from "@/app/api/exports/exports.service";
import { NextRequest, NextResponse } from "next/server";
import ContainersService from "../containers.service";
import { ContainerDto } from "../dto/container.dto";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";

export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const containers = await ContainersService.findByScope("all", exercise.id);
    const exportData = containers.map((container) => ContainerDto.exportValues(container));
    const exportHeaders = ContainerDto.exportHeaders();
    const buffer = await ExportsService.export(exportHeaders, exportData);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="contenants-${exercise.label}.xlsx"`,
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
