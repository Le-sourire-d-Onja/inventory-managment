import { NextRequest, NextResponse } from "next/server";
import ArticleTypesService from "./article-types.service";
import StocksService from "../stocks/stocks.service";
import ExercisesService from "../exercises/exercises.service";
import { createArticleTypeDtoSchema } from "./dto/create-article-type.dto";
import { updateArticleTypeDtoSchema } from "./dto/update-article-type.entity";
import { isPrismaErrorCode } from "@/lib/prisma-errors";
import { unknownExerciseResponse } from "../exercises/exercise-http";

/**
 * The catalogue is global, but the figures shown next to each Type d'article
 * follow the selected Exercise. They reuse the Stock rule so the article type
 * page and the dashboard can never disagree.
 */
export async function GET(request: NextRequest) {
  try {
    const exercise = await ExercisesService.resolve(
      request.nextUrl.searchParams.get("exercise"),
    );
    const [data, stocks] = await Promise.all([
      ArticleTypesService.findAll(),
      StocksService.findAll("stock", exercise.id),
    ]);
    return NextResponse.json(ArticleTypesService.withStockFigures(data, stocks));
  } catch (error) {
    const exerciseError = unknownExerciseResponse(error);
    if (exerciseError) return exerciseError;
    throw error;
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const createArticleType = createArticleTypeDtoSchema.safeParse(body);
  if (!createArticleType.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  try {
    const articleType = await ArticleTypesService.create(createArticleType.data);
    return NextResponse.json(articleType);
  } catch {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const updateArticleType = updateArticleTypeDtoSchema.safeParse(body);
  if (!updateArticleType.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  try {
    const articleType = await ArticleTypesService.update(updateArticleType.data);
    return NextResponse.json(articleType);
  } catch {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
}

function isForeignKeyViolation(error: unknown): boolean {
  return isPrismaErrorCode(error, "P2003");
}

export async function DELETE(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  try {
    const articleType = await ArticleTypesService.delete(id);
    return NextResponse.json(articleType);
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return NextResponse.json(
        {
          message:
            "Impossible de supprimer ce type d'article : il est utilisé dans une donation ou un contenu.",
        },
        { status: 409 },
      );
    }
    throw error;
  }
}