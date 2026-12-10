/* PF dashboard: Calendar helpers and Hessen public holidays.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    // Easter Sunday (Gregorian, Meeus/Jones/Butcher algorithm)
    function getEasterSunday(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const L = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * L) / 451);
        const month = Math.floor((h + L - 7 * m + 114) / 31); // 3 = March, 4 = April
        const day = ((h + L - 7 * m + 114) % 31) + 1;
        return new Date(year, month - 1, day);
    }
    function ymdKey(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dd}`;
    }
    // ISO 8601 week number (used in Germany / UA / EU calendars).
    function getISOWeek(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = (d.getUTCDay() + 6) % 7; // Mon = 0
        d.setUTCDate(d.getUTCDate() - dayNum + 3); // Nearest Thursday
        const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
        const diff = (d - firstThursday) / 86400000;
        return 1 + Math.round(diff / 7);
    }
    // Public holidays for the German state of Hessen (Hesse) for a given year.
    // Returns a Map: YYYY-MM-DD -> localized holiday name.
    function getHessenHolidays(year, lang) {
        const names = {
            de: {
                newYear: 'Neujahrstag',
                goodFriday: 'Karfreitag',
                easterMonday: 'Ostermontag',
                labour: 'Tag der Arbeit',
                ascension: 'Christi Himmelfahrt',
                whitMonday: 'Pfingstmontag',
                corpusChristi: 'Fronleichnam',
                unity: 'Tag der Deutschen Einheit',
                christmas1: '1. Weihnachtstag',
                christmas2: '2. Weihnachtstag',
            },
            uk: {
                newYear: 'Новий рік',
                goodFriday: 'Страсна п\u02BCятниця',
                easterMonday: 'Великодній понеділок',
                labour: 'День праці',
                ascension: 'Вознесіння Господнє',
                whitMonday: 'Понеділок Святого Духа',
                corpusChristi: 'Свято Тіла Христового',
                unity: 'День німецької єдності',
                christmas1: 'Різдво (1-й день)',
                christmas2: 'Різдво (2-й день)',
            },
            en: {
                newYear: 'New Year\u2019s Day',
                goodFriday: 'Good Friday',
                easterMonday: 'Easter Monday',
                labour: 'Labour Day',
                ascension: 'Ascension Day',
                whitMonday: 'Whit Monday',
                corpusChristi: 'Corpus Christi',
                unity: 'German Unity Day',
                christmas1: 'Christmas Day',
                christmas2: 'Boxing Day',
            },
            pl: {
                newYear: 'Nowy Rok',
                goodFriday: 'Wielki Piątek',
                easterMonday: 'Poniedziałek Wielkanocny',
                labour: 'Święto Pracy',
                ascension: 'Wniebowstąpienie',
                whitMonday: 'Poniedziałek Zielonych Świątek',
                corpusChristi: 'Boże Ciało',
                unity: 'Dzień Jedności Niemiec',
                christmas1: 'Boże Narodzenie',
                christmas2: 'Drugi dzień świąt',
            },
            es: {
                newYear: 'Año Nuevo',
                goodFriday: 'Viernes Santo',
                easterMonday: 'Lunes de Pascua',
                labour: 'Día del Trabajo',
                ascension: 'Ascensión',
                whitMonday: 'Lunes de Pentecostés',
                corpusChristi: 'Corpus Christi',
                unity: 'Día de la Unidad Alemana',
                christmas1: 'Navidad',
                christmas2: 'San Esteban',
            },
            fr: {
                newYear: 'Jour de l’An',
                goodFriday: 'Vendredi saint',
                easterMonday: 'Lundi de Pâques',
                labour: 'Fête du Travail',
                ascension: 'Ascension',
                whitMonday: 'Lundi de Pentecôte',
                corpusChristi: 'Fête-Dieu',
                unity: 'Jour de l’Unité allemande',
                christmas1: 'Noël',
                christmas2: 'Saint-Étienne',
            },
            it: {
                newYear: 'Capodanno',
                goodFriday: 'Venerdì Santo',
                easterMonday: 'Lunedì dell’Angelo',
                labour: 'Festa dei lavoratori',
                ascension: 'Ascensione',
                whitMonday: 'Lunedì di Pentecoste',
                corpusChristi: 'Corpus Domini',
                unity: 'Giorno dell’unità tedesca',
                christmas1: 'Natale',
                christmas2: 'Santo Stefano',
            },
        };
        const N = names[lang] || names.de;
        const easter = getEasterSunday(year);
        const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
        const map = new Map();
        const set = (d, name) => map.set(ymdKey(d), name);
        set(new Date(year, 0, 1), N.newYear);
        set(addDays(easter, -2), N.goodFriday);
        set(addDays(easter, 1), N.easterMonday);
        set(new Date(year, 4, 1), N.labour);
        set(addDays(easter, 39), N.ascension);
        set(addDays(easter, 50), N.whitMonday);
        set(addDays(easter, 60), N.corpusChristi);
        set(new Date(year, 9, 3), N.unity);
        set(new Date(year, 11, 25), N.christmas1);
        set(new Date(year, 11, 26), N.christmas2);
        return map;
    }

    /* ---------- All 16 German states (2026-11-11) ---------- */
    // [code, slug on benzinpreis-blitz.de, names uk/de/en]
    const PF_LANDS = [
        ['BW', 'baden-w%C3%BCrttemberg', { uk: 'Баден-Вюртемберг', de: 'Baden-Württemberg', en: 'Baden-Württemberg', pl: 'Badenia-Wirtembergia', es: 'Baden-Wurtemberg', fr: 'Bade-Wurtemberg', it: 'Baden-Württemberg' }],
        ['BY', 'bayern', { uk: 'Баварія', de: 'Bayern', en: 'Bavaria', pl: 'Bawaria', es: 'Baviera', fr: 'Bavière', it: 'Baviera' }],
        ['BE', 'berlin', { uk: 'Берлін', de: 'Berlin', en: 'Berlin', pl: 'Berlin', es: 'Berlín', fr: 'Berlin', it: 'Berlino' }],
        ['BB', 'brandenburg', { uk: 'Бранденбург', de: 'Brandenburg', en: 'Brandenburg', pl: 'Brandenburgia', es: 'Brandeburgo', fr: 'Brandebourg', it: 'Brandeburgo' }],
        ['HB', 'bremen', { uk: 'Бремен', de: 'Bremen', en: 'Bremen', pl: 'Brema', es: 'Bremen', fr: 'Brême', it: 'Brema' }],
        ['HH', 'hamburg', { uk: 'Гамбург', de: 'Hamburg', en: 'Hamburg', pl: 'Hamburg', es: 'Hamburgo', fr: 'Hambourg', it: 'Amburgo' }],
        ['HE', 'hessen', { uk: 'Гессен', de: 'Hessen', en: 'Hesse', pl: 'Hesja', es: 'Hesse', fr: 'Hesse', it: 'Assia' }],
        ['MV', 'mecklenburg-vorpommern', { uk: 'Мекленбург — Передня Померанія', de: 'Mecklenburg-Vorpommern', en: 'Mecklenburg-Vorpommern', pl: 'Meklemburgia-Pomorze Przednie', es: 'Mecklemburgo-Pomerania Occidental', fr: 'Mecklembourg-Poméranie-Occidentale', it: 'Meclemburgo-Pomerania Anteriore' }],
        ['NI', 'niedersachsen', { uk: 'Нижня Саксонія', de: 'Niedersachsen', en: 'Lower Saxony', pl: 'Dolna Saksonia', es: 'Baja Sajonia', fr: 'Basse-Saxe', it: 'Bassa Sassonia' }],
        ['NW', 'nordrhein-westfalen', { uk: 'Північний Рейн — Вестфалія', de: 'Nordrhein-Westfalen', en: 'North Rhine-Westphalia', pl: 'Nadrenia Północna-Westfalia', es: 'Renania del Norte-Westfalia', fr: 'Rhénanie-du-Nord-Westphalie', it: 'Renania Settentrionale-Vestfalia' }],
        ['RP', 'rheinland-pfalz', { uk: 'Рейнланд-Пфальц', de: 'Rheinland-Pfalz', en: 'Rhineland-Palatinate', pl: 'Nadrenia-Palatynat', es: 'Renania-Palatinado', fr: 'Rhénanie-Palatinat', it: 'Renania-Palatinato' }],
        ['SL', 'saarland', { uk: 'Саар', de: 'Saarland', en: 'Saarland', pl: 'Saara', es: 'Sarre', fr: 'Sarre', it: 'Saarland' }],
        ['SN', 'sachsen', { uk: 'Саксонія', de: 'Sachsen', en: 'Saxony', pl: 'Saksonia', es: 'Sajonia', fr: 'Saxe', it: 'Sassonia' }],
        ['ST', 'sachsen-anhalt', { uk: 'Саксонія-Ангальт', de: 'Sachsen-Anhalt', en: 'Saxony-Anhalt', pl: 'Saksonia-Anhalt', es: 'Sajonia-Anhalt', fr: 'Saxe-Anhalt', it: 'Sassonia-Anhalt' }],
        ['SH', 'schleswig-holstein', { uk: 'Шлезвіг-Гольштейн', de: 'Schleswig-Holstein', en: 'Schleswig-Holstein', pl: 'Szlezwik-Holsztyn', es: 'Schleswig-Holstein', fr: 'Schleswig-Holstein', it: 'Schleswig-Holstein' }],
        ['TH', 'th%C3%BCringen', { uk: 'Тюрингія', de: 'Thüringen', en: 'Thuringia', pl: 'Turyngia', es: 'Turingia', fr: 'Thuringe', it: 'Turingia' }]
    ];
    const PF_LAND_CODES = PF_LANDS.map(x => x[0]);
    function pfLandName(code, lang) {
        const l = PF_LANDS.find(x => x[0] === code);
        return l ? (l[2][lang] || l[2].de) : code;
    }
    function pfLandFuelUrl(code) {
        const l = PF_LANDS.find(x => x[0] === code) || PF_LANDS.find(x => x[0] === 'HE');
        return `https://www.benzinpreis-blitz.de/deutschland/${l[1]}/`;
    }
    const PF_HOLIDAY_NAMES = {
        de: { newYear: 'Neujahrstag', epiphany: 'Heilige Drei Könige', womensDay: 'Internationaler Frauentag', goodFriday: 'Karfreitag', easterSunday: 'Ostersonntag', easterMonday: 'Ostermontag', labour: 'Tag der Arbeit', liberation: 'Tag der Befreiung', ascension: 'Christi Himmelfahrt', whitSunday: 'Pfingstsonntag', whitMonday: 'Pfingstmontag', corpusChristi: 'Fronleichnam', peace: 'Augsburger Friedensfest', assumption: 'Mariä Himmelfahrt', childrensDay: 'Weltkindertag', unity: 'Tag der Deutschen Einheit', reformation: 'Reformationstag', allSaints: 'Allerheiligen', repentance: 'Buß- und Bettag', christmas1: '1. Weihnachtstag', christmas2: '2. Weihnachtstag', local: 'nur in einigen Gemeinden' },
        uk: { newYear: 'Новий рік', epiphany: 'Святі три королі', womensDay: 'Міжнародний жіночий день', goodFriday: 'Страсна пʼятниця', easterSunday: 'Великдень', easterMonday: 'Великодній понеділок', labour: 'День праці', liberation: 'День визволення', ascension: 'Вознесіння Господнє', whitSunday: 'Трійця (неділя)', whitMonday: 'Понеділок Святого Духа', corpusChristi: 'Свято Тіла Христового', peace: 'Аугсбурзьке свято миру', assumption: 'Успіння Богородиці', childrensDay: 'Всесвітній день дітей', unity: 'День німецької єдності', reformation: 'День Реформації', allSaints: 'День усіх святих', repentance: 'День покаяння і молитви', christmas1: 'Різдво (1-й день)', christmas2: 'Різдво (2-й день)', local: 'лише в частині громад' },
        en: { newYear: 'New Year’s Day', epiphany: 'Epiphany', womensDay: 'International Women’s Day', goodFriday: 'Good Friday', easterSunday: 'Easter Sunday', easterMonday: 'Easter Monday', labour: 'Labour Day', liberation: 'Liberation Day', ascension: 'Ascension Day', whitSunday: 'Whit Sunday', whitMonday: 'Whit Monday', corpusChristi: 'Corpus Christi', peace: 'Augsburg Peace Festival', assumption: 'Assumption Day', childrensDay: 'World Children’s Day', unity: 'German Unity Day', reformation: 'Reformation Day', allSaints: 'All Saints’ Day', repentance: 'Day of Repentance and Prayer', christmas1: 'Christmas Day', christmas2: 'Boxing Day', local: 'only in some municipalities' },
        pl: { newYear: 'Nowy Rok', epiphany: 'Święto Trzech Króli', womensDay: 'Międzynarodowy Dzień Kobiet', goodFriday: 'Wielki Piątek', easterSunday: 'Niedziela Wielkanocna', easterMonday: 'Poniedziałek Wielkanocny', labour: 'Święto Pracy', liberation: 'Dzień Wyzwolenia', ascension: 'Wniebowstąpienie', whitSunday: 'Zielone Świątki', whitMonday: 'Poniedziałek Zielonych Świątek', corpusChristi: 'Boże Ciało', peace: 'Augsburskie Święto Pokoju', assumption: 'Wniebowzięcie NMP', childrensDay: 'Światowy Dzień Dziecka', unity: 'Dzień Jedności Niemiec', reformation: 'Święto Reformacji', allSaints: 'Wszystkich Świętych', repentance: 'Dzień Pokuty i Modlitwy', christmas1: 'Boże Narodzenie', christmas2: 'Drugi dzień świąt', local: 'tylko w niektórych gminach' },
        es: { newYear: 'Año Nuevo', epiphany: 'Epifanía', womensDay: 'Día Internacional de la Mujer', goodFriday: 'Viernes Santo', easterSunday: 'Domingo de Pascua', easterMonday: 'Lunes de Pascua', labour: 'Día del Trabajo', liberation: 'Día de la Liberación', ascension: 'Ascensión', whitSunday: 'Domingo de Pentecostés', whitMonday: 'Lunes de Pentecostés', corpusChristi: 'Corpus Christi', peace: 'Fiesta de la Paz de Augsburgo', assumption: 'Asunción de la Virgen', childrensDay: 'Día Mundial del Niño', unity: 'Día de la Unidad Alemana', reformation: 'Día de la Reforma', allSaints: 'Todos los Santos', repentance: 'Día de Penitencia y Oración', christmas1: 'Navidad', christmas2: 'San Esteban', local: 'solo en algunos municipios' },
        fr: { newYear: 'Jour de l’An', epiphany: 'Épiphanie', womensDay: 'Journée internationale des femmes', goodFriday: 'Vendredi saint', easterSunday: 'Dimanche de Pâques', easterMonday: 'Lundi de Pâques', labour: 'Fête du Travail', liberation: 'Jour de la Libération', ascension: 'Ascension', whitSunday: 'Dimanche de Pentecôte', whitMonday: 'Lundi de Pentecôte', corpusChristi: 'Fête-Dieu', peace: 'Fête de la Paix d’Augsbourg', assumption: 'Assomption', childrensDay: 'Journée mondiale de l’enfance', unity: 'Jour de l’Unité allemande', reformation: 'Fête de la Réformation', allSaints: 'Toussaint', repentance: 'Jour de pénitence et de prière', christmas1: 'Noël', christmas2: 'Saint-Étienne', local: 'seulement dans certaines communes' },
        it: { newYear: 'Capodanno', epiphany: 'Epifania', womensDay: 'Giornata internazionale della donna', goodFriday: 'Venerdì Santo', easterSunday: 'Pasqua', easterMonday: 'Lunedì dell’Angelo', labour: 'Festa dei lavoratori', liberation: 'Giorno della Liberazione', ascension: 'Ascensione', whitSunday: 'Pentecoste', whitMonday: 'Lunedì di Pentecoste', corpusChristi: 'Corpus Domini', peace: 'Festa della pace di Augusta', assumption: 'Assunzione di Maria', childrensDay: 'Giornata mondiale dei bambini', unity: 'Giorno dell’unità tedesca', reformation: 'Festa della Riforma', allSaints: 'Ognissanti', repentance: 'Giorno di penitenza e preghiera', christmas1: 'Natale', christmas2: 'Santo Stefano', local: 'solo in alcuni comuni' }
    };
    /** Holiday definitions for a year: { key, date, lands: 'ALL' | [codes], local: [codes] } */
    function pfHolidayDefs(year) {
        const easter = getEasterSunday(year);
        const add = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
        const nov23 = new Date(year, 10, 23);
        const repentance = add(nov23, -(((nov23.getDay() - 3 + 7) % 7) || 7)); // Wednesday before 23 Nov
        const list = [
            { key: 'newYear', date: new Date(year, 0, 1), lands: 'ALL' },
            { key: 'epiphany', date: new Date(year, 0, 6), lands: ['BW', 'BY', 'ST'] },
            { key: 'womensDay', date: new Date(year, 2, 8), lands: [year >= 2019 ? 'BE' : null, year >= 2023 ? 'MV' : null].filter(Boolean) },
            { key: 'goodFriday', date: add(easter, -2), lands: 'ALL' },
            { key: 'easterSunday', date: easter, lands: ['BB'] },
            { key: 'easterMonday', date: add(easter, 1), lands: 'ALL' },
            { key: 'labour', date: new Date(year, 4, 1), lands: 'ALL' },
            { key: 'liberation', date: new Date(year, 4, 8), lands: (year === 2020 || year === 2025) ? ['BE'] : [] },
            { key: 'ascension', date: add(easter, 39), lands: 'ALL' },
            { key: 'whitSunday', date: add(easter, 49), lands: ['BB'] },
            { key: 'whitMonday', date: add(easter, 50), lands: 'ALL' },
            { key: 'corpusChristi', date: add(easter, 60), lands: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'], local: ['SN', 'TH'] },
            { key: 'peace', date: new Date(year, 7, 8), lands: [], local: ['BY'] },
            { key: 'assumption', date: new Date(year, 7, 15), lands: ['SL'], local: ['BY'] },
            { key: 'childrensDay', date: new Date(year, 8, 20), lands: year >= 2019 ? ['TH'] : [] },
            { key: 'unity', date: new Date(year, 9, 3), lands: 'ALL' },
            { key: 'reformation', date: new Date(year, 9, 31), lands: year === 2017 ? 'ALL' : (year >= 2018 ? ['BB', 'MV', 'SN', 'ST', 'TH', 'HB', 'HH', 'NI', 'SH'] : ['BB', 'MV', 'SN', 'ST', 'TH']) },
            { key: 'allSaints', date: new Date(year, 10, 1), lands: ['BW', 'BY', 'NW', 'RP', 'SL'] },
            { key: 'repentance', date: repentance, lands: ['SN'] },
            { key: 'christmas1', date: new Date(year, 11, 25), lands: 'ALL' },
            { key: 'christmas2', date: new Date(year, 11, 26), lands: 'ALL' }
        ];
        return list;
    }
    /**
     * Holidays of the main state plus optional extra states for one year.
     * Map YYYY-MM-DD -> { name, title, kind: 'main' | 'local' | 'extra' }:
     * main = public holiday in the main state; local = only in some municipalities of the main state;
     * extra = holiday only in one of the extra states (labelled with the state code).
     */
    function pfHolidays(year, lang, main, extras) {
        const N = PF_HOLIDAY_NAMES[lang] || PF_HOLIDAY_NAMES.de;
        const land = PF_LAND_CODES.includes(main) ? main : 'HE';
        const ex = (Array.isArray(extras) ? extras : []).filter(c => PF_LAND_CODES.includes(c) && c !== land);
        const map = new Map();
        for (const h of pfHolidayDefs(year)) {
            const inLand = (c) => h.lands === 'ALL' || h.lands.includes(c);
            const isLocal = (c) => !inLand(c) && (h.local || []).includes(c);
            const name = N[h.key];
            const key = ymdKey(h.date);
            if (inLand(land)) {
                map.set(key, { name, title: name, kind: 'main' });
                continue;
            }
            if (isLocal(land)) {
                map.set(key, { name, title: `${name} (${N.local})`, kind: 'local' });
                continue;
            }
            const exHit = ex.filter(c => inLand(c));
            const exLocal = ex.filter(c => isLocal(c));
            if (exHit.length || exLocal.length) {
                const tags = exHit.concat(exLocal.map(c => c + '*')).join(', ');
                map.set(key, { name, title: `${name} · ${tags}${exLocal.length ? ` (* ${N.local})` : ''}`, kind: 'extra', tag: exHit.concat(exLocal).join('/') });
            }
        }
        return map;
    }
    /** Region from the settings panel (main state + up to 2 extra states for the calendar) */
    function pfRegion() {
        const r = (window.__pfSettings && window.__pfSettings.region) || {};
        const land = PF_LAND_CODES.includes(r.land) ? r.land : 'HE';
        const extra = (Array.isArray(r.extra) ? r.extra : []).filter(c => PF_LAND_CODES.includes(c) && c !== land).slice(0, 2);
        return { land, extra };
    }
