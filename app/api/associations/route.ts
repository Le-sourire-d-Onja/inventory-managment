import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import AssociationsService, {
  AssociationHasDemandsError,
} from "./associations.service";
import ExercisesService from "../exercises/exercises.service";
import { UnknownExerciseError } from "../exercises/exercise.errors";
import { CreateAssociationDto, createAssociationDtoSchema } from "./dto/create-association.dto";
import { updateAssociationDtoSchema } from "./dto/update-association.dto";

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error as { code?: string }).code === "P2002"
  );
}

export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const data = await AssociationsService.findAll(exercise.id);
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

export async function POST(request: NextRequest) {
  const body = await request.json();
  const createAssociation = createAssociationDtoSchema.safeParse(body);
  if (!createAssociation.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  try {
    const association = await AssociationsService.create(createAssociation.data as CreateAssociationDto);
    return NextResponse.json(association);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ message: "Conflict" }, { status: 409 });
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const updateAssociation = updateAssociationDtoSchema.safeParse(body);
  if (!updateAssociation.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  try {
    const association = await AssociationsService.update(updateAssociation.data);
    return NextResponse.json(association);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ message: "Conflict" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  try {
    const association = await AssociationsService.delete(id);
    return NextResponse.json(association);
  } catch (error) {
    if (error instanceof AssociationHasDemandsError) {
      return NextResponse.json(
        { message: error.message },
        { status: 409 },
      );
    }
    throw error;
  }
}