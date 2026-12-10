/**
 * Reads the plain server-provided file name of an export. Routes emit
 * `attachment; filename="..."`, so the UI must not guess a generic name: the
 * name carries the Exercise label chosen by the server.
 */
export function filenameFromDisposition(
  disposition: string | null,
  fallback: string,
): string {
  if (!disposition) return fallback;
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1] : fallback;
}

/**
 * Saves a downloaded export under the name advertised by the server, falling
 * back to `fallback` when the header is missing.
 */
export async function downloadResponse(
  response: Response,
  fallback: string,
): Promise<void> {
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filenameFromDisposition(
    response.headers.get("Content-Disposition"),
    fallback,
  );
  anchor.click();
  URL.revokeObjectURL(url);
}
