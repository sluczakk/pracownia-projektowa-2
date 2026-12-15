const { createContainer, removeContainer } = require("./containers");

// ======== kontenery przypisane do przegladarki ========
// Kazda przegladarka dostaje wlasny kontener na jezyk i uzywa go przy kolejnych
// uruchomieniach. Kontener nigdy nie jest wspoldzielony miedzy przegladarkami.

const IDLE_TIME = 10 * 60 * 1000; // 10 minut w milisekundach
const MAX_USER_CONTAINERS = 20;   // limit, zeby nie zapchac serwera

// zabija stare procesy i czysci /tmp przed kolejnym uruchomieniem
const RESET_CMD = "kill -9 -1 2>/dev/null; rm -rf /tmp/* 2>/dev/null; ";

// "idPrzegladarki:jezyk" -> { key, slot, busy, idleTimer }
const userContainers = new Map();

// odczytuje id przegladarki z naglowka (dokladnie 32 znaki 0-9, a-f)
function getOwnerKey(req) {
  const session = req.headers["x-run-session"] || "";
  const isValid = /^[0-9a-f]{32}$/.test(session);
  return isValid ? session : null;
}

// zwraca kontener przegladarki albo null (wtedy run.js uzyje jednorazowego)
async function getUserContainer(ownerKey, language) {
  const key = `${ownerKey}:${language}`;
  let box = userContainers.get(key);

  if (box) {
    if (box.busy) return null; // cos juz w nim dziala, np. z drugiej karty
    box.busy = true;
    clearTimeout(box.idleTimer); // jest uzywany, wiec nie usuwamy
    return box;
  }

  if (userContainers.size >= MAX_USER_CONTAINERS) return null;

  // przegladarka nie ma jeszcze kontenera - tworzymy nowy
  // wpis dodajemy przed await, zeby dwa rownoczesne zgloszenia nie utworzyly dwoch kontenerow
  box = { key, slot: null, busy: true, idleTimer: null };
  userContainers.set(key, box);

  try {
    box.slot = await createContainer(language);
    return box;
  } catch (err) {
    userContainers.delete(key);
    throw err;
  }
}

// usuwa kontener z mapy i z Dockera
function removeUserContainer(box) {
  userContainers.delete(box.key);
  removeContainer(box.slot);
}

// po uruchomieniu: zostawiamy kontener na pozniej (keep = true) albo usuwamy
function releaseUserContainer(box, keep) {
  if (!keep) {
    removeUserContainer(box);
    return;
  }

  box.busy = false;
  box.idleTimer = setTimeout(() => removeUserContainer(box), IDLE_TIME);
}

module.exports = { RESET_CMD, getOwnerKey, getUserContainer, releaseUserContainer };
