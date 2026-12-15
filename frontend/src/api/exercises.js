import { request } from "./request";

// lista wszystkich zadan
export function fetchExercises() {
  return request("/exercises");
}

// jedno zadanie
export function fetchExerciseById(id) {
  return request(`/exercises/${id}`);
}

// wszystkie rozwiazania zalogowanego uzytkownika: [{ exercise_id, language, solved_at }]
export function fetchSolvedExercises() {
  return request("/solved-exercises");
}

// rozwiazania jednego zadania: [{ language, code }]
export function fetchSolutionsForExercise(exerciseId) {
  return request(`/solved-exercises/${exerciseId}`);
}
