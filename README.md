# Trening

Timer treningowy działający jak ekran w studiu F45. Zbudowany pod telefon; na komputerze to ten sam układ w jednej kolumnie.

## Uruchomienie

Dwuklik w `start.command` albo `npm start`. Aplikacja otworzy się pod adresem http://localhost:4545. Wymaga Node.js, nie ma zależności do instalowania.

Zawsze używaj tego samego adresu. Historia i zmiany z ustawień są zapisane w przeglądarce dla `localhost:4545`; `127.0.0.1`, inny port albo inna przeglądarka zaczną od zera.

### Na telefonie

- **Podgląd w domu:** `npm run telefon` wypisze adres do otwarcia w tej samej sieci Wi-Fi. Po zwykłym `http` telefon może wygasić ekran w trakcie treningu, bo przeglądarka pozwala blokować wygaszanie tylko przez HTTPS.
- **Na stałe:** wgraj folder na dowolny hosting statyczny z HTTPS, otwórz na telefonie i dodaj do ekranu początkowego. Działa wtedy na pełnym ekranie i bez internetu.

Historia i ustawienia są osobne na każdym urządzeniu.

Skróty: `spacja` pauza, `→` pomiń, `Esc` pauza (na pełnym ekranie pierwszy `Esc` tylko z niego wychodzi).

## Dane

| Plik | Zawartość |
|---|---|
| `dane/sprzet.json` | Kettle, hantle, guma, krzesło, mata, roller, piłka, klocek |
| `dane/cwiczenia.json` | Nazwa, wymowa dla lektora, wskazówka, domyślny ciężar, sylwetka, zmiana strony |
| `dane/treningi.json` | Treningi, rozgrzewka, rozciąganie, czasy przejść |
| `dane/biblioteka.json` | 320 dodatkowych ćwiczeń do wyboru w ustawieniach; same z siebie nie są w żadnym treningu |

W `treningi.json`:

- `uklad: "serie"` – wszystkie serie ćwiczenia pod rząd; `"obwody"` – po kolei przez wszystkie stacje. `ile` to liczba serii lub obwodów.
- `tempo` – lista par praca/przerwa. Więcej niż jedna para daje wybór obok przycisku Start.
- `miedzy` – sekundy między stacjami (serie) lub obwodami.
- Stacja może nadpisać ciężar: `{ "cwiczenie": "wykroki", "ciezar": "kettle-12" }`.
- `progres` w stacji – lista ciężarów dla kolejnych poziomów (`null` = masa ciała), np. `{ "cwiczenie": "b-0410", "progres": [null, "hantle-5", "kettle-12"] }`. Poziom wybiera się nad przyciskiem Start; po 3 ukończonych treningach rośnie sam, a na ekranie końca można zostać na obecnym. `ciezar` wyłącza progres w tej stacji.
- Siedem treningów ma 3 poziomy, Ridge 5. Poziom 1 to domyślne ciężary ćwiczeń. Tension, Axis, Drift i Orbit nie mają poziomów, bo nie używają kettli ani hantli.
- `zamiast` – podmiana ćwiczeń z rozgrzewki lub rozciągania tylko w tym treningu.

Guma (`"typ": "guma"`) jest obciążeniem jak kettle i hantle, ale `kg` (opór) może nie mieć.

Zmiany z ekranu Ustawienia nakładają się na te pliki i ich nie modyfikują. Pozycja zmieniona w ustawieniach ignoruje późniejsze zmiany w pliku, dopóki nie klikniesz „Przywróć oryginał”. Usunięty sprzęt jest w zmianach zapisany jako `null`; wraca po „Przywróć wszystko”.

## Kod

| Plik | Rola |
|---|---|
| `js/plan.js` | Trening → lista odcinków czasu |
| `js/ekran.js` | Ekran treningu i zegar |
| `js/figura3d.js` | Postać 3D w aplikacji: wczytywanie, animacja, miniatury |
| `js/3d/ruchy.js` | Ruchy postaci 3D jako dane |
| `js/3d/szkielet.js`, `postac.js`, `rekwizyty.js`, `scena.js` | Poza z kontaktów (IK), ciało z mięśniami, sprzęt, kamera i światło |
| `js/3d/cialo.bin` | Model ciała, robi go `narzedzia/cialo.py` |
| `js/figura.js` | Sylwetki 2D: na czas wczytywania i gdy 3D nie działa |
| `js/miesnie.js` | Mapa mięśni |
| `js/okno.js` | Opis ćwiczenia i wybór ćwiczenia |
| `js/dzwiek.js` | Sygnały i polski lektor |
| `js/dane.js` | Pliki JSON + zmiany z ustawień |
| `js/sprzet.js` | Lista sprzętu: przesunięcie w lewo, edycja, usuwanie z zamiennikiem |
| `js/ustawienia.js`, `js/historia.js`, `js/app.js` | Pozostałe ekrany |

Testy: `npm test`.

## Licencja

Opisy ćwiczeń, mięśnie i mapa ciała pochodzą z projektu Sore Today na AGPL-3.0, więc cała aplikacja jest na tej licencji. Szczegóły: [licencje/ZRODLA.md](licencje/ZRODLA.md).
