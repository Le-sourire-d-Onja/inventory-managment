import {
  ArticleType,
  Association,
  Container,
  Content,
  Demand,
} from "@/lib/generated/prisma";
import { contentInclude } from "../../containers/entity/content.entity";

export type AssociationEntity = Association;

export type AssociationExportContainer = Container & {
  contents: (Content & { type: ArticleType })[];
};

export type AssociationExportDemand = Demand & {
  containers: AssociationExportContainer[];
};

export type AssociationExportEntity = Association & {
  demands: AssociationExportDemand[];
};

export function associationExportInclude(exerciseId?: string) {
  return {
    demands: {
      where: exerciseId ? { exercise_id: exerciseId } : undefined,
      include: {
        containers: {
          include: {
            contents: {
              include: contentInclude,
            },
          },
        },
      },
    },
  };
}
