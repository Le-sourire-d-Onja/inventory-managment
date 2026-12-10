import { NextRequest, NextResponse } from "next/server";
import ExercisesService, {
  ExerciseOverflowError,
  StaleExerciseError,
} from "../exercises.service";
import { createNextExerciseDtoSchema } from "../dto/create-next-exercise.dto";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createNextExerciseDtoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Libellé d'exercice attendu invalide" },
      { status: 400 },
    );
  }

  try {
    const result = await ExercisesService.createNext(parsed.data.expected);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof StaleExerciseError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    if (error instanceof ExerciseOverflowError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    throw error;
  }
}
