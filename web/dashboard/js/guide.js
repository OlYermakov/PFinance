/* PF dashboard: user guide overlay (opens on logo click, 2026-11-09).
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    const GUIDE_ICONS = {
        start: 'M12 3v12M7 10l5 5 5-5M5 21h14',
        header: 'M4 6h16M4 12h10M4 18h7',
        filters: 'M3 5h18l-7 8v6l-4 2v-8L3 5z',
        kpi: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
        assets: 'M3 7h18v12H3zM3 11h18M7 15h3',
        charts: 'M3 17l6-6 4 4 8-8M15 7h6v6',
        spend: 'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
        goals: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01',
        tx: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
        calendar: 'M3 4h18v18H3zM16 2v4M8 2v4M3 10h18',
        car: 'M5 17h14M6 17l1.5-6h9L18 17M7 17v2M17 17v2M8 14h.01M16 14h.01',
        salary: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h5',
        phone: 'M7 2h10v20H7zM11 18h2',
        settings: 'M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4',
        data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'
    };
    const GUIDE_TEXT = {
        uk: {
            title: 'Як користуватися дашбордом',
            sub: 'Детальна інструкція по всіх розділах',
            close: 'Закрити',
            toc: 'Зміст',
            quick: 'Швидкий старт',
            quickSteps: [
                'Натисни кнопку імпорту (аркуш зі стрілкою, перша в шапці) і вибери свій Excel-файл з операціями.',
                'Відкрий «Фільтри» і вибери період: цей місяць, останні 3 місяці, рік або всі дані.',
                'Дивись картки зверху, графіки нижче і таблицю транзакцій. Клік по стовпчику або рядку відразу фільтрує дані.'
            ],
            sections: [
                { k: 'start', t: 'Імпорт даних', items: [
                    ['Кнопка імпорту', 'Перша кнопка в рядку під логотипом. Приймає файли .xlsx і .xls. Перед заміною дашборд показує звіт: скільки рядків прийнято, скільки відхилено і де суми не збігаються. Дані замінюються тільки після твого підтвердження.'],
                    ['Які колонки потрібні', 'Дата (Period), рахунок (Accounts), категорія, підкатегорія, примітка, тип операції (Income/Expense), валюта, сума і сума в EUR. Назви колонок можуть бути англійською, українською, російською або німецькою.'],
                    ['Типи операцій', 'Дохід, витрата, переказ вхідний (Transfer-In) і вихідний (Transfer-Out). Рядки типу «Баланс» (Balance, Рост/Снижение остатка) у підсумках не враховуються.'],
                    ['Скасувати імпорт', 'Перед кожним імпортом робиться резервна копія попередніх даних. Якщо щось пішло не так, натисни «Скасувати імпорт» у рядку стану даних унизу сторінки.']
                ] },
                { k: 'header', t: 'Шапка і кнопки', items: [
                    ['Групи кнопок', 'Кнопки під логотипом розбиті на чотири групи з ширшим проміжком між ними: Дані (імпорт, оновлення курсів), Розділи (автомобіль, зарплатні відомості, календар), Регіон (мова, валюта), Вигляд (тема, повний екран, налаштування).'],
                    ['Логотип', 'Відкриває цю інструкцію. Праворуч від нього дата останньої операції у файлі («станом на»).'],
                    ['Імпорт', 'Аркуш зі стрілкою вгору (див. розділ «Імпорт даних»).'],
                    ['Оновити курси', 'Підтягує свіжий курс EUR/UAH з monobank. Підказка на кнопці показує, чи курс актуальний і коли його оновлено.'],
                    ['Автомобіль', 'Окреме вікно з витратами на авто (див. розділ «Автомобіль»).'],
                    ['Зарплатні відомості', 'Окреме вікно для PDF-відомостей про зарплату (див. розділ «Зарплатні відомості»).'],
                    ['Календар', 'Операції по днях місяця з державними святами вибраної землі (Налаштування → «Регіон»).'],
                    ['Мова', 'UA, DE, EN, PL, ES, FR або IT. Перемикає всі підписи, формат дат і чисел.'],
                    ['Валюта', 'EUR, USD або UAH. Усі суми перераховуються в обрану валюту.'],
                    ['Тема', 'Перемикає темну і світлу тему. Вибір запам\'ятовується.'],
                    ['Повноекранний режим', 'Розгортає дашборд на весь екран. Те саме робить клавіша F.'],
                    ['Налаштування (повзунки)', 'Відкриває панель налаштувань (див. розділ «Налаштування»).']
                ] },
                { k: 'settings', t: 'Налаштування', items: [
                    ['Як відкрити', 'Кнопка з повзунками праворуч у шапці, на телефоні вкладка «Ще» → «Налаштування». Ліворуч у панелі список розділів. Зміни застосовуються й зберігаються відразу, окремої кнопки «Зберегти» немає.'],
                    ['Картки й рахунки', 'Які рахунки показувати банківськими картками праворуч (до 6), у якому порядку, з якою назвою, підписом і дизайном (8 готових або свої кольори). Баланс картки рахується з рухів рахунку в Excel. Якщо валюта рахунку відрізняється від валюти дашборду, великою цифрою показується баланс у валюті рахунку, а під ним у валюті дашборду.'],
                    ['Картка поза «Активами»', 'Якщо рахунок картки не входить у жоден рядок «Активів», у її редакторі можна ввімкнути «Входить у суму Активів». Плюс на самій картці вмикає її в «Доступно».'],
                    ['Рядки Активів', 'Для кожного рядка: назва, іконка, тип, валюта, посилання і які рахунки з Excel у нього входять (наприклад, «Готівка» = Готівка + Гаманець). Рядки можна ховати, переставляти й додавати для будь-якого рахунку. Прихований рядок не входить ні в суму, ні в «Доступно». Стандартні рядки можна сховати, але не видалити. «Повернути стандартні Активи» скидає все. Перемикач «Ховати рядки з нульовою сумою» прибирає порожні рядки.'],
                    ['Типи рядків', 'Готівка, Банк, Метали, Інвестиції: сума з колонки EUR. Валюта: сума у валюті рядка, у загальну суму за курсом. Депозит: як Валюта, але від\'ємний залишок показується як 0. Крипта: кількість BTC × курс BTC/USDT (налаштування біткоїна відкриваються кнопкою на самому рядку в «Активах»).'],
                    ['Ручний актив', 'Квартира, авто, позика комусь, тобто те, чого немає в Excel. Кнопка «+ Ручний актив». Додай одну або кілька оцінок «дата + сума»: береться остання на сьогодні. Знецінення у % на рік зменшує суму само (зручно для авто). Якщо оцінці понад 6 місяців, під сумою з\'являється «оновіть».'],
                    ['Борг', 'Кредит чи розстрочка, кнопка «+ Борг». Показується червоним з мінусом і віднімається від суми Активів. Режим «За графіком платежів»: сума, ставка, щомісячний платіж і дата початку, залишок рахується сам, під сумою видно, скільки місяців лишилось. Режим «За рахунком з Excel»: залишок = сума боргу мінус усе, що надійшло на вибрані рахунки (твої платежі). Графік не знає про дострокові погашення, тоді краще режим з Excel або оновити суму й дату початку.'],
                    ['Метали за ринком', 'У рядку металів увімкни «Оцінювати за ринком» і задай вагу в грамах, ціну за грам і валюту ціни. Сума з Excel вважається ціною покупки, під сумою видно прибуток чи збиток. Дата ціни ставиться сама, коли змінюєш ціну. Через місяць рядок попросить ціну оновити.'],
                    ['Відсотки депозиту', 'У рядку депозиту увімкни «Нараховувати відсотки»: ставка, податок на відсотки, дати початку й кінця, капіталізація щомісяця або в кінці строку. Залишок з Excel вважається тілом депозиту, у суму йдуть ще відсотки, нараховані на сьогодні після податку. Під сумою видно, скільки днів лишилось, а за 7 днів до кінця рядок підсвічується. Поповнення посеред строку рахуються так, ніби лежали з дати початку.'],
                    ['Відсотки вже в Excel', 'Якщо виплачені відсотки ти вже записуєш в Excel, увімкни «Відсотки вже записую в Excel», щоб вони не порахувались двічі. Дні до кінця строку все одно показуються.'],
                    ['Регіон', 'Основна земля визначає державні свята в календарі й середні ціни на пальне у вікні «Автомобіль». За замовчуванням Гессен. До двох додаткових земель додають у календар свої свята, блідіше й з кодом землі. Там же можна задати ключ Tankerkönig і місце (за замовчуванням Вісбаден, радіус 5 км), тоді у вікні «Автомобіль» з\'являться ще й ціни заправок поруч. Ключ лишається лише в цьому браузері й не потрапляє в резервну копію.'],
                    ['Відображення сум', '0, 1 або 2 знаки після коми і скорочення великих сум (від 10 000: 12,3 тис., 1,25 млн). Осі графіків завжди без копійок.'],
                    ['Режим приватності', 'Розмиває всі суми, зручно, коли показуєш екран іншим. Вмикається тут, клавішею P або автоматично при відкритті дашборду («Вмикати при відкритті дашборду»). Поки він увімкнений, на екрані видно позначку.'],
                    ['Резервна копія', 'Експорт зберігає в один .json-файл усі налаштування: цілі, бюджети, фільтри, картки, рядки Активів, тему. Транзакції з Excel у файл не входять. Імпорт з файлу переносить налаштування на інший браузер чи пристрій.']
                ] },
                { k: 'filters', t: 'Фільтри і період', items: [
                    ['Кнопка «Фільтри»', 'Відкриває панель фільтрів. Закривається кліком поза нею, кнопкою «Закрити» або клавішею Esc.'],
                    ['Швидкі періоди', 'Цей місяць, Останні 3 міс., З початку року, Минулий рік, Усі дані. Один клік виставляє рік і місяці.'],
                    ['Рік і місяці', 'Можна вибрати кілька місяців. Усі картки й графіки рахуються лише за вибраний період.'],
                    ['Рахунок, категорія, підкатегорія', 'Звужують дані до конкретного рахунку чи статті. Список підкатегорій залежить від вибраної категорії.'],
                    ['Примітка містить', 'Пошук за текстом у примітці, наприклад назва магазину.'],
                    ['Скинути', 'Повертає всі фільтри до початкового стану.'],
                    ['Місяць / Рік', 'Перемикач групування графіків: по місяцях або по роках.']
                ] },
                { k: 'kpi', t: 'Головні картки', items: [
                    ['Доходи (всього)', 'Сума доходів за вибраний період. Бейдж у куті порівнює накопичене з початку року з усім минулим роком.'],
                    ['Витрати (всього)', 'Сума витрат за період і їхня частка від доходу.'],
                    ['Баланс', 'Доходи мінус витрати. Нижче показано норму заощаджень: яку частку доходу вдалося зберегти.'],
                    ['Заощадження', 'Скільки чистими відкладено на рахунок Euro (готівкові заощадження): перекази на нього мінус перекази з нього.'],
                    ['Середні за місяць', 'Середній дохід і середня витрата на місяць у вибраному періоді.'],
                    ['Резерв (подушка)', 'На скільки місяців вистачить доступних грошей при середніх витратах. Зазвичай ціль 3–6 місяців.']
                ] },
                { k: 'assets', t: 'Банки та активи', items: [
                    ['Картки банків', 'Праворуч від основних карток. Без налаштувань це monobank і DKB: залишок, середні надходження й витрати на місяць і на день, міні-графік. Для monobank залишок показано в гривні і в євро за поточним курсом. Які рахунки показувати і як, задається в Налаштуваннях.'],
                    ['Активи', 'Рядки з сумою в кожній групі: готівка, євро, долар, депозит, криптовалюта, метали, трейдинг і ті, що ти додаси сам. Угорі загальна сума, нижче «Доступно». Відсоток біля рядка означає його частку в майні. Склад і вигляд рядків змінюються в Налаштуваннях. Стрілка біля заголовка згортає картку, клік по заголовку показує графік.'],
                    ['Майно і борги', 'Якщо додано борги, під загальною сумою видно «Майно … · Борги …». Загальна сума тоді означає чисту вартість: майно мінус борги.'],
                    ['Другий рядок під сумою', 'Під деякими рядками є підказка: прибуток чи збиток (крипта, метали за ринком), нараховані відсотки й дні до кінця депозиту, дата оцінки ручного активу, місяці до кінця боргу. Помаранчевий колір означає, що щось варто оновити.'],
                    ['Перемикач «Доступно»', 'Плюс або мінус біля кожного рядка. Увімкнений рядок входить у «Доступно» і в розрахунок резерву. Наприклад, депозит можна вимкнути, якщо ці гроші недоступні. Нові рядки, ручні активи й борги за замовчуванням вимкнені.'],
                    ['Сума неповна', 'Якщо для якоїсь валюти немає курсу, під сумою з\'являється попередження з переліком рядків. Допомагає «Оновити курси».'],
                    ['Зняття готівки', 'Скільки знято з карток monobank і DKB у готівку за період.']
                ] },
                { k: 'charts', t: 'Графіки і тренди', items: [
                    ['Тренди — доходи/витрати', 'Стовпчики по місяцях або роках і ковзне середнє (MA). Вікно MA задає, за скільки місяців згладжувати.'],
                    ['Зарплати та соц. виплати', 'Окремі лінії для зарплати А, зарплати Л і соціальних виплат.'],
                    ['Накопичений грошовий потік', 'Як зростає (або падає) сума всіх доходів мінус витрат з часом.'],
                    ['Водоспад', 'Кнопка на графіку перемикає на «водоспад»: як кожна стаття додає або забирає гроші.'],
                    ['Прогноз', 'Продовжує лінійний тренд останніх місяців. Горизонт задає, на скільки місяців уперед, а вікно тренду, скільки останніх місяців брати за основу. Це орієнтир, а не гарантія.'],
                    ['Доходи і витрати за категоріями', 'Загальна сума і середня за місяць по кожній категорії. Клік по категорії витрат відкриває її підкатегорії, «← Назад» повертає.'],
                    ['Підказки', 'Наведи курсор на будь-яку точку чи стовпчик, щоб побачити точні суми.']
                ] },
                { k: 'spend', t: 'Аналіз витрат', items: [
                    ['Найбільші витрати', 'Топ окремих операцій за період. Клік по рядку показує цю операцію в таблиці транзакцій.'],
                    ['Аномалії за категорією', 'Операції, які щонайменше втричі більші за середню в своїй категорії. Потрібно хоча б 3 операції в категорії.'],
                    ['Рекурентні витрати', 'Платежі з однаковою категорією, підкатегорією і сумою щонайменше у двох місяцях: підписки, оренда, страховки. Показано їхню частку в усіх витратах.']
                ] },
                { k: 'goals', t: 'Бюджети і цілі', items: [
                    ['Місячні бюджети', 'Поруч із графіком витрат за категоріями. Введи ліміт на місяць для кожної категорії, і дашборд покаже, яку частку бюджету вже витрачено.'],
                    ['Факт / Ціль', 'Порівнює фактичні доходи й витрати з цілями. Ціль доходу вводиш сам, ціль витрат автоматично дорівнює сумі місячних бюджетів.'],
                    ['Фінансова ціль', 'Цілей може бути кілька: вони перемикаються вкладками вгорі картки, «+» додає нову. Для кожної задай назву, суму і, за бажанням, дату. Дашборд покаже прогрес, скільки залишилось, скільки треба відкладати щомісяця, твій середній темп за 12 місяців і коли за цього темпу ціль буде досягнута.'],
                    ['База для прогресу', '«Усі активи» або «Доступно». В «Усіх активах» ручні активи (квартира, авто) і борги за замовчуванням не враховуються, щоб ціль рахувалась по реальних грошах. Перемикач «Враховувати ручні активи й борги» в редакторі цілі це змінює.']
                ] },
                { k: 'tx', t: 'Транзакції', items: [
                    ['Таблиця', 'Усі операції за поточними фільтрами: дата, рахунок, категорія, тип, сума. Спочатку показано частину, кнопка «Показати всі» розгортає список.'],
                    ['Фільтр одним кліком', 'Клік по значенню в таблиці (рахунок, категорія тощо) фільтрує весь дашборд за ним. Ще один клік знімає фільтр.']
                ] },
                { k: 'calendar', t: 'Календар', items: [
                    ['Огляд по днях', 'У кожному дні видно доходи й витрати. Клік по дню показує його операції праворуч.'],
                    ['Навігація', 'Стрілки гортають місяці, клік по назві місяця перемикає на огляд року, кнопка з крапкою повертає на сьогодні.'],
                    ['Свята', 'Державні свята основної землі позначені червоним із крапкою. Свята, що діють лише в частині громад цієї землі, і свята додаткових земель показані блідіше, з порожньою крапкою; наведи курсор, щоб побачити назву й землю. Землі задаються в Налаштуваннях → «Регіон». Ліворуч номер тижня.']
                ] },
                { k: 'car', t: 'Автомобіль', items: [
                    ['Витрати на авто', 'Збираються автоматично з категорій витрат: пальне, ремонт і ТО, шини, страхування, податок, парковка, мийка, штрафи, аксесуари.'],
                    ['Структура і динаміка', 'Кругова діаграма часток і графік витрат по місяцях або роках. Видно середні витрати на місяць і найбільшу статтю.'],
                    ['Ціни на пальне', 'Середні ціни основної землі (Налаштування → «Регіон») підтягуються автоматично й вважаються актуальними 6 годин. Список над цінами дозволяє глянути іншу землю (★ позначає основну), кеш для кожної землі окремий. Клік по картці відкриває сторінку цін цієї землі. Якщо сайт недоступний, ціни можна ввести вручну. Якщо в Налаштуваннях задано ключ Tankerkönig, нижче йде ряд «Поруч»: середня ціна відкритих заправок у радіусі від твого місця і найдешевша заправка (клік відкриває її на карті). Ці ціни оновлюються при відкритті дашборду й не частіше ніж раз на 15 хвилин, кнопка ⟳ оновлює одразу.'],
                    ['Показники авто', 'Пробіг, витрата пального, запас ходу і ТО з\'являться після імпорту даних автомобіля.']
                ] },
                { k: 'salary', t: 'Зарплатні відомості', items: [
                    ['Імпорт PDF', 'Завантаж PDF зарплатної відомості (формати DATEV і Agenda LOHN). Можна вибрати кілька файлів одразу, а якщо в одному PDF кілька місяців (по сторінці на місяць), імпортуються всі. Скановані файли розпізнаються автоматично. Повторний імпорт того самого місяця з тими самими сумами замінює стару відомість, а не додає копію.'],
                    ['Що видно', 'Брутто, податки, соціальне страхування, нетто і сума виплати. Розбивка за видами виплат, динаміка по місяцях і накопичувально з початку року.'],
                    ['Період', 'Перемикач «Місяць / Період» угорі вікна. У режимі «Період» обери «з … по …» або швидку кнопку («Цей рік», «Минулий рік», «Останні 12 міс.», «Усі»): огляд, «За виплатами» і «Відрахування» покажуть суми за ці місяці, а під вибором видно кількість відомостей і середнє за місяць. «Динаміка» підсвічує період. «Довідка про заробіток» завжди показує накопичені суми з останньої відомості.'],
                    ['Особа А / Л', 'Кожна відомість належить особі А або Л. Перемикач А/Л біля кнопки імпорту визначає, на кого записуються нові файли. Фільтр «А / Л / Разом» угорі вікна показує відомості однієї особи або обох разом (у «Динаміці» тоді суми по сім’ї за місяць). Особу можна змінити у вкладці «Відомості», натиснувши на літеру. Відомості А і Л за один місяць ніколи не замінюють одна одну.'],
                    ['Керування', 'Кожну відомість можна відкрити окремо або видалити (з підтвердженням). Відомості зберігаються лише в цьому браузері.']
                ] },
                { k: 'phone', t: 'На телефоні', items: [
                    ['Нижня панель', 'Огляд, Витрати, Тренди, Активи, Ще. Кожна вкладка показує свою частину дашборду.'],
                    ['Вкладка «Ще»', 'Кнопки шапки тими самими групами, а також Календар, Автомобіль, Зарплатні відомості, Транзакції, Інструкція і Налаштування.'],
                    ['Місяць і стрілки', 'Перемикач Місяць/Рік і стрілки ‹ › над картками швидко змінюють період.'],
                    ['Фільтри', 'Відкриваються знизу як окрема панель. Закрий її кнопкою «Закрити» або тапом поза панеллю.']
                ] },
                { k: 'data', t: 'Дані і приватність', items: [
                    ['Де зберігаються дані', 'Тільки в цьому браузері на цьому пристрої. Нічого не відправляється на сервери, крім запитів курсів валют, курсу біткоїна і цін на пальне.'],
                    ['Інший браузер чи пристрій', 'Там дані треба імпортувати заново з того самого Excel-файлу, а налаштування перенести резервною копією (Налаштування → «Резервна копія налаштувань»).'],
                    ['Налаштування', 'Тема, мова, валюта, бюджети, цілі й усе з панелі налаштувань запам\'ятовуються автоматично.'],
                    ['Режим приватності', 'Клавіша P розмиває всі суми на екрані й повертає їх назад (див. розділ «Налаштування»).']
                ] }
            ]
        },
        en: {
            title: 'How to use the dashboard',
            sub: 'A detailed guide to every section',
            close: 'Close',
            toc: 'Contents',
            quick: 'Quick start',
            quickSteps: [
                'Press the import button (a sheet with an arrow, the first one in the header) and pick your Excel file with transactions.',
                'Open “Filters” and choose a period: this month, last 3 months, a year or all data.',
                'Read the cards at the top, the charts below and the transaction table. Clicking a bar or a row filters the data right away.'
            ],
            sections: [
                { k: 'start', t: 'Importing data', items: [
                    ['Import button', 'The first button in the row under the logo. Accepts .xlsx and .xls. Before replacing data the dashboard shows a report: rows accepted, rows rejected and amount mismatches. Data is replaced only after you confirm.'],
                    ['Required columns', 'Date (Period), account (Accounts), category, subcategory, note, transaction type (Income/Expense), currency, amount and amount in EUR. Column names may be in English, Ukrainian, Russian or German.'],
                    ['Transaction types', 'Income, expense, incoming transfer (Transfer-In) and outgoing transfer (Transfer-Out). “Balance” rows are ignored in all totals.'],
                    ['Undo import', 'A backup of the previous data is made before each import. If something went wrong, press “Undo import” in the data status line at the bottom of the page.']
                ] },
                { k: 'header', t: 'Header and buttons', items: [
                    ['Button groups', 'The buttons under the logo form four groups with a wider gap between them: Data (import, refresh rates), Sections (car, payslips, calendar), Region (language, currency), View (theme, full screen, settings).'],
                    ['Logo', 'Opens this guide. Next to it is the date of the latest transaction in the file (“as of”).'],
                    ['Import', 'A sheet with an up arrow (see “Importing data”).'],
                    ['Refresh rates', 'Fetches the latest EUR/UAH rate from monobank. The button tooltip shows whether the rate is fresh and when it was updated.'],
                    ['Car', 'A separate window with car expenses (see “Car”).'],
                    ['Payslips', 'A separate window for PDF payslips (see “Payslips”).'],
                    ['Calendar', 'Transactions by day with the public holidays of the chosen state (Settings → “Region”).'],
                    ['Language', 'UA, DE, EN, PL, ES, FR or IT. Switches all labels and the date and number format.'],
                    ['Currency', 'EUR, USD or UAH. All amounts are converted to the chosen currency.'],
                    ['Theme', 'Switches between dark and light. Your choice is remembered.'],
                    ['Full screen', 'Expands the dashboard to the whole screen. The F key does the same.'],
                    ['Settings (sliders)', 'Opens the settings panel (see “Settings”).']
                ] },
                { k: 'settings', t: 'Settings', items: [
                    ['How to open', 'The sliders button on the right of the header; on a phone, the “More” tab → “Settings”. The list of sections is on the left of the panel. Changes apply and are saved immediately; there is no separate “Save” button.'],
                    ['Cards and accounts', 'Which accounts appear as bank cards on the right (up to 6), in which order, with which name, subtitle and design (8 presets or your own colours). The card balance comes from the account movements in Excel. If the account currency differs from the dashboard currency, the big number is the balance in the account currency with the dashboard currency below it.'],
                    ['Card outside Assets', 'If a card’s account is not part of any Assets row, its editor offers “Counts in the Assets total”. The plus on the card itself adds it to “Available”.'],
                    ['Assets rows', 'For each row: name, icon, type, currency, link and which Excel accounts it includes (for example “Cash” = Cash + Wallet). Rows can be hidden, reordered and added for any account. A hidden row counts neither in the total nor in “Available”. Default rows can be hidden but not deleted. “Restore default Assets” resets everything. “Hide rows with a zero amount” removes empty rows.'],
                    ['Row types', 'Cash, Bank, Metals, Investments: amount from the EUR column. Currency: amount in the row currency, converted for the total. Deposit: like Currency, a negative balance shows as 0. Crypto: BTC quantity × BTC/USDT (bitcoin settings are behind the button on the row in Assets).'],
                    ['Manual asset', 'A flat, a car, money lent to someone: anything that is not in Excel. Use “+ Manual asset”. Add one or more “date + amount” valuations; the latest one up to today is used. Depreciation in % per year lowers the amount over time (handy for a car). If the valuation is older than 6 months, “please update” appears under the amount.'],
                    ['Debt', 'A loan or instalment plan, “+ Debt”. Shown in red with a minus and subtracted from the Assets total. “By payment plan”: amount, rate, monthly payment and start date; the balance is computed and the months left are shown under it. “By Excel account”: balance = loan amount minus everything paid into the selected accounts (your payments). The plan does not know about early repayments; use the Excel mode or update the amount and start date.'],
                    ['Metals at market price', 'In the metals row switch on “Value at market price” and enter the weight in grams, the price per gram and its currency. The Excel amount is treated as the purchase price; profit or loss is shown under the amount. The price date is set automatically when you change the price; after a month the row asks you to update it.'],
                    ['Deposit interest', 'In the deposit row switch on “Accrue interest”: rate, tax on interest, start and end dates, monthly compounding or at maturity. The Excel balance is the principal; the total also gets interest accrued to date after tax. The days left are shown under the amount, and the row is highlighted 7 days before the end. Top-ups during the term earn interest as if they were there from the start date.'],
                    ['Interest already in Excel', 'If you already record interest payouts in Excel, switch on “I already record interest in Excel” so it is not counted twice. The days left are still shown.'],
                    ['Region', 'The main state sets the public holidays in the calendar and the average fuel prices in the Car window. Hesse by default. Up to two extra states add their holidays to the calendar, fainter and with the state code. There you can also enter a Tankerkönig key and a place (Wiesbaden with a 5 km radius by default); the Car window then also shows prices of stations nearby. The key stays in this browser only and is not included in the settings backup.'],
                    ['Amount display', '0, 1 or 2 decimal places and short large amounts (from 10,000: 12.3K, 1.25M). Chart axes always use whole numbers.'],
                    ['Privacy mode', 'Blurs all amounts, handy when you show the screen to others. Switch it on here, with the P key or automatically when the dashboard opens (“Turn on when the dashboard opens”). While it is on, a marker is visible on screen.'],
                    ['Backup', 'Export saves all settings in one .json file: goals, budgets, filters, cards, Assets rows, theme. Excel transactions are not included. Import from the file moves the settings to another browser or device.']
                ] },
                { k: 'filters', t: 'Filters and period', items: [
                    ['“Filters” button', 'Opens the filter panel. Close it by clicking outside, with “Close” or with Esc.'],
                    ['Quick periods', 'This month, Last 3 months, Year to date, Last year, All data. One click sets the year and months.'],
                    ['Year and months', 'You can pick several months. All cards and charts use only the selected period.'],
                    ['Account, category, subcategory', 'Narrow the data to one account or item. The subcategory list depends on the chosen category.'],
                    ['Note contains', 'Searches the note text, for example a shop name.'],
                    ['Reset', 'Returns all filters to their defaults.'],
                    ['Month / Year', 'Switches chart grouping between months and years.']
                ] },
                { k: 'kpi', t: 'Main cards', items: [
                    ['Income (total)', 'Total income for the period. The corner badge compares year-to-date income with the whole previous year.'],
                    ['Expenses (total)', 'Total expenses for the period and their share of income.'],
                    ['Balance', 'Income minus expenses. Below it is the savings rate: the share of income you kept.'],
                    ['Savings', 'Net amount put aside on the Euro account (cash savings): transfers into it minus transfers out of it.'],
                    ['Monthly averages', 'Average income and average expense per month in the selected period.'],
                    ['Emergency fund', 'How many months your available money lasts at average spending. A common target is 3–6 months.']
                ] },
                { k: 'assets', t: 'Banks and assets', items: [
                    ['Bank cards', 'To the right of the main cards. Without settings these are monobank and DKB: balance, average monthly and daily in- and outflow, and a mini chart. For monobank the balance is shown in hryvnia and in euro at the current rate. Which accounts to show and how is set in Settings.'],
                    ['Assets', 'Rows with the amount in each group: cash, euro, dollar, deposit, crypto, metals, trading and any you add. The total is at the top with “Available” below it. The percentage next to a row is its share of your property. Rows are changed in Settings. The arrow next to the title collapses the card; clicking the title shows the chart.'],
                    ['Property and debts', 'If debts are added, “Property … · Debts …” appears under the total. The total then means net worth: property minus debts.'],
                    ['Second line under an amount', 'Some rows show a hint: profit or loss (crypto, metals at market), accrued interest and days left on a deposit, the valuation date of a manual asset, months left on a debt. Orange means something should be updated.'],
                    ['“Available” switch', 'The plus or minus next to each row. A row that is on counts toward “Available” and the emergency fund. For example, switch off the deposit if that money is locked. New rows, manual assets and debts are off by default.'],
                    ['Total incomplete', 'If a currency has no exchange rate, a warning with the affected rows appears under the total. “Refresh rates” helps.'],
                    ['Cash withdrawal', 'How much was withdrawn as cash from monobank and DKB cards in the period.']
                ] },
                { k: 'charts', t: 'Charts and trends', items: [
                    ['Trends — income/expenses', 'Bars by month or year plus a moving average (MA). The MA window sets how many months are smoothed.'],
                    ['Salaries and benefits', 'Separate lines for salary A, salary L and social benefits.'],
                    ['Cumulative cash flow', 'How the running total of income minus expenses changes over time.'],
                    ['Waterfall', 'A button on the chart switches to a waterfall: how each item adds or removes money.'],
                    ['Projection', 'Continues the linear trend of recent months. Horizon sets how far ahead, the trend window how many recent months are used. It is a guide, not a promise.'],
                    ['Income and expenses by category', 'Total and monthly average per category. Click an expense category to see its subcategories; “← Back” returns.'],
                    ['Tooltips', 'Hover over any point or bar to see exact amounts.']
                ] },
                { k: 'spend', t: 'Spending analysis', items: [
                    ['Largest expenses', 'The top single transactions in the period. Clicking a row shows it in the transaction table.'],
                    ['Category outliers', 'Transactions at least three times the average of their category. The category needs at least 3 transactions.'],
                    ['Recurring expenses', 'Payments with the same category, subcategory and amount in at least two months: subscriptions, rent, insurance. Their share of all expenses is shown.']
                ] },
                { k: 'goals', t: 'Budgets and goals', items: [
                    ['Monthly budgets', 'Next to the expenses-by-category chart. Enter a monthly limit per category and the dashboard shows how much of the budget is used.'],
                    ['Actual / Target', 'Compares actual income and expenses with targets. You enter the income target; the expense target equals the sum of monthly budgets.'],
                    ['Financial goal', 'You can have several goals: switch between them with the tabs at the top of the card, “+” adds one. For each, enter a name, an amount and optionally a date. The dashboard shows progress, what is left, how much to put aside each month, your average pace over 12 months and when you will reach the goal at that pace.'],
                    ['Progress based on', '“All assets” or “Available”. “All assets” leaves out manual assets (flat, car) and debts by default, so the goal tracks real money. The “Include manual assets and debts” switch in the goal editor changes that.']
                ] },
                { k: 'tx', t: 'Transactions', items: [
                    ['Table', 'All transactions for the current filters: date, account, category, type, amount. Only part is shown at first; “Show all” expands the list.'],
                    ['One-click filter', 'Clicking a value in the table (account, category and so on) filters the whole dashboard by it. Click again to clear.']
                ] },
                { k: 'calendar', t: 'Calendar', items: [
                    ['Daily view', 'Each day shows its income and expenses. Click a day to list its transactions on the right.'],
                    ['Navigation', 'Arrows move between months, clicking the month name switches to the year view, the dot button returns to today.'],
                    ['Holidays', 'Public holidays of the main state are red with a dot. Holidays that apply only in some municipalities of that state, and holidays of the extra states, are fainter with a hollow dot; hover to see the name and the state. States are set in Settings → “Region”. Week numbers are on the left.']
                ] },
                { k: 'car', t: 'Car', items: [
                    ['Car expenses', 'Collected automatically from expense categories: fuel, repair and service, tyres, insurance, tax, parking, washing, fines, accessories.'],
                    ['Structure and dynamics', 'A donut of shares and a chart by month or year, with the monthly average and the largest item.'],
                    ['Fuel prices', 'Average prices for the main state (Settings → “Region”) are fetched automatically and treated as fresh for 6 hours. The list above the prices lets you look at another state (★ marks the main one); each state has its own cache. Clicking a card opens that state’s price page. If the site is unavailable, enter prices manually. With a Tankerkönig key in Settings, a «Nearby» row follows: the average price of open stations within the radius around your place and the cheapest station (a click opens it on the map). These prices refresh when the dashboard opens and at most every 15 minutes; the ⟳ button refreshes right away.'],
                    ['Vehicle data', 'Mileage, fuel consumption, range and service appear after vehicle data is imported.']
                ] },
                { k: 'salary', t: 'Payslips', items: [
                    ['PDF import', 'Upload a payslip PDF (DATEV and Agenda LOHN formats). You can pick several files at once, and a PDF with several months (one page per month) imports all of them. Scanned files are recognised automatically. Re-importing the same month with the same amounts replaces the old payslip instead of adding a copy.'],
                    ['What you see', 'Gross, taxes, social insurance, net and payout. Breakdown by pay type, monthly dynamics and year-to-date totals.'],
                    ['Period', 'The “Month / Period” switch at the top. In Period mode pick “from … to …” or a quick button (“This year”, “Last year”, “Last 12 mo.”, “All”): Overview, Pay components and Deductions then show totals for those months, with the number of payslips and the monthly average below the picker. Trends highlights the period. The earnings certificate always shows the year-to-date totals of the latest payslip.'],
                    
                    ['Person A / L', 'Each payslip belongs to person A or L. The A/L switch next to the import button decides whom new files are assigned to. The “A / L / Both” filter at the top shows one person’s payslips or both together (Trends then sums the household per month). Change the person in the “Payslips” tab by clicking the letter. Payslips of A and L for the same month never replace each other.'],
                    ['Managing', 'Open each payslip on its own or delete it (with a confirmation). Payslips are stored only in this browser.']
                ] },
                { k: 'phone', t: 'On a phone', items: [
                    ['Bottom bar', 'Overview, Spending, Trends, Assets, More. Each tab shows its part of the dashboard.'],
                    ['“More” tab', 'The header buttons in the same groups, plus Calendar, Car, Payslips, Transactions, the guide and Settings.'],
                    ['Month and arrows', 'The Month/Year switch and the ‹ › arrows above the cards change the period quickly.'],
                    ['Filters', 'Open from the bottom as a panel. Close with “Close” or by tapping outside.']
                ] },
                { k: 'data', t: 'Data and privacy', items: [
                    ['Where data lives', 'Only in this browser on this device. Nothing is sent to servers except requests for exchange rates, the bitcoin price and fuel prices.'],
                    ['Another browser or device', 'Import the same Excel file there again, and move the settings with a backup (Settings → “Settings backup”).'],
                    ['Settings', 'Theme, language, currency, budgets, goals and everything in the settings panel are remembered automatically.'],
                    ['Privacy mode', 'The P key blurs all amounts on screen and shows them again (see “Settings”).']
                ] }
            ]
        },
        de: {
            title: 'So nutzt du das Dashboard',
            sub: 'Ausführliche Anleitung zu allen Bereichen',
            close: 'Schließen',
            toc: 'Inhalt',
            quick: 'Schnellstart',
            quickSteps: [
                'Drücke die Import-Taste (Blatt mit Pfeil, die erste in der Kopfzeile) und wähle deine Excel-Datei mit Buchungen.',
                'Öffne „Filter“ und wähle einen Zeitraum: dieser Monat, letzte 3 Monate, ein Jahr oder alle Daten.',
                'Lies die Karten oben, die Diagramme darunter und die Transaktionstabelle. Ein Klick auf Balken oder Zeile filtert sofort.'
            ],
            sections: [
                { k: 'start', t: 'Daten importieren', items: [
                    ['Import-Taste', 'Die erste Taste in der Zeile unter dem Logo. Nimmt .xlsx und .xls an. Vor dem Ersetzen zeigt das Dashboard einen Bericht: angenommene und abgelehnte Zeilen sowie Betragsabweichungen. Ersetzt wird erst nach deiner Bestätigung.'],
                    ['Nötige Spalten', 'Datum (Period), Konto (Accounts), Kategorie, Unterkategorie, Notiz, Buchungsart (Income/Expense), Währung, Betrag und Betrag in EUR. Spaltennamen dürfen Englisch, Ukrainisch, Russisch oder Deutsch sein.'],
                    ['Buchungsarten', 'Einnahme, Ausgabe, eingehender (Transfer-In) und ausgehender Transfer (Transfer-Out). Zeilen vom Typ „Saldo“ (Balance) zählen in keiner Summe.'],
                    ['Import rückgängig', 'Vor jedem Import wird eine Sicherung der bisherigen Daten angelegt. Bei Problemen „Import rückgängig“ in der Datenstatuszeile unten drücken.']
                ] },
                { k: 'header', t: 'Kopfzeile und Tasten', items: [
                    ['Tastengruppen', 'Die Tasten unter dem Logo bilden vier Gruppen mit größerem Abstand dazwischen: Daten (Import, Kurse aktualisieren), Bereiche (Auto, Gehaltsabrechnungen, Kalender), Region (Sprache, Währung), Ansicht (Design, Vollbild, Einstellungen).'],
                    ['Logo', 'Öffnet diese Anleitung. Daneben steht das Datum der letzten Buchung in der Datei („Stand vom“).'],
                    ['Import', 'Blatt mit Pfeil nach oben (siehe „Daten importieren“).'],
                    ['Kurse aktualisieren', 'Holt den aktuellen EUR/UAH-Kurs von monobank. Der Tooltip zeigt, ob der Kurs aktuell ist und wann er aktualisiert wurde.'],
                    ['Auto', 'Eigenes Fenster mit Autokosten (siehe „Auto“).'],
                    ['Gehaltsabrechnungen', 'Eigenes Fenster für PDF-Gehaltsabrechnungen (siehe „Gehaltsabrechnungen“).'],
                    ['Kalender', 'Buchungen nach Tagen mit den gesetzlichen Feiertagen des gewählten Bundeslands (Einstellungen → «Region»).'],
                    ['Sprache', 'UA, DE, EN, PL, ES, FR oder IT. Schaltet alle Beschriftungen sowie Datums- und Zahlenformat um.'],
                    ['Währung', 'EUR, USD oder UAH. Alle Beträge werden in die gewählte Währung umgerechnet.'],
                    ['Design', 'Wechselt zwischen dunkel und hell. Die Wahl wird gespeichert.'],
                    ['Vollbild', 'Zeigt das Dashboard bildschirmfüllend. Die Taste F macht dasselbe.'],
                    ['Einstellungen (Schieberegler)', 'Öffnet das Einstellungsfenster (siehe „Einstellungen“).']
                ] },
                { k: 'settings', t: 'Einstellungen', items: [
                    ['Öffnen', 'Die Taste mit den Schiebereglern rechts in der Kopfzeile, auf dem Handy der Tab „Mehr“ → „Einstellungen“. Links im Fenster steht die Liste der Bereiche. Änderungen gelten und werden sofort gespeichert, eine eigene „Speichern“-Taste gibt es nicht.'],
                    ['Karten & Konten', 'Welche Konten rechts als Bankkarten erscheinen (bis zu 6), in welcher Reihenfolge, mit welchem Namen, Untertitel und Design (8 Vorlagen oder eigene Farben). Der Kartensaldo ergibt sich aus den Kontobewegungen in Excel. Weicht die Kontowährung von der Dashboard-Währung ab, zeigt die große Zahl den Saldo in Kontowährung, darunter in Dashboard-Währung.'],
                    ['Karte außerhalb von «Vermögen»', 'Gehört das Konto einer Karte zu keiner Zeile von «Vermögen», bietet ihr Editor „Zählt zur Summe «Vermögen»“. Das Plus auf der Karte selbst nimmt sie in „Verfügbar“ auf.'],
                    ['Zeilen von «Vermögen»', 'Für jede Zeile: Name, Symbol, Typ, Währung, Link und welche Excel-Konten dazugehören (z. B. „Bargeld“ = Bargeld + Geldbörse). Zeilen lassen sich ausblenden, umsortieren und für jedes Konto hinzufügen. Eine ausgeblendete Zeile zählt weder zur Summe noch zu „Verfügbar“. Standardzeilen sind ausblendbar, aber nicht löschbar. „Standard-Vermögen wiederherstellen“ setzt alles zurück. „Zeilen mit Betrag 0 ausblenden“ entfernt leere Zeilen.'],
                    ['Zeilentypen', 'Bargeld, Bank, Metalle, Investments: Betrag aus der EUR-Spalte. Währung: Betrag in der Zeilenwährung, in die Summe zum Kurs. Festgeld: wie Währung, ein negativer Saldo wird als 0 gezeigt. Krypto: BTC-Menge × BTC/USDT (Bitcoin-Einstellungen über die Taste in der Zeile bei «Vermögen»).'],
                    ['Manueller Wert', 'Wohnung, Auto, verliehenes Geld: alles, was nicht in Excel steht. Taste „+ Manueller Wert“. Trage eine oder mehrere Bewertungen „Datum + Betrag“ ein, verwendet wird die letzte bis heute. Wertverlust in % pro Jahr senkt den Betrag automatisch (praktisch fürs Auto). Ist die Bewertung älter als 6 Monate, erscheint „bitte aktualisieren“ unter dem Betrag.'],
                    ['Schuld', 'Kredit oder Ratenkauf, Taste „+ Schuld“. Wird rot mit Minus gezeigt und von der Vermögenssumme abgezogen. „Nach Tilgungsplan“: Betrag, Zins, Monatsrate und Beginn, die Restschuld wird berechnet, darunter stehen die restlichen Monate. „Nach Excel-Konto“: Restschuld = Kreditbetrag minus alles, was auf die gewählten Konten eingegangen ist (deine Zahlungen). Der Plan kennt keine Sondertilgungen; dann besser den Excel-Modus nutzen oder Betrag und Beginn anpassen.'],
                    ['Metalle zum Marktwert', 'In der Metallzeile „Zum Marktwert bewerten“ einschalten und Gewicht in Gramm, Preis pro Gramm und Preiswährung eintragen. Der Excel-Betrag gilt als Kaufpreis, Gewinn oder Verlust steht unter dem Betrag. Das Preisdatum wird beim Ändern des Preises automatisch gesetzt; nach einem Monat bittet die Zeile um eine Aktualisierung.'],
                    ['Festgeldzinsen', 'In der Festgeldzeile „Zinsen berechnen“ einschalten: Zins, Steuer auf Zinsen, Beginn und Ende, Zinseszins monatlich oder am Laufzeitende. Der Excel-Saldo gilt als Anlagebetrag, in die Summe gehen zusätzlich die bis heute aufgelaufenen Zinsen nach Steuer. Unter dem Betrag stehen die restlichen Tage, 7 Tage vor dem Ende wird die Zeile hervorgehoben. Einzahlungen während der Laufzeit werden so verzinst, als lägen sie ab Beginn.'],
                    ['Zinsen schon in Excel', 'Trägst du ausgezahlte Zinsen bereits in Excel ein, schalte „Zinsen trage ich schon in Excel ein“ ein, damit sie nicht doppelt zählen. Die restlichen Tage werden weiterhin angezeigt.'],
                    ['Region', 'Das Hauptland bestimmt die Feiertage im Kalender und die durchschnittlichen Kraftstoffpreise im Fenster «Auto». Standard ist Hessen. Bis zu zwei weitere Länder fügen dem Kalender ihre Feiertage hinzu, blasser und mit Länderkürzel. Dort lassen sich auch ein Tankerkönig-Schlüssel und ein Ort eintragen (Standard: Wiesbaden, 5 km Radius); das Fenster «Auto» zeigt dann zusätzlich die Preise der Tankstellen in der Nähe. Der Schlüssel bleibt nur in diesem Browser und ist nicht in der Sicherung enthalten.'],
                    ['Betragsanzeige', '0, 1 oder 2 Nachkommastellen und Kurzform großer Beträge (ab 10 000: 12,3 Tsd., 1,25 Mio.). Diagrammachsen zeigen immer ganze Zahlen.'],
                    ['Privatsphäre-Modus', 'Verwischt alle Beträge, praktisch, wenn du den Bildschirm zeigst. Einschalten hier, mit der Taste P oder automatisch beim Öffnen („Beim Öffnen einschalten“). Solange er an ist, ist ein Hinweis auf dem Bildschirm zu sehen.'],
                    ['Sicherung', 'Der Export speichert alle Einstellungen in einer .json-Datei: Ziele, Budgets, Filter, Karten, Zeilen von «Vermögen», Design. Excel-Buchungen sind nicht enthalten. Der Import aus der Datei überträgt die Einstellungen auf einen anderen Browser oder ein anderes Gerät.']
                ] },
                { k: 'filters', t: 'Filter und Zeitraum', items: [
                    ['Taste „Filter“', 'Öffnet das Filterfeld. Schließen per Klick daneben, mit „Schließen“ oder Esc.'],
                    ['Schnellzeiträume', 'Dieser Monat, Letzte 3 Mon., Seit Jahresbeginn, Letztes Jahr, Alle Daten. Ein Klick setzt Jahr und Monate.'],
                    ['Jahr und Monate', 'Mehrere Monate sind wählbar. Alle Karten und Diagramme rechnen nur mit diesem Zeitraum.'],
                    ['Konto, Kategorie, Unterkategorie', 'Grenzen die Daten auf ein Konto oder einen Posten ein. Die Unterkategorien hängen von der Kategorie ab.'],
                    ['Notiz enthält', 'Sucht im Notiztext, zum Beispiel nach einem Geschäft.'],
                    ['Zurücksetzen', 'Setzt alle Filter zurück.'],
                    ['Monat / Jahr', 'Gruppiert die Diagramme nach Monaten oder Jahren.']
                ] },
                { k: 'kpi', t: 'Hauptkarten', items: [
                    ['Einnahmen (gesamt)', 'Summe der Einnahmen im Zeitraum. Das Abzeichen vergleicht die Einnahmen seit Jahresbeginn mit dem ganzen Vorjahr.'],
                    ['Ausgaben (gesamt)', 'Summe der Ausgaben und ihr Anteil am Einkommen.'],
                    ['Saldo', 'Einnahmen minus Ausgaben. Darunter die Sparquote: welcher Anteil des Einkommens übrig blieb.'],
                    ['Ersparnisse', 'Netto auf das Konto Euro (Bargeldersparnisse) zurückgelegt: Überträge hinein minus Überträge heraus.'],
                    ['Monatsdurchschnitt', 'Durchschnittliche Einnahmen und Ausgaben pro Monat im Zeitraum.'],
                    ['Notgroschen', 'Wie viele Monate das verfügbare Geld bei durchschnittlichen Ausgaben reicht. Üblich sind 3–6 Monate.']
                ] },
                { k: 'assets', t: 'Banken und Vermögen', items: [
                    ['Bankkarten', 'Rechts neben den Hauptkarten. Ohne Einstellungen sind es monobank und DKB: Saldo, durchschnittliche monatliche und tägliche Ein- und Ausgänge sowie ein Mini-Diagramm. Bei monobank steht der Saldo in Hrywnja und in Euro zum aktuellen Kurs. Welche Konten wie erscheinen, wird in den Einstellungen festgelegt.'],
                    ['Vermögen', 'Zeilen mit dem Betrag jeder Gruppe: Bargeld, Euro, Dollar, Festgeld, Krypto, Metalle, Trading und eigene Zeilen. Oben steht die Summe, darunter „Verfügbar“. Der Prozentwert neben einer Zeile ist ihr Anteil am Vermögen. Die Zeilen werden in den Einstellungen geändert. Der Pfeil neben dem Titel klappt die Karte ein, ein Klick auf den Titel zeigt das Diagramm.'],
                    ['Vermögen und Schulden', 'Sind Schulden angelegt, steht unter der Summe „Vermögen … · Schulden …“. Die Summe ist dann das Nettovermögen: Vermögen minus Schulden.'],
                    ['Zweite Zeile unter dem Betrag', 'Manche Zeilen zeigen einen Hinweis: Gewinn oder Verlust (Krypto, Metalle zum Marktwert), aufgelaufene Zinsen und Resttage beim Festgeld, Bewertungsdatum eines manuellen Werts, restliche Monate einer Schuld. Orange heißt: bitte aktualisieren.'],
                    ['Schalter „Verfügbar“', 'Plus oder Minus neben jeder Zeile. Eine eingeschaltete Zeile zählt zu „Verfügbar“ und zur Notfallreserve. Festgeld kann man z. B. ausschalten, wenn das Geld gebunden ist. Neue Zeilen, manuelle Werte und Schulden sind standardmäßig aus.'],
                    ['Summe unvollständig', 'Fehlt für eine Währung der Kurs, erscheint unter der Summe ein Hinweis mit den betroffenen Zeilen. „Kurse aktualisieren“ hilft.'],
                    ['Barabhebung', 'Wie viel im Zeitraum von monobank- und DKB-Karten in bar abgehoben wurde.']
                ] },
                { k: 'charts', t: 'Diagramme und Trends', items: [
                    ['Trends — Einnahmen/Ausgaben', 'Balken nach Monat oder Jahr und gleitender Mittelwert (MA). Das MA-Fenster legt fest, über wie viele Monate geglättet wird.'],
                    ['Gehälter und Sozialleistungen', 'Eigene Linien für Gehalt A, Gehalt L und Sozialleistungen.'],
                    ['Kumulierter Cashflow', 'Wie sich die laufende Summe aus Einnahmen minus Ausgaben entwickelt.'],
                    ['Wasserfall', 'Eine Taste am Diagramm schaltet auf Wasserfall: wie jeder Posten Geld hinzufügt oder abzieht.'],
                    ['Prognose', 'Setzt den linearen Trend der letzten Monate fort. Horizont = wie weit voraus, Trend-Fenster = wie viele Monate als Basis. Nur zur Orientierung.'],
                    ['Einnahmen und Ausgaben nach Kategorie', 'Summe und Monatsdurchschnitt je Kategorie. Klick auf eine Ausgabenkategorie zeigt die Unterkategorien, „← Zurück“ kehrt zurück.'],
                    ['Tooltips', 'Mit der Maus über Punkt oder Balken fahren, um genaue Beträge zu sehen.']
                ] },
                { k: 'spend', t: 'Ausgabenanalyse', items: [
                    ['Größte Ausgaben', 'Die größten Einzelbuchungen im Zeitraum. Klick auf eine Zeile zeigt sie in der Transaktionstabelle.'],
                    ['Auffällige Posten', 'Buchungen, die mindestens dreimal so hoch sind wie der Durchschnitt ihrer Kategorie. Nötig sind mindestens 3 Buchungen in der Kategorie.'],
                    ['Wiederkehrende Ausgaben', 'Zahlungen mit gleicher Kategorie, Unterkategorie und gleichem Betrag in mindestens zwei Monaten: Abos, Miete, Versicherung. Ihr Anteil an allen Ausgaben wird gezeigt.']
                ] },
                { k: 'goals', t: 'Budgets und Ziele', items: [
                    ['Monatsbudgets', 'Neben dem Diagramm Ausgaben nach Kategorie. Monatslimit je Kategorie eintragen, das Dashboard zeigt die Ausschöpfung.'],
                    ['Ist / Ziel', 'Vergleicht tatsächliche Einnahmen und Ausgaben mit Zielen. Das Einnahmenziel trägst du ein, das Ausgabenziel ist die Summe der Monatsbudgets.'],
                    ['Finanzziel', 'Es kann mehrere Ziele geben: Sie wechseln über die Tabs oben in der Karte, „+“ fügt eins hinzu. Für jedes Ziel Name, Betrag und optional ein Datum eingeben. Das Dashboard zeigt Fortschritt, Rest, die nötige monatliche Sparrate, dein Durchschnittstempo der letzten 12 Monate und wann du das Ziel in diesem Tempo erreichst.'],
                    ['Basis für den Fortschritt', '„Gesamtvermögen“ oder „Verfügbar“. Beim Gesamtvermögen zählen manuelle Werte (Wohnung, Auto) und Schulden standardmäßig nicht mit, damit das Ziel echtes Geld misst. Der Schalter „Manuelle Werte und Schulden einbeziehen“ im Ziel-Editor ändert das.']
                ] },
                { k: 'tx', t: 'Transaktionen', items: [
                    ['Tabelle', 'Alle Buchungen der aktuellen Filter: Datum, Konto, Kategorie, Art, Betrag. Zuerst wird ein Teil gezeigt, „Alle anzeigen“ klappt die Liste auf.'],
                    ['Filter per Klick', 'Ein Klick auf einen Wert in der Tabelle (Konto, Kategorie usw.) filtert das ganze Dashboard danach. Erneuter Klick hebt den Filter auf.']
                ] },
                { k: 'calendar', t: 'Kalender', items: [
                    ['Tagesansicht', 'Jeder Tag zeigt Einnahmen und Ausgaben. Klick auf einen Tag listet seine Buchungen rechts.'],
                    ['Navigation', 'Pfeile blättern die Monate, Klick auf den Monatsnamen zeigt das Jahr, die Taste mit Punkt springt zu heute.'],
                    ['Feiertage', 'Feiertage des Hauptlands sind rot mit Punkt. Feiertage, die nur in einigen Gemeinden dieses Landes gelten, und Feiertage der weiteren Länder erscheinen blasser mit hohlem Punkt; per Mauszeiger siehst du Name und Land. Die Länder stellst du unter Einstellungen → «Region» ein. Links die Kalenderwoche.']
                ] },
                { k: 'car', t: 'Auto', items: [
                    ['Autokosten', 'Werden automatisch aus den Ausgabenkategorien gesammelt: Kraftstoff, Reparatur und Wartung, Reifen, Versicherung, Steuer, Parken, Wäsche, Bußgelder, Zubehör.'],
                    ['Struktur und Verlauf', 'Ringdiagramm der Anteile und Verlauf nach Monat oder Jahr, mit Monatsdurchschnitt und größtem Posten.'],
                    ['Kraftstoffpreise', 'Durchschnittspreise des Hauptlands (Einstellungen → «Region») werden automatisch geladen und gelten 6 Stunden als aktuell. Die Liste über den Preisen zeigt ein anderes Land (★ = Hauptland), jedes Land hat einen eigenen Zwischenspeicher. Ein Klick auf eine Karte öffnet die Preisseite dieses Landes. Ist die Seite nicht erreichbar, Preise manuell eintragen. Mit einem Tankerkönig-Schlüssel in den Einstellungen folgt die Zeile «In der Nähe»: Durchschnittspreis der geöffneten Tankstellen im Radius um Ihren Ort und die günstigste Tankstelle (Klick öffnet sie auf der Karte). Diese Preise werden beim Öffnen des Dashboards und höchstens alle 15 Minuten aktualisiert, die Taste ⟳ sofort.'],
                    ['Fahrzeugdaten', 'Kilometerstand, Verbrauch, Reichweite und Wartung erscheinen nach dem Import der Fahrzeugdaten.']
                ] },
                { k: 'salary', t: 'Gehaltsabrechnungen', items: [
                    ['PDF-Import', 'PDF der Gehaltsabrechnung hochladen (DATEV und Agenda LOHN). Mehrere Dateien auf einmal sind möglich, und ein PDF mit mehreren Monaten (eine Seite pro Monat) wird vollständig importiert. Gescannte Dateien werden automatisch erkannt. Ein erneuter Import desselben Monats mit denselben Beträgen ersetzt die alte Abrechnung statt eine Kopie anzulegen.'],
                    ['Was du siehst', 'Brutto, Steuern, Sozialversicherung, Netto und Auszahlung. Aufteilung nach Lohnarten, Monatsverlauf und Jahressummen.'],
                    ['Zeitraum', 'Der Schalter „Monat / Zeitraum“ oben. Im Modus „Zeitraum“ „von … bis …“ oder eine Schnelltaste wählen („Dieses Jahr“, „Letztes Jahr“, „Letzte 12 Mon.“, „Alle“): Übersicht, Bezüge und Abzüge zeigen dann die Summen dieser Monate, darunter die Zahl der Abrechnungen und der Monatsdurchschnitt. Der Verlauf hebt den Zeitraum hervor. Die Verdienstbescheinigung zeigt immer die kumulierten Werte der letzten Abrechnung.'],
                    ['Person A / L', 'Jede Abrechnung gehört zu Person A oder L. Der A/L-Schalter neben der Import-Taste bestimmt, wem neue Dateien zugeordnet werden. Der Filter „A / L / Gesamt“ oben zeigt die Abrechnungen einer Person oder beider (der Verlauf summiert dann den Haushalt pro Monat). Die Person lässt sich im Tab „Abrechnungen“ per Klick auf den Buchstaben ändern. Abrechnungen von A und L für denselben Monat ersetzen sich nie gegenseitig.'],
                    ['Verwalten', 'Jede Abrechnung einzeln öffnen oder löschen (mit Rückfrage). Abrechnungen bleiben nur in diesem Browser.']
                ] },
                { k: 'phone', t: 'Auf dem Handy', items: [
                    ['Untere Leiste', 'Übersicht, Ausgaben, Trends, Vermögen, Mehr. Jeder Tab zeigt seinen Teil des Dashboards.'],
                    ['Tab „Mehr“', 'Die Tasten der Kopfzeile in denselben Gruppen sowie Kalender, Auto, Gehaltsabrechnungen, Transaktionen, diese Anleitung und die Einstellungen.'],
                    ['Monat und Pfeile', 'Der Schalter Monat/Jahr und die Pfeile ‹ › über den Karten ändern den Zeitraum schnell.'],
                    ['Filter', 'Öffnen sich von unten als Feld. Schließen mit „Schließen“ oder Tippen daneben.']
                ] },
                { k: 'data', t: 'Daten und Datenschutz', items: [
                    ['Wo die Daten liegen', 'Nur in diesem Browser auf diesem Gerät. Nichts wird an Server geschickt außer Anfragen nach Wechselkursen, dem Bitcoin-Kurs und Kraftstoffpreisen.'],
                    ['Anderer Browser oder Gerät', 'Dort dieselbe Excel-Datei erneut importieren und die Einstellungen per Sicherung übertragen (Einstellungen → „Sicherung der Einstellungen“).'],
                    ['Einstellungen', 'Design, Sprache, Währung, Budgets, Ziele und alles aus dem Einstellungsfenster werden automatisch gespeichert.'],
                    ['Privatsphäre-Modus', 'Die Taste P verwischt alle Beträge auf dem Bildschirm und zeigt sie wieder (siehe „Einstellungen“).']
                ] }
            ]
        },
        pl: {
            title: 'Jak korzystać z dashboardu',
            sub: 'Szczegółowy przewodnik po każdej sekcji',
            close: 'Zamknij',
            toc: 'Spis treści',
            quick: 'Szybki start',
            quickSteps: [
                'Naciśnij przycisk importu (arkusz ze strzałką, pierwszy w nagłówku) i wybierz plik Excel z transakcjami.',
                'Otwórz „Filtry” i wybierz okres: ten miesiąc, ostatnie 3 miesiące, rok lub wszystkie dane.',
                'Czytaj karty u góry, wykresy poniżej i tabelę transakcji. Kliknięcie słupka lub wiersza od razu filtruje dane.'
            ],
            sections: [
                { k: 'start', t: 'Import danych', items: [
                    ['Przycisk importu', 'Pierwszy przycisk w rzędzie pod logo. Przyjmuje .xlsx i .xls. Przed zastąpieniem danych dashboard pokazuje raport: przyjęte wiersze, odrzucone wiersze i niezgodności kwot. Dane są zastępowane dopiero po potwierdzeniu.'],
                    ['Wymagane kolumny', 'Data (Period), konto (Accounts), kategoria, podkategoria, notatka, typ transakcji (Income/Expense), waluta, kwota i kwota w EUR. Nazwy kolumn mogą być po angielsku, ukraińsku, rosyjsku lub niemiecku.'],
                    ['Typy transakcji', 'Przychód, wydatek, przelew przychodzący (Transfer-In) i przelew wychodzący (Transfer-Out). Wiersze „Balance” są pomijane we wszystkich sumach.'],
                    ['Cofnij import', 'Przed każdym importem tworzona jest kopia poprzednich danych. Jeśli coś poszło nie tak, naciśnij „Cofnij import” w wierszu stanu danych na dole strony.']
                ] },
                { k: 'header', t: 'Nagłówek i przyciski', items: [
                    ['Grupy przycisków', 'Przyciski pod logo tworzą cztery grupy z większym odstępem między nimi: Dane (import, odświeżanie kursów), Sekcje (samochód, odcinki płacowe, kalendarz), Region (język, waluta), Widok (motyw, pełny ekran, ustawienia).'],
                    ['Logo', 'Otwiera ten przewodnik. Obok jest data ostatniej transakcji w pliku („stan na”).'],
                    ['Import', 'Arkusz ze strzałką w górę (zob. „Import danych”).'],
                    ['Odśwież kursy', 'Pobiera najnowszy kurs EUR/UAH z monobank. Podpowiedź przycisku pokazuje, czy kurs jest świeży i kiedy go zaktualizowano.'],
                    ['Samochód', 'Osobne okno z wydatkami na samochód (zob. „Samochód”).'],
                    ['Odcinki płacowe', 'Osobne okno dla odcinków płacowych PDF (zob. „Odcinki płacowe”).'],
                    ['Kalendarz', 'Transakcje według dni ze świętami wybranego landu (Ustawienia → „Region”).'],
                    ['Język', 'UA, DE, EN, PL, ES, FR lub IT. Przełącza wszystkie napisy oraz format dat i liczb.'],
                    ['Waluta', 'EUR, USD lub UAH. Wszystkie kwoty są przeliczane na wybraną walutę.'],
                    ['Motyw', 'Przełącza między ciemnym a jasnym. Wybór jest zapamiętywany.'],
                    ['Pełny ekran', 'Rozciąga dashboard na cały ekran. Klawisz F robi to samo.'],
                    ['Ustawienia (suwaki)', 'Otwiera panel ustawień (zob. „Ustawienia”).']
                ] },
                { k: 'settings', t: 'Ustawienia', items: [
                    ['Jak otworzyć', 'Przycisk z suwakami po prawej stronie nagłówka; na telefonie karta „Więcej” → „Ustawienia”. Lista sekcji jest po lewej stronie panelu. Zmiany są stosowane i zapisywane od razu; nie ma osobnego przycisku „Zapisz”.'],
                    ['Karty i konta', 'Które konta pojawiają się jako karty bankowe po prawej (do 6), w jakiej kolejności, z jaką nazwą, podpisem i wyglądem (8 gotowych wzorów lub własne kolory). Saldo karty pochodzi z ruchów na koncie w Excelu. Jeśli waluta konta różni się od waluty dashboardu, duża liczba to saldo w walucie konta, a poniżej w walucie dashboardu.'],
                    ['Karta poza Aktywami', 'Jeśli konto karty nie należy do żadnego wiersza Aktywów, jej edytor oferuje „Liczy się do sumy Aktywów”. Plus na samej karcie dodaje ją do „Dostępne”.'],
                    ['Wiersze Aktywów', 'Dla każdego wiersza: nazwa, ikona, typ, waluta, link i które konta z Excela obejmuje (np. „Gotówka” = Gotówka + Portfel). Wiersze można ukrywać, przestawiać i dodawać dla dowolnego konta. Ukryty wiersz nie liczy się ani do sumy, ani do „Dostępne”. Wiersze domyślne można ukryć, ale nie usunąć. „Przywróć domyślne Aktywa” resetuje wszystko. „Ukryj wiersze z zerową kwotą” usuwa puste wiersze.'],
                    ['Typy wierszy', 'Gotówka, Bank, Metale, Inwestycje: kwota z kolumny EUR. Waluta: kwota w walucie wiersza, przeliczona do sumy. Lokata: jak Waluta, ujemne saldo pokazywane jest jako 0. Krypto: ilość BTC × BTC/USDT (ustawienia bitcoina są pod przyciskiem w wierszu w Aktywach).'],
                    ['Ręczny składnik majątku', 'Mieszkanie, samochód, pieniądze pożyczone komuś: wszystko, czego nie ma w Excelu. Użyj „+ Ręczny składnik majątku”. Dodaj jedną lub więcej wycen „data + kwota”; używana jest ostatnia do dziś. Amortyzacja w % rocznie z czasem obniża kwotę (przydatne dla samochodu). Jeśli wycena jest starsza niż 6 miesięcy, pod kwotą pojawia się „zaktualizuj”.'],
                    ['Dług', 'Kredyt lub raty, „+ Dług”. Pokazywany na czerwono z minusem i odejmowany od sumy Aktywów. „Według harmonogramu spłat”: kwota, oprocentowanie, rata miesięczna i data początkowa; saldo jest obliczane, a pod nim widać pozostałe miesiące. „Według konta w Excelu”: saldo = kwota kredytu minus wszystko wpłacone na wybrane konta (twoje spłaty). Harmonogram nie wie o wcześniejszych spłatach; użyj trybu Excela albo zaktualizuj kwotę i datę początkową.'],
                    ['Metale po cenie rynkowej', 'W wierszu metali włącz „Wartość według ceny rynkowej” i wpisz wagę w gramach, cenę za gram i jej walutę. Kwota z Excela to cena zakupu; zysk lub strata jest pokazana pod kwotą. Data ceny ustawia się automatycznie przy zmianie ceny; po miesiącu wiersz prosi o aktualizację.'],
                    ['Odsetki od lokaty', 'W wierszu lokaty włącz „Naliczaj odsetki”: oprocentowanie, podatek od odsetek, daty początkowa i końcowa, kapitalizacja miesięczna lub na koniec okresu. Saldo z Excela to kapitał; suma obejmuje też odsetki naliczone do dziś po podatku. Pod kwotą widać pozostałe dni, a 7 dni przed końcem wiersz jest wyróżniony. Dopłaty w trakcie trwania lokaty są oprocentowane tak, jakby były od daty początkowej.'],
                    ['Odsetki już w Excelu', 'Jeśli już zapisujesz wypłaty odsetek w Excelu, włącz „Odsetki już ujmuję w Excelu”, aby nie liczyć ich podwójnie. Pozostałe dni nadal są pokazywane.'],
                    ['Region', 'Główny land wyznacza święta w kalendarzu i średnie ceny paliw w oknie Samochód. Domyślnie Hesja. Do dwóch dodatkowych landów dodaje swoje święta do kalendarza, bledsze i z kodem landu. Tam też możesz wpisać klucz Tankerkönig i miejsce (domyślnie Wiesbaden z promieniem 5 km); okno Samochód pokaże wtedy także ceny stacji w pobliżu. Klucz zostaje tylko w tej przeglądarce i nie trafia do kopii ustawień.'],
                    ['Wyświetlanie kwot', '0, 1 lub 2 miejsca po przecinku i skracanie dużych kwot (od 10 000: 12,3 tys., 1,25 mln). Osie wykresów zawsze używają liczb całkowitych.'],
                    ['Tryb prywatności', 'Rozmywa wszystkie kwoty, przydatne, gdy pokazujesz ekran innym. Włącz go tutaj, klawiszem P lub automatycznie przy otwarciu dashboardu („Włączaj przy otwarciu dashboardu”). Gdy jest włączony, na ekranie widać znacznik.'],
                    ['Kopia zapasowa', 'Eksport zapisuje wszystkie ustawienia w jednym pliku .json: cele, budżety, filtry, karty, wiersze Aktywów, motyw. Transakcje z Excela nie są dołączane. Import z pliku przenosi ustawienia do innej przeglądarki lub urządzenia.']
                ] },
                { k: 'filters', t: 'Filtry i okres', items: [
                    ['Przycisk „Filtry”', 'Otwiera panel filtrów. Zamknij go kliknięciem poza nim, przyciskiem „Zamknij” lub klawiszem Esc.'],
                    ['Szybkie okresy', 'Ten miesiąc, Ostatnie 3 mies., Od początku roku, Poprzedni rok, Wszystkie dane. Jedno kliknięcie ustawia rok i miesiące.'],
                    ['Rok i miesiące', 'Możesz wybrać kilka miesięcy. Wszystkie karty i wykresy używają tylko wybranego okresu.'],
                    ['Konto, kategoria, podkategoria', 'Zawężają dane do jednego konta lub pozycji. Lista podkategorii zależy od wybranej kategorii.'],
                    ['Notatka zawiera', 'Szuka w tekście notatki, np. nazwy sklepu.'],
                    ['Wyczyść', 'Przywraca wszystkie filtry do wartości domyślnych.'],
                    ['Miesiąc / Rok', 'Przełącza grupowanie wykresów między miesiącami a latami.']
                ] },
                { k: 'kpi', t: 'Główne karty', items: [
                    ['Przychody (razem)', 'Łączny przychód za okres. Plakietka w rogu porównuje przychód od początku roku z całym poprzednim rokiem.'],
                    ['Wydatki (razem)', 'Łączne wydatki za okres i ich udział w przychodach.'],
                    ['Saldo', 'Przychody minus wydatki. Poniżej stopa oszczędności: część przychodów, którą zatrzymałeś.'],
                    ['Oszczędności', 'Kwota netto odłożona na koncie Euro (oszczędności gotówkowe): przelewy na nie minus przelewy z niego.'],
                    ['Średnie miesięczne', 'Średni przychód i średni wydatek na miesiąc w wybranym okresie.'],
                    ['Poduszka finansowa', 'Na ile miesięcy wystarczą dostępne pieniądze przy średnich wydatkach. Typowy cel to 3–6 miesięcy.']
                ] },
                { k: 'assets', t: 'Banki i aktywa', items: [
                    ['Karty bankowe', 'Na prawo od głównych kart. Bez ustawień są to monobank i DKB: saldo, średnie miesięczne i dzienne wpływy i wydatki oraz mini wykres. Dla monobank saldo pokazywane jest w hrywnach i w euro po bieżącym kursie. Które konta pokazywać i jak, ustawia się w Ustawieniach.'],
                    ['Aktywa', 'Wiersze z kwotą w każdej grupie: gotówka, euro, dolar, lokata, krypto, metale, trading i dowolne dodane. Suma jest u góry, a pod nią „Dostępne”. Procent obok wiersza to jego udział w majątku. Wiersze zmienia się w Ustawieniach. Strzałka obok tytułu zwija kartę; kliknięcie tytułu pokazuje wykres.'],
                    ['Majątek i długi', 'Jeśli dodano długi, pod sumą pojawia się „Majątek … · Długi …”. Suma oznacza wtedy wartość netto: majątek minus długi.'],
                    ['Druga linia pod kwotą', 'Niektóre wiersze pokazują podpowiedź: zysk lub stratę (krypto, metale po cenie rynkowej), naliczone odsetki i pozostałe dni lokaty, datę wyceny ręcznego składnika, pozostałe miesiące długu. Pomarańczowy oznacza, że coś trzeba zaktualizować.'],
                    ['Przełącznik „Dostępne”', 'Plus lub minus obok każdego wiersza. Włączony wiersz liczy się do „Dostępne” i poduszki finansowej. Na przykład wyłącz lokatę, jeśli te pieniądze są zablokowane. Nowe wiersze, ręczne składniki i długi są domyślnie wyłączone.'],
                    ['Suma niepełna', 'Jeśli dla waluty brak kursu, pod sumą pojawia się ostrzeżenie z wierszami, których dotyczy. Pomaga „Odśwież kursy”.'],
                    ['Wypłata gotówki', 'Ile wypłacono gotówki z kart monobank i DKB w okresie.']
                ] },
                { k: 'charts', t: 'Wykresy i trendy', items: [
                    ['Trendy — przychody/wydatki', 'Słupki według miesięcy lub lat plus średnia krocząca (MA). Okno MA określa, ile miesięcy jest wygładzanych.'],
                    ['Wynagrodzenia i świadczenia', 'Osobne linie dla wynagrodzenia A, wynagrodzenia L i świadczeń socjalnych.'],
                    ['Skumulowany przepływ pieniężny', 'Jak w czasie zmienia się bieżąca suma przychodów minus wydatków.'],
                    ['Kaskada', 'Przycisk na wykresie przełącza na kaskadę: jak każda pozycja dodaje lub zabiera pieniądze.'],
                    ['Prognoza', 'Przedłuża trend liniowy z ostatnich miesięcy. Horyzont określa, jak daleko w przód, okno trendu — ile ostatnich miesięcy jest używanych. To wskazówka, nie obietnica.'],
                    ['Przychody i wydatki według kategorii', 'Suma i średnia miesięczna dla każdej kategorii. Kliknij kategorię wydatków, aby zobaczyć jej podkategorie; „← Wstecz” wraca.'],
                    ['Podpowiedzi', 'Najedź na dowolny punkt lub słupek, aby zobaczyć dokładne kwoty.']
                ] },
                { k: 'spend', t: 'Analiza wydatków', items: [
                    ['Największe wydatki', 'Największe pojedyncze transakcje w okresie. Kliknięcie wiersza pokazuje ją w tabeli transakcji.'],
                    ['Odstające w kategoriach', 'Transakcje co najmniej trzy razy większe od średniej swojej kategorii. Kategoria potrzebuje co najmniej 3 transakcji.'],
                    ['Wydatki cykliczne', 'Płatności z tą samą kategorią, podkategorią i kwotą w co najmniej dwóch miesiącach: subskrypcje, czynsz, ubezpieczenia. Pokazywany jest ich udział we wszystkich wydatkach.']
                ] },
                { k: 'goals', t: 'Budżety i cele', items: [
                    ['Budżety miesięczne', 'Obok wykresu wydatków według kategorii. Wpisz miesięczny limit dla kategorii, a dashboard pokaże, ile budżetu wykorzystano.'],
                    ['Faktycznie / Cel', 'Porównuje faktyczne przychody i wydatki z celami. Cel przychodów wpisujesz sam; cel wydatków równa się sumie budżetów miesięcznych.'],
                    ['Cel finansowy', 'Możesz mieć kilka celów: przełączaj się między nimi kartami u góry karty, „+” dodaje nowy. Dla każdego wpisz nazwę, kwotę i opcjonalnie datę. Dashboard pokazuje postęp, ile zostało, ile odkładać co miesiąc, twoje średnie tempo z 12 miesięcy i kiedy przy tym tempie osiągniesz cel.'],
                    ['Postęp liczony według', '„Wszystkie aktywa” lub „Dostępne”. „Wszystkie aktywa” domyślnie pomija ręczne składniki (mieszkanie, samochód) i długi, aby cel śledził prawdziwe pieniądze. Zmienia to przełącznik „Uwzględniaj ręczne aktywa i długi” w edytorze celu.']
                ] },
                { k: 'tx', t: 'Transakcje', items: [
                    ['Tabela', 'Wszystkie transakcje dla bieżących filtrów: data, konto, kategoria, typ, kwota. Najpierw widać tylko część; „Pokaż wszystko” rozwija listę.'],
                    ['Filtr jednym kliknięciem', 'Kliknięcie wartości w tabeli (konto, kategoria itd.) filtruje według niej cały dashboard. Kliknij ponownie, aby wyczyścić.']
                ] },
                { k: 'calendar', t: 'Kalendarz', items: [
                    ['Widok dzienny', 'Każdy dzień pokazuje swoje przychody i wydatki. Kliknij dzień, aby wyświetlić jego transakcje po prawej.'],
                    ['Nawigacja', 'Strzałki przechodzą między miesiącami, kliknięcie nazwy miesiąca przełącza na widok roku, przycisk z kropką wraca do dziś.'],
                    ['Święta', 'Święta głównego landu są czerwone z kropką. Święta obowiązujące tylko w niektórych gminach tego landu oraz święta dodatkowych landów są bledsze, z pustą kropką; najedź, aby zobaczyć nazwę i land. Landy ustawia się w Ustawieniach → „Region”. Numery tygodni są po lewej.']
                ] },
                { k: 'car', t: 'Samochód', items: [
                    ['Wydatki na samochód', 'Zbierane automatycznie z kategorii wydatków: paliwo, naprawy i serwis, opony, ubezpieczenie, podatek, parking, myjnia, mandaty, akcesoria.'],
                    ['Struktura i dynamika', 'Wykres pierścieniowy udziałów i wykres według miesięcy lub lat, ze średnią miesięczną i największą pozycją.'],
                    ['Ceny paliw', 'Średnie ceny dla głównego landu (Ustawienia → „Region”) pobierane są automatycznie i uznawane za aktualne przez 6 godzin. Lista nad cenami pozwala spojrzeć na inny land (★ oznacza główny); każdy land ma własną pamięć podręczną. Kliknięcie karty otwiera stronę z cenami tego landu. Jeśli strona jest niedostępna, wpisz ceny ręcznie. Z kluczem Tankerkönig w Ustawieniach pojawia się wiersz «W pobliżu»: średnia cena otwartych stacji w promieniu wokół twojego miejsca i najtańsza stacja (kliknięcie otwiera ją na mapie). Te ceny odświeżają się przy otwarciu dashboardu i najwyżej co 15 minut; przycisk ⟳ odświeża od razu.'],
                    ['Dane pojazdu', 'Przebieg, spalanie, zasięg i serwis pojawiają się po imporcie danych pojazdu.']
                ] },
                { k: 'salary', t: 'Odcinki płacowe', items: [
                    ['Import PDF', 'Wgraj odcinek płacowy PDF (formaty DATEV i Agenda LOHN). Możesz wybrać kilka plików naraz, a PDF z kilkoma miesiącami (jedna strona na miesiąc) importuje wszystkie. Skany są rozpoznawane automatycznie. Ponowny import tego samego miesiąca z tymi samymi kwotami zastępuje stary odcinek zamiast dodawać kopię.'],
                    ['Co widzisz', 'Brutto, podatki, ubezpieczenia społeczne, netto i wypłata. Podział według rodzaju wynagrodzenia, dynamika miesięczna i sumy od początku roku.'],
                    ['Okres', 'Przełącznik „Miesiąc / Okres” u góry. W trybie Okres wybierz „od … do …” lub szybki przycisk („Ten rok”, „Poprzedni rok”, „Ostatnie 12 mies.”, „Wszystkie”): Przegląd, Składniki wynagrodzenia i Potrącenia pokazują wtedy sumy za te miesiące, z liczbą odcinków i średnią miesięczną pod wyborem. Trendy wyróżniają okres. Zestawienie zarobków zawsze pokazuje sumy od początku roku z ostatniego odcinka.'],
                    
                    ['Osoba A / L', 'Każdy odcinek należy do osoby A lub L. Przełącznik A/L obok przycisku importu decyduje, komu przypisywane są nowe pliki. Filtr „A / L / Oboje” u góry pokazuje odcinki jednej osoby lub obu razem (Trendy sumują wtedy gospodarstwo domowe w każdym miesiącu). Osobę zmienia się na karcie „Odcinki płacowe”, klikając literę. Odcinki A i L za ten sam miesiąc nigdy się nie zastępują.'],
                    ['Zarządzanie', 'Otwórz każdy odcinek osobno lub go usuń (z potwierdzeniem). Odcinki są przechowywane tylko w tej przeglądarce.']
                ] },
                { k: 'phone', t: 'Na telefonie', items: [
                    ['Dolny pasek', 'Przegląd, Wydatki, Trendy, Aktywa, Więcej. Każda karta pokazuje swoją część dashboardu.'],
                    ['Karta „Więcej”', 'Przyciski nagłówka w tych samych grupach oraz Kalendarz, Samochód, Odcinki płacowe, Transakcje, przewodnik i Ustawienia.'],
                    ['Miesiąc i strzałki', 'Przełącznik Miesiąc/Rok i strzałki ‹ › nad kartami szybko zmieniają okres.'],
                    ['Filtry', 'Otwierają się od dołu jako panel. Zamknij przyciskiem „Zamknij” lub stuknięciem poza nim.']
                ] },
                { k: 'data', t: 'Dane i prywatność', items: [
                    ['Gdzie są dane', 'Tylko w tej przeglądarce na tym urządzeniu. Nic nie jest wysyłane na serwery poza zapytaniami o kursy walut, cenę bitcoina i ceny paliw.'],
                    ['Inna przeglądarka lub urządzenie', 'Zaimportuj tam ponownie ten sam plik Excel, a ustawienia przenieś kopią (Ustawienia → „Kopia ustawień”).'],
                    ['Ustawienia', 'Motyw, język, waluta, budżety, cele i wszystko w panelu ustawień są zapamiętywane automatycznie.'],
                    ['Tryb prywatności', 'Klawisz P rozmywa wszystkie kwoty na ekranie i pokazuje je z powrotem (zob. „Ustawienia”).']
                ] }
            ]
        },
        es: {
            title: 'Cómo usar el panel',
            sub: 'Guía detallada de cada sección',
            close: 'Cerrar',
            toc: 'Contenido',
            quick: 'Inicio rápido',
            quickSteps: [
                'Pulsa el botón de importar (una hoja con una flecha, el primero de la cabecera) y elige tu archivo de Excel con las transacciones.',
                'Abre «Filtros» y elige un periodo: este mes, los últimos 3 meses, un año o todos los datos.',
                'Lee las tarjetas de arriba, los gráficos de abajo y la tabla de transacciones. Al hacer clic en una barra o una fila, los datos se filtran al instante.'
            ],
            sections: [
                { k: 'start', t: 'Importar datos', items: [
                    ['Botón de importar', 'El primer botón de la fila bajo el logotipo. Acepta .xlsx y .xls. Antes de reemplazar los datos, el panel muestra un informe: filas aceptadas, filas rechazadas y discrepancias de importes. Los datos solo se reemplazan tras tu confirmación.'],
                    ['Columnas necesarias', 'Fecha (Period), cuenta (Accounts), categoría, subcategoría, nota, tipo de transacción (Income/Expense), moneda, importe e importe en EUR. Los nombres de las columnas pueden estar en inglés, ucraniano, ruso o alemán.'],
                    ['Tipos de transacción', 'Ingreso, gasto, transferencia entrante (Transfer-In) y transferencia saliente (Transfer-Out). Las filas «Balance» se ignoran en todos los totales.'],
                    ['Deshacer importación', 'Antes de cada importación se hace una copia de los datos anteriores. Si algo sale mal, pulsa «Deshacer importación» en la línea de estado de datos al pie de la página.']
                ] },
                { k: 'header', t: 'Cabecera y botones', items: [
                    ['Grupos de botones', 'Los botones bajo el logotipo forman cuatro grupos con más espacio entre ellos: Datos (importar, actualizar tipos), Secciones (coche, nóminas, calendario), Región (idioma, moneda), Vista (tema, pantalla completa, ajustes).'],
                    ['Logotipo', 'Abre esta guía. A su lado está la fecha de la última transacción del archivo («a fecha de»).'],
                    ['Importar', 'Una hoja con una flecha hacia arriba (ver «Importar datos»).'],
                    ['Actualizar tipos', 'Obtiene el último tipo EUR/UAH de monobank. La información del botón indica si el tipo está actualizado y cuándo se actualizó.'],
                    ['Coche', 'Una ventana aparte con los gastos del coche (ver «Coche»).'],
                    ['Nóminas', 'Una ventana aparte para las nóminas en PDF (ver «Nóminas»).'],
                    ['Calendario', 'Transacciones por día con los festivos del estado elegido (Ajustes → «Región»).'],
                    ['Idioma', 'UA, DE, EN, PL, ES, FR o IT. Cambia todos los textos y el formato de fechas y números.'],
                    ['Moneda', 'EUR, USD o UAH. Todos los importes se convierten a la moneda elegida.'],
                    ['Tema', 'Cambia entre oscuro y claro. Tu elección se recuerda.'],
                    ['Pantalla completa', 'Amplía el panel a toda la pantalla. La tecla F hace lo mismo.'],
                    ['Ajustes (controles deslizantes)', 'Abre el panel de ajustes (ver «Ajustes»).']
                ] },
                { k: 'settings', t: 'Ajustes', items: [
                    ['Cómo abrirlo', 'El botón de controles deslizantes a la derecha de la cabecera; en el teléfono, la pestaña «Más» → «Ajustes». La lista de secciones está a la izquierda del panel. Los cambios se aplican y se guardan al instante; no hay un botón «Guardar» aparte.'],
                    ['Tarjetas y cuentas', 'Qué cuentas aparecen como tarjetas bancarias a la derecha (hasta 6), en qué orden, con qué nombre, subtítulo y diseño (8 predefinidos o tus propios colores). El saldo de la tarjeta sale de los movimientos de la cuenta en Excel. Si la moneda de la cuenta difiere de la del panel, la cifra grande es el saldo en la moneda de la cuenta y debajo aparece en la moneda del panel.'],
                    ['Tarjeta fuera de Activos', 'Si la cuenta de una tarjeta no forma parte de ninguna fila de Activos, su editor ofrece «Cuenta en el total de Activos». El signo más de la propia tarjeta la añade a «Disponible».'],
                    ['Filas de Activos', 'Para cada fila: nombre, icono, tipo, moneda, enlace y qué cuentas de Excel incluye (por ejemplo, «Efectivo» = Efectivo + Cartera). Las filas se pueden ocultar, reordenar y añadir para cualquier cuenta. Una fila oculta no cuenta ni en el total ni en «Disponible». Las filas predeterminadas se pueden ocultar, pero no eliminar. «Restaurar Activos predeterminados» lo restablece todo. «Ocultar filas con importe cero» quita las filas vacías.'],
                    ['Tipos de fila', 'Efectivo, Banco, Metales, Inversiones: importe de la columna EUR. Moneda: importe en la moneda de la fila, convertido para el total. Depósito: como Moneda, un saldo negativo se muestra como 0. Cripto: cantidad de BTC × BTC/USDT (los ajustes de bitcoin están en el botón de la fila en Activos).'],
                    ['Activo manual', 'Un piso, un coche, dinero prestado a alguien: cualquier cosa que no esté en Excel. Usa «+ Activo manual». Añade una o varias valoraciones «fecha + importe»; se usa la última hasta hoy. La depreciación en % anual reduce el importe con el tiempo (útil para un coche). Si la valoración tiene más de 6 meses, aparece «actualízala» bajo el importe.'],
                    ['Deuda', 'Un préstamo o pago a plazos, «+ Deuda». Se muestra en rojo con signo menos y se resta del total de Activos. «Según el plan de pagos»: importe, interés, cuota mensual y fecha de inicio; el saldo se calcula y debajo se muestran los meses restantes. «Según la cuenta de Excel»: saldo = importe del préstamo menos todo lo abonado en las cuentas seleccionadas (tus pagos). El plan no conoce las amortizaciones anticipadas; usa el modo Excel o actualiza el importe y la fecha de inicio.'],
                    ['Metales a precio de mercado', 'En la fila de metales activa «Valor a precio de mercado» e introduce el peso en gramos, el precio por gramo y su moneda. El importe de Excel se toma como precio de compra; la ganancia o pérdida se muestra bajo el importe. La fecha del precio se fija automáticamente al cambiar el precio; al cabo de un mes la fila pide actualizarlo.'],
                    ['Intereses del depósito', 'En la fila del depósito activa «Devengar intereses»: tipo, impuesto sobre intereses, fechas de inicio y fin, capitalización mensual o al vencimiento. El saldo de Excel es el capital; el total incluye también los intereses devengados hasta hoy después de impuestos. Bajo el importe se muestran los días restantes y la fila se resalta 7 días antes del final. Las aportaciones durante el plazo generan intereses como si estuvieran desde la fecha de inicio.'],
                    ['Intereses ya en Excel', 'Si ya registras los pagos de intereses en Excel, activa «Ya registro los intereses en Excel» para no contarlos dos veces. Los días restantes se siguen mostrando.'],
                    ['Región', 'El estado principal define los festivos del calendario y los precios medios del combustible en la ventana Coche. Por defecto, Hesse. Hasta dos estados adicionales añaden sus festivos al calendario, más tenues y con el código del estado. Ahí también puedes introducir una clave de Tankerkönig y un lugar (por defecto Wiesbaden con un radio de 5 km); la ventana Coche mostrará entonces también los precios de las gasolineras cercanas. La clave se queda solo en este navegador y no se incluye en la copia de los ajustes.'],
                    ['Formato de importes', '0, 1 o 2 decimales y abreviación de importes grandes (desde 10 000: 12,3 mil, 1,25 M). Los ejes de los gráficos siempre usan números enteros.'],
                    ['Modo privado', 'Difumina todos los importes, útil cuando enseñas la pantalla a otras personas. Actívalo aquí, con la tecla P o automáticamente al abrir el panel («Activar al abrir el panel»). Mientras está activo, se ve un indicador en pantalla.'],
                    ['Copia de seguridad', 'La exportación guarda todos los ajustes en un único archivo .json: objetivos, presupuestos, filtros, tarjetas, filas de Activos, tema. Las transacciones de Excel no se incluyen. Importar desde el archivo lleva los ajustes a otro navegador o dispositivo.']
                ] },
                { k: 'filters', t: 'Filtros y periodo', items: [
                    ['Botón «Filtros»', 'Abre el panel de filtros. Ciérralo haciendo clic fuera, con «Cerrar» o con Esc.'],
                    ['Periodos rápidos', 'Este mes, Últimos 3 meses, En lo que va de año, Año pasado, Todos los datos. Un clic fija el año y los meses.'],
                    ['Año y meses', 'Puedes elegir varios meses. Todas las tarjetas y gráficos usan solo el periodo seleccionado.'],
                    ['Cuenta, categoría, subcategoría', 'Limitan los datos a una cuenta o partida. La lista de subcategorías depende de la categoría elegida.'],
                    ['La nota contiene', 'Busca en el texto de la nota, por ejemplo el nombre de una tienda.'],
                    ['Restablecer', 'Devuelve todos los filtros a sus valores predeterminados.'],
                    ['Mes / Año', 'Cambia la agrupación de los gráficos entre meses y años.']
                ] },
                { k: 'kpi', t: 'Tarjetas principales', items: [
                    ['Ingresos (total)', 'Ingresos totales del periodo. La insignia de la esquina compara los ingresos del año en curso con todo el año anterior.'],
                    ['Gastos (total)', 'Gastos totales del periodo y su parte de los ingresos.'],
                    ['Saldo', 'Ingresos menos gastos. Debajo está la tasa de ahorro: la parte de los ingresos que conservaste.'],
                    ['Ahorros', 'Importe neto apartado en la cuenta Euro (ahorro en efectivo): transferencias a ella menos transferencias desde ella.'],
                    ['Promedios mensuales', 'Ingreso medio y gasto medio por mes en el periodo seleccionado.'],
                    ['Fondo de emergencia', 'Cuántos meses dura el dinero disponible con el gasto medio. Un objetivo habitual es de 3–6 meses.']
                ] },
                { k: 'assets', t: 'Bancos y activos', items: [
                    ['Tarjetas bancarias', 'A la derecha de las tarjetas principales. Sin ajustes son monobank y DKB: saldo, entradas y salidas medias mensuales y diarias, y un minigráfico. Para monobank el saldo se muestra en grivnas y en euros al tipo actual. Qué cuentas mostrar y cómo se define en Ajustes.'],
                    ['Activos', 'Filas con el importe de cada grupo: efectivo, euro, dólar, depósito, cripto, metales, trading y las que añadas. El total está arriba con «Disponible» debajo. El porcentaje junto a una fila es su parte de tu patrimonio. Las filas se cambian en Ajustes. La flecha junto al título contrae la tarjeta; al hacer clic en el título se muestra el gráfico.'],
                    ['Bienes y deudas', 'Si se añaden deudas, bajo el total aparece «Bienes … · Deudas …». El total significa entonces patrimonio neto: bienes menos deudas.'],
                    ['Segunda línea bajo un importe', 'Algunas filas muestran una pista: ganancia o pérdida (cripto, metales a precio de mercado), intereses devengados y días restantes de un depósito, fecha de valoración de un activo manual, meses restantes de una deuda. El naranja significa que hay que actualizar algo.'],
                    ['Selector «Disponible»', 'El más o el menos junto a cada fila. Una fila activada cuenta en «Disponible» y en el fondo de emergencia. Por ejemplo, desactiva el depósito si ese dinero está bloqueado. Las filas nuevas, los activos manuales y las deudas están desactivados por defecto.'],
                    ['Total incompleto', 'Si una moneda no tiene tipo de cambio, bajo el total aparece un aviso con las filas afectadas. «Actualizar tipos» lo soluciona.'],
                    ['Retirada de efectivo', 'Cuánto efectivo se retiró de las tarjetas monobank y DKB en el periodo.']
                ] },
                { k: 'charts', t: 'Gráficos y tendencias', items: [
                    ['Tendencias — ingresos/gastos', 'Barras por mes o año más una media móvil (MA). La ventana MA define cuántos meses se suavizan.'],
                    ['Salarios y prestaciones', 'Líneas separadas para el salario A, el salario L y las prestaciones sociales.'],
                    ['Flujo de caja acumulado', 'Cómo cambia con el tiempo el total acumulado de ingresos menos gastos.'],
                    ['Cascada', 'Un botón del gráfico cambia a una cascada: cómo cada partida añade o quita dinero.'],
                    ['Proyección', 'Prolonga la tendencia lineal de los últimos meses. El horizonte define hasta dónde y la ventana de tendencia cuántos meses recientes se usan. Es una guía, no una promesa.'],
                    ['Ingresos y gastos por categoría', 'Total y promedio mensual por categoría. Haz clic en una categoría de gastos para ver sus subcategorías; «← Atrás» vuelve.'],
                    ['Información emergente', 'Pasa el cursor por cualquier punto o barra para ver los importes exactos.']
                ] },
                { k: 'spend', t: 'Análisis de gastos', items: [
                    ['Mayores gastos', 'Las mayores transacciones individuales del periodo. Al hacer clic en una fila se muestra en la tabla de transacciones.'],
                    ['Valores atípicos por categoría', 'Transacciones de al menos tres veces la media de su categoría. La categoría necesita al menos 3 transacciones.'],
                    ['Gastos recurrentes', 'Pagos con la misma categoría, subcategoría e importe en al menos dos meses: suscripciones, alquiler, seguros. Se muestra su parte del total de gastos.']
                ] },
                { k: 'goals', t: 'Presupuestos y objetivos', items: [
                    ['Presupuestos mensuales', 'Junto al gráfico de gastos por categoría. Introduce un límite mensual por categoría y el panel muestra cuánto presupuesto se ha usado.'],
                    ['Real / Objetivo', 'Compara los ingresos y gastos reales con los objetivos. El objetivo de ingresos lo introduces tú; el de gastos es la suma de los presupuestos mensuales.'],
                    ['Objetivo financiero', 'Puedes tener varios objetivos: cambia entre ellos con las pestañas de la parte superior de la tarjeta; «+» añade uno. Para cada uno introduce un nombre, un importe y, si quieres, una fecha. El panel muestra el progreso, lo que falta, cuánto apartar cada mes, tu ritmo medio de 12 meses y cuándo alcanzarás el objetivo a ese ritmo.'],
                    ['Progreso basado en', '«Todos los activos» o «Disponible». «Todos los activos» excluye por defecto los activos manuales (piso, coche) y las deudas, para que el objetivo siga dinero real. El selector «Incluir activos y deudas manuales» del editor del objetivo lo cambia.']
                ] },
                { k: 'tx', t: 'Transacciones', items: [
                    ['Tabla', 'Todas las transacciones de los filtros actuales: fecha, cuenta, categoría, tipo, importe. Al principio solo se muestra una parte; «Mostrar todo» despliega la lista.'],
                    ['Filtro con un clic', 'Al hacer clic en un valor de la tabla (cuenta, categoría, etc.) se filtra todo el panel por él. Vuelve a hacer clic para quitarlo.']
                ] },
                { k: 'calendar', t: 'Calendario', items: [
                    ['Vista diaria', 'Cada día muestra sus ingresos y gastos. Haz clic en un día para ver sus transacciones a la derecha.'],
                    ['Navegación', 'Las flechas pasan de un mes a otro, al hacer clic en el nombre del mes se cambia a la vista anual y el botón del punto vuelve a hoy.'],
                    ['Festivos', 'Los festivos del estado principal aparecen en rojo con un punto. Los festivos que solo rigen en algunos municipios de ese estado y los de los estados adicionales aparecen más tenues con un punto hueco; pasa el cursor para ver el nombre y el estado. Los estados se definen en Ajustes → «Región». Los números de semana están a la izquierda.']
                ] },
                { k: 'car', t: 'Coche', items: [
                    ['Gastos del coche', 'Se recopilan automáticamente de las categorías de gastos: combustible, reparación y mantenimiento, neumáticos, seguro, impuesto, aparcamiento, lavado, multas, accesorios.'],
                    ['Estructura y evolución', 'Un gráfico de anillo con las proporciones y un gráfico por mes o año, con el promedio mensual y la partida mayor.'],
                    ['Precios del combustible', 'Los precios medios del estado principal (Ajustes → «Región») se obtienen automáticamente y se consideran actuales durante 6 horas. La lista sobre los precios permite ver otro estado (★ marca el principal); cada estado tiene su propia caché. Al hacer clic en una tarjeta se abre la página de precios de ese estado. Si el sitio no está disponible, introduce los precios manualmente. Con una clave de Tankerkönig en Ajustes aparece después una fila «Cerca»: el precio medio de las gasolineras abiertas en el radio alrededor de tu lugar y la más barata (un clic la abre en el mapa). Estos precios se actualizan al abrir el panel y como mucho cada 15 minutos; el botón ⟳ los actualiza al momento.'],
                    ['Datos del vehículo', 'El kilometraje, el consumo, la autonomía y el mantenimiento aparecen tras importar los datos del vehículo.']
                ] },
                { k: 'salary', t: 'Nóminas', items: [
                    ['Importar PDF', 'Sube una nómina en PDF (formatos DATEV y Agenda LOHN). Puedes elegir varios archivos a la vez, y un PDF con varios meses (una página por mes) los importa todos. Los escaneos se reconocen automáticamente. Volver a importar el mismo mes con los mismos importes reemplaza la nómina anterior en lugar de añadir una copia.'],
                    ['Qué ves', 'Bruto, impuestos, seguridad social, neto y pago. Desglose por tipo de concepto, evolución mensual y totales del año en curso.'],
                    ['Periodo', 'El selector «Mes / Periodo» de arriba. En modo Periodo elige «desde … hasta …» o un botón rápido («Este año», «Año pasado», «Últimos 12 meses», «Todos»): Resumen, Conceptos salariales y Deducciones muestran entonces los totales de esos meses, con el número de nóminas y el promedio mensual bajo el selector. Tendencias resalta el periodo. El certificado de ingresos siempre muestra los totales del año de la última nómina.'],
                    
                    ['Persona A / L', 'Cada nómina pertenece a la persona A o L. El selector A/L junto al botón de importar decide a quién se asignan los archivos nuevos. El filtro «A / L / Ambos» de arriba muestra las nóminas de una persona o de las dos juntas (Tendencias suma entonces el hogar por mes). La persona se cambia en la pestaña «Nóminas» haciendo clic en la letra. Las nóminas de A y L del mismo mes nunca se reemplazan entre sí.'],
                    ['Gestión', 'Abre cada nómina por separado o elimínala (con confirmación). Las nóminas se guardan solo en este navegador.']
                ] },
                { k: 'phone', t: 'En el teléfono', items: [
                    ['Barra inferior', 'Resumen, Gastos, Tendencias, Activos, Más. Cada pestaña muestra su parte del panel.'],
                    ['Pestaña «Más»', 'Los botones de la cabecera en los mismos grupos, además de Calendario, Coche, Nóminas, Transacciones, la guía y Ajustes.'],
                    ['Mes y flechas', 'El selector Mes/Año y las flechas ‹ › sobre las tarjetas cambian el periodo rápidamente.'],
                    ['Filtros', 'Se abren desde abajo como un panel. Ciérralos con «Cerrar» o tocando fuera.']
                ] },
                { k: 'data', t: 'Datos y privacidad', items: [
                    ['Dónde están los datos', 'Solo en este navegador de este dispositivo. No se envía nada a servidores, salvo las consultas de tipos de cambio, el precio del bitcoin y los precios del combustible.'],
                    ['Otro navegador o dispositivo', 'Vuelve a importar allí el mismo archivo de Excel y traslada los ajustes con una copia (Ajustes → «Copia de los ajustes»).'],
                    ['Ajustes', 'El tema, el idioma, la moneda, los presupuestos, los objetivos y todo lo del panel de ajustes se recuerdan automáticamente.'],
                    ['Modo privado', 'La tecla P difumina todos los importes de la pantalla y los vuelve a mostrar (ver «Ajustes»).']
                ] }
            ]
        },
        fr: {
            title: 'Comment utiliser le tableau de bord',
            sub: 'Guide détaillé de chaque section',
            close: 'Fermer',
            toc: 'Sommaire',
            quick: 'Démarrage rapide',
            quickSteps: [
                'Appuyez sur le bouton d’import (une feuille avec une flèche, le premier de l’en-tête) et choisissez votre fichier Excel de transactions.',
                'Ouvrez « Filtres » et choisissez une période : ce mois-ci, les 3 derniers mois, une année ou toutes les données.',
                'Lisez les cartes en haut, les graphiques en dessous et le tableau des transactions. Un clic sur une barre ou une ligne filtre aussitôt les données.'
            ],
            sections: [
                { k: 'start', t: 'Import des données', items: [
                    ['Bouton d’import', 'Le premier bouton de la rangée sous le logo. Accepte .xlsx et .xls. Avant de remplacer les données, le tableau de bord affiche un rapport : lignes acceptées, lignes rejetées et écarts de montants. Les données ne sont remplacées qu’après votre confirmation.'],
                    ['Colonnes requises', 'Date (Period), compte (Accounts), catégorie, sous-catégorie, note, type de transaction (Income/Expense), devise, montant et montant en EUR. Les noms de colonnes peuvent être en anglais, ukrainien, russe ou allemand.'],
                    ['Types de transaction', 'Revenu, dépense, virement entrant (Transfer-In) et virement sortant (Transfer-Out). Les lignes « Balance » sont ignorées dans tous les totaux.'],
                    ['Annuler l’import', 'Une sauvegarde des données précédentes est faite avant chaque import. En cas de problème, appuyez sur « Annuler l’import » dans la ligne d’état des données en bas de la page.']
                ] },
                { k: 'header', t: 'En-tête et boutons', items: [
                    ['Groupes de boutons', 'Les boutons sous le logo forment quatre groupes séparés par un espace plus large : Données (import, actualisation des taux), Sections (voiture, fiches de paie, calendrier), Région (langue, devise), Affichage (thème, plein écran, paramètres).'],
                    ['Logo', 'Ouvre ce guide. À côté figure la date de la dernière transaction du fichier (« au »).'],
                    ['Import', 'Une feuille avec une flèche vers le haut (voir « Import des données »).'],
                    ['Actualiser les taux', 'Récupère le dernier taux EUR/UAH de monobank. L’infobulle du bouton indique si le taux est récent et quand il a été mis à jour.'],
                    ['Voiture', 'Une fenêtre séparée avec les dépenses de la voiture (voir « Voiture »).'],
                    ['Fiches de paie', 'Une fenêtre séparée pour les fiches de paie PDF (voir « Fiches de paie »).'],
                    ['Calendrier', 'Transactions par jour avec les jours fériés du Land choisi (Paramètres → « Région »).'],
                    ['Langue', 'UA, DE, EN, PL, ES, FR ou IT. Change tous les libellés ainsi que le format des dates et des nombres.'],
                    ['Devise', 'EUR, USD ou UAH. Tous les montants sont convertis dans la devise choisie.'],
                    ['Thème', 'Bascule entre sombre et clair. Votre choix est mémorisé.'],
                    ['Plein écran', 'Affiche le tableau de bord sur tout l’écran. La touche F fait de même.'],
                    ['Paramètres (curseurs)', 'Ouvre le panneau des paramètres (voir « Paramètres »).']
                ] },
                { k: 'settings', t: 'Paramètres', items: [
                    ['Comment l’ouvrir', 'Le bouton à curseurs à droite de l’en-tête ; sur téléphone, l’onglet « Plus » → « Paramètres ». La liste des sections est à gauche du panneau. Les modifications s’appliquent et s’enregistrent immédiatement ; il n’y a pas de bouton « Enregistrer » séparé.'],
                    ['Cartes et comptes', 'Quels comptes apparaissent comme cartes bancaires à droite (jusqu’à 6), dans quel ordre, avec quel nom, sous-titre et design (8 modèles ou vos propres couleurs). Le solde de la carte provient des mouvements du compte dans Excel. Si la devise du compte diffère de celle du tableau de bord, le grand chiffre est le solde dans la devise du compte, avec la devise du tableau de bord en dessous.'],
                    ['Carte hors Actifs', 'Si le compte d’une carte ne fait partie d’aucune ligne d’Actifs, son éditeur propose « Compte dans le total des Actifs ». Le plus sur la carte elle-même l’ajoute au « Disponible ».'],
                    ['Lignes des Actifs', 'Pour chaque ligne : nom, icône, type, devise, lien et comptes Excel inclus (par exemple « Espèces » = Espèces + Portefeuille). Les lignes peuvent être masquées, réordonnées et ajoutées pour n’importe quel compte. Une ligne masquée ne compte ni dans le total ni dans le « Disponible ». Les lignes par défaut peuvent être masquées mais pas supprimées. « Rétablir les Actifs par défaut » réinitialise tout. « Masquer les lignes à montant nul » retire les lignes vides.'],
                    ['Types de ligne', 'Espèces, Banque, Métaux, Investissements : montant de la colonne EUR. Devise : montant dans la devise de la ligne, converti pour le total. Dépôt à terme : comme Devise, un solde négatif s’affiche comme 0. Crypto : quantité de BTC × BTC/USDT (les réglages bitcoin sont derrière le bouton de la ligne dans Actifs).'],
                    ['Actif manuel', 'Un appartement, une voiture, de l’argent prêté à quelqu’un : tout ce qui n’est pas dans Excel. Utilisez « + Actif manuel ». Ajoutez une ou plusieurs évaluations « date + montant » ; la dernière jusqu’à aujourd’hui est utilisée. L’amortissement en % par an réduit le montant au fil du temps (pratique pour une voiture). Si l’évaluation date de plus de 6 mois, « à mettre à jour » apparaît sous le montant.'],
                    ['Dette', 'Un prêt ou un paiement échelonné, « + Dette ». Affiché en rouge avec un signe moins et soustrait du total des Actifs. « Selon l’échéancier » : montant, taux, mensualité et date de début ; le solde est calculé et les mois restants s’affichent en dessous. « Selon le compte Excel » : solde = montant du prêt moins tout ce qui a été versé sur les comptes choisis (vos remboursements). L’échéancier ignore les remboursements anticipés ; utilisez le mode Excel ou mettez à jour le montant et la date de début.'],
                    ['Métaux au prix du marché', 'Dans la ligne des métaux, activez « Valeur au prix du marché » et saisissez le poids en grammes, le prix au gramme et sa devise. Le montant Excel est considéré comme le prix d’achat ; le gain ou la perte s’affiche sous le montant. La date du prix est fixée automatiquement quand vous changez le prix ; au bout d’un mois, la ligne demande une mise à jour.'],
                    ['Intérêts du dépôt', 'Dans la ligne du dépôt, activez « Calculer les intérêts » : taux, impôt sur les intérêts, dates de début et de fin, capitalisation mensuelle ou à l’échéance. Le solde Excel est le capital ; le total inclut aussi les intérêts courus à ce jour après impôt. Les jours restants s’affichent sous le montant et la ligne est mise en évidence 7 jours avant la fin. Les versements en cours de terme rapportent des intérêts comme s’ils étaient là depuis la date de début.'],
                    ['Intérêts déjà dans Excel', 'Si vous enregistrez déjà les versements d’intérêts dans Excel, activez « J’enregistre déjà les intérêts dans Excel » pour ne pas les compter deux fois. Les jours restants restent affichés.'],
                    ['Région', 'Le Land principal définit les jours fériés du calendrier et les prix moyens des carburants dans la fenêtre Voiture. Hesse par défaut. Jusqu’à deux Länder supplémentaires ajoutent leurs jours fériés au calendrier, plus pâles et avec le code du Land. Vous pouvez aussi y saisir une clé Tankerkönig et un lieu (Wiesbaden avec un rayon de 5 km par défaut) ; la fenêtre Voiture affiche alors aussi les prix des stations à proximité. La clé reste uniquement dans ce navigateur et n’est pas incluse dans la sauvegarde des paramètres.'],
                    ['Affichage des montants', '0, 1 ou 2 décimales et abréviation des grands montants (à partir de 10 000 : 12,3 k, 1,25 M). Les axes des graphiques utilisent toujours des nombres entiers.'],
                    ['Mode confidentialité', 'Floute tous les montants, pratique quand vous montrez l’écran à d’autres. Activez-le ici, avec la touche P ou automatiquement à l’ouverture du tableau de bord (« Activer à l’ouverture du tableau de bord »). Tant qu’il est actif, un repère est visible à l’écran.'],
                    ['Sauvegarde', 'L’export enregistre tous les paramètres dans un seul fichier .json : objectifs, budgets, filtres, cartes, lignes des Actifs, thème. Les transactions Excel ne sont pas incluses. L’import depuis le fichier transfère les paramètres vers un autre navigateur ou appareil.']
                ] },
                { k: 'filters', t: 'Filtres et période', items: [
                    ['Bouton « Filtres »', 'Ouvre le panneau des filtres. Fermez-le en cliquant à l’extérieur, avec « Fermer » ou avec Échap.'],
                    ['Périodes rapides', 'Ce mois-ci, 3 derniers mois, Depuis le début de l’année, Année dernière, Toutes les données. Un clic règle l’année et les mois.'],
                    ['Année et mois', 'Vous pouvez choisir plusieurs mois. Toutes les cartes et tous les graphiques n’utilisent que la période sélectionnée.'],
                    ['Compte, catégorie, sous-catégorie', 'Restreignent les données à un compte ou un poste. La liste des sous-catégories dépend de la catégorie choisie.'],
                    ['La note contient', 'Recherche dans le texte de la note, par exemple le nom d’un magasin.'],
                    ['Réinitialiser', 'Remet tous les filtres à leurs valeurs par défaut.'],
                    ['Mois / Année', 'Bascule le regroupement des graphiques entre mois et années.']
                ] },
                { k: 'kpi', t: 'Cartes principales', items: [
                    ['Revenus (total)', 'Revenus totaux de la période. Le badge dans le coin compare les revenus depuis le début de l’année avec toute l’année précédente.'],
                    ['Dépenses (total)', 'Dépenses totales de la période et leur part des revenus.'],
                    ['Solde', 'Revenus moins dépenses. En dessous, le taux d’épargne : la part des revenus que vous avez gardée.'],
                    ['Épargne', 'Montant net mis de côté sur le compte Euro (épargne en espèces) : virements vers ce compte moins virements depuis ce compte.'],
                    ['Moyennes mensuelles', 'Revenu moyen et dépense moyenne par mois sur la période sélectionnée.'],
                    ['Épargne de précaution', 'Combien de mois votre argent disponible tient avec les dépenses moyennes. L’objectif courant est de 3 à 6 mois.']
                ] },
                { k: 'assets', t: 'Banques et actifs', items: [
                    ['Cartes bancaires', 'À droite des cartes principales. Sans réglage, il s’agit de monobank et DKB : solde, entrées et sorties moyennes mensuelles et quotidiennes, et un mini-graphique. Pour monobank, le solde est affiché en hryvnias et en euros au taux actuel. Les comptes à afficher et leur apparence se règlent dans les Paramètres.'],
                    ['Actifs', 'Lignes avec le montant de chaque groupe : espèces, euro, dollar, dépôt, crypto, métaux, trading et celles que vous ajoutez. Le total est en haut avec « Disponible » en dessous. Le pourcentage à côté d’une ligne est sa part de votre patrimoine. Les lignes se modifient dans les Paramètres. La flèche à côté du titre replie la carte ; un clic sur le titre affiche le graphique.'],
                    ['Biens et dettes', 'Si des dettes sont ajoutées, « Biens … · Dettes … » apparaît sous le total. Le total représente alors la valeur nette : biens moins dettes.'],
                    ['Deuxième ligne sous un montant', 'Certaines lignes affichent une indication : gain ou perte (crypto, métaux au prix du marché), intérêts courus et jours restants d’un dépôt, date d’évaluation d’un actif manuel, mois restants d’une dette. L’orange signifie qu’il faut mettre quelque chose à jour.'],
                    ['Interrupteur « Disponible »', 'Le plus ou le moins à côté de chaque ligne. Une ligne activée compte dans le « Disponible » et l’épargne de précaution. Par exemple, désactivez le dépôt si cet argent est bloqué. Les nouvelles lignes, les actifs manuels et les dettes sont désactivés par défaut.'],
                    ['Total incomplet', 'Si une devise n’a pas de taux de change, un avertissement avec les lignes concernées apparaît sous le total. « Actualiser les taux » aide.'],
                    ['Retrait d’espèces', 'Combien d’espèces ont été retirées des cartes monobank et DKB sur la période.']
                ] },
                { k: 'charts', t: 'Graphiques et tendances', items: [
                    ['Tendances — revenus/dépenses', 'Barres par mois ou par année plus une moyenne mobile (MM). La fenêtre MM définit combien de mois sont lissés.'],
                    ['Salaires et prestations', 'Courbes séparées pour le salaire A, le salaire L et les prestations sociales.'],
                    ['Flux de trésorerie cumulé', 'Comment évolue dans le temps le cumul des revenus moins les dépenses.'],
                    ['Cascade', 'Un bouton sur le graphique bascule vers une cascade : comment chaque poste ajoute ou retire de l’argent.'],
                    ['Projection', 'Prolonge la tendance linéaire des derniers mois. L’horizon définit jusqu’où, la fenêtre de tendance combien de mois récents sont utilisés. C’est un repère, pas une promesse.'],
                    ['Revenus et dépenses par catégorie', 'Total et moyenne mensuelle par catégorie. Cliquez sur une catégorie de dépenses pour voir ses sous-catégories ; « ← Retour » revient en arrière.'],
                    ['Infobulles', 'Survolez n’importe quel point ou barre pour voir les montants exacts.']
                ] },
                { k: 'spend', t: 'Analyse des dépenses', items: [
                    ['Plus grosses dépenses', 'Les plus grosses transactions individuelles de la période. Un clic sur une ligne l’affiche dans le tableau des transactions.'],
                    ['Valeurs atypiques par catégorie', 'Transactions d’au moins trois fois la moyenne de leur catégorie. La catégorie doit compter au moins 3 transactions.'],
                    ['Dépenses récurrentes', 'Paiements avec la même catégorie, sous-catégorie et le même montant sur au moins deux mois : abonnements, loyer, assurances. Leur part de toutes les dépenses est affichée.']
                ] },
                { k: 'goals', t: 'Budgets et objectifs', items: [
                    ['Budgets mensuels', 'À côté du graphique des dépenses par catégorie. Saisissez une limite mensuelle par catégorie et le tableau de bord indique quelle part du budget est utilisée.'],
                    ['Réel / Objectif', 'Compare les revenus et dépenses réels aux objectifs. Vous saisissez l’objectif de revenus ; l’objectif de dépenses est égal à la somme des budgets mensuels.'],
                    ['Objectif financier', 'Vous pouvez avoir plusieurs objectifs : passez de l’un à l’autre avec les onglets en haut de la carte, « + » en ajoute un. Pour chacun, saisissez un nom, un montant et éventuellement une date. Le tableau de bord affiche la progression, ce qui reste, combien mettre de côté chaque mois, votre rythme moyen sur 12 mois et quand vous atteindrez l’objectif à ce rythme.'],
                    ['Progression basée sur', '« Tous les actifs » ou « Disponible ». « Tous les actifs » exclut par défaut les actifs manuels (appartement, voiture) et les dettes, pour que l’objectif suive de l’argent réel. L’interrupteur « Inclure les actifs et dettes manuels » de l’éditeur d’objectif change cela.']
                ] },
                { k: 'tx', t: 'Transactions', items: [
                    ['Tableau', 'Toutes les transactions des filtres actuels : date, compte, catégorie, type, montant. Seule une partie est affichée au début ; « Tout afficher » déplie la liste.'],
                    ['Filtre en un clic', 'Un clic sur une valeur du tableau (compte, catégorie, etc.) filtre tout le tableau de bord sur cette valeur. Cliquez à nouveau pour l’effacer.']
                ] },
                { k: 'calendar', t: 'Calendrier', items: [
                    ['Vue par jour', 'Chaque jour affiche ses revenus et dépenses. Cliquez sur un jour pour lister ses transactions à droite.'],
                    ['Navigation', 'Les flèches passent d’un mois à l’autre, un clic sur le nom du mois bascule vers la vue annuelle, le bouton à point revient à aujourd’hui.'],
                    ['Jours fériés', 'Les jours fériés du Land principal sont en rouge avec un point. Ceux qui ne s’appliquent que dans certaines communes de ce Land, ainsi que ceux des Länder supplémentaires, sont plus pâles avec un point creux ; survolez pour voir le nom et le Land. Les Länder se règlent dans Paramètres → « Région ». Les numéros de semaine sont à gauche.']
                ] },
                { k: 'car', t: 'Voiture', items: [
                    ['Dépenses de la voiture', 'Collectées automatiquement à partir des catégories de dépenses : carburant, réparation et entretien, pneus, assurance, taxe, stationnement, lavage, amendes, accessoires.'],
                    ['Structure et évolution', 'Un anneau des parts et un graphique par mois ou par année, avec la moyenne mensuelle et le poste le plus important.'],
                    ['Prix des carburants', 'Les prix moyens du Land principal (Paramètres → « Région ») sont récupérés automatiquement et considérés comme actuels pendant 6 heures. La liste au-dessus des prix permet de consulter un autre Land (★ marque le principal) ; chaque Land a son propre cache. Un clic sur une carte ouvre la page des prix de ce Land. Si le site est indisponible, saisissez les prix manuellement. Avec une clé Tankerkönig dans les Paramètres, une ligne « À proximité » suit : le prix moyen des stations ouvertes dans le rayon autour de votre lieu et la station la moins chère (un clic l’ouvre sur la carte). Ces prix se mettent à jour à l’ouverture du tableau de bord et au plus toutes les 15 minutes ; le bouton ⟳ actualise tout de suite.'],
                    ['Données du véhicule', 'Le kilométrage, la consommation, l’autonomie et l’entretien apparaissent après l’import des données du véhicule.']
                ] },
                { k: 'salary', t: 'Fiches de paie', items: [
                    ['Import PDF', 'Chargez une fiche de paie PDF (formats DATEV et Agenda LOHN). Vous pouvez choisir plusieurs fichiers à la fois, et un PDF de plusieurs mois (une page par mois) les importe tous. Les scans sont reconnus automatiquement. Réimporter le même mois avec les mêmes montants remplace l’ancienne fiche au lieu d’ajouter une copie.'],
                    ['Ce que vous voyez', 'Brut, impôts, cotisations sociales, net et versement. Répartition par type de rémunération, évolution mensuelle et cumuls depuis le début de l’année.'],
                    ['Période', 'Le sélecteur « Mois / Période » en haut. En mode Période, choisissez « du … au … » ou un bouton rapide (« Cette année », « Année dernière », « 12 derniers mois », « Tous ») : Aperçu, Éléments de rémunération et Retenues affichent alors les totaux de ces mois, avec le nombre de fiches et la moyenne mensuelle sous le sélecteur. Tendances met la période en évidence. Le relevé des gains affiche toujours les cumuls annuels de la dernière fiche.'],
                    
                    ['Personne A / L', 'Chaque fiche appartient à la personne A ou L. Le sélecteur A/L à côté du bouton d’import décide à qui les nouveaux fichiers sont attribués. Le filtre « A / L / Les deux » en haut affiche les fiches d’une personne ou des deux ensemble (Tendances additionne alors le foyer par mois). La personne se change dans l’onglet « Fiches de paie » en cliquant sur la lettre. Les fiches de A et L du même mois ne se remplacent jamais.'],
                    ['Gestion', 'Ouvrez chaque fiche séparément ou supprimez-la (avec confirmation). Les fiches de paie sont stockées uniquement dans ce navigateur.']
                ] },
                { k: 'phone', t: 'Sur téléphone', items: [
                    ['Barre inférieure', 'Aperçu, Dépenses, Tendances, Actifs, Plus. Chaque onglet affiche sa partie du tableau de bord.'],
                    ['Onglet « Plus »', 'Les boutons de l’en-tête dans les mêmes groupes, plus Calendrier, Voiture, Fiches de paie, Transactions, le guide et Paramètres.'],
                    ['Mois et flèches', 'Le sélecteur Mois/Année et les flèches ‹ › au-dessus des cartes changent rapidement la période.'],
                    ['Filtres', 'S’ouvrent depuis le bas sous forme de panneau. Fermez avec « Fermer » ou en touchant à l’extérieur.']
                ] },
                { k: 'data', t: 'Données et confidentialité', items: [
                    ['Où sont les données', 'Uniquement dans ce navigateur sur cet appareil. Rien n’est envoyé à des serveurs, sauf les requêtes de taux de change, du prix du bitcoin et des prix des carburants.'],
                    ['Autre navigateur ou appareil', 'Importez-y à nouveau le même fichier Excel et transférez les paramètres avec une sauvegarde (Paramètres → « Sauvegarde des paramètres »).'],
                    ['Paramètres', 'Le thème, la langue, la devise, les budgets, les objectifs et tout le panneau des paramètres sont mémorisés automatiquement.'],
                    ['Mode confidentialité', 'La touche P floute tous les montants à l’écran et les réaffiche (voir « Paramètres »).']
                ] }
            ]
        },
        it: {
            title: 'Come usare la dashboard',
            sub: 'Guida dettagliata a ogni sezione',
            close: 'Chiudi',
            toc: 'Indice',
            quick: 'Avvio rapido',
            quickSteps: [
                'Premi il pulsante di importazione (un foglio con una freccia, il primo nell’intestazione) e scegli il file Excel con le transazioni.',
                'Apri «Filtri» e scegli un periodo: questo mese, gli ultimi 3 mesi, un anno o tutti i dati.',
                'Leggi le schede in alto, i grafici sotto e la tabella delle transazioni. Un clic su una barra o una riga filtra subito i dati.'
            ],
            sections: [
                { k: 'start', t: 'Importazione dei dati', items: [
                    ['Pulsante di importazione', 'Il primo pulsante della fila sotto il logo. Accetta .xlsx e .xls. Prima di sostituire i dati la dashboard mostra un resoconto: righe accettate, righe rifiutate e discrepanze negli importi. I dati vengono sostituiti solo dopo la tua conferma.'],
                    ['Colonne richieste', 'Data (Period), conto (Accounts), categoria, sottocategoria, nota, tipo di transazione (Income/Expense), valuta, importo e importo in EUR. I nomi delle colonne possono essere in inglese, ucraino, russo o tedesco.'],
                    ['Tipi di transazione', 'Entrata, uscita, trasferimento in entrata (Transfer-In) e trasferimento in uscita (Transfer-Out). Le righe «Balance» vengono ignorate in tutti i totali.'],
                    ['Annulla importazione', 'Prima di ogni importazione viene fatto un backup dei dati precedenti. Se qualcosa va storto, premi «Annulla importazione» nella riga di stato dei dati in fondo alla pagina.']
                ] },
                { k: 'header', t: 'Intestazione e pulsanti', items: [
                    ['Gruppi di pulsanti', 'I pulsanti sotto il logo formano quattro gruppi con uno spazio maggiore tra loro: Dati (importazione, aggiornamento cambi), Sezioni (auto, buste paga, calendario), Regione (lingua, valuta), Vista (tema, schermo intero, impostazioni).'],
                    ['Logo', 'Apre questa guida. Accanto c’è la data dell’ultima transazione del file («al»).'],
                    ['Importa', 'Un foglio con una freccia verso l’alto (vedi «Importazione dei dati»).'],
                    ['Aggiorna cambi', 'Recupera l’ultimo cambio EUR/UAH da monobank. Il suggerimento del pulsante indica se il cambio è aggiornato e quando è stato aggiornato.'],
                    ['Auto', 'Una finestra separata con le spese dell’auto (vedi «Auto»).'],
                    ['Buste paga', 'Una finestra separata per le buste paga PDF (vedi «Buste paga»).'],
                    ['Calendario', 'Transazioni per giorno con le festività del Land scelto (Impostazioni → «Regione»).'],
                    ['Lingua', 'UA, DE, EN, PL, ES, FR o IT. Cambia tutte le etichette e il formato di date e numeri.'],
                    ['Valuta', 'EUR, USD o UAH. Tutti gli importi vengono convertiti nella valuta scelta.'],
                    ['Tema', 'Passa da scuro a chiaro. La scelta viene ricordata.'],
                    ['Schermo intero', 'Espande la dashboard a tutto lo schermo. Il tasto F fa lo stesso.'],
                    ['Impostazioni (cursori)', 'Apre il pannello delle impostazioni (vedi «Impostazioni»).']
                ] },
                { k: 'settings', t: 'Impostazioni', items: [
                    ['Come aprirle', 'Il pulsante con i cursori a destra dell’intestazione; sul telefono, la scheda «Altro» → «Impostazioni». L’elenco delle sezioni è a sinistra del pannello. Le modifiche si applicano e si salvano subito; non c’è un pulsante «Salva» separato.'],
                    ['Carte e conti', 'Quali conti compaiono come carte bancarie a destra (fino a 6), in che ordine, con quale nome, sottotitolo e design (8 modelli o colori personalizzati). Il saldo della carta deriva dai movimenti del conto in Excel. Se la valuta del conto è diversa da quella della dashboard, il numero grande è il saldo nella valuta del conto e sotto compare nella valuta della dashboard.'],
                    ['Carta fuori dalle Attività', 'Se il conto di una carta non fa parte di nessuna riga delle Attività, il suo editor offre «Conta nel totale delle Attività». Il più sulla carta stessa la aggiunge a «Disponibile».'],
                    ['Righe delle Attività', 'Per ogni riga: nome, icona, tipo, valuta, link e quali conti Excel include (per esempio «Contanti» = Contanti + Portafoglio). Le righe si possono nascondere, riordinare e aggiungere per qualsiasi conto. Una riga nascosta non conta né nel totale né in «Disponibile». Le righe predefinite si possono nascondere ma non eliminare. «Ripristina le Attività predefinite» azzera tutto. «Nascondi le righe con importo zero» toglie le righe vuote.'],
                    ['Tipi di riga', 'Contanti, Banca, Metalli, Investimenti: importo dalla colonna EUR. Valuta: importo nella valuta della riga, convertito per il totale. Deposito: come Valuta, un saldo negativo viene mostrato come 0. Cripto: quantità BTC × BTC/USDT (le impostazioni bitcoin sono nel pulsante della riga nelle Attività).'],
                    ['Attività manuale', 'Un appartamento, un’auto, denaro prestato a qualcuno: tutto ciò che non è in Excel. Usa «+ Attività manuale». Aggiungi una o più valutazioni «data + importo»; si usa l’ultima fino a oggi. L’ammortamento in % annuo riduce l’importo nel tempo (utile per un’auto). Se la valutazione ha più di 6 mesi, sotto l’importo compare «da aggiornare».'],
                    ['Debito', 'Un prestito o un pagamento rateale, «+ Debito». Mostrato in rosso con il segno meno e sottratto dal totale delle Attività. «Secondo il piano di rimborso»: importo, tasso, rata mensile e data di inizio; il saldo viene calcolato e sotto compaiono i mesi rimanenti. «Secondo il conto Excel»: saldo = importo del prestito meno tutto ciò che è stato versato sui conti scelti (i tuoi pagamenti). Il piano non conosce i rimborsi anticipati; usa la modalità Excel o aggiorna importo e data di inizio.'],
                    ['Metalli a prezzo di mercato', 'Nella riga dei metalli attiva «Valore a prezzo di mercato» e inserisci il peso in grammi, il prezzo al grammo e la sua valuta. L’importo Excel è considerato il prezzo di acquisto; guadagno o perdita compaiono sotto l’importo. La data del prezzo si imposta automaticamente quando cambi il prezzo; dopo un mese la riga chiede di aggiornarlo.'],
                    ['Interessi del deposito', 'Nella riga del deposito attiva «Matura interessi»: tasso, imposta sugli interessi, date di inizio e fine, capitalizzazione mensile o a scadenza. Il saldo Excel è il capitale; il totale include anche gli interessi maturati a oggi al netto delle imposte. Sotto l’importo compaiono i giorni rimanenti e la riga viene evidenziata 7 giorni prima della fine. I versamenti durante la durata maturano interessi come se fossero presenti dalla data di inizio.'],
                    ['Interessi già in Excel', 'Se registri già gli interessi in Excel, attiva «Registro già gli interessi in Excel» per non contarli due volte. I giorni rimanenti restano visibili.'],
                    ['Regione', 'Il Land principale determina le festività del calendario e i prezzi medi del carburante nella finestra Auto. Predefinito: Assia. Fino a due Land aggiuntivi aggiungono le loro festività al calendario, più tenui e con il codice del Land. Lì puoi anche inserire una chiave Tankerkönig e un luogo (predefinito Wiesbaden con un raggio di 5 km); la finestra Auto mostrerà allora anche i prezzi dei distributori nelle vicinanze. La chiave resta solo in questo browser e non è inclusa nel backup delle impostazioni.'],
                    ['Visualizzazione importi', '0, 1 o 2 decimali e abbreviazione degli importi grandi (da 10.000: 12,3 mila, 1,25 Mln). Gli assi dei grafici usano sempre numeri interi.'],
                    ['Modalità privacy', 'Sfoca tutti gli importi, utile quando mostri lo schermo ad altri. Attivala qui, con il tasto P o automaticamente all’apertura della dashboard («Attiva all’apertura della dashboard»). Finché è attiva, sullo schermo è visibile un indicatore.'],
                    ['Backup', 'L’esportazione salva tutte le impostazioni in un unico file .json: obiettivi, budget, filtri, carte, righe delle Attività, tema. Le transazioni Excel non sono incluse. L’importazione dal file porta le impostazioni su un altro browser o dispositivo.']
                ] },
                { k: 'filters', t: 'Filtri e periodo', items: [
                    ['Pulsante «Filtri»', 'Apre il pannello dei filtri. Chiudilo facendo clic fuori, con «Chiudi» o con Esc.'],
                    ['Periodi rapidi', 'Questo mese, Ultimi 3 mesi, Da inizio anno, Anno scorso, Tutti i dati. Un clic imposta anno e mesi.'],
                    ['Anno e mesi', 'Puoi scegliere più mesi. Tutte le schede e i grafici usano solo il periodo selezionato.'],
                    ['Conto, categoria, sottocategoria', 'Restringono i dati a un conto o a una voce. L’elenco delle sottocategorie dipende dalla categoria scelta.'],
                    ['La nota contiene', 'Cerca nel testo della nota, per esempio il nome di un negozio.'],
                    ['Azzera', 'Riporta tutti i filtri ai valori predefiniti.'],
                    ['Mese / Anno', 'Cambia il raggruppamento dei grafici tra mesi e anni.']
                ] },
                { k: 'kpi', t: 'Schede principali', items: [
                    ['Entrate (totale)', 'Entrate totali del periodo. Il badge nell’angolo confronta le entrate da inizio anno con l’intero anno precedente.'],
                    ['Uscite (totale)', 'Uscite totali del periodo e la loro quota sulle entrate.'],
                    ['Saldo', 'Entrate meno uscite. Sotto c’è il tasso di risparmio: la quota delle entrate che hai conservato.'],
                    ['Risparmi', 'Importo netto messo da parte sul conto Euro (risparmio in contanti): trasferimenti verso di esso meno trasferimenti da esso.'],
                    ['Medie mensili', 'Entrata media e uscita media al mese nel periodo selezionato.'],
                    ['Fondo di emergenza', 'Quanti mesi dura il denaro disponibile con la spesa media. Un obiettivo comune è 3–6 mesi.']
                ] },
                { k: 'assets', t: 'Banche e attività', items: [
                    ['Carte bancarie', 'A destra delle schede principali. Senza impostazioni sono monobank e DKB: saldo, entrate e uscite medie mensili e giornaliere e un mini grafico. Per monobank il saldo è mostrato in grivnie e in euro al cambio attuale. Quali conti mostrare e come si imposta nelle Impostazioni.'],
                    ['Attività', 'Righe con l’importo di ogni gruppo: contanti, euro, dollaro, deposito, cripto, metalli, trading e quelle che aggiungi. Il totale è in alto con «Disponibile» sotto. La percentuale accanto a una riga è la sua quota del patrimonio. Le righe si modificano nelle Impostazioni. La freccia accanto al titolo comprime la scheda; un clic sul titolo mostra il grafico.'],
                    ['Beni e debiti', 'Se sono stati aggiunti debiti, sotto il totale compare «Beni … · Debiti …». Il totale indica allora il patrimonio netto: beni meno debiti.'],
                    ['Seconda riga sotto un importo', 'Alcune righe mostrano un’indicazione: guadagno o perdita (cripto, metalli a prezzo di mercato), interessi maturati e giorni rimanenti di un deposito, data di valutazione di un’attività manuale, mesi rimanenti di un debito. L’arancione indica che qualcosa va aggiornato.'],
                    ['Interruttore «Disponibile»', 'Il più o il meno accanto a ogni riga. Una riga attiva conta in «Disponibile» e nel fondo di emergenza. Per esempio, disattiva il deposito se quel denaro è vincolato. Le nuove righe, le attività manuali e i debiti sono disattivati per impostazione predefinita.'],
                    ['Totale incompleto', 'Se una valuta non ha un cambio, sotto il totale compare un avviso con le righe interessate. «Aggiorna cambi» aiuta.'],
                    ['Prelievo di contanti', 'Quanti contanti sono stati prelevati dalle carte monobank e DKB nel periodo.']
                ] },
                { k: 'charts', t: 'Grafici e tendenze', items: [
                    ['Tendenze — entrate/uscite', 'Barre per mese o anno più una media mobile (MM). La finestra MM stabilisce quanti mesi vengono smussati.'],
                    ['Stipendi e prestazioni', 'Linee separate per stipendio A, stipendio L e prestazioni sociali.'],
                    ['Flusso di cassa cumulato', 'Come cambia nel tempo il totale progressivo di entrate meno uscite.'],
                    ['Cascata', 'Un pulsante sul grafico passa a una cascata: come ogni voce aggiunge o toglie denaro.'],
                    ['Previsione', 'Prolunga la tendenza lineare degli ultimi mesi. L’orizzonte stabilisce fin dove, la finestra della tendenza quanti mesi recenti vengono usati. È un’indicazione, non una promessa.'],
                    ['Entrate e uscite per categoria', 'Totale e media mensile per categoria. Fai clic su una categoria di spesa per vederne le sottocategorie; «← Indietro» torna indietro.'],
                    ['Suggerimenti', 'Passa il cursore su qualsiasi punto o barra per vedere gli importi esatti.']
                ] },
                { k: 'spend', t: 'Analisi delle spese', items: [
                    ['Spese maggiori', 'Le singole transazioni più grandi del periodo. Un clic su una riga la mostra nella tabella delle transazioni.'],
                    ['Anomalie per categoria', 'Transazioni pari ad almeno tre volte la media della loro categoria. La categoria deve avere almeno 3 transazioni.'],
                    ['Spese ricorrenti', 'Pagamenti con stessa categoria, sottocategoria e importo in almeno due mesi: abbonamenti, affitto, assicurazioni. Viene mostrata la loro quota su tutte le spese.']
                ] },
                { k: 'goals', t: 'Budget e obiettivi', items: [
                    ['Budget mensili', 'Accanto al grafico delle uscite per categoria. Inserisci un limite mensile per categoria e la dashboard mostra quanto budget è stato usato.'],
                    ['Effettivo / Obiettivo', 'Confronta entrate e uscite effettive con gli obiettivi. L’obiettivo di entrata lo inserisci tu; quello di uscita è la somma dei budget mensili.'],
                    ['Obiettivo finanziario', 'Puoi avere più obiettivi: passa dall’uno all’altro con le schede in alto nella scheda, «+» ne aggiunge uno. Per ciascuno inserisci un nome, un importo e, se vuoi, una data. La dashboard mostra l’avanzamento, quanto manca, quanto mettere da parte ogni mese, il tuo ritmo medio su 12 mesi e quando raggiungerai l’obiettivo a quel ritmo.'],
                    ['Avanzamento basato su', '«Tutte le attività» o «Disponibile». «Tutte le attività» esclude per impostazione predefinita le attività manuali (appartamento, auto) e i debiti, così l’obiettivo segue denaro reale. L’interruttore «Includi attività e debiti manuali» nell’editor dell’obiettivo lo cambia.']
                ] },
                { k: 'tx', t: 'Transazioni', items: [
                    ['Tabella', 'Tutte le transazioni per i filtri attuali: data, conto, categoria, tipo, importo. All’inizio se ne vede solo una parte; «Mostra tutto» espande l’elenco.'],
                    ['Filtro con un clic', 'Un clic su un valore della tabella (conto, categoria e così via) filtra l’intera dashboard su quel valore. Fai di nuovo clic per rimuoverlo.']
                ] },
                { k: 'calendar', t: 'Calendario', items: [
                    ['Vista giornaliera', 'Ogni giorno mostra le sue entrate e uscite. Fai clic su un giorno per elencarne le transazioni a destra.'],
                    ['Navigazione', 'Le frecce passano da un mese all’altro, un clic sul nome del mese passa alla vista annuale, il pulsante con il punto torna a oggi.'],
                    ['Festività', 'Le festività del Land principale sono in rosso con un punto. Quelle valide solo in alcuni comuni di quel Land e quelle dei Land aggiuntivi sono più tenui con un punto vuoto; passa il cursore per vedere nome e Land. I Land si impostano in Impostazioni → «Regione». I numeri di settimana sono a sinistra.']
                ] },
                { k: 'car', t: 'Auto', items: [
                    ['Spese dell’auto', 'Raccolte automaticamente dalle categorie di spesa: carburante, riparazione e manutenzione, pneumatici, assicurazione, bollo, parcheggio, lavaggio, multe, accessori.'],
                    ['Struttura e andamento', 'Un grafico ad anello delle quote e un grafico per mese o anno, con la media mensile e la voce maggiore.'],
                    ['Prezzi del carburante', 'I prezzi medi del Land principale (Impostazioni → «Regione») vengono recuperati automaticamente e considerati aggiornati per 6 ore. L’elenco sopra i prezzi permette di vedere un altro Land (★ indica quello principale); ogni Land ha la propria cache. Un clic su una scheda apre la pagina dei prezzi di quel Land. Se il sito non è disponibile, inserisci i prezzi manualmente. Con una chiave Tankerkönig nelle Impostazioni segue una riga «Nelle vicinanze»: il prezzo medio dei distributori aperti nel raggio attorno al tuo luogo e il più economico (un clic lo apre sulla mappa). Questi prezzi si aggiornano all’apertura della dashboard e al massimo ogni 15 minuti; il pulsante ⟳ li aggiorna subito.'],
                    ['Dati del veicolo', 'Chilometraggio, consumo, autonomia e manutenzione compaiono dopo l’importazione dei dati del veicolo.']
                ] },
                { k: 'salary', t: 'Buste paga', items: [
                    ['Importazione PDF', 'Carica una busta paga PDF (formati DATEV e Agenda LOHN). Puoi scegliere più file insieme, e un PDF con più mesi (una pagina per mese) li importa tutti. Le scansioni vengono riconosciute automaticamente. Reimportare lo stesso mese con gli stessi importi sostituisce la vecchia busta paga invece di aggiungerne una copia.'],
                    ['Cosa vedi', 'Lordo, imposte, contributi sociali, netto e accredito. Ripartizione per tipo di voce, andamento mensile e totali da inizio anno.'],
                    ['Periodo', 'Il selettore «Mese / Periodo» in alto. In modalità Periodo scegli «dal … al …» o un pulsante rapido («Quest’anno», «Anno scorso», «Ultimi 12 mesi», «Tutti»): Panoramica, Voci retributive e Trattenute mostrano allora i totali di quei mesi, con il numero di buste paga e la media mensile sotto il selettore. Tendenze evidenzia il periodo. Il prospetto dei compensi mostra sempre i totali da inizio anno dell’ultima busta paga.'],
                    
                    ['Persona A / L', 'Ogni busta paga appartiene alla persona A o L. Il selettore A/L accanto al pulsante di importazione decide a chi vengono assegnati i nuovi file. Il filtro «A / L / Entrambi» in alto mostra le buste paga di una persona o di entrambe insieme (Tendenze somma allora il nucleo familiare per mese). La persona si cambia nella scheda «Buste paga» facendo clic sulla lettera. Le buste paga di A e L dello stesso mese non si sostituiscono mai.'],
                    ['Gestione', 'Apri ogni busta paga singolarmente o eliminala (con conferma). Le buste paga sono salvate solo in questo browser.']
                ] },
                { k: 'phone', t: 'Sul telefono', items: [
                    ['Barra inferiore', 'Panoramica, Spese, Tendenze, Attività, Altro. Ogni scheda mostra la sua parte della dashboard.'],
                    ['Scheda «Altro»', 'I pulsanti dell’intestazione negli stessi gruppi, più Calendario, Auto, Buste paga, Transazioni, la guida e Impostazioni.'],
                    ['Mese e frecce', 'Il selettore Mese/Anno e le frecce ‹ › sopra le schede cambiano rapidamente il periodo.'],
                    ['Filtri', 'Si aprono dal basso come pannello. Chiudi con «Chiudi» o toccando fuori.']
                ] },
                { k: 'data', t: 'Dati e privacy', items: [
                    ['Dove sono i dati', 'Solo in questo browser su questo dispositivo. Nulla viene inviato ai server, tranne le richieste di cambi, del prezzo del bitcoin e dei prezzi del carburante.'],
                    ['Altro browser o dispositivo', 'Importa di nuovo lì lo stesso file Excel e trasferisci le impostazioni con un backup (Impostazioni → «Backup delle impostazioni»).'],
                    ['Impostazioni', 'Tema, lingua, valuta, budget, obiettivi e tutto il pannello delle impostazioni vengono ricordati automaticamente.'],
                    ['Modalità privacy', 'Il tasto P sfoca tutti gli importi sullo schermo e li mostra di nuovo (vedi «Impostazioni»).']
                ] }
            ]
        }
    };
    const GuideIcon = ({ k }) => React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
        React.createElement("path", { d: GUIDE_ICONS[k] || GUIDE_ICONS.data }));
    // Public build: no Car and Payslips windows, bank cards and charts come from the user's PFinance data.
    const GUIDE_PUBLIC = {
        uk: { start: 'Натисни кнопку-хмарку «Дані з PFinance» і увійди своїм акаунтом PFinance: записи, рахунки, бюджети й цілі підтягнуться самі. Або імпортуй Excel-файл кнопкою імпорту.', rates: 'Підтягує свіжі курси валют. Підказка на кнопці показує, чи курси актуальні і коли їх оновлено.', cards: 'Праворуч від основних карток: твої рахунки-картки й банківські рахунки з PFinance (до трьох) — залишок, середні надходження й витрати на місяць і на день та міні-графік. Які рахунки показувати і як, задається в Налаштування → Картки й рахунки.', incT: 'Доходи за категоріями', inc: 'Окремі лінії для трьох найбільших категорій доходів по місяцях.', region: 'Основна земля визначає державні свята в календарі. До двох додаткових земель додають у календар свої свята, блідіше й з кодом землі.' },
        en: { start: 'Press the cloud button “Data from PFinance” and sign in with your PFinance account: records, accounts, budgets and goals load by themselves. Or import an Excel file with the import button.', rates: 'Fetches the latest exchange rates. The button tooltip shows whether the rates are fresh and when they were updated.', cards: 'To the right of the main cards: your card and bank accounts from PFinance (up to three) with balance, average monthly and daily in- and outflow and a mini chart. Settings → Cards & accounts sets which accounts show and how.', incT: 'Income by category', inc: 'Separate lines for the three largest income categories by month.', region: 'The main state sets the public holidays in the calendar. Up to two extra states add their holidays to the calendar, fainter and with the state code.' },
        de: { start: 'Drücke die Wolken-Taste „Daten aus PFinance“ und melde dich mit deinem PFinance-Konto an: Buchungen, Konten, Budgets und Ziele werden automatisch geladen. Oder importiere eine Excel-Datei mit der Import-Taste.', rates: 'Holt die aktuellen Wechselkurse. Der Tooltip zeigt, ob die Kurse aktuell sind und wann sie aktualisiert wurden.', cards: 'Rechts neben den Hauptkarten: deine Karten- und Bankkonten aus PFinance (bis zu drei) mit Saldo, durchschnittlichen monatlichen und täglichen Ein- und Ausgängen und einem Mini-Diagramm. Welche Konten und wie, legst du unter Einstellungen → Karten & Konten fest.', incT: 'Einnahmen nach Kategorie', inc: 'Eigene Linien für die drei größten Einnahmekategorien pro Monat.', region: 'Das Hauptland bestimmt die Feiertage im Kalender. Bis zu zwei weitere Länder fügen dem Kalender ihre Feiertage hinzu, blasser und mit Länderkürzel.' },
        pl: { start: 'Naciśnij przycisk z chmurką „Dane z PFinance” i zaloguj się kontem PFinance: zapisy, konta, budżety i cele wczytają się same. Albo zaimportuj plik Excel przyciskiem importu.', rates: 'Pobiera najnowsze kursy walut. Podpowiedź przycisku pokazuje, czy kursy są świeże i kiedy je zaktualizowano.', cards: 'Na prawo od głównych kart: twoje konta kartowe i bankowe z PFinance (do trzech) z saldem, średnimi miesięcznymi i dziennymi wpływami i wydatkami oraz mini wykresem. Które konta i jak, ustawisz w Ustawienia → Karty i konta.', incT: 'Przychody według kategorii', inc: 'Osobne linie dla trzech największych kategorii przychodów w miesiącach.', region: 'Główny land wyznacza święta w kalendarzu. Do dwóch dodatkowych landów dodaje swoje święta do kalendarza, bledsze i z kodem landu.' },
        es: { start: 'Pulsa el botón de nube «Datos de PFinance» e inicia sesión con tu cuenta de PFinance: registros, cuentas, presupuestos y objetivos se cargan solos. O importa un archivo Excel con el botón de importar.', rates: 'Obtiene los últimos tipos de cambio. La información del botón indica si los tipos están actualizados y cuándo se actualizaron.', cards: 'A la derecha de las tarjetas principales: tus cuentas de tarjeta y bancarias de PFinance (hasta tres) con saldo, entradas y salidas medias mensuales y diarias y un minigráfico. Qué cuentas y cómo se elige en Ajustes → Tarjetas y cuentas.', incT: 'Ingresos por categoría', inc: 'Líneas separadas para las tres mayores categorías de ingresos por mes.', region: 'El estado principal define los festivos del calendario. Hasta dos estados adicionales añaden sus festivos, más tenues y con el código del estado.' },
        fr: { start: 'Appuie sur le bouton nuage « Données de PFinance » et connecte-toi avec ton compte PFinance : opérations, comptes, budgets et objectifs se chargent tout seuls. Ou importe un fichier Excel avec le bouton d’import.', rates: 'Récupère les derniers taux de change. L’infobulle du bouton indique si les taux sont récents et quand ils ont été mis à jour.', cards: 'À droite des cartes principales : vos comptes carte et bancaires de PFinance (jusqu’à trois) avec solde, entrées et sorties moyennes mensuelles et quotidiennes et un mini-graphique. Les comptes affichés se règlent dans Paramètres → Cartes et comptes.', incT: 'Revenus par catégorie', inc: 'Courbes séparées pour les trois plus grandes catégories de revenus par mois.', region: 'Le Land principal définit les jours fériés du calendrier. Jusqu’à deux Länder supplémentaires ajoutent leurs jours fériés, plus pâles et avec le code du Land.' },
        it: { start: 'Premi il pulsante a nuvola «Dati da PFinance» e accedi con il tuo account PFinance: movimenti, conti, budget e obiettivi si caricano da soli. Oppure importa un file Excel con il pulsante di importazione.', rates: 'Recupera gli ultimi cambi. Il suggerimento del pulsante indica se i cambi sono aggiornati e quando sono stati aggiornati.', cards: 'A destra delle schede principali: i tuoi conti carta e bancari di PFinance (fino a tre) con saldo, entrate e uscite medie mensili e giornaliere e un mini grafico. Quali conti mostrare si sceglie in Impostazioni → Carte e conti.', incT: 'Entrate per categoria', inc: 'Linee separate per le tre maggiori categorie di entrate per mese.', region: 'Il Land principale determina le festività nel calendario. Fino a due Länder aggiuntivi aggiungono le loro festività, più tenui e con il codice del Land.' },
    };
    // Public build: names of the removed windows (Car, payslips) disappear from lists like «(Auto, Gehaltsabrechnungen, Kalender)»
    function pfGuideDrop(d, gone) {
        let out = String(d);
        for (const g of gone)
            out = out.split(g + ', ').join('').split(', ' + g).join('');
        return out;
    }
    function pfGuideFor(lang) {
        const G = GUIDE_TEXT[lang] || GUIDE_TEXT.uk;
        if (!window.PF_PUBLIC)
            return G;
        const P = GUIDE_PUBLIC[lang] || GUIDE_PUBLIC.en;
        const gone = G.sections.filter(x => x.k === 'car' || x.k === 'salary').map(x => x.t);
        return { ...G, quickSteps: [P.start, ...G.quickSteps.slice(1)], sections: G.sections.filter(x => x.k !== 'car' && x.k !== 'salary').map(sec => ({
            ...sec,
            items: sec.items.filter(([t, d]) => /Tankerkönig/.test(d) || !gone.some(g => t === g || String(d).includes('«' + g + '»') || String(d).includes('“' + g + '”')) && !(/DKB/.test(d) && d.length < 120))
                .map(([t, d]) => [t, pfGuideDrop(d, gone)])
                .map(([t, d]) => /EUR\/UAH/.test(d) ? [t, P.rates] : /DKB/.test(d) ? [t, P.cards] : /\s[AА],\s.*\s[LЛ]\s/.test(d) ? [P.incT, P.inc] : /Tankerkönig/.test(d) ? [t, P.region] : [t, d]),
        })) };
    }
    function GuideDashboard({ isVisible, onClose, lang }) {
        const G = pfGuideFor(lang);
        const bodyRef = useRef(null);
        const [active, setActive] = useState(G.sections[0].k);
        useEffect(() => {
            if (!isVisible)
                return;
            const onKey = (e) => { if (e.key === 'Escape' && onClose)
                onClose(); };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, [isVisible, onClose]);
        useEffect(() => {
            if (!isVisible)
                return;
            const root = bodyRef.current;
            if (!root || typeof IntersectionObserver === 'undefined')
                return;
            const io = new IntersectionObserver((entries) => {
                const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (vis.length)
                    setActive(vis[0].target.getAttribute('data-gk'));
            }, { rootMargin: '-20% 0px -65% 0px' });
            root.querySelectorAll('[data-gk]').forEach(el => io.observe(el));
            return () => io.disconnect();
        }, [isVisible, lang]);
        useEffect(() => {
            const btn = bodyRef.current && bodyRef.current.parentElement && bodyRef.current.parentElement.querySelector('.guide-toc-btn.is-active');
            const nav = btn && btn.parentElement;
            if (nav && nav.scrollWidth > nav.clientWidth + 1)
                nav.scrollTo({ left: btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
        }, [active]);
        const goTo = (k) => {
            const el = bodyRef.current && bodyRef.current.querySelector(`[data-gk="${k}"]`);
            if (el)
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setActive(k);
        };
        return (React.createElement("div", { className: `cal-overlay guide-overlay${isVisible ? ' is-visible' : ''}`, "aria-hidden": !isVisible, onClick: (e) => { if (e.target === e.currentTarget && onClose)
                onClose(); } },
            isVisible && React.createElement("div", { className: "guide-dashboard", role: "dialog", "aria-modal": "true", "aria-label": G.title },
                React.createElement("div", { className: "car-head guide-head" },
                    React.createElement("div", { className: "car-head-title" },
                        React.createElement("span", { className: "car-head-icon guide-head-icon" },
                            React.createElement("svg", { className: "pf-logo guide-mark", viewBox: "0 0 120 120", "aria-hidden": "true", dangerouslySetInnerHTML: { __html: PF_LOGO_DOTS } })),
                        React.createElement("div", { className: "cal-head-title" },
                            React.createElement("div", { className: "car-head-name" }, G.title),
                            React.createElement("div", { className: "cal-head-sub" }, G.sub))),
                    React.createElement("button", { type: "button", className: "car-close", onClick: onClose, "aria-label": G.close, title: G.close },
                        React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.4", strokeLinecap: "round", "aria-hidden": "true" },
                            React.createElement("path", { d: "M6 6l12 12M18 6L6 18" })))),
                React.createElement("div", { className: "guide-layout" },
                    React.createElement("nav", { className: "guide-toc", "aria-label": G.toc },
                        React.createElement("div", { className: "guide-toc-title" }, G.toc),
                        G.sections.map(s => React.createElement("button", { key: s.k, type: "button", className: `guide-toc-btn${active === s.k ? ' is-active' : ''}`, onClick: () => goTo(s.k) },
                            React.createElement(GuideIcon, { k: s.k }),
                            React.createElement("span", null, s.t)))),
                    React.createElement("div", { className: "guide-body", ref: bodyRef },
                        React.createElement("section", { className: "guide-card guide-quick bg-zinc-900 rounded-2xl" },
                            React.createElement("h3", { className: "guide-h" }, G.quick),
                            React.createElement("ol", { className: "guide-steps" }, G.quickSteps.map((s, i) => React.createElement("li", { key: i },
                                React.createElement("span", { className: "guide-step-n" }, i + 1),
                                React.createElement("span", null, s))))),
                        G.sections.map(s => React.createElement("section", { key: s.k, className: "guide-card bg-zinc-900 rounded-2xl", "data-gk": s.k },
                            React.createElement("h3", { className: "guide-h" },
                                React.createElement("span", { className: "guide-h-icon" }, React.createElement(GuideIcon, { k: s.k })),
                                s.t),
                            React.createElement("dl", { className: "guide-list" }, s.items.map((it, i) => React.createElement("div", { key: i, className: "guide-item" },
                                React.createElement("dt", null, it[0]),
                                React.createElement("dd", null, it[1])))))))))));
    }
