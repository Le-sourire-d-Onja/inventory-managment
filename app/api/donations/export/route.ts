import { ExportsService } from "@/app/api/exports/exports.service";
import { NextRequest, NextResponse } from "next/server";
import DonationsService from "../donations.service";
import { DonationDto } from "../dto/donation.dto";
import ExercisesService from "../../exercises/exercises.service";
import { UnknownExerciseError } from "../../exercises/exercise.errors";

export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const donations = await DonationsService.findAll(exercise.id);
    const exportData = donations.map((donation) => DonationDto.exportValues(donation));
    const exportHeaders = DonationDto.exportHeaders();
    const buffer = await ExportsService.export(exportHeaders, exportData);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="donations-${exercise.label}.xlsx"`,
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
