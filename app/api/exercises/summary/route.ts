import { NextRequest, NextResponse } from "next/server";
import ExercisesService from "../exercises.service";
import { UnknownExerciseError } from "../exercise.errors";

export async function GET(request: NextRequest) {
  try {
    const summary = await ExercisesService.summary(
      request.nextUrl.searchParams.get("exercise"),
    );
    return NextResponse.json(summary);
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
