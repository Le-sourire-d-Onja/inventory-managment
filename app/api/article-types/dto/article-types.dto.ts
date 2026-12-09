import { ArticleTypeEntity } from "../entity/article-type.entity";

/** Exercise-scoped figures attached to a Type d'article by the list route. */
export type ArticleTypeFigures = {
  quantity: number;
  total_weight: number;
  total_volume: number;
  total_value: number;
};

export class ArticleTypeDto {
  id: string;
  name: string;
  weight: number;
  volume: number;
  value: number;
  /** Stock quantity of the selected Exercise, absent on nested payloads. */
  quantity?: number;
  /** Weight of the selected Exercise's stock, not the unit weight. */
  total_weight?: number;
  /** Volume of the selected Exercise's stock, not the unit volume. */
  total_volume?: number;
  /** Value of the selected Exercise's stock, not the unit value. */
  total_value?: number;

  constructor(
    id: string,
    name: string,
    weight: number,
    volume: number,
    value: number,
    figures?: Partial<ArticleTypeFigures>,
  ) {
    this.id = id;
    this.name = name;
    this.weight = weight;
    this.volume = volume;
    this.value = value;
    if (figures) {
      this.quantity = figures.quantity ?? 0;
      this.total_weight = figures.total_weight ?? 0;
      this.total_volume = figures.total_volume ?? 0;
      this.total_value = figures.total_value ?? 0;
    }
  }

  static parse(obj: ArticleTypeEntity, figures?: Partial<ArticleTypeFigures>) {
    return new ArticleTypeDto(
      obj.id,
      obj.name,
      obj.weight,
      obj.volume,
      obj.value,
      figures && {
        quantity: figures.quantity ?? 0,
        total_weight: figures.total_weight ?? 0,
        total_volume: figures.total_volume ?? 0,
        total_value: figures.total_value ?? 0,
      },
    );
  }

  static exportValues(articleType: ArticleTypeDto): (string | number)[] {
    return [
      articleType.name,
      articleType.weight,
      articleType.volume,
      articleType.value,
      articleType.quantity ?? 0,
      articleType.total_weight ?? 0,
      articleType.total_volume ?? 0,
      articleType.total_value ?? 0,
    ];
  }

  static exportHeaders(): string[] {
    return [
      "Nom",
      "Poids unitaire (kg)",
      "Volume unitaire (m³)",
      "Valeur unitaire (€)",
      "Quantité",
      "Poids total (kg)",
      "Volume total (m³)",
      "Valeur totale (€)",
    ];
  }
}
