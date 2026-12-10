import { prisma } from "../prisma";
import { CreateAssociationDto } from "./dto/create-association.dto";
import { AssociationDto } from "./dto/association.dto";
import { AssociationExportDto } from "./dto/association-export.dto";
import { UpdateAssociationDto } from "./dto/update-association.dto";
import { associationExportInclude } from "./entity/association.entity";

/**
 * Raised when deleting an Association that still carries Demands. The guard is
 * intentionally global (all Exercises): deleting from the current year's view
 * must never erase another year's history through the cascade.
 */
export class AssociationHasDemandsError extends Error {
  constructor(
    public readonly associationId: string,
    public readonly demandCount: number,
  ) {
    super(
      `Impossible de supprimer cette association : ${demandCount} demande${demandCount > 1 ? "s" : ""} ${demandCount > 1 ? "y sont encore rattachées" : "y est encore rattachée"}, toutes années confondues.`,
    );
    this.name = "AssociationHasDemandsError";
  }
}

export default class AssociationsService {

  /**
   * This function is used to retrieve all the associations of the database.
   * Associations are shared by every Exercise, but the demand count follows
   * the selected Exercise: the catalogue stays global while its figures do not
   * mix two campaigns.
   *
   * @param exerciseId The Exercise whose Demands must be counted
   * @returns All the association entities of the database
   */
  static async findAll(exerciseId: string): Promise<AssociationDto[]> {
    const associations = await prisma.association.findMany({
      include: {
        _count: {
          select: { demands: { where: { exercise_id: exerciseId } } },
        },
      },
    });
    return associations.map((association) =>
      AssociationDto.parse(association, association._count.demands),
    );
  }

  /**
   * This function is used to retrieve one association with everything needed
   * for its workbook export: its demands of the selected Exercise and their
   * currently attached containers and contents.
   *
   * @param id The id of the association
   * @param exerciseId The Exercise whose Demands must be exported
   * @returns The export entity, or null if the association doesn't exist
   */
  static async findForExport(
    id: string,
    exerciseId?: string,
  ): Promise<AssociationExportDto | null> {
    const association = await prisma.association.findUnique({
      where: { id },
      include: associationExportInclude(exerciseId),
    });
    return association ? AssociationExportDto.parse(association) : null;
  }

  /**
   * This function is used to create a association in the database
   *
   * @param createAssociation The entity to create the association
   * @returns The created association
   */
  static async create(createAssociation: CreateAssociationDto): Promise<AssociationDto> {
    const association = await prisma.association.create({
      data: createAssociation,
    });
    return AssociationDto.parse(association);
  }

  /**
 * This function is used to update a association in the database
 * 
 * @param createAssociation The entity to update the association, the id to update
 * the association is included in the object
 * @returns The updated association
 */
  static async update(updateAssociation: UpdateAssociationDto): Promise<AssociationDto> {
    const association = await prisma.association.update({
      where: { id: updateAssociation.id },
      data: updateAssociation,
    });
    return AssociationDto.parse(association);
  }

  static async delete(id: string): Promise<AssociationDto> {
    const demandCount = await prisma.demand.count({
      where: { association_id: id },
    });
    if (demandCount > 0) {
      throw new AssociationHasDemandsError(id, demandCount);
    }

    const association = await prisma.association.delete({
      where: { id: id },
    });
    return AssociationDto.parse(association);
  }
}