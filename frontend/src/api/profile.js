import { request } from "./request";

// dane profilu zalogowanego uzytkownika
export function fetchProfile() {
  return request("/profile");
}

// link do zmiany hasla na email konta (gdy emaile sa wlaczone)
export function requestPasswordChangeLink() {
  return request("/auth/password-change-link", { method: "POST" });
}

// zmiana hasla gdy emaile sa wylaczone
// passwords = { currentPassword, newPassword, repeatedNewPassword }; zwraca { message, token }
export function changePassword(passwords) {
  return request("/profile/password", { method: "PUT", body: passwords });
}
