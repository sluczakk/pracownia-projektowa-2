// walidacja danych

// zwraca komunikat bledu albo null, jezeli nazwa jest ok
function validateUsername(username) {
  if (typeof username !== "string") 
    return "Nieprawidłowa nazwa użytkownika";

  if (username.length < 6 || username.length > 20) 
    return "Nazwa użytkownika musi mieć od 6 do 20 znaków";
  
  if (!/^[a-zA-Z0-9_]+$/.test(username)) 
    return "Nazwa może zawierać tylko litery, cyfry i _";

  return null;
}

// zwraca komunikat bledu albo null, jezeli haslo jest ok
function validatePassword(password) {
  if (typeof password !== "string") 
    return "Nieprawidłowe hasło";

  if (password.length < 8) 
    return "Hasło musi mieć co najmniej 8 znaków";

  return null;
}

// zwraca komunikat bledu albo null, jezeli email jest ok
function validateEmail(email) {
  if (typeof email !== "string" || email.length === 0) 
    return "Podaj adres email";

  if (email.length > 254) 
    return "Email jest za długi";
  
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) 
    return "Nieprawidłowy format emaila";

  return null;
}

module.exports = { validateUsername, validatePassword, validateEmail };
