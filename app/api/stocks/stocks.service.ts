import { prisma } from "../prisma";
import { StockDto } from "./dto/stock.dto";
import ArticleTypesService from "../article-types/article-types.service";

export default class StocksService {
  /**
   * Computes the Stock or the Stock empoté for one Exercise.
   *
   * The two modes are strictly partitioned by Exercise: a Donation of 2027 can
   * never feed a Demand of 2026, and the empoté figure only counts Containers
   * of the selected Exercise.
   */
  static async findAll(
    type: "stock" | "container",
    exerciseId: string,
  ): Promise<StockDto[]> {
    const articleTypes = await ArticleTypesService.findAll();
    const articleTypeById = new Map(
      articleTypes.map((articleType) => [articleType.id, articleType]),
    );

    // "container" (Stock empoté): the Contents held by Containers at status
    // Empoté (containerized_at set, distributed_at null) of the Exercise. The
    // exported rows are exactly the article types those Contents carry: a type
    // held only inside an Empoté Container shows up even if it was never part
    // of a Donation.
    if (type === "container") {
      const contents = await prisma.content.groupBy({
        by: ["type_id"],
        where: {
          container: {
            exercise_id: exerciseId,
            containerized_at: { not: null },
            distributed_at: null,
          },
        },
        _sum: {
          quantity: true,
        },
      });

      return contents
        .map((content) => {
          const articleType = articleTypeById.get(content.type_id);
          if (!articleType) return null;
          const quantity = content._sum.quantity ?? 0;
          return StockDto.parse({
            type: articleType,
            quantity,
            volume: (articleType.volume ?? 0) * quantity,
            weight: (articleType.weight ?? 0) * quantity,
            value: (articleType.value ?? 0) * quantity,
          });
        })
        .filter((stock): stock is StockDto => stock !== null);
    }

    // "stock": the Articles of the Exercise's Donations minus the Contents of
    // its attributed Containers (non-null demand_id; a free Container does not
    // decrement anything). Every article type is emitted, even when it has no
    // data in the year, so the view always reflects the selected Exercise.
    const [articles, contents] = await Promise.all([
      prisma.article.groupBy({
        by: ["type_id"],
        where: { donation: { exercise_id: exerciseId } },
        _sum: { quantity: true },
      }),
      prisma.content.groupBy({
        by: ["type_id"],
        where: {
          container: {
            exercise_id: exerciseId,
            demand_id: { not: null },
          },
        },
        _sum: { quantity: true },
      }),
    ]);

    const donatedByType = new Map(
      articles.map((article) => [article.type_id, article._sum.quantity ?? 0]),
    );
    const consumedByType = new Map(
      contents.map((content) => [content.type_id, content._sum.quantity ?? 0]),
    );

    return articleTypes.map((articleType) => {
      const quantity =
        (donatedByType.get(articleType.id) ?? 0) -
        (consumedByType.get(articleType.id) ?? 0);
      return StockDto.parse({
        type: articleType,
        quantity,
        volume: (articleType.volume ?? 0) * quantity,
        weight: (articleType.weight ?? 0) * quantity,
        value: (articleType.value ?? 0) * quantity,
      });
    });
  }
}
