import { ExportsService } from "@/app/api/exports/exports.service";
import AssociationsService from "../associations.service";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";
import { AssociationDto } from "../dto/association.dto";
import { AssociationExportDto } from "../dto/association-export.dto";
import { NextRequest, NextResponse } from "next/server";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  try {
    const exercise = await ExercisesService.resolve(searchParams.get("exercise"));

    if (!searchParams.has("id")) {
      const associations = await AssociationsService.findAll(exercise.id);
      const exportData = associations.map((association) => AssociationDto.exportValues(association));
      const exportHeaders = AssociationDto.exportHeaders();
      const buffer = await ExportsService.export(exportHeaders, exportData);
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": XLSX_MIME,
          "Content-Disposition": `attachment; filename="associations-${exercise.label}.xlsx"`,
        },
      });
    }

    // An explicit but empty `?id=` is a client error, not a request for the
    // global export: only the absence of the parameter keeps that behaviour.
    const id = searchParams.get("id");
    const association = id
      ? await AssociationsService.findForExport(id, exercise.id)
      : null;
    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    const buffer = await ExportsService.exportSheets(association.sheets());
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": XLSX_MIME,
        "Content-Disposition": `attachment; filename="${AssociationExportDto.fileName(association.association, exercise.label)}"`,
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
