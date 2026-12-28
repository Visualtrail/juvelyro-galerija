# Juvelyro galerija

Uždara juvelyro darbų galerija. Klientai registruojasi patys, o galeriją pamato tik juvelyrui patvirtinus paskyrą.

- `index.html` – kliento pusė: registracija, galerija, komentarai, Telegram nuoroda
- `admin.html` – juvelyro skydelis: darbai, klientai, komentarai, puslapio tekstai, logotipas ir spalvos
- `firestore.rules` – saugumo taisyklės, kurias vykdo Firebase serveris
- `js/config.js` – vienintelis failas, kurį reikia pakeisti

Kol `js/config.js` neužpildytas, svetainė veikia demonstraciniu režimu su pavyzdiniais darbais.

## 1. Firebase

1. Atidarykite https://console.firebase.google.com ir sukurkite projektą. Užtenka nemokamo „Spark“ plano.
2. **Authentication → Sign-in method**: įjunkite **Email/Password**.
3. **Firestore Database → Create database**: pasirinkite Standard leidimą, vietą Europoje (pvz., `eur3`) ir **production mode**.
4. **Firestore → Rules**: ištrinkite viską, įklijuokite visą `firestore.rules` turinį ir paspauskite **Publish**. Be šio žingsnio galerija neveiks.
5. **Project settings → General → Your apps**: pridėkite Web programėlę (`</>`). Hosting žymėti nereikia.
6. Nukopijuokite `apiKey`, `authDomain`, `projectId` ir `appId` į `js/config.js`.

Šie keturi duomenys nėra slaptažodžiai, jie gali būti viešoje saugykloje. Duomenis saugo taisyklės iš 4 žingsnio.

## 2. GitHub Pages

1. Sukurkite GitHub saugyklą. Su nemokama GitHub paskyra ji turi būti vieša. Nuotraukos į ją nepatenka.
2. **Add file → Upload files**: sutempkite visą šio aplanko turinį (ne patį aplanką).
3. **Settings → Pages**: Source – *Deploy from a branch*, Branch – `main`, `/ (root)`.
4. Po minutės ar dviejų svetainė atsidarys adresu `https://VARDAS.github.io/SAUGYKLA/`.

## 3. Juvelyro paskyra

1. Užsiregistruokite svetainėje kaip paprastas klientas.
2. Firebase konsolėje: **Firestore → Data → users → jūsų įrašas**, lauką `role` pakeiskite iš `client` į `admin`.
3. Atidarykite `…/admin.html`, skiltyje **Puslapis** įkelkite logotipą, pasirinkite spalvas ir pakeiskite tekstus, skiltyje **Kontaktai** įrašykite Telegram ir kitus kontaktus.

Administratoriaus teisių per svetainę gauti neįmanoma, jos suteikiamos tik konsolėje.

## 4. Patikrinkite apsaugą prieš kviesdami klientus

1. Kitoje naršyklėje užregistruokite bandomąją paskyrą: ji turi matyti tik „Laukiama patvirtinimo“.
2. Patvirtinkite ją skydelyje: turi atsiverti galerija.
3. Užblokuokite ir perkraukite puslapį: turi rodyti „Prieiga nesuteikta“.

## Ribos

- Nuotraukos sumažinamos iki 2000 px ir saugomos Firestore duomenų bazėje, nes Firebase Storage nemokamame plane neveikia. Nemokamai telpa 1 GiB (maždaug tūkstantis ar daugiau nuotraukų) ir 10 GiB atsisiuntimų per mėnesį. Originalus laikykite savo kompiuteryje.
- Patvirtintas klientas vis tiek gali padaryti ekrano nuotrauką. Tam skirtas pavadinimo užrašas ant nuotraukų.
- Apie naujas registracijas pranešimai neateina, jas rodo skaičius skydelyje prie „Klientai“.
