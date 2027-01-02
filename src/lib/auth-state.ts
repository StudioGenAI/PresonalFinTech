export function shouldClearPortfolio(
  previousUserId: string | null,
  nextUserId: string | null,
): boolean {
  return previousUserId !== nextUserId;
}
