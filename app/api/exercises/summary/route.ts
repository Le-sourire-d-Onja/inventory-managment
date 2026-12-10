import { NextRequest, NextResponse } from "next/server";
import ExercisesService from "../exercises.service";
import { unknownExerciseResponse } from "../exercise-http";

export async function GET(request: NextRequest) {
  try {
    const summary = await ExercisesService.summary(
      request.nextUrl.searchParams.get("exercise"),
    );
    return NextResponse.json(summary);
  } catch (error) {
    const exerciseError = unknownExerciseResponse(error);
    if (exerciseError) return exerciseError;
    throw error;
  }
}
