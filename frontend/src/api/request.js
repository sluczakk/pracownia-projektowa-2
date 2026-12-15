import API_BASE_URL from "../config";

// zapytanie do backendu, np. request("/auth/login", { method: "POST", body: form })
// - dokleja token zalogowanego uzytkownika (publiczne sciezki go ignoruja)
// - zwraca JSON z odpowiedzi
// - przy bledzie rzuca Error z komunikatem z backendu (err.message)
export async function request(path, { method = "GET", body, headers: extraHeaders = {} } = {}) {
  const token = localStorage.getItem("token");

  const headers = { ...extraHeaders }; // naglowki od wywolujacego (np. X-Run-Session)
  if (token) headers.Authorization = `Bearer ${token}`; // wysylamy token jezeli zalogowany
  if (body) headers["Content-Type"] = "application/json"; // wysylamy cialo jako json

  let res;
  try {
    res = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch rzuca blad tylko przy braku polaczenia
    throw new Error("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
  }

  // odpowiedz moze nie byc JSON-em (np. strona bledu nginx)
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.message || "Wystąpił błąd");
    // np. "EMAIL_NOT_VERIFIED" - strona sprawdza err.code
    error.code = data.code;
    throw error;
  }

  return data;
}
