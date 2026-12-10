/* PF dashboard: Car dashboard.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    /* ===== Car dashboard: category detection, subcategory buckets & helpers ===== */
    const CAR_CAT_RE = /авто|автомобіл|автомобил|машин|транспорт|transport|vehicle|fahrzeug|\bkfz\b|\bpkw\b|\bcar\b|\bauto\b/i;
    // Ordered buckets — first matching rule wins; "other" is the fallback.
    const CAR_BUCKETS = [
        { key: 'fuel', color: '#60a5fa', re: /палив|бензин|дизел|fuel|tankstelle|tanken|benzin|petrol|заправ|\bазс\b|зарядк|charg|strom/i },
        { key: 'repair', color: '#f59e0b', re: /ремонт|обслуг|сервіс|сервис|\bсто\b|service|reparatur|wartung|інспекц|инспекц|t[üu]v|maintenance/i },
        { key: 'parking', color: '#34d399', re: /парков|паркінг|паркинг|parking|parken|stellplatz/i },
        { key: 'wash', color: '#22d3ee', re: /мийк|мойк|\bwash\b|w[äa]sche|чистк|reinigung/i },
        { key: 'tires', color: '#a78bfa', re: /шин|reifen|tyre|tire|резин|колес|wheel/i },
        { key: 'fines', color: '#f43f5e', re: /штраф|fine|strafe|bu[ßs]geld|penalty|ticket|kn[öo]ll/i },
        { key: 'insurance', color: '#38bdf8', re: /страхув|страхов|insuranc|versicher|kasko|осаго|осцпв|haftpflicht/i },
        { key: 'tax', color: '#fb7185', re: /податок|налог|\btax\b|steuer/i },
        { key: 'accessories', color: '#84cc16', re: /аксесуар|аксессуар|accessor|zubeh[öo]r|приладд/i },
        { key: 'other', color: '#94a3b8', re: /.*/ },
    ];
    const CAR_BUCKET_LABELS = {
        fuel: { uk: 'Паливо', de: 'Kraftstoff', en: 'Fuel', pl: 'Paliwo', es: 'Combustible', fr: 'Carburant', it: 'Carburante' },
        repair: { uk: 'Ремонт/ТО', de: 'Reparatur/Wartung', en: 'Repair/Service', pl: 'Naprawa/serwis', es: 'Reparación/mantenimiento', fr: 'Réparation/entretien', it: 'Riparazione/manutenzione' },
        parking: { uk: 'Парковка', de: 'Parken', en: 'Parking', pl: 'Parking', es: 'Aparcamiento', fr: 'Stationnement', it: 'Parcheggio' },
        wash: { uk: 'Мийка', de: 'Autowäsche', en: 'Car wash', pl: 'Myjnia', es: 'Lavado', fr: 'Lavage', it: 'Autolavaggio' },
        tires: { uk: 'Шини', de: 'Reifen', en: 'Tires', pl: 'Opony', es: 'Neumáticos', fr: 'Pneus', it: 'Pneumatici' },
        fines: { uk: 'Штрафи', de: 'Strafen', en: 'Fines', pl: 'Mandaty', es: 'Multas', fr: 'Amendes', it: 'Multe' },
        insurance: { uk: 'Страхування', de: 'Versicherung', en: 'Insurance', pl: 'Ubezpieczenie', es: 'Seguro', fr: 'Assurance', it: 'Assicurazione' },
        tax: { uk: 'Податок', de: 'Kfz-Steuer', en: 'Tax', pl: 'Podatek', es: 'Impuesto', fr: 'Taxe', it: 'Bollo' },
        accessories: { uk: 'Аксесуари', de: 'Zubehör', en: 'Accessories', pl: 'Akcesoria', es: 'Accesorios', fr: 'Accessoires', it: 'Accessori' },
        other: { uk: 'Інше', de: 'Sonstiges', en: 'Other', pl: 'Inne', es: 'Otros', fr: 'Autres', it: 'Altro' },
    };
    const CAR_T = {
        title: { uk: 'Автомобіль', de: 'Auto', en: 'Car', pl: 'Samochód', es: 'Coche', fr: 'Voiture', it: 'Auto' },
        total: { uk: 'Всього', de: 'Gesamt', en: 'Total', pl: 'Razem', es: 'Total', fr: 'Total', it: 'Totale' },
        structure: { uk: 'Структура витрат', de: 'Ausgabenstruktur', en: 'Expense structure', pl: 'Struktura wydatków', es: 'Estructura de gastos', fr: 'Structure des dépenses', it: 'Struttura delle spese' },
        dynamics: { uk: 'Динаміка витрат', de: 'Ausgabenverlauf', en: 'Expense dynamics', pl: 'Dynamika wydatków', es: 'Evolución de gastos', fr: 'Évolution des dépenses', it: 'Andamento delle spese' },
        avgMonth: { uk: 'Середнє / міс.', de: 'Ø / Monat', en: 'Avg / mo.', pl: 'Śr. / mies.', es: 'Media / mes', fr: 'Moy. / mois', it: 'Media / mese' },
        txCount: { uk: 'Операцій', de: 'Buchungen', en: 'Transactions', pl: 'Transakcje', es: 'Transacciones', fr: 'Transactions', it: 'Transazioni' },
        topCat: { uk: 'Найбільша стаття', de: 'Größte Position', en: 'Top category', pl: 'Główna kategoria', es: 'Categoría principal', fr: 'Catégorie principale', it: 'Categoria principale' },
        byMonth: { uk: 'Міс.', de: 'Monat', en: 'Month', pl: 'Miesiąc', es: 'Mes', fr: 'Mois', it: 'Mese' },
        byYear: { uk: 'Рік', de: 'Jahr', en: 'Year', pl: 'Rok', es: 'Año', fr: 'Année', it: 'Anno' },
        fuelPrices: { uk: 'Ціни на пальне', de: 'Kraftstoffpreise', en: 'Fuel prices', pl: 'Ceny paliw', es: 'Precios del combustible', fr: 'Prix des carburants', it: 'Prezzi del carburante' },
        perLiter: { uk: 'за літр', de: 'pro Liter', en: 'per liter', pl: 'za litr', es: 'por litro', fr: 'par litre', it: 'al litro' },
        vehicleKpis: { uk: 'Показники автомобіля', de: 'Fahrzeugkennzahlen', en: 'Vehicle metrics', pl: 'Parametry pojazdu', es: 'Datos del vehículo', fr: 'Données du véhicule', it: 'Dati del veicolo' },
        vehicleDataPending: { uk: 'Очікується імпорт даних автомобіля', de: 'Fahrzeugdaten-Import ausstehend', en: 'Waiting for vehicle data import', pl: 'Oczekiwanie na import danych pojazdu', es: 'A la espera de importar los datos del vehículo', fr: 'En attente de l’import des données du véhicule', it: 'In attesa dell’importazione dei dati del veicolo' },
        noVehicleData: { uk: 'Немає даних', de: 'Keine Daten', en: 'No data', pl: 'Brak danych', es: 'Sin datos', fr: 'Aucune donnée', it: 'Nessun dato' },
        close: { uk: 'Закрити', de: 'Schließen', en: 'Close', pl: 'Zamknij', es: 'Cerrar', fr: 'Fermer', it: 'Chiudi' },
        empty: { uk: 'Немає витрат за категорією «Автомобіль». Перевірте назву категорії у ваших даних.',
            de: 'Keine Ausgaben in der Kategorie „Auto“. Bitte den Kategorienamen in den Daten prüfen.',
            en: 'No expenses found for the “Car” category. Check the category name in your data.',
            pl: 'Nie znaleziono wydatków w kategorii „Samochód”. Sprawdź nazwę kategorii w swoich danych.',
            es: 'No se encontraron gastos en la categoría «Coche». Comprueba el nombre de la categoría en tus datos.',
            fr: 'Aucune dépense trouvée dans la catégorie « Voiture ». Vérifiez le nom de la catégorie dans vos données.',
            it: 'Nessuna spesa trovata nella categoria «Auto». Controlla il nome della categoria nei tuoi dati.' },
    };
    const CAR_KPI_DEFS = [
        {
            key: 'odometer',
            label: { uk: 'Загальний пробіг', de: 'Gesamtkilometerstand', en: 'Total mileage', pl: 'Przebieg całkowity', es: 'Kilometraje total', fr: 'Kilométrage total', it: 'Chilometraggio totale' },
            hint: { uk: 'Останнє доступне значення одометра. Джерело: файл автомобіля або OBD/VCDS.', de: 'Letzter verfügbarer Kilometerstand. Quelle: Fahrzeugdatei oder OBD/VCDS.', en: 'Latest available odometer value. Source: vehicle file or OBD/VCDS.', pl: 'Ostatni dostępny stan licznika. Źródło: plik pojazdu lub OBD/VCDS.', es: 'Último valor disponible del cuentakilómetros. Fuente: archivo del vehículo u OBD/VCDS.', fr: 'Dernière valeur disponible du compteur. Source : fichier du véhicule ou OBD/VCDS.', it: 'Ultimo valore disponibile del contachilometri. Fonte: file del veicolo o OBD/VCDS.' }
        },
        {
            key: 'monthDistance',
            label: { uk: 'Пробіг за місяць', de: 'Strecke im Monat', en: 'Monthly distance', pl: 'Przebieg w miesiącu', es: 'Distancia mensual', fr: 'Distance du mois', it: 'Distanza mensile' },
            hint: { uk: 'Сума відстаней усіх поїздок поточного місяця.', de: 'Summe der Strecken aller Fahrten im aktuellen Monat.', en: 'Total distance of all trips in the current month.', pl: 'Łączny dystans wszystkich podróży w bieżącym miesiącu.', es: 'Distancia total de todos los trayectos del mes actual.', fr: 'Distance totale de tous les trajets du mois en cours.', it: 'Distanza totale di tutti i viaggi del mese corrente.' }
        },
        {
            key: 'avgConsumption',
            label: { uk: 'Середня витрата', de: 'Durchschnittsverbrauch', en: 'Average consumption', pl: 'Średnie spalanie', es: 'Consumo medio', fr: 'Consommation moyenne', it: 'Consumo medio' },
            hint: { uk: 'Середня витрата пального, зважена за пройденою відстанню, у л/100 км.', de: 'Nach Fahrstrecke gewichteter Durchschnittsverbrauch in l/100 km.', en: 'Distance-weighted average fuel consumption in L/100 km.', pl: 'Średnie spalanie ważone dystansem w l/100 km.', es: 'Consumo medio ponderado por distancia en L/100 km.', fr: 'Consommation moyenne pondérée par la distance, en L/100 km.', it: 'Consumo medio ponderato sulla distanza in L/100 km.' }
        },
        {
            key: 'fuelUsed',
            label: { uk: 'Використано пального', de: 'Kraftstoffverbrauch', en: 'Fuel used', pl: 'Zużyte paliwo', es: 'Combustible consumido', fr: 'Carburant consommé', it: 'Carburante consumato' },
            hint: { uk: 'Фактичні дані ECU або розрахунок: пробіг × середня витрата ÷ 100.', de: 'ECU-Istwert oder Berechnung: Strecke × Durchschnittsverbrauch ÷ 100.', en: 'ECU actual value or calculation: distance × average consumption ÷ 100.', pl: 'Wartość rzeczywista ze sterownika lub obliczenie: dystans × średnie spalanie ÷ 100.', es: 'Valor real de la ECU o cálculo: distancia × consumo medio ÷ 100.', fr: 'Valeur réelle du calculateur ou calcul : distance × consommation moyenne ÷ 100.', it: 'Valore reale della centralina o calcolo: distanza × consumo medio ÷ 100.' }
        },
        {
            key: 'fuelCost',
            label: { uk: 'Витрати на пальне', de: 'Kraftstoffkosten', en: 'Fuel cost', pl: 'Koszt paliwa', es: 'Coste de combustible', fr: 'Coût du carburant', it: 'Costo del carburante' },
            hint: { uk: 'Сума операцій категорії «Паливо» за поточний місяць.', de: 'Summe der Buchungen in der Kategorie „Kraftstoff“ im aktuellen Monat.', en: 'Sum of Fuel category transactions for the current month.', pl: 'Suma transakcji kategorii Paliwo w bieżącym miesiącu.', es: 'Suma de las transacciones de la categoría Combustible del mes actual.', fr: 'Somme des transactions de la catégorie Carburant du mois en cours.', it: 'Somma delle transazioni della categoria Carburante del mese corrente.' }
        },
        {
            key: 'totalCost',
            label: { uk: 'Усі витрати на авто', de: 'Gesamte Autokosten', en: 'Total car cost', pl: 'Całkowity koszt auta', es: 'Coste total del coche', fr: 'Coût total de la voiture', it: 'Costo totale dell’auto' },
            hint: { uk: 'Пальне, ремонт, ТО, страхування, податок, паркування, мийка, штрафи та інші витрати.', de: 'Kraftstoff, Reparatur, Wartung, Versicherung, Steuer, Parken, Wäsche, Strafen und weitere Kosten.', en: 'Fuel, repairs, service, insurance, tax, parking, washing, fines and other costs.', pl: 'Paliwo, naprawy, serwis, ubezpieczenie, podatek, parking, myjnia, mandaty i inne koszty.', es: 'Combustible, reparaciones, mantenimiento, seguro, impuesto, aparcamiento, lavado, multas y otros costes.', fr: 'Carburant, réparations, entretien, assurance, taxe, stationnement, lavage, amendes et autres frais.', it: 'Carburante, riparazioni, manutenzione, assicurazione, bollo, parcheggio, lavaggio, multe e altri costi.' }
        },
        {
            key: 'costPerKm',
            label: { uk: 'Вартість кілометра', de: 'Kosten pro Kilometer', en: 'Cost per kilometre', pl: 'Koszt kilometra', es: 'Coste por kilómetro', fr: 'Coût au kilomètre', it: 'Costo per chilometro' },
            hint: { uk: 'Усі автомобільні витрати за період ÷ пробіг за той самий період.', de: 'Gesamte Fahrzeugkosten im Zeitraum ÷ Strecke im selben Zeitraum.', en: 'Total vehicle cost for the period ÷ distance in the same period.', pl: 'Całkowity koszt pojazdu w okresie ÷ dystans w tym samym okresie.', es: 'Coste total del vehículo en el periodo ÷ distancia en el mismo periodo.', fr: 'Coût total du véhicule sur la période ÷ distance sur la même période.', it: 'Costo totale del veicolo nel periodo ÷ distanza nello stesso periodo.' }
        },
        {
            key: 'range',
            label: { uk: 'Запас ходу', de: 'Reichweite', en: 'Remaining range', pl: 'Pozostały zasięg', es: 'Autonomía restante', fr: 'Autonomie restante', it: 'Autonomia residua' },
            hint: { uk: 'Останній доступний запас ходу; додатково використовуватиметься рівень пального.', de: 'Letzte verfügbare Reichweite; zusätzlich wird der Kraftstoffstand verwendet.', en: 'Latest available remaining range; fuel level will also be used.', pl: 'Ostatni dostępny zasięg; uwzględniany jest też poziom paliwa.', es: 'Última autonomía disponible; también se usará el nivel de combustible.', fr: 'Dernière autonomie disponible ; le niveau de carburant sera aussi utilisé.', it: 'Ultima autonomia disponibile; verrà usato anche il livello del carburante.' }
        },
        {
            key: 'serviceDue',
            label: { uk: 'До наступного ТО', de: 'Bis zum nächsten Service', en: 'Until next service', pl: 'Do następnego serwisu', es: 'Hasta el próximo mantenimiento', fr: 'Jusqu’au prochain entretien', it: 'Al prossimo tagliando' },
            hint: { uk: 'Залишок у кілометрах або днях — показується найближче обмеження.', de: 'Verbleibende Kilometer oder Tage – angezeigt wird die nähere Grenze.', en: 'Remaining kilometres or days — the nearest limit is shown.', pl: 'Pozostałe kilometry lub dni — pokazywany jest bliższy limit.', es: 'Kilómetros o días restantes: se muestra el límite más cercano.', fr: 'Kilomètres ou jours restants — la limite la plus proche est affichée.', it: 'Chilometri o giorni rimanenti: viene mostrato il limite più vicino.' }
        },
        {
            key: 'technicalState',
            label: { uk: 'Технічний стан', de: 'Technischer Zustand', en: 'Technical condition', pl: 'Stan techniczny', es: 'Estado técnico', fr: 'État technique', it: 'Stato tecnico' },
            hint: { uk: 'Активні коди несправностей, Check Engine і напруга 12-вольтової мережі.', de: 'Aktive Fehlercodes, Motorkontrollleuchte und Spannung des 12-Volt-Netzes.', en: 'Active diagnostic trouble codes, check-engine status and 12-volt system voltage.', pl: 'Aktywne kody błędów, stan kontrolki silnika i napięcie instalacji 12 V.', es: 'Códigos de avería activos, estado del testigo de motor y tensión del sistema de 12 V.', fr: 'Codes défaut actifs, état du voyant moteur et tension du circuit 12 V.', it: 'Codici di errore attivi, stato della spia motore e tensione dell’impianto a 12 V.' }
        }
    ];
    // Car expenses live under the "Автомобіль" subcategory of the Transport category;
    // the specific type (Паливо, Ремонт/ТО, …) is taken from the Note column.
    const CAR_OTHER_RE = /автомобіл|автомобил|\bавто\b/i;
    function carBucketOf(r) {
        if (!r)
            return null;
        // Must belong to the Transport / Car category …
        if (!CAR_CAT_RE.test(String(r.category || '')))
            return null;
        // … and to the dedicated "Автомобіль" subcategory.
        if (!CAR_OTHER_RE.test(String(r.subcategory || '')))
            return null;
        // The subcategory tile is chosen by the Note column matching its name.
        const note = String(r.note || '');
        for (const b of CAR_BUCKETS) {
            if (b.key !== 'other' && b.re.test(note))
                return b.key;
        }
        // Note doesn't match any known type → "Other".
        return 'other';
    }
    function isCarRow(r) { return carBucketOf(r) !== null; }
    function bucketCarRow(r) { return carBucketOf(r) || 'other'; }
    function fmtCarPeriod(key, grp, locale) {
        if (grp === 'year')
            return key;
        const [y, m] = String(key).split('-');
        try {
            const d = new Date(Number(y), Number(m) - 1, 1);
            const mo = new Intl.DateTimeFormat(locale, { month: 'short' }).format(d).replace(/\.$/, '');
            return `${mo} '${String(y).slice(2)}`;
        }
        catch (e) {
            return key;
        }
    }
    function CarBucketIcon({ k }) {
        const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
        switch (k) {
            case 'fuel': return React.createElement("svg", { ...common },
                React.createElement("line", { x1: "3", y1: "22", x2: "15", y2: "22" }),
                React.createElement("path", { d: "M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18" }),
                React.createElement("line", { x1: "4", y1: "10", x2: "14", y2: "10" }),
                React.createElement("path", { d: "M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5" }));
            case 'repair': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" }));
            case 'parking': return React.createElement("svg", { ...common },
                React.createElement("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }),
                React.createElement("path", { d: "M9 17V7h4a3 3 0 0 1 0 6H9" }));
            case 'wash': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" }));
            case 'tires': return React.createElement("svg", { ...common },
                React.createElement("circle", { cx: "12", cy: "12", r: "9" }),
                React.createElement("circle", { cx: "12", cy: "12", r: "3.2" }));
            case 'fines': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" }),
                React.createElement("line", { x1: "12", y1: "9", x2: "12", y2: "13" }),
                React.createElement("line", { x1: "12", y1: "17", x2: "12.01", y2: "17" }));
            case 'insurance': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }));
            case 'tax': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
                React.createElement("polyline", { points: "14 2 14 8 20 8" }),
                React.createElement("line", { x1: "9", y1: "13", x2: "15", y2: "13" }),
                React.createElement("line", { x1: "9", y1: "17", x2: "13", y2: "17" }));
            case 'accessories': return React.createElement("svg", { ...common },
                React.createElement("path", { d: "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" }),
                React.createElement("path", { d: "m3.3 7 8.7 5 8.7-5" }),
                React.createElement("line", { x1: "12", y1: "22", x2: "12", y2: "12" }));
            default: return React.createElement("svg", { ...common, fill: "currentColor", stroke: "none" },
                React.createElement("circle", { cx: "5", cy: "12", r: "1.6" }),
                React.createElement("circle", { cx: "12", cy: "12", r: "1.6" }),
                React.createElement("circle", { cx: "19", cy: "12", r: "1.6" }));
        }
    }
    function CarTip({ active, payload, money, single }) {
        if (!active || !payload || !payload.length)
            return null;
        const p = payload[0];
        const name = single ? (p.payload && p.payload.x) : ((p.payload && p.payload.label) || p.name);
        const val = single ? (p.payload && p.payload.y) : p.value;
        const color = single ? '#00E5D4' : ((p.payload && p.payload.color) || p.color);
        return (React.createElement("div", { className: "car-tip" },
            React.createElement("span", { className: "car-tip-dot", style: { background: color } }),
            React.createElement("span", { className: "car-tip-name" }, name),
            React.createElement("span", { className: "car-tip-val" }, money(val))));
    }
    function CarDashboard({ isVisible, onClose, lang, locale, rows, amountInBase, symbol, fuelPrices, onSetFuelPrices, fuelLand, mainLand, onSetFuelLand, tkPrices, tkError, tkOn, onRefreshTk }) {
        const [grp, setGrp] = useState('month');
        const FUEL_MAX_AGE_MS = 6 * 60 * 60 * 1000;
        const [fuelNow, setFuelNow] = useState(() => Date.now());
        useEffect(() => { if (!isVisible) return; setFuelNow(Date.now()); const id = setInterval(() => setFuelNow(Date.now()), 60 * 1000); return () => clearInterval(id); }, [isVisible]);
        const [fuelEdit, setFuelEdit] = useState(null);
        const L = (m) => (m && (m[lang] || m.en)) || '';
        const nf0 = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
        const money = React.useCallback((v) => `${nf0.format(Math.round(Number(v) || 0))}\u2009${symbol}`, [nf0, symbol]);
        useEffect(() => {
            if (!isVisible)
                return;
            const onKey = (e) => { if (e.key === 'Escape' && onClose)
                onClose(); };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, [isVisible, onClose]);
        const carRows = useMemo(() => {
            if (!Array.isArray(rows))
                return [];
            const out = [];
            for (const r of rows) {
                if (!isExpense(r) || !isCarRow(r))
                    continue;
                const amt = Math.abs(Number(amountInBase(r)) || 0);
                if (!(amt > 0))
                    continue;
                out.push({ ...r, _amt: amt, _bk: bucketCarRow(r) });
            }
            return out;
        }, [rows, amountInBase]);
        const total = useMemo(() => carRows.reduce((s, r) => s + r._amt, 0), [carRows]);
        const byBucket = useMemo(() => {
            const map = new Map(CAR_BUCKETS.map(b => [b.key, 0]));
            for (const r of carRows)
                map.set(r._bk, (map.get(r._bk) || 0) + r._amt);
            return CAR_BUCKETS.map(b => ({ key: b.key, color: b.color, label: L(CAR_BUCKET_LABELS[b.key]), value: map.get(b.key) || 0 }));
        }, [carRows, lang]);
        const donutData = useMemo(() => byBucket.filter(b => b.value > 0), [byBucket]);
        const legendData = useMemo(() => [...donutData].sort((a, b) => b.value - a.value), [donutData]);
        const monthsCnt = useMemo(() => { const s = new Set(); for (const r of carRows)
            if (r.mk)
                s.add(r.mk); return s.size; }, [carRows]);
        const avgPerMonth = monthsCnt > 0 ? total / monthsCnt : 0;
        const topBucket = useMemo(() => [...byBucket].sort((a, b) => b.value - a.value)[0] || null, [byBucket]);
        const dynamics = useMemo(() => {
            const map = new Map();
            for (const r of carRows) {
                const key = grp === 'year' ? (r.yk || '') : (r.mk || '');
                if (!key)
                    continue;
                map.set(key, (map.get(key) || 0) + r._amt);
            }
            return Array.from(map, ([k, v]) => ({ k, x: fmtCarPeriod(k, grp, locale), y: v })).sort((a, b) => a.k.localeCompare(b.k));
        }, [carRows, grp, locale]);
        const carSvg = (React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
            React.createElement("path", { d: "M5 13l1.8-4.6A2 2 0 0 1 8.7 7h6.6a2 2 0 0 1 1.9 1.4L19 13" }),
            React.createElement("path", { d: "M3 17v-1.5a2 2 0 0 1 .6-1.4L5 13h14l1.4 1.1a2 2 0 0 1 .6 1.4V17a1 1 0 0 1-1 1h-1" }),
            React.createElement("path", { d: "M6 18H4" }),
            React.createElement("circle", { cx: "7.5", cy: "17.5", r: "1.8" }),
            React.createElement("circle", { cx: "16.5", cy: "17.5", r: "1.8" }),
            React.createElement("path", { d: "M9.3 17.5h5.4" })));
        const fuelTs = Number(fuelPrices?.updated) || null;
        const fuelFresh = !!(fuelTs && !fuelPrices?.isEstimate && typeof fuelPrices?.diesel === 'number' && typeof fuelPrices?.e5 === 'number' && typeof fuelPrices?.e10 === 'number' && (fuelNow - fuelTs) <= FUEL_MAX_AGE_MS && (fuelTs - fuelNow) < 5 * 60 * 1000);
        const fuelLabels = ({
            uk: { land: 'Земля для цін на пальне (★ основна з Налаштувань)', none: 'немає актуальних даних', updated: 'оновлено', manual: 'вручну', edit: 'Ввести ціни вручну', save: 'Зберегти', cancel: 'Скасувати', bad: 'Введіть три ціни від 0,5 до 3 €', hint: 'Ціни вважаються актуальними 6 годин' },
            de: { land: 'Bundesland für Kraftstoffpreise (★ Hauptland aus den Einstellungen)', none: 'keine aktuellen Daten', updated: 'aktualisiert', manual: 'manuell', edit: 'Preise manuell eingeben', save: 'Speichern', cancel: 'Abbrechen', bad: 'Drei Preise zwischen 0,5 und 3 € eingeben', hint: 'Preise gelten 6 Stunden als aktuell' },
            en: { land: 'State for fuel prices (★ main state from Settings)', none: 'no current data', updated: 'updated', manual: 'manual', edit: 'Enter prices manually', save: 'Save', cancel: 'Cancel', bad: 'Enter three prices between 0.5 and 3 €', hint: 'Prices count as current for 6 hours' },
            pl: { land: 'Land dla cen paliw (★ główny land z Ustawień)', none: 'brak aktualnych danych', updated: 'zaktualizowano', manual: 'ręcznie', edit: 'Wpisz ceny ręcznie', save: 'Zapisz', cancel: 'Anuluj', bad: 'Wpisz trzy ceny od 0,5 do 3 €', hint: 'Ceny są aktualne przez 6 godzin' },
            es: { land: 'Estado federado para los precios del combustible (★ estado principal de Ajustes)', none: 'sin datos actuales', updated: 'actualizado', manual: 'manual', edit: 'Introducir precios manualmente', save: 'Guardar', cancel: 'Cancelar', bad: 'Introduce tres precios entre 0,5 y 3 €', hint: 'Los precios se consideran actuales durante 6 horas' },
            fr: { land: 'Land pour les prix des carburants (★ Land principal des Paramètres)', none: 'pas de données récentes', updated: 'mis à jour', manual: 'manuel', edit: 'Saisir les prix manuellement', save: 'Enregistrer', cancel: 'Annuler', bad: 'Saisissez trois prix entre 0,5 et 3 €', hint: 'Les prix sont considérés comme actuels pendant 6 heures' },
            it: { land: 'Land per i prezzi del carburante (★ Land principale dalle Impostazioni)', none: 'nessun dato aggiornato', updated: 'aggiornato', manual: 'manuale', edit: 'Inserisci i prezzi manualmente', save: 'Salva', cancel: 'Annulla', bad: 'Inserisci tre prezzi tra 0,5 e 3 €', hint: 'I prezzi valgono come aggiornati per 6 ore' }
        })[lang] || { none: 'no current data', updated: 'updated', manual: 'manual', edit: 'Enter prices manually', save: 'Save', cancel: 'Cancel', bad: 'Enter three prices between 0.5 and 3 €', hint: 'Prices count as current for 6 hours' };
        const fuelMeta = (() => {
            if (!fuelFresh) return { text: fuelLabels.none };
            const src = String(fuelPrices?.source || '');
            const srcText = src === 'manual' ? fuelLabels.manual : src;
            return { text: `${srcText} · ${fuelLabels.updated}: ${new Date(fuelTs).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` };
        })();
        const fuelParse = (v) => { const n = parseFloat(String(v || '').trim().replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
        const fuelFmtIn = (v) => (typeof v === 'number' && Number.isFinite(v)) ? v.toFixed(3).replace('.', ',') : '';
        const openFuelEdit = () => setFuelEdit({ diesel: fuelFresh ? fuelFmtIn(fuelPrices.diesel) : '', e5: fuelFresh ? fuelFmtIn(fuelPrices.e5) : '', e10: fuelFresh ? fuelFmtIn(fuelPrices.e10) : '', err: false });
        const saveFuelEdit = () => {
            const d = fuelParse(fuelEdit?.diesel), e5 = fuelParse(fuelEdit?.e5), e10 = fuelParse(fuelEdit?.e10);
            const ok = [d, e5, e10].every(v => Number.isFinite(v) && v > 0.5 && v < 3.0);
            if (!ok) { setFuelEdit({ ...fuelEdit, err: true }); return; }
            if (onSetFuelPrices) onSetFuelPrices(d, e5, e10);
            setFuelNow(Date.now());
            setFuelEdit(null);
        };
        const fuelInputStyle = { width: 72, padding: '4px 6px', borderRadius: 6, border: '1px solid var(--border, rgba(148,163,184,.35))', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 12 };
        const fuelBtnStyle = { padding: '3px 8px', borderRadius: 6, border: '1px solid var(--border, rgba(148,163,184,.35))', background: 'transparent', color: 'inherit', cursor: 'pointer', font: 'inherit', fontSize: 11 };
        const renderFuelCards = () => (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "car-top" }, [
                { k: 'diesel', label: 'Diesel' },
                { k: 'e5', label: 'Super E5' },
                { k: 'e10', label: 'Super E10' },
            ].map(f => {
                const val = fuelFresh ? fuelPrices[f.k] : null;
                return (React.createElement("div", { className: "card glass car-card car-kpi car-fuel-card", key: f.label, onClick: () => window.open(pfLandFuelUrl(fuelLand || 'HE'), '_blank', 'noopener,noreferrer'), title: `Benzinpreis-Blitz · ${pfLandName(fuelLand || 'HE', lang)}` },
                    React.createElement("div", { className: "car-kpi-l car-fuel-l" },
                        React.createElement("span", { className: "car-fuel-ic" },
                            React.createElement(CarBucketIcon, { k: "fuel" })),
                        f.label),
                    React.createElement("div", { className: "car-kpi-v" }, val != null
                        ? `${val.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €`
                        : "—"),
                    React.createElement("div", { className: "car-fuel-sub" }, val != null ? L(CAR_T.perLiter) : fuelLabels.none)));
            })),
            React.createElement("div", { className: "car-fuel-meta", style: { color: 'var(--muted)', fontSize: 11, marginTop: -6, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } },
                // Земля, для якої показано ціни (основна з Налаштувань → «Регіон» або вибрана тут на час перегляду)
                onSetFuelLand && React.createElement(DashboardSelect, { className: "car-fuel-land", value: fuelLand || 'HE', onChange: e => onSetFuelLand(e.target.value), "aria-label": fuelLabels.land, title: fuelLabels.land },
                    PF_LANDS.map(l => React.createElement("option", { key: l[0], value: l[0] }, pfLandName(l[0], lang) + (l[0] === mainLand ? ' ★' : '')))),
                React.createElement("span", { role: "status" }, fuelMeta.text),
                !fuelEdit && React.createElement("button", { type: "button", className: "car-fuel-edit-btn", style: fuelBtnStyle, title: `${fuelLabels.edit}. ${fuelLabels.hint}`, "aria-label": fuelLabels.edit, onClick: (e) => { e.stopPropagation(); openFuelEdit(); } }, "✎"),
                fuelEdit && React.createElement("form", { className: "car-fuel-edit", style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }, onSubmit: (e) => { e.preventDefault(); saveFuelEdit(); } },
                    [['diesel', 'Diesel'], ['e5', 'E5'], ['e10', 'E10']].map(([k, lbl]) => React.createElement("label", { key: k, style: { display: 'flex', alignItems: 'center', gap: 4 } }, lbl,
                        React.createElement("input", { type: "text", inputMode: "decimal", value: fuelEdit[k], placeholder: "1,699", "aria-label": `${lbl} €/l`, style: fuelInputStyle, onChange: (e) => setFuelEdit({ ...fuelEdit, [k]: e.target.value, err: false }) }))),
                    React.createElement("button", { type: "submit", style: fuelBtnStyle }, fuelLabels.save),
                    React.createElement("button", { type: "button", style: fuelBtnStyle, onClick: () => setFuelEdit(null) }, fuelLabels.cancel),
                    fuelEdit.err && React.createElement("span", { role: "alert", style: { color: '#f87171' } }, fuelLabels.bad)))));
        // Ряд «Поруч» (Tankerkönig, 2026-11-21): середня ціна відкритих заправок у радіусі й найдешевша заправка
        const tkL = ({
            uk: { land: 'Середні по землі', title: 'Поруч', km: 'км', min: 'мін.', st: 'заправок', open: 'відкрито', upd: 'оновлено', none: 'немає актуальних даних', refresh: 'Оновити ціни поруч', map: 'Найдешевша заправка на карті', err: 'Tankerkönig недоступний' },
            de: { land: 'Landesdurchschnitt', title: 'In der Nähe', km: 'km', min: 'min.', st: 'Tankstellen', open: 'geöffnet', upd: 'aktualisiert', none: 'keine aktuellen Daten', refresh: 'Preise in der Nähe aktualisieren', map: 'Günstigste Tankstelle auf der Karte', err: 'Tankerkönig nicht erreichbar' },
            en: { land: 'State average', title: 'Nearby', km: 'km', min: 'min.', st: 'stations', open: 'open', upd: 'updated', none: 'no current data', refresh: 'Refresh nearby prices', map: 'Cheapest station on the map', err: 'Tankerkönig unavailable' },
            pl: { land: 'Średnia w landzie', title: 'W pobliżu', km: 'km', min: 'min', st: 'stacji', open: 'otwartych', upd: 'zaktualizowano', none: 'brak aktualnych danych', refresh: 'Odśwież ceny w pobliżu', map: 'Najtańsza stacja na mapie', err: 'Tankerkönig niedostępny' },
            es: { land: 'Media del estado', title: 'Cerca', km: 'km', min: 'mín.', st: 'estaciones', open: 'abiertas', upd: 'actualizado', none: 'sin datos actuales', refresh: 'Actualizar precios cercanos', map: 'Gasolinera más barata en el mapa', err: 'Tankerkönig no disponible' },
            fr: { land: 'Moyenne du Land', title: 'À proximité', km: 'km', min: 'min.', st: 'stations', open: 'ouvertes', upd: 'mis à jour', none: 'pas de données récentes', refresh: 'Actualiser les prix à proximité', map: 'Station la moins chère sur la carte', err: 'Tankerkönig indisponible' },
            it: { land: 'Media del Land', title: 'Nelle vicinanze', km: 'km', min: 'min.', st: 'distributori', open: 'aperti', upd: 'aggiornato', none: 'nessun dato aggiornato', refresh: 'Aggiorna i prezzi nelle vicinanze', map: 'Distributore più economico sulla mappa', err: 'Tankerkönig non disponibile' }
        })[lang] || null;
        const renderTkRow = () => {
            if (!tkOn || !tkL)
                return null;
            const T = tkL;
            const ts = Number(tkPrices && tkPrices.updated) || null;
            const fresh = !!(ts && (fuelNow - ts) <= FUEL_MAX_AGE_MS && (ts - fuelNow) < 5 * 60 * 1000);
            const p3 = (v) => v.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
            const kmF = (v) => v == null ? '' : `${v.toLocaleString(locale, { maximumFractionDigits: 1 })} ${T.km}`;
            const where = tkPrices ? `${tkPrices.place ? tkPrices.place + ', ' : ''}${tkPrices.rad} ${T.km}` : '';
            return React.createElement(React.Fragment, null,
                React.createElement("div", { className: "car-tk-head car-tk-head2" }, T.title, where && React.createElement("span", { className: "car-tk-where" }, where)),
                React.createElement("div", { className: "car-top car-tk-top" }, [
                    { k: 'diesel', label: 'Diesel' },
                    { k: 'e5', label: 'Super E5' },
                    { k: 'e10', label: 'Super E10' },
                ].map(f => {
                    const val = fresh && typeof tkPrices[f.k] === 'number' ? tkPrices[f.k] : null;
                    const b = fresh && tkPrices.best ? tkPrices.best[f.k] : null;
                    const canMap = !!(b && Number.isFinite(b.lat) && Number.isFinite(b.lng));
                    return React.createElement("div", { className: "card glass car-card car-kpi car-fuel-card car-tk-card", key: f.k, onClick: () => { if (canMap) window.open(`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`, '_blank', 'noopener,noreferrer'); }, title: canMap ? `${T.map}: ${b.name}${b.street ? ', ' + b.street : ''}${b.place ? ', ' + b.place : ''}` : 'Tankerkönig' },
                        React.createElement("div", { className: "car-kpi-l car-fuel-l" },
                            React.createElement("span", { className: "car-fuel-ic" }, React.createElement(CarBucketIcon, { k: "fuel" })),
                            f.label),
                        React.createElement("div", { className: "car-kpi-v" }, val != null ? `${p3(val)} €` : '—'),
                        b ? React.createElement("div", { className: "car-fuel-sub" },
                            React.createElement("span", { className: "car-tk-min" }, `${T.min} ${p3(b.p)} €`),
                            React.createElement("span", { className: "car-tk-st" }, `${b.name}${b.dist != null ? ', ' + kmF(b.dist) : ''}`))
                            : React.createElement("div", { className: "car-fuel-sub" }, T.none));
                })),
                React.createElement("div", { className: "car-fuel-meta car-tk-meta", style: { color: 'var(--muted)', fontSize: 11, marginTop: -6, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } },
                    React.createElement("a", { href: "https://www.tankerkoenig.de", target: "_blank", rel: "noopener noreferrer", style: { color: 'inherit' } }, 'Tankerkönig (CC BY 4.0, MTS-K)'),
                    React.createElement("span", { role: "status" }, fresh
                        ? `${tkPrices.stations} ${T.st}, ${T.open} ${tkPrices.open} · ${T.upd}: ${new Date(ts).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
                        : T.none),
                    onRefreshTk && React.createElement("button", { type: "button", className: "car-fuel-edit-btn", style: fuelBtnStyle, title: T.refresh, "aria-label": T.refresh, onClick: (e) => { e.stopPropagation(); onRefreshTk(); setFuelNow(Date.now()); } }, '⟳'),
                    tkError && React.createElement("span", { role: "alert", style: { color: '#f87171' } }, `${T.err}: ${tkError}`)));
        };
        const renderFutureKpis = () => (React.createElement("section", { className: "car-future-kpis", "aria-label": L(CAR_T.vehicleKpis) },
            React.createElement("div", { className: "car-future-kpis-head" },
                React.createElement("div", { className: "car-future-kpis-title" }, L(CAR_T.vehicleKpis)),
                React.createElement("div", { className: "car-future-kpis-note" }, L(CAR_T.vehicleDataPending))),
            React.createElement("div", { className: "car-future-kpis-grid" }, CAR_KPI_DEFS.map(kpi => {
                const label = L(kpi.label);
                const hint = L(kpi.hint);
                const aria = `${label}. ${L(CAR_T.noVehicleData)}. ${hint}`;
                return (React.createElement("div", { className: "car-future-kpi", key: kpi.key, "data-kpi-key": kpi.key, title: hint, tabIndex: 0, "aria-label": aria },
                    React.createElement("div", { className: "car-future-kpi-label" }, label),
                    React.createElement("div", { className: "car-future-kpi-value" }, "\u2014"),
                    React.createElement("div", { className: "car-future-kpi-sub" }, L(CAR_T.noVehicleData))));
            }))));
        return (React.createElement("div", { className: `car-overlay${isVisible ? ' is-visible' : ''}`, "aria-hidden": !isVisible, onClick: (e) => { if (e.target === e.currentTarget && onClose)
                onClose(); } },
            React.createElement("div", { className: "car-dashboard", role: "dialog", "aria-label": L(CAR_T.title) },
                React.createElement("div", { className: "car-head" },
                    React.createElement("div", { className: "car-head-title" },
                        React.createElement("span", { className: "car-head-icon" }, carSvg),
                        React.createElement("span", { className: "car-head-name" }, L(CAR_T.title))),
                    React.createElement("div", { className: "car-head-actions" },
                        React.createElement("div", { className: "seg-toggle", "data-pos": grp === 'year' ? '1' : '0', role: "group", "aria-label": L(CAR_T.dynamics) },
                            React.createElement("span", { className: "seg-thumb" }),
                            React.createElement("button", { type: "button", className: `seg-btn${grp === 'month' ? ' is-active' : ''}`, onClick: () => setGrp('month') }, L(CAR_T.byMonth)),
                            React.createElement("button", { type: "button", className: `seg-btn${grp === 'year' ? ' is-active' : ''}`, onClick: () => setGrp('year') }, L(CAR_T.byYear))))),
                React.createElement("div", { className: `car-grid${tkOn && tkL ? ' has-tk' : ''}` },
                    tkOn && tkL && React.createElement("div", { className: "car-tk-head car-fuel-head" }, tkL.land, React.createElement("span", { className: "car-tk-where" }, pfLandName(fuelLand || 'HE', lang))),
                    renderFuelCards(),
                    renderTkRow(),
                    carRows.length === 0 ? (React.createElement(React.Fragment, null,
                        renderFutureKpis(),
                        React.createElement("div", { className: "car-empty car-empty-state" }, L(CAR_T.empty)))) : (React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "card glass car-card car-donut-card" },
                        React.createElement("div", { className: "car-card-title car-card-title-row" },
                            React.createElement("span", null, L(CAR_T.structure)),
                            React.createElement("span", { className: "car-struct-meta" },
                                React.createElement("span", { className: "csm-item" },
                                    React.createElement("span", { className: "csm-l" }, L(CAR_T.avgMonth)),
                                    React.createElement("span", { className: "csm-v" }, money(avgPerMonth))),
                                React.createElement("span", { className: "csm-item" },
                                    React.createElement("span", { className: "csm-l" }, L(CAR_T.txCount)),
                                    React.createElement("span", { className: "csm-v" }, nf0.format(carRows.length))))),
                        React.createElement("div", { className: "car-donut-wrap" },
                            React.createElement("div", { className: "car-donut-chart" },
                                React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                    React.createElement(PieChart, null,
                                        React.createElement(Pie, { data: donutData, dataKey: "value", nameKey: "label", innerRadius: "64%", outerRadius: "94%", paddingAngle: donutData.length > 1 ? 2 : 0, stroke: "none" }, donutData.map(d => React.createElement(Cell, { key: d.key, fill: d.color }))),
                                        React.createElement(Tooltip, { content: React.createElement(CarTip, { money: money }) }))),
                                React.createElement("div", { className: "car-donut-center" },
                                    React.createElement("div", { className: "car-donut-total" }, money(total)),
                                    React.createElement("div", { className: "car-donut-sub" }, L(CAR_T.total)))),
                            React.createElement("div", { className: "car-legend" }, legendData.map(d => (React.createElement("div", { className: "car-legend-row", key: d.key },
                                React.createElement("span", { className: "car-legend-ic", style: { color: d.color } },
                                    React.createElement(CarBucketIcon, { k: d.key })),
                                React.createElement("span", { className: "car-legend-name" }, d.label),
                                React.createElement("span", { className: "car-legend-amt" }, money(d.value)),
                                React.createElement("span", { className: "car-legend-pct" },
                                    total > 0 ? Math.round(d.value / total * 100) : 0,
                                    "%"))))))),
                    React.createElement("div", { className: "card glass car-card car-dyn-card" },
                        React.createElement("div", { className: "car-card-title" }, L(CAR_T.dynamics)),
                        React.createElement("div", { className: "car-dyn-chart" },
                            React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                React.createElement(BarChart, { data: dynamics, margin: { left: 6, right: 6, top: 10, bottom: 4 } },
                                    React.createElement("defs", null,
                                        React.createElement("linearGradient", { id: "carBarGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                            React.createElement("stop", { offset: "0%", stopColor: "#00E5D4" }),
                                            React.createElement("stop", { offset: "100%", stopColor: "#7C5CFC" }))),
                                    React.createElement(CartesianGrid, { vertical: false, stroke: "var(--grid)", strokeDasharray: "3 3" }),
                                    React.createElement(XAxis, { dataKey: "x", tick: { fill: 'var(--tick)', fontSize: 11 }, axisLine: false, tickLine: false, interval: "preserveStartEnd", minTickGap: 6 }),
                                    React.createElement(YAxis, { tick: { fill: 'var(--tick)', fontSize: 11 }, axisLine: false, tickLine: false, width: 44, tickFormatter: (v) => nf0.format(v) }),
                                    React.createElement(Tooltip, { content: React.createElement(CarTip, { money: money, single: true }), cursor: { fill: 'rgba(255,255,255,.05)' } }),
                                    React.createElement(Bar, { dataKey: "y", radius: [6, 6, 0, 0], fill: "url(#carBarGrad)", maxBarSize: 46 }))))),
                    renderFutureKpis()))))));
    }
