import { prisma } from "../prisma";
import { ArticleTypeDto, ArticleTypeFigures } from "./dto/article-types.dto";
import type { StockDto } from "../stocks/dto/stock.dto";
import { CreateArticleTypeDto } from "./dto/create-article-type.dto";
import { UpdateArticleTypeDto } from "./dto/update-article-type.entity";
import ContainersService from "../containers/containers.service";

export default class ArticleTypesService {

  /**
   * This function is used to retrieve all the associations of the database
   * 
   * @returns All the association entity of the database
   */
  static async findAll(): Promise<ArticleTypeDto[]> {
    const articleTypes = await prisma.articleType.findMany({
      orderBy: {
        name: "asc",
      }
    });
    return articleTypes.map((articleType) => ArticleTypeDto.parse(articleType));
  }

  /**
   * This function is used to find the articleType
   * by name
   * 
   * @param name The article name to find
   * @returns the article or null
   */
  static async findByName(name: string): Promise<ArticleTypeDto | null> {
    const articleType = await prisma.articleType.findFirst({
      where: { name: name },
    });
    return articleType ? ArticleTypeDto.parse(articleType) : null;
  }

  /** Attaches the selected Exercise's Stock figures to each catalogue entry. */
  static withStockFigures(
    articleTypes: ArticleTypeDto[],
    stocks: StockDto[],
  ): ArticleTypeDto[] {
    const figuresByType = new Map<string, ArticleTypeFigures>(
      stocks.map((stock) => [
        stock.type.id,
        {
          quantity: stock.quantity,
          total_weight: stock.weight,
          total_volume: stock.volume,
          total_value: stock.value,
        },
      ]),
    );
    return articleTypes.map((articleType) => {
      const figures = figuresByType.get(articleType.id);
      return new ArticleTypeDto(
        articleType.id,
        articleType.name,
        articleType.weight,
        articleType.volume,
        articleType.value,
        figures,
      );
    });
  }

  /**
   * This function is used to create a articleType in the database
   *
   * @param data The entity to create the articleType
   * @returns The created articleType
   */
  static async create(data: CreateArticleTypeDto): Promise<ArticleTypeDto> {
    const existing = await ArticleTypesService.findByName(data.name);
    if (existing) {
      throw new Error("Article already exists");
    }
    const articleType = await prisma.articleType.create({
      data: data,
    });
    return ArticleTypeDto.parse(articleType);
  }

  /**
 * This function is used to update a articleType in the database
 * 
 * @param createArticleType The entity to update the articleType, the id to update
 * the articleType is included in the object
 * @returns The updated articleType
 */
  static async update(data: UpdateArticleTypeDto): Promise<ArticleTypeDto> {
    if (!data.id) {
      throw new Error("Article type id is required");
    }
    const duplicate = await prisma.articleType.findFirst({
      where: { name: data.name, NOT: { id: data.id } },
    });
    if (duplicate) {
      throw new Error("Article already exists");
    }
    const { id, ...values } = data;
    const articleType = await prisma.articleType.update({
      where: { id },
      data: values,
    });
    await ContainersService.recomputeAggregatesForArticleType(articleType.id);
    return ArticleTypeDto.parse(articleType);
  }

  /**
   * This function is used to delete a articleType in the database
   * 
   * @param id The articleType id to be deleted
   * @returns The deleted articleType  
   */
  static async delete(id: string): Promise<ArticleTypeDto> {
    const articleType = await prisma.articleType.delete({
      where: { id: id },
    });
    return ArticleTypeDto.parse(articleType);
  }

}