// prosty limit zapytan na adres IP, trzymany w pamieci, znika po restarcie
// uzycie: router.post("/route", rateLimit({ name: "x", windowMs: 15 * 60 * 1000, max: 5 }), handler)
// IP bierzemy z req.ip

function rateLimit({ name, windowMs, max, message = "Zbyt wiele prób. Spróbuj ponownie później." }) {
  const hits = new Map(); // ip -> { count, resetAt }

  // co jakis czas usuwamy stare wpisy, zeby mapa nie rosla bez konca
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(ip);
    }
  }, windowMs);

  return (req, res, next) => {
    //console.log("Ip: " + req.ip);

    const now = Date.now();
    const ip = req.ip;
    let entry = hits.get(ip);

    // dodajemy do mapy zapytanie od danego ip
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }

    // zwiekszamy ilosc zapytan w danym oknie czasowym
    entry.count++;

    // przekroczony limit
    if (entry.count > max) {
      console.warn(`[rate-limit] ${name}: ${ip} przekroczyl limit ${max}`);
      return res.status(429).json({ message });
    }

    next(); // uruchamiamy sciezke jesli uzytkownik nie przekroczyl limitu zapytan
  };
}

module.exports = { rateLimit };
