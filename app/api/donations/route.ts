import { NextRequest, NextResponse } from "next/server";
import DonationsService from "./donations.service";
import { createDonationDtoSchema } from "./dto/create-donation.dto";
import { updateDonationDtoSchema } from "./dto/update-donation.entity";
import ExercisesService from "../exercises/exercises.service";
import { UnknownExerciseError } from "../exercises/exercise.errors";

function unknownExerciseResponse(label: string) {
  return NextResponse.json(
    { message: `Exercice inconnu : ${label}` },
    { status: 400 },
  );
}

export async function GET(request: NextRequest) {
  const label = request.nextUrl.searchParams.get("exercise");
  try {
    const exercise = await ExercisesService.resolve(label);
    const data = await DonationsService.findAll(exercise.id);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnknownExerciseError) {
      return unknownExerciseResponse(error.label);
    }
    throw error;
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const createDonation = createDonationDtoSchema.safeParse(body);
  if (!createDonation.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const donation = await DonationsService.create(createDonation.data, exercise.id);
    return NextResponse.json(donation);
  } catch (error) {
    if (error instanceof UnknownExerciseError) {
      return unknownExerciseResponse(error.label);
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const updateDonation = updateDonationDtoSchema.safeParse(body);
  if (!updateDonation.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  const donation = await DonationsService.update(updateDonation.data);
  return NextResponse.json(donation);
}

export async function DELETE(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  const donation = await DonationsService.delete(id);
  return NextResponse.json(donation);
}
