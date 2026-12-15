// funkcje pomocnicze uzywane na kilku stronach

// SQLite zapisuje date w UTC jako "2026-12-06 14:30:00"; dodajemy "T" i "Z" (= UTC),
// zeby przegladarka pokazala czas lokalny
function parseSqliteDate(sqliteDate) {
  return new Date(sqliteDate.replace(" ", "T") + "Z");
}

// data z godzina, np. "6.12.2026, 15:30:00"
export function formatDate(sqliteDate) {
  if (!sqliteDate) return "nieznana";
  return parseSqliteDate(sqliteDate).toLocaleString("pl-PL");
}

// sama data, np. "6 grudnia 2026"
export function formatDay(sqliteDate) {
  if (!sqliteDate) return "nieznana";
  return parseSqliteDate(sqliteDate).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// statystyki z listy rozwiazan [{ exercise_id, language }]
// zwraca np. { solvedCount: 3, perLanguage: { python: 2, java: 1 } }
export function solvedStats(history) {
  // Set usuwa powtorzenia - zadanie rozwiazane w 2 jezykach liczymy raz
  const solvedCount = new Set(history.map((item) => item.exercise_id)).size;

  const perLanguage = {};
  for (const item of history) {
    perLanguage[item.language] ??= 0;   // jeśli pola nie ma, ustaw 0
    perLanguage[item.language]++;       // dodaj 1
  }

  return { solvedCount, perLanguage };
}
