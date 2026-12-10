/**
 * Raised when a write would mix two Exercises, e.g. attaching a Container to a
 * Demand of another year. Routes map it to a 409: the request is coherent in
 * shape but impossible under the annual separation rule.
 */
export class CrossExerciseError extends Error {
  constructor(message = "Impossible de rattacher un contenant à un autre exercice") {
    super(message);
    this.name = "CrossExerciseError";
  }
}

/**
 * Raised when a caller asks for an Exercise label that does not exist, or that
 * is not a four-digit label. Routes map it to a 400 rather than silently
 * falling back to the current Exercise: a direct API call should never mix
 * years because of a typo.
 */
export class UnknownExerciseError extends Error {
  constructor(public readonly label: string) {
    super(`Exercice inconnu : ${label}`);
    this.name = "UnknownExerciseError";
  }
}
