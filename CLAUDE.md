# Trening (BrowserTrainer)

Timer treningowy w stylu ekranu F45 do ćwiczeń w domu. Uruchamianie, format danych i mapa plików: @README.md

## Czego chce użytkownik

- Wybiera trening, klika Start i nic więcej nie ustawia. Wszystko leci automatycznie.
- Układ mobilny jest układem głównym, także na komputerze: jedna kolumna, bez osobnej wersji desktopowej.
- Na ekranie treningu najważniejsze są: czas, numer serii/obwodu, kiedy jest dłuższa przerwa i postęp (kreska = odcinek pracy, kropla = dłuższa przerwa). Lista kolejnych ćwiczeń jest mało ważna; następne widać tylko w przerwie.
- Wygląd jasny i minimalistyczny: jeden najważniejszy element na etap. Biały ekran = praca, niebieski = przerwa, czerwony na ekranach treningu oznacza wyłącznie pracujący mięsień.
- W przerwie głównym elementem jest przerwa, a następne ćwiczenie zajmuje ok. 1/3 ekranu na tym samym tle. Postęp całego treningu (kreski i krople) widać cały czas, zawsze w tym samym miejscu; numer serii lub obwodu jest tekstem.
- Minimum tekstu na ekranie. Interfejs, głos i komentarze w kodzie po polsku.
- Bez backendu i bazy: dane w plikach JSON, zmiany użytkownika i historia w localStorage.

## Zasady techniczne

- Czysty HTML/CSS/JS (moduły ES), bez kroku budowania. Jedyna biblioteka to three.js, dołączona w `js/3d/`.
- Port 4545 i adres `localhost` są stałe: localStorage jest przypisany do adresu z portem, więc zmiana ukrywa historię.
- Klucze localStorage: `bt.zmiany`, `bt.historia`, `bt.wybor`, `bt.dzwiek`. Nie zmieniaj ich formatu bez migracji.
- Zmiany z ustawień nakładają się na oryginał w `js/dane.js`; pliki w `dane/` są oryginałem.
- Nowy plik aplikacji dopisz do listy `PLIKI` w `sw.js`, inaczej nie zadziała offline.
- Ćwiczenia pokazuje gładka postać 3D; Kamil dwa razy prosił o mniej szczegółów na ciele, a dynamiczne ruchy mają być wolne (`wolniej` w `js/3d/ruchy.js`). Sylwetka 2D z `js/figura.js` zostaje na czas wczytywania i gdy 3D nie działa.
- Nowy ruch dodaj w dwóch miejscach pod tą samą nazwą: `RUCHY` w `js/3d/ruchy.js` (format opisany na górze pliku) i `ANIMACJE` w `js/figura.js`; łokcie i kolana liczy IK. Test sprawdza, czy stopy i dłonie trafiają w cel. Pole `guma` mówi, którędy biegnie guma.
- Ridge (`gran`) przygotowuje pod długi górski trail. Kamil miał ostatnio kłopoty z łydkami i Achillesami: trzymaj w nim ciężkie, wolne wspięcia i nie dodawaj skoków (także w rozgrzewce, pole `zamiast`). Stan progresu to `poziom` w `bt.wybor`.
- Kamerę ruchu (`kam`) ustaw tak, żeby było widać główny mięsień. Ćwiczenie z `animacja: null` pokazuje mapę mięśni.
- Kettle 12 kg jest jeden, hantle są 2 × 5 kg. Ćwiczenia z kettlem planuj na jedną sztukę. Gumy oporowe są, ale Kamil nie zna jeszcze ich oporu, więc `guma` nie ma `kg`; to długie gumy, planuj ćwiczenia bez mocowania do drzwi. Jest roller, piłka do rolowania i jeden klocek do jogi. Skakanki nie ma: ćwiczenie o id `skakanka` to dziś „Skoki w miejscu” (id zostało, bo mogą go używać zapisane zmiany).

## Licencje

Opisy ćwiczeń i mapa ciała pochodzą z Sore Today (AGPL-3.0). Zdjęcia i animacje z exercises-dataset należą do Gym visual: nie dodawaj ich do repo. Model postaci 3D jest na CC BY 4.0: autorzy muszą być widoczni w aplikacji (dół Ustawień). Szczegóły: licencje/ZRODLA.md

## Sprawdzanie

`npm test`, potem obejrzyj zmianę w podglądzie przy szerokości 390 px.

Niesprawdzone na prawdziwym sprzęcie: płynność postaci 3D, polski lektor, iPhone/Android, `start.command` po zmianie dla nvm.
