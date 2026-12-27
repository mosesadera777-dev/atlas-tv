/** In "Taskari (2026) New South Movie 2024" the year in brackets counts. A film cannot be of next year. */
export function yearInTitle(title: string): number | undefined {
  const found = /[(\[]\s*(19[0-9]\d|20[0-4]\d)\s*[)\]]/.exec(title)?.[1] ?? /\b(19[1-9]\d|20[0-4]\d)\b(?!\s*(?:km|ad|bc|women|men|children)\b)/i.exec(title)?.[1];
  const year = Number(found);
  return year && year <= new Date().getFullYear() ? year : undefined;
}
