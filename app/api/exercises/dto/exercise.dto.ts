import type { Exercise } from "@/lib/generated/prisma";

/**
 * Représentation publique d'un Exercice. Volontairement pur (aucun import
 * Prisma runtime, aucun accès réseau) pour rester importable côté client.
 */
export class ExerciseDto {
  id: string;
  label: string;
  created_at: Date;

  constructor(id: string, label: string, created_at: Date) {
    this.id = id;
    this.label = label;
    this.created_at = created_at;
  }

  static parse(obj: Exercise) {
    return new ExerciseDto(obj.id, obj.label, new Date(obj.created_at));
  }
}
