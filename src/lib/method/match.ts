export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** La IA rara vez devuelve el nombre del tópico literal; toleramos acentos y sufijos. */
export function matchByName<T extends { name: string }>(items: T[], name: string): T | undefined {
  const normalized = normalize(name);
  return (
    items.find((item) => normalize(item.name) === normalized) ??
    items.find((item) => normalize(item.name).includes(normalized)) ??
    items.find((item) => normalized.includes(normalize(item.name)))
  );
}
