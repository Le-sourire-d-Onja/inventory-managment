import { NextResponse } from "next/server";
import ExercisesService from "./exercises.service";

export async function GET() {
  const exercises = await ExercisesService.findAll();
  const current = exercises[0] ?? null;
  return NextResponse.json({ current, exercises });
}
