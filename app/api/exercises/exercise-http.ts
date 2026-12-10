import { NextResponse } from "next/server";
import { UnknownExerciseError } from "./exercise.errors";

/**
 * Maps an unknown Exercise label to the shared 400 response, or returns null
 * when the error is something else. Routes keep their own catch blocks for
 * their domain errors and fall through to this helper.
 */
export function unknownExerciseResponse(error: unknown): NextResponse | null {
  if (!(error instanceof UnknownExerciseError)) return null;
  return NextResponse.json(
    { message: `Exercice inconnu : ${error.label}` },
    { status: 400 },
  );
}
