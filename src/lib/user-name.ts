export type NameParts = {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
};

// Composes the display name stored in User.name from its parts, e.g. "Jan van Dijk"
export function composeDisplayName({ firstName, middleName, lastName }: NameParts): string | null {
  const name = [firstName, middleName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  return name || null;
}
