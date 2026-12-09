import z from "zod";

/**
 * Le libellé attendu est l'Exercice que le client croit courant. Le serveur le
 * compare au courant réel pour qu'un double clic ou un onglet périmé ne puisse
 * pas sauter un exercice.
 */
export const createNextExerciseDtoSchema = z.object({
  expected: z.string().regex(/^\d{4}$/),
});

export type CreateNextExerciseDto = z.infer<typeof createNextExerciseDtoSchema>;
