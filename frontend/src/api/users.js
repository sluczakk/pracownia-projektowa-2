import { request } from "./request";

// lista uzytkownikow z liczba rozwiazanych zadan (publiczna)
export function fetchUsers() {
  return request("/users");
}

// publiczny profil uzytkownika: { user, history }
export function fetchUserById(id) {
  return request(`/users/${id}`);
}
