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
