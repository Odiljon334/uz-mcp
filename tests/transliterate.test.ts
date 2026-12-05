import { describe, expect, it } from "vitest";
import { cyrillicToLatin, latinToCyrillic } from "../src/lib/transliterate.js";

describe("transliterate", () => {
  it("handles empty strings in both directions", () => {
    expect(latinToCyrillic("")).toBe("");
    expect(cyrillicToLatin("")).toBe("");
  });

  it("converts basic Uzbek Latin words to Cyrillic", () => {
    expect(latinToCyrillic("salom")).toBe("салом");
    expect(latinToCyrillic("Toshkent")).toBe("Тошкент");
    expect(latinToCyrillic("O'zbekiston")).toBe("Ўзбекистон");
  });

  it("converts basic Uzbek Cyrillic words to Latin", () => {
    expect(cyrillicToLatin("салом")).toBe("salom");
    expect(cyrillicToLatin("Тошкент")).toBe("Toshkent");
    expect(cyrillicToLatin("Ўзбекистон")).toBe("O'zbekiston");
  });

  it("preserves case for sh and ch digraphs in both directions", () => {
    expect(latinToCyrillic("shahar")).toBe("шаҳар");
    expect(latinToCyrillic("Sharq")).toBe("Шарқ");
    expect(latinToCyrillic("SHARQ")).toBe("ШАРҚ");
    expect(latinToCyrillic("Choy")).toBe("Чой");
    expect(latinToCyrillic("CHOY")).toBe("ЧОЙ");

    expect(cyrillicToLatin("шаҳар")).toBe("shahar");
    expect(cyrillicToLatin("Шарқ")).toBe("Sharq");
    expect(cyrillicToLatin("ШАРҚ")).toBe("SHARQ");
    expect(cyrillicToLatin("ТОШ")).toBe("TOSH");
    expect(cyrillicToLatin("МЧС")).toBe("MCHS");
  });

  it("accepts all apostrophe variants for o' and g' in Latin to Cyrillic", () => {
    const variants = ["'", "ʻ", "’", "`", "ʼ"];
    for (const ap of variants) {
      expect(latinToCyrillic(`o${ap}zbek`)).toBe("ўзбек");
      expect(latinToCyrillic(`O${ap}zbek`)).toBe("Ўзбек");
      expect(latinToCyrillic(`g${ap}azab`)).toBe("ғазаб");
      expect(latinToCyrillic(`G${ap}azab`)).toBe("Ғазаб");
    }
  });

  it("normalizes all apostrophe variants to ASCII ' in Cyrillic to Latin output", () => {
    expect(cyrillicToLatin("ўзбек ғоз маъно")).toBe("o'zbek g'oz ma'no");
    expect(cyrillicToLatin("Oʻzbekiston G’azab aʼlo o`g`il")).toBe(
      "O'zbekiston G'azab a'lo o'g'il"
    );
  });

  it("keeps apostrophe separating s and h from becoming ш", () => {
    expect(latinToCyrillic("Is'hoq")).toBe("Исҳоқ");
    expect(latinToCyrillic("Isʼhoq")).toBe("Исҳоқ");
    expect(latinToCyrillic("Isʻhoq")).toBe("Исҳоқ");
    expect(latinToCyrillic("as'hob")).toBe("асҳоб");
    expect(latinToCyrillic("IS'HOQ")).toBe("ИСҲОҚ");
    expect(latinToCyrillic("ISʼHOQ")).toBe("ИСҲОҚ");
    expect(cyrillicToLatin("Исҳоқ")).toBe("Is'hoq");
    expect(cyrillicToLatin("ИСҲОҚ")).toBe("IS'HOQ");
  });

  it("maps ъ <-> ' correctly", () => {
    expect(latinToCyrillic("san'at")).toBe("санъат");
    expect(latinToCyrillic("a'lo")).toBe("аъло");
    expect(latinToCyrillic("she'r")).toBe("шеър");
    expect(latinToCyrillic("e'lon")).toBe("эълон");
    expect(latinToCyrillic("maʻno")).toBe("маъно");

    expect(cyrillicToLatin("санъат")).toBe("san'at");
    expect(cyrillicToLatin("аъло")).toBe("a'lo");
    expect(cyrillicToLatin("шеър")).toBe("she'r");
    expect(cyrillicToLatin("эълон")).toBe("e'lon");
  });

  it("drops ь in Cyrillic to Latin", () => {
    expect(cyrillicToLatin("фильм")).toBe("film");
    expect(cyrillicToLatin("альбом")).toBe("albom");
    expect(cyrillicToLatin("февраль")).toBe("fevral");
    expect(cyrillicToLatin("компьютер")).toBe("kompyuter");
    expect(cyrillicToLatin("пьеса")).toBe("pyesa");
  });

  it("handles Cyrillic е at word start, after vowel, after ъ/ь, and after consonant", () => {
    expect(cyrillicToLatin("ер")).toBe("yer");
    expect(cyrillicToLatin("Ер")).toBe("Yer");
    expect(cyrillicToLatin("ЕР")).toBe("YER");
    expect(cyrillicToLatin("поезд")).toBe("poyezd");
    expect(cyrillicToLatin("объект")).toBe("obyekt");
    expect(cyrillicToLatin("пьеса")).toBe("pyesa");
    expect(cyrillicToLatin("келди")).toBe("keldi");
    expect(cyrillicToLatin("эркин")).toBe("erkin");
  });

  it("handles Latin e and ye in Latin to Cyrillic", () => {
    expect(latinToCyrillic("erkin")).toBe("эркин");
    expect(latinToCyrillic("poema")).toBe("поэма");
    expect(latinToCyrillic("yer")).toBe("ер");
    expect(latinToCyrillic("poyezd")).toBe("поезд");
    expect(latinToCyrillic("ob'yekt")).toBe("объект");
    expect(latinToCyrillic("pyesa")).toBe("пьеса");
    expect(latinToCyrillic("keldi")).toBe("келди");
  });

  it("handles ё, ю, я and does not conflate yo' with ё", () => {
    expect(latinToCyrillic("yoz")).toBe("ёз");
    expect(latinToCyrillic("yulduz")).toBe("юлдуз");
    expect(latinToCyrillic("yangi")).toBe("янги");
    expect(latinToCyrillic("yo'l")).toBe("йўл");
    expect(latinToCyrillic("Yo'l")).toBe("Йўл");
    expect(latinToCyrillic("YO'L")).toBe("ЙЎЛ");

    expect(cyrillicToLatin("аёл")).toBe("ayol");
    expect(cyrillicToLatin("ЮЛДУЗ")).toBe("YULDUZ");
    expect(cyrillicToLatin("Янги")).toBe("Yangi");
    expect(cyrillicToLatin("йўл")).toBe("yo'l");
  });

  it("converts ц <-> ts/s appropriately without breaking native Uzbek ts", () => {
    expect(cyrillicToLatin("цирк")).toBe("sirk");
    expect(cyrillicToLatin("акция")).toBe("aksiya");
    expect(cyrillicToLatin("концерт")).toBe("konsert");
    expect(cyrillicToLatin("лицей")).toBe("litsey");
    expect(cyrillicToLatin("милиция")).toBe("militsiya");
    expect(cyrillicToLatin("конституция")).toBe("konstitutsiya");
    expect(cyrillicToLatin("абзац")).toBe("abzas");
    expect(cyrillicToLatin("Швейцария")).toBe("Shveytsariya");

    expect(latinToCyrillic("tsirk")).toBe("цирк");
    expect(latinToCyrillic("litsey")).toBe("лицей");
    expect(latinToCyrillic("militsiya")).toBe("милиция");
    expect(latinToCyrillic("konstitutsiya")).toBe("конституция");
    expect(latinToCyrillic("abzats")).toBe("абзац");

    expect(latinToCyrillic("o'tsa")).toBe("ўтса");
    expect(latinToCyrillic("ketsa")).toBe("кетса");
    expect(latinToCyrillic("ketsin")).toBe("кетсин");
    expect(latinToCyrillic("hayotsiz")).toBe("ҳаётсиз");
  });

  it("distinguishes ҳ <-> h, х <-> x, қ <-> q", () => {
    expect(latinToCyrillic("hayot xat qaror")).toBe("ҳаёт хат қарор");
    expect(cyrillicToLatin("ҳаёт хат қарор")).toBe("hayot xat qaror");
  });

  it("preserves mixed case, punctuation, quotes, and digits inside text", () => {
    const latin = "2026-yil 5-dekabr: Toshkentda 'Yangi O'zbekiston' bog'i (100%)!";
    const cyr = "2026-йил 5-декабр: Тошкентда 'Янги Ўзбекистон' боғи (100%)!";
    expect(latinToCyrillic(latin)).toBe(cyr);
    expect(cyrillicToLatin(cyr)).toBe(latin);
  });

  it("handles mixed-case words cleanly", () => {
    expect(latinToCyrillic("O'ZBEKISTON Respublikasi")).toBe(
      "ЎЗБЕКИСТОН Республикаси"
    );
    expect(cyrillicToLatin("ЎЗБЕКИСТОН Республикаси")).toBe(
      "O'ZBEKISTON Respublikasi"
    );
  });

  it("keeps leading and trailing quotes around words ending in o or g", () => {
    expect(latinToCyrillic("'bobo'")).toBe("'бобо'");
    expect(latinToCyrillic("Men 'bobo' dedim")).toBe("Мен 'бобо' дедим");
    expect(latinToCyrillic("'daryo'")).toBe("'дарё'");
    expect(latinToCyrillic("'yo'l'")).toBe("'йўл'");
    expect(latinToCyrillic("'a'lo'")).toBe("'аъло'");
    expect(latinToCyrillic("'bobo' va 'sirk'")).toBe("'бобо' ва 'цирк'");
    expect(latinToCyrillic("bog' va tog'")).toBe("боғ ва тоғ");
    expect(latinToCyrillic("obro'")).toBe("обрў");
    expect(latinToCyrillic("mo'")).toBe("мў");
    expect(latinToCyrillic("obroʻ")).toBe("обрў");
  });

  it("uses uppercase Ъ when surrounding letters are uppercase", () => {
    expect(latinToCyrillic("MAS'UL")).toBe("МАСЪУЛ");
    expect(latinToCyrillic("SAN'AT")).toBe("САНЪАТ");
    expect(latinToCyrillic("A'LO")).toBe("АЪЛО");
    expect(latinToCyrillic("E'LON")).toBe("ЭЪЛОН");
    expect(latinToCyrillic("Mas'ul")).toBe("Масъул");
    expect(latinToCyrillic("A'lo")).toBe("Аъло");
    expect(cyrillicToLatin("МАСЪУЛ")).toBe("MAS'UL");
  });

  it("converts Cyrillic ц to s at word start, after consonant, and at word end, and ts after vowel inside word", () => {
    expect(cyrillicToLatin("цирк")).toBe("sirk");
    expect(cyrillicToLatin("абзац")).toBe("abzas");
    expect(cyrillicToLatin("абзац.")).toBe("abzas.");
    expect(cyrillicToLatin("АБЗАЦ")).toBe("ABZAS");
    expect(cyrillicToLatin("шприц")).toBe("shpris");
    expect(cyrillicToLatin("лицей")).toBe("litsey");
    expect(cyrillicToLatin("милиция")).toBe("militsiya");
    expect(cyrillicToLatin("концерт")).toBe("konsert");
  });

  it("drops ъ before е/ё/ю/я after consonant in Cyrillic to Latin while keeping other ъ", () => {
    expect(cyrillicToLatin("объект")).toBe("obyekt");
    expect(cyrillicToLatin("субъект")).toBe("subyekt");
    expect(cyrillicToLatin("Объект")).toBe("Obyekt");
    expect(cyrillicToLatin("ОБЪЕКТ")).toBe("OBYEKT");
    expect(cyrillicToLatin("объём")).toBe("obyom");
    expect(cyrillicToLatin("адъютант")).toBe("adyutant");
    expect(cyrillicToLatin("изъян")).toBe("izyan");

    expect(cyrillicToLatin("таълим")).toBe("ta'lim");
    expect(cyrillicToLatin("масъул")).toBe("mas'ul");
    expect(cyrillicToLatin("аъло")).toBe("a'lo");
    expect(latinToCyrillic("ta'lim")).toBe("таълим");
    expect(latinToCyrillic("mas'ul")).toBe("масъул");
    expect(latinToCyrillic("a'lo")).toBe("аъло");
  });

  it("applies the exception dictionary with case preservation and suffixed forms", () => {
    const months: Array<[string, string]> = [
      ["yanvar", "январ"],
      ["fevral", "феврал"],
      ["mart", "март"],
      ["aprel", "апрел"],
      ["may", "май"],
      ["iyun", "июн"],
      ["iyul", "июл"],
      ["avgust", "август"],
      ["sentabr", "сентябр"],
      ["oktabr", "октябр"],
      ["noyabr", "ноябр"],
      ["dekabr", "декабр"],
    ];
    for (const [lat, cyr] of months) {
      expect(latinToCyrillic(lat)).toBe(cyr);
    }

    expect(latinToCyrillic("sirk")).toBe("цирк");
    expect(latinToCyrillic("sement")).toBe("цемент");
    expect(latinToCyrillic("atseton")).toBe("ацетон");
    expect(latinToCyrillic("sex")).toBe("цех");
    expect(latinToCyrillic("obyekt")).toBe("объект");
    expect(latinToCyrillic("subyekt")).toBe("субъект");
    expect(latinToCyrillic("militsiya")).toBe("милиция");
    expect(latinToCyrillic("litsey")).toBe("лицей");
    expect(latinToCyrillic("konsert")).toBe("концерт");
    expect(latinToCyrillic("sentner")).toBe("центнер");

    expect(latinToCyrillic("Sentabr")).toBe("Сентябр");
    expect(latinToCyrillic("SENTABR")).toBe("СЕНТЯБР");
    expect(latinToCyrillic("Sirk")).toBe("Цирк");
    expect(latinToCyrillic("SIRK")).toBe("ЦИРК");
    expect(latinToCyrillic("Obyekt")).toBe("Объект");
    expect(latinToCyrillic("OBYEKT")).toBe("ОБЪЕКТ");
    expect(latinToCyrillic("Sex")).toBe("Цех");
    expect(latinToCyrillic("SEX")).toBe("ЦЕХ");

    expect(latinToCyrillic("sentabrda")).toBe("сентябрда");
    expect(latinToCyrillic("Sentabrda")).toBe("Сентябрда");
    expect(latinToCyrillic("SENTABRDA")).toBe("СЕНТЯБРДА");
    expect(latinToCyrillic("sirkka")).toBe("циркка");
    expect(latinToCyrillic("Sirkka")).toBe("Циркка");
    expect(latinToCyrillic("SIRKKA")).toBe("ЦИРККА");
    expect(latinToCyrillic("obyektda")).toBe("объектда");
    expect(latinToCyrillic("subyektlar")).toBe("субъектлар");
    expect(latinToCyrillic("militsiyaga")).toBe("милицияга");
    expect(latinToCyrillic("litseyda")).toBe("лицейда");
    expect(latinToCyrillic("konsertga")).toBe("концертга");
    expect(latinToCyrillic("sentnerdan")).toBe("центнердан");
    expect(latinToCyrillic("sementli")).toBe("цементли");
    expect(latinToCyrillic("atsetonli")).toBe("ацетонли");
    expect(latinToCyrillic("sexda")).toBe("цехда");

    expect(latinToCyrillic("sirka")).toBe("сирка");
    expect(latinToCyrillic("mayus")).toBe("маюс");

    expect(cyrillicToLatin("сентябр")).toBe("sentabr");
    expect(cyrillicToLatin("сентябрь")).toBe("sentabr");
    expect(cyrillicToLatin("сентябрда")).toBe("sentabrda");
    expect(cyrillicToLatin("октябр")).toBe("oktabr");
    expect(cyrillicToLatin("октябрь")).toBe("oktabr");
    expect(cyrillicToLatin("СЕНТЯБР")).toBe("SENTABR");
  });

  it("handles curly quotes and modifier apostrophes (U+02BB/U+02BC) properly", () => {
    expect(latinToCyrillic("‘togʻ etagi’")).toBe("‘тоғ этаги’");
    expect(latinToCyrillic("‘togʼ etagi’")).toBe("‘тоғ этаги’");
    expect(latinToCyrillic("‘tog’ etagi’")).toBe("‘тоғ этаги’");
    expect(latinToCyrillic("'tog' etagi'")).toBe("'тоғ этаги'");
    expect(latinToCyrillic("‘togʻ’")).toBe("‘тоғ’");
    expect(latinToCyrillic("‘bogʻ’")).toBe("‘боғ’");
    expect(latinToCyrillic("‘yoʻq’")).toBe("‘йўқ’");
    expect(latinToCyrillic("‘obroʻ’")).toBe("‘обрў’");
    expect(latinToCyrillic("‘bobo’")).toBe("‘бобо’");
    expect(latinToCyrillic("'bobo'")).toBe("'бобо'");
    expect(latinToCyrillic("‘maʻno’")).toBe("‘маъно’");
    expect(latinToCyrillic("‘aʼlo’")).toBe("‘аъло’");
    expect(latinToCyrillic("ʻtogʻ")).toBe("ʻтоғ");
    expect(latinToCyrillic("ʼbogʼ")).toBe("ʼбоғ");
  });

  it("matches dictionary stems only with valid Uzbek suffix chains", () => {
    expect(latinToCyrillic("sirkor")).toBe("сиркор");
    expect(latinToCyrillic("sirkoyi")).toBe("сиркойи");
    expect(latinToCyrillic("sexr")).toBe("сехр");
    expect(latinToCyrillic("sehr")).toBe("сеҳр");

    expect(latinToCyrillic("sirkka")).toBe("циркка");
    expect(latinToCyrillic("sexlar")).toBe("цехлар");
    expect(latinToCyrillic("sentabrda")).toBe("сентябрда");
    expect(latinToCyrillic("sirka")).toBe("сирка");
    expect(latinToCyrillic("sirkada")).toBe("сиркада");
    expect(latinToCyrillic("sementlash")).toBe("цементлаш");
    expect(latinToCyrillic("subyektlarimiz")).toBe("субъектларимиз");
    expect(latinToCyrillic("seksiyalarning")).toBe("секцияларнинг");
    expect(latinToCyrillic("abzaslardagi")).toBe("абзацлардаги");
    expect(latinToCyrillic("sirkchilik")).toBe("циркчилик");

    expect(latinToCyrillic("maysa")).toBe("майса");
    expect(latinToCyrillic("mayda")).toBe("майда");
    expect(latinToCyrillic("maydon")).toBe("майдон");
    expect(latinToCyrillic("maymun")).toBe("маймун");
    expect(latinToCyrillic("mayus")).toBe("маюс");
  });

  it("handles blits, seksiya, podyezd, and suffixed абзац exceptions in both directions", () => {
    expect(cyrillicToLatin("блиц")).toBe("blits");
    expect(latinToCyrillic("blits")).toBe("блиц");
    expect(cyrillicToLatin("блиц турнир")).toBe("blits turnir");
    expect(latinToCyrillic("blitslar")).toBe("блицлар");
    expect(cyrillicToLatin("блицлар")).toBe("blitslar");

    expect(cyrillicToLatin("секция")).toBe("seksiya");
    expect(latinToCyrillic("seksiya")).toBe("секция");
    expect(latinToCyrillic("seksiyalar")).toBe("секциялар");
    expect(cyrillicToLatin("секциялар")).toBe("seksiyalar");
    expect(cyrillicToLatin("секцияга")).toBe("seksiyaga");

    expect(cyrillicToLatin("подъезд")).toBe("podyezd");
    expect(latinToCyrillic("podyezd")).toBe("подъезд");
    expect(cyrillicToLatin("Подъезд")).toBe("Podyezd");
    expect(latinToCyrillic("Podyezd")).toBe("Подъезд");
    expect(cyrillicToLatin("ПОДЪЕЗД")).toBe("PODYEZD");
    expect(latinToCyrillic("PODYEZD")).toBe("ПОДЪЕЗД");
    expect(latinToCyrillic("podyezdlar")).toBe("подъездлар");
    expect(cyrillicToLatin("подъездлар")).toBe("podyezdlar");
    expect(cyrillicToLatin("подъездда")).toBe("podyezdda");

    expect(cyrillicToLatin("абзац")).toBe("abzas");
    expect(cyrillicToLatin("абзацлар")).toBe("abzaslar");
    expect(cyrillicToLatin("абзацда")).toBe("abzasda");
    expect(cyrillicToLatin("абзацга")).toBe("abzasga");
    expect(cyrillicToLatin("абзаци")).toBe("abzasi");
    expect(cyrillicToLatin("Абзацлар")).toBe("Abzaslar");
    expect(latinToCyrillic("abzaslar")).toBe("абзацлар");
  });

  it("enforces deterministic A-D apostrophe/quote contract and quoteOpen state in Latin to Cyrillic", () => {
    expect(latinToCyrillic("obro'")).toBe("обрў");
    expect(latinToCyrillic("mo'")).toBe("мў");
    expect(latinToCyrillic("MO'")).toBe("МЎ");
    expect(latinToCyrillic("'bobo'")).toBe("'бобо'");
    expect(latinToCyrillic("‘bobo\nva bobo’")).toBe("‘бобо\nва бобо’");
    expect(latinToCyrillic("‘tog‘ yonbag‘ri’")).toBe("‘тоғ ёнбағри’");
    expect(latinToCyrillic("‘ulug‘ zot’")).toBe("‘улуғ зот’");
    expect(latinToCyrillic("'obro'")).toBe("'обро'");
    expect(latinToCyrillic("‘obro’")).toBe("‘обро’");
    expect(latinToCyrillic("‘obro‘")).toBe("‘обрў");
    expect(latinToCyrillic("'bobo' obro'")).toBe("'бобо' обрў");
    expect(latinToCyrillic("‘togʻ’ obro'")).toBe("‘тоғ’ обрў");
    expect(latinToCyrillic("‘bobo\n\nobro'")).toBe("‘бобо\n\nобрў");
    expect(latinToCyrillic("‘bobo\r\n\r\nobro'")).toBe("‘бобо\r\n\r\nобрў");
    expect(latinToCyrillic("‘bobo\n  \nobro'")).toBe("‘бобо\n  \nобрў");
    expect(latinToCyrillic("togʻ")).toBe("тоғ");
    expect(latinToCyrillic("yog'")).toBe("ёғ");
    expect(latinToCyrillic("O'zbekiston")).toBe("Ўзбекистон");
    expect(latinToCyrillic("ta'lim")).toBe("таълим");
  });

  it("round-trips обрў, обрўли, мўъжиза and s-h separator cases cleanly", () => {
    for (const word of ["обрў", "обрўли", "мўъжиза", "Мўъжиза", "МЎЪЖИЗА", "'мўъжиза'"]) {
      expect(latinToCyrillic(cyrillicToLatin(word))).toBe(word);
    }
    expect(latinToCyrillic("Is'hoq")).toBe("Исҳоқ");
    expect(latinToCyrillic("Isʼhoq")).toBe("Исҳоқ");
  });

  it("handles chained suffixes, hard sign mixed case, and kompyuter/shpris dictionary entries", () => {
    expect(latinToCyrillic("aksiyamizda")).toBe("акциямизда");
    expect(latinToCyrillic("obyektimizdir")).toBe("объектимиздир");
    expect(latinToCyrillic("aksiyamizdagi")).toBe("акциямиздаги");
    expect(latinToCyrillic("seksiyalarimizni")).toBe("секцияларимизни");
    expect(latinToCyrillic("obyektingizdir")).toBe("объектингиздир");
    expect(latinToCyrillic("litseyisi")).toBe("лицейиси");

    expect(latinToCyrillic("podYezd")).toBe("подъЕзд");
    expect(latinToCyrillic("PODYezd")).toBe("ПОДЪЕзд");
    expect(latinToCyrillic("PODyezd")).toBe("ПОДъезд");
    expect(latinToCyrillic("MAS'UL")).toBe("МАСЪУЛ");
    expect(latinToCyrillic("MAS'ul")).toBe("МАСъул");
    expect(latinToCyrillic("mas'UL")).toBe("масъУЛ");

    expect(latinToCyrillic("kompyuter")).toBe("компьютер");
    expect(cyrillicToLatin("компьютер")).toBe("kompyuter");
    expect(latinToCyrillic("Kompyuterlar")).toBe("Компьютерлар");
    expect(cyrillicToLatin("Компьютерлар")).toBe("Kompyuterlar");

    expect(latinToCyrillic("shpris")).toBe("шприц");
    expect(cyrillicToLatin("шприц")).toBe("shpris");
    expect(latinToCyrillic("shprislar")).toBe("шприцлар");
    expect(cyrillicToLatin("шприцлар")).toBe("shprislar");
  });
});
