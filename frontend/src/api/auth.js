import { request } from "./request";

// ======== zapisany login ========

// token w localStorage zostaje po odswiezeniu strony
export function isLoggedIn() {
  return Boolean(localStorage.getItem("token"));
}

export function saveToken(token) {
  localStorage.setItem("token", token);
}

export function removeToken() {
  localStorage.removeItem("token");
}

// ======== zapytania ========

// czy zapisany token jest wazny; zwraca { user }
export function fetchCurrentUser() {
  return request("/auth/verifytoken");
}

// ktore funkcje serwera sa wlaczone, np. { emailEnabled: true }
export function fetchFeatures() {
  return request("/auth/features");
}

// form = { email, password }; zwraca { token, user }
export function login(form) {
  return request("/auth/login", { method: "POST", body: form });
}

// form = { email, username, password, repeatedpassword }
// zwraca { token, user } gdy emaile sa wylaczone, a { message } gdy trzeba potwierdzic email
export function register(form) {
  return request("/auth/register", { method: "POST", body: form });
}

export function verifyEmail(token) {
  return request("/auth/verify-email", { method: "POST", body: { token } });
}

export function resendVerification(email) {
  return request("/auth/resend-verification", { method: "POST", body: { email } });
}

export function forgotPassword(email) {
  return request("/auth/forgot-password", { method: "POST", body: { email } });
}

// form = { password, repeatedpassword }
export function resetPassword(token, form) {
  return request("/auth/reset-password", { method: "POST", body: { token, ...form } });
}
