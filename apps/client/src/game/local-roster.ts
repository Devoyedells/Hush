const LOCAL_ROSTER_KEY = "hush_saved_local_player_names";

export function readSavedLocalNames(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(LOCAL_ROSTER_KEY) || "[]") as unknown;
    if (!Array.isArray(value)) return [];
    const names: string[] = [];
    const seen = new Set<string>();
    for (const valueName of value) {
      if (typeof valueName !== "string") continue;
      const name = valueName.trim().slice(0, 20);
      const key = name.toLocaleLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
      if (names.length === 15) break;
    }
    return names;
  } catch {
    return [];
  }
}

export function saveLocalNames(names: string[]) {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const value of names) {
    const name = value.trim().slice(0, 20);
    const key = name.toLocaleLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(name);
    if (cleaned.length === 15) break;
  }
  localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(cleaned));
}

export function rememberLocalName(name: string) {
  const clean = name.trim().slice(0, 20);
  if (!clean) return;
  saveLocalNames([...readSavedLocalNames(), clean]);
}

export function renameSavedLocalName(oldName: string, newName: string) {
  const names = readSavedLocalNames().filter(
    (name) => name.toLocaleLowerCase() !== oldName.trim().toLocaleLowerCase(),
  );
  saveLocalNames([...names, newName]);
}
