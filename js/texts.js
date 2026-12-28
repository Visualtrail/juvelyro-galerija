// Visi klientui matomi tekstai. Juvelyras juos keičia skydelyje (skiltis „Puslapis“);
// Firestore saugomi tik pakeisti, visi kiti imami iš čia.
// {vardas}, {email} ir {pavadinimas} pakeičiami tikromis reikšmėmis.
export const TEXTS = [
  ['Pirmas puslapis', [
    ['headline', 'Antraštė', 'Papuošalai, kuriuos pirmieji pamatote jūs'],
    ['intro', 'Trumpas aprašymas', 'Uždara mūsų dirbtuvės galerija. Nauji darbai čia pasirodo anksčiau nei bet kur kitur, o apie kiekvieną galite pasikalbėti tiesiai su juvelyru.', 1],
    ['ticker', 'Bėganti juosta (žodžius atskirkite kableliais)', 'Žiedai, Auskarai, Pakabukai, Apyrankės'],
    ['aboutTitle', 'Antras blokas: antraštė', 'Kiekvienas darbas gimsta rankose'],
    ['aboutText', 'Antras blokas: aprašymas', 'Čia rasite žiedus, auskarus, pakabukus ir apyrankes, sukurtus po vieną. Prie kiekvieno darbo nurodytos medžiagos ir ar jį dar galima įsigyti. Patiko idėja, bet norėtumėte kito akmens ar metalo? Parašykite, aptarsime.', 1],
    ['stepsTitle', 'Kaip patekti: antraštė', 'Kaip patekti į galeriją'],
    ['step1', '1 žingsnis', 'Užsiregistruokite ir parašykite, kaip mus pažįstate.', 1],
    ['step2', '2 žingsnis', 'Juvelyras asmeniškai patvirtina jūsų paskyrą.', 1],
    ['step3', '3 žingsnis', 'Matote visus darbus, komentuojate ir užsisakote.', 1]
  ]],
  ['Registracija ir prisijungimas', [
    ['upTitle', 'Registracijos antraštė', 'Prašyti prieigos'],
    ['upText', 'Tekstas po registracijos antrašte', 'Galeriją matote, kai juvelyras patvirtina jūsų paskyrą.', 1],
    ['inTitle', 'Prisijungimo antraštė', 'Sveiki sugrįžę'],
    ['fName', 'Laukas: vardas', 'Vardas ir pavardė'],
    ['fNameHint', 'Paaiškinimas po vardu', 'Matomas prie jūsų komentarų.'],
    ['fEmail', 'Laukas: el. paštas', 'El. paštas'],
    ['fPassword', 'Laukas: slaptažodis', 'Slaptažodis'],
    ['fPasswordHint', 'Paaiškinimas po slaptažodžiu', 'Bent 8 simboliai.'],
    ['fNote', 'Laukas: žinutė juvelyrui', 'Kaip mus pažįstate?'],
    ['fNoteHint', 'Paaiškinimas po žinute', 'Pavyzdžiui, ką esate užsakę arba kas rekomendavo.', 1],
    ['news', 'Naujienlaiškių varnelė', 'Sutinku gauti naujienlaiškius apie naujus darbus galerijoje.', 1],
    ['newsHint', 'Paaiškinimas po varnele', 'Sutikimą bet kada galite atšaukti skiltyje „Paskyra“.'],
    ['privacy', 'Pastaba po registracijos forma', 'Vardą, el. paštą ir žinutę mato juvelyras. Paskyrą galite ištrinti bet kada.', 1],
    ['upButton', 'Registracijos mygtukas', 'Registruotis'],
    ['inButton', 'Prisijungimo mygtukas', 'Prisijungti'],
    ['toIn', 'Klausimas prieš „Prisijungti“', 'Jau turite paskyrą?'],
    ['toUp', 'Klausimas prieš „Registruotis“', 'Dar neturite paskyros?'],
    ['forgot', 'Slaptažodžio priminimas', 'Pamiršau slaptažodį']
  ]],
  ['Laukimas ir uždaryta prieiga', [
    ['waitTitle', 'Laukimo antraštė', 'Laukiama patvirtinimo'],
    ['waitText', 'Laukimo tekstas', '{vardas}, jūsų registracija gauta. Kai juvelyras ją patvirtins, čia atsivers galerija.', 1],
    ['verifyText', 'Prašymas patvirtinti el. paštą', 'Patvirtinkite el. paštą: nuorodą išsiuntėme adresu {email}. Juvelyras matys, kad adresas tikras.', 1],
    ['verifyAgain', 'Mygtukas: siųsti laišką', 'Siųsti laišką dar kartą'],
    ['waitButton', 'Mygtukas: patikrinti', 'Patikrinti dar kartą'],
    ['blockTitle', 'Uždarytos prieigos antraštė', 'Prieiga nesuteikta'],
    ['blockText', 'Uždarytos prieigos tekstas', 'Juvelyras šiai paskyrai prieigos nesuteikė. Jei manote, kad tai klaida, susisiekite su juo tiesiogiai.', 1]
  ]],
  ['Galerija', [
    ['galleryTitle', 'Darbų sąrašo antraštė', 'Visi darbai'],
    ['galleryText', 'Aprašymas po antrašte (gali būti tuščias)', '', 1],
    ['all', 'Kategorija „visi“', 'Visi'],
    ['view', 'Mygtukas: peržiūrėti', 'Peržiūrėti darbą'],
    ['more', 'Mygtukas: daugiau', 'Rodyti daugiau'],
    ['fresh', 'Naujo darbo žyma', 'Nauja'],
    ['emptyTitle', 'Tuščios galerijos antraštė', 'Galerija ruošiama'],
    ['emptyText', 'Tuščios galerijos tekstas', 'Pirmieji darbai čia pasirodys, kai tik juvelyras juos paskelbs.', 1],
    ['emptyCat', 'Tuščios kategorijos tekstas', 'Šioje kategorijoje darbų dar nėra.']
  ]],
  ['Darbo langas', [
    ['available', 'Būsena: galima įsigyti', 'Galima įsigyti'],
    ['order', 'Būsena: pagal užsakymą', 'Gaminama pagal užsakymą'],
    ['sold', 'Būsena: parduota', 'Parduota'],
    ['tgButton', 'Telegram mygtukas', 'Rašyti juvelyrui per Telegram'],
    ['tgText', 'Paruošta Telegram žinutė', 'Sveiki, rašau dėl darbo „{pavadinimas}“:', 1],
    ['comments', 'Komentarų antraštė', 'Komentarai'],
    ['noComments', 'Kai komentarų nėra', 'Komentarų dar nėra. Būkite pirmi.'],
    ['commentHint', 'Užuomina komentaro lauke', 'Klausimas arba įspūdis'],
    ['commentButton', 'Komentavimo mygtukas', 'Komentuoti']
  ]],
  ['Kontaktai', [
    ['contactsTitle', 'Antraštė ir meniu punktas', 'Kontaktai'],
    ['contactsText', 'Aprašymas', 'Turite klausimą dėl darbo ar norite užsisakyti? Parašykite arba paskambinkite.', 1],
    ['socialTitle', 'Socialinių tinklų antraštė', 'Sekite ir rašykite']
  ]]
];
const DEF = Object.fromEntries(TEXTS.flatMap(g => g[1]).map(([k, , d]) => [k, d]));
let own = {};
export const setTexts = o => { own = o || {}; };
export const defaultText = k => DEF[k];
export const t = (k, vars = {}) => (own[k] ?? DEF[k]).replace(/\{(\w+)\}/g, (m, v) => vars[v] ?? m);
