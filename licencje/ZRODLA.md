# Źródła

## Sore Today

Z projektu [Sore Today](https://github.com/AppendinoCom/SoreTodayAppPublic), Copyright (C) 2026 the Sore Today authors, na licencji AGPL-3.0 ([tekst](AGPL-3.0.txt)), pochodzą:

- `dane/biblioteka.json` – wybór ćwiczeń: polskie nazwy, kroki, mięśnie,
- `miesnie`, `pomocnicze` i część `kroki` w `dane/cwiczenia.json` – pozycje z polem `zrodlo`; kroki miejscami zmienione (2027-01-01), żeby pasowały do jednego kettla, krzesła i wersji bez wyskoku,
- kształty ciała w `js/miesnie.js` – przepisane z `web/src/figure/bodyShapes.ts`.

Aplikacja nie jest powiązana z Sore Today i nie używa jego nazwy ani logo jako własnych.

Zdjęć i animacji ćwiczeń nie ma ani w Sore Today, ani tutaj: należą do [Gym visual](https://gymvisual.com). Sylwetki w `js/figura.js` i ruchy w `js/3d/ruchy.js` są własne.

## Postać 3D

`js/3d/cialo.bin` to przerobiony model z projektu [Fitnit Anatomy](https://github.com/cadenburleson/fitnit-anatomy):

- Fitnit Anatomy by Caden Burleson (https://github.com/cadenburleson/fitnit-anatomy), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
- BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

Zmiany (2027-01-01): osobne mięśnie i kości połączone w jedną gładką siatkę, mniej trójkątów, mięśnie zapisane jako etykiety, obszary dołu pleców i zginaczy bioder wyznaczone z położenia. Robi to `narzedzia/cialo.py`. Model nie jest materiałem medycznym.

Sposób liczenia rąk, nóg i skrętu kości w `js/3d/szkielet.js` jest wzorowany na kodzie tego samego projektu na licencji MIT ([tekst](fitnit-MIT.txt)).

Autorzy są podani także w aplikacji, na dole Ustawień.

## three.js

`js/3d/three.module.min.js` i `js/3d/three.core.min.js`, wersja 0.185.1, licencja MIT ([tekst](three-MIT.txt)).

## exercises-dataset

Nazwy, mięśnie i identyfikatory w Sore Today pochodzą z [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset):

```
MIT License

Copyright (c) 2026 Hasan Emir Yıldırım

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation and data files (the "Software"),
to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

------------------------------------------------------------------------------
MEDIA EXCEPTION
------------------------------------------------------------------------------

The MIT license above covers ONLY the code, tooling, dataset structure, and
instruction text/translations in this repository.

It DOES NOT cover the exercise media in the `images/` and `videos/`
directories. That media is © Gym visual (https://gymvisual.com/) and is
included here with the rights holder's written permission, at 180×180
resolution, and must retain the attribution "© Gym visual —
https://gymvisual.com/". Its use and reuse are governed by Gym visual's Terms
& Conditions (https://gymvisual.com/content/3-terms-and-conditions-of-use) and
by `NOTICE.md` in this repository — NOT by the MIT license above. Cloning this
repository does not grant you any license to the media; obtain your own from
Gym visual.
```

## Sofia Sans

Krój pisma na licencji SIL Open Font License 1.1 ([tekst](../fonts/OFL.txt)).
