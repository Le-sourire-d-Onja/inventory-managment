import { NextRequest, NextResponse } from "next/server";
import StocksService from "./stocks.service";
import ExercisesService from "../exercises/exercises.service";
import { UnknownExerciseError } from "../exercises/exercise.errors";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get('type') ?? 'stock';
  if (!['stock', 'container'].includes(type)) {
    return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 });
  }
  try {
    const exercise = await ExercisesService.resolve(searchParams.get("exercise"));
    const data = await StocksService.findAll(
      type as "stock" | "container",
      exercise.id,
    );
    return NextResponse.json(data);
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
