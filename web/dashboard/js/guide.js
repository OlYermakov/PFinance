/* PF dashboard: user guide overlay (opens on logo click).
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
        phone: 'M7 2h10v20H7zM11 18h2',
        settings: 'M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4',
        data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'
    };
    const GUIDE_TEXT = {
     "uk": {
      "title": "Як користуватися дашбордом",
      "sub": "Детальна інструкція по всіх розділах",
      "close": "Закрити",
      "toc": "Зміст",
      "quick": "Швидкий старт",
      "quickSteps": [
       "Додавай записи в застосунку PFinance на цьому комп’ютері (кнопка «Застосунок» угорі): дашборд показує ті самі записи, рахунки, бюджети й цілі та оновлюється сам.",
       "Відкрий «Фільтри» і вибери період: цей місяць, останні 3 місяці, рік або всі дані.",
       "Дивись картки зверху, графіки нижче і таблицю транзакцій. Клік по стовпчику або рядку відразу фільтрує дані."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Дані з PFinance",
        "items": [
         [
          "Звідки дані",
          "Дашборд показує дані застосунку PFinance, збережені в цьому браузері. Нічого імпортувати не треба: щойно запис додано чи змінено в застосунку, дашборд оновлюється сам."
         ],
         [
          "Синхронізація",
          "Якщо в застосунку ввімкнено синхронізацію («Більше → Синхронізація»), дашборд під час роботи підтягує зміни з інших пристроїв так само, як застосунок. Окремо входити в дашборді не потрібно."
         ],
         [
          "Додати чи змінити запис",
          "Дашборд лише показує дані. Щоб додати, змінити чи видалити запис, натисни кнопку «Застосунок» (іконка телефона) угорі сторінки."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Шапка і кнопки",
        "items": [
         [
          "Групи кнопок",
          "Кнопки під логотипом розбиті на групи з ширшим проміжком між ними: «Застосунок» (іконка телефона, лише на широкому екрані), календар, валюта, вигляд (тема, повний екран, налаштування)."
         ],
         [
          "Логотип",
          "Відкриває цю інструкцію. Праворуч від нього дата останньої операції («станом на»)."
         ],
         [
          "Курси валют",
          "Курси валют дашборд бере з PFinance («Більше → Додаткові валюти»), тож суми збігаються із застосунком, а оновлені в застосунку курси дашборд підхоплює сам. Онлайн-курс потрібен лише для валюти, якої в застосунку немає."
         ],
         [
          "Календар",
          "Операції по днях місяця."
         ],
         [
          "Мова",
          "Завжди та сама, що в застосунку PFinance («Більше → Мова»), і змінюється разом із нею. Від неї залежать усі підписи, формат дат і чисел."
         ],
         [
          "Валюта",
          "Будь-яка з валют застосунку PFinance. Усі суми перераховуються в обрану валюту за курсами з застосунку, а якщо для валюти курсу там немає, то за онлайн-курсом."
         ],
         [
          "Тема",
          "Перемикає темну і світлу тему. Вибір запам'ятовується."
         ],
         [
          "Повноекранний режим",
          "Розгортає дашборд на весь екран. Те саме робить клавіша F."
         ],
         [
          "Налаштування (повзунки)",
          "Відкриває панель налаштувань (див. розділ «Налаштування»)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Налаштування",
        "items": [
         [
          "Як відкрити",
          "Кнопка з повзунками праворуч у шапці, на телефоні вкладка «Ще» → «Налаштування». Ліворуч у панелі список розділів. Зміни застосовуються й зберігаються відразу, окремої кнопки «Зберегти» немає."
         ],
         [
          "Картки й рахунки",
          "Які рахунки показувати банківськими картками праворуч, у якому порядку, з якою назвою, підписом і дизайном (8 готових або свої кольори). Баланс картки рахується з рухів рахунку в PFinance. Якщо валюта рахунку відрізняється від валюти дашборду, великою цифрою показується баланс у валюті рахунку, а під ним у валюті дашборду."
         ],
         [
          "Картка поза «Рахунками»",
          "Якщо рахунок картки не входить у жоден рядок «Рахунків», у її редакторі можна ввімкнути «Входить у суму Рахунків»."
         ],
         [
          "Рядки Рахунків",
          "Для кожного рядка: назва, іконка, тип, валюта, посилання і які рахунки з PFinance у нього входять (наприклад, «Готівка» = Готівка + Гаманець). Рядки можна ховати, переставляти й додавати для будь-якого рахунку. Прихований рядок не входить ні в суму, ні в «Доступно». Стандартні рядки можна сховати, але не видалити. «Повернути стандартні Рахунки» скидає все. Перемикач «Ховати рядки з нульовою сумою» прибирає порожні рядки."
         ],
         [
          "Заощадження",
          "Картка «Заощадження» за замовчуванням прихована. Увімкніть «Показувати картку», позначте рахунки заощаджень (за замовчуванням типу «Заощадження» та «Інвестиції»; «Повернути стандартні» скидає вибір) і, за бажання, впишіть слово або тег (кілька — через кому, напр. відклав, #заощадження)."
         ],
         [
          "Типи рядків",
          "Готівка, Банк, Метали, Інвестиції: залишок рахунку в PFinance. Валюта: сума у валюті рядка, у загальну суму за курсом. Депозит: як Валюта, але від'ємний залишок показується як 0. Крипта: кількість BTC × курс BTC/USDT (налаштування біткоїна відкриваються кнопкою на самому рядку в «Рахунках»)."
         ],
         [
          "Ручний актив",
          "Квартира, авто, позика комусь, тобто те, чого немає в PFinance. Кнопка «+ Ручний актив». Додай одну або кілька оцінок «дата + сума»: береться остання на сьогодні. Знецінення у % на рік зменшує суму само (зручно для авто). Якщо оцінці понад 6 місяців, під сумою з'являється «оновіть»."
         ],
         [
          "Борг",
          "Кредит чи розстрочка, кнопка «+ Борг». Показується червоним з мінусом і віднімається від суми Рахунків. Режим «За графіком платежів»: сума, ставка, щомісячний платіж і дата початку, залишок рахується сам, під сумою видно, скільки місяців лишилось. Режим «За рахунком з PFinance»: залишок = сума боргу мінус усе, що надійшло на вибрані рахунки (твої платежі). Графік не знає про дострокові погашення, тоді краще режим з PFinance або оновити суму й дату початку."
         ],
         [
          "Метали за ринком",
          "У рядку металів увімкни «Оцінювати за ринком» і задай вагу в грамах, ціну за грам і валюту ціни. Сума з PFinance вважається ціною покупки, під сумою видно прибуток чи збиток. Дата ціни ставиться сама, коли змінюєш ціну. Через місяць рядок попросить ціну оновити."
         ],
         [
          "Відсотки депозиту",
          "У рядку депозиту увімкни «Нараховувати відсотки»: ставка, податок на відсотки, дати початку й кінця, капіталізація щомісяця або в кінці строку. Залишок з PFinance вважається тілом депозиту, у суму йдуть ще відсотки, нараховані на сьогодні після податку. Під сумою видно, скільки днів лишилось, а за 7 днів до кінця рядок підсвічується. Поповнення посеред строку рахуються так, ніби лежали з дати початку."
         ],
         [
          "Відсотки вже в PFinance",
          "Якщо виплачені відсотки ти вже записуєш в PFinance, увімкни «Відсотки вже записую в PFinance», щоб вони не порахувались двічі. Дні до кінця строку все одно показуються."
         ],
         [
          "Відображення сум",
          "0, 1 або 2 знаки після коми і скорочення великих сум (від 10 000: 12,3 тис., 1,25 млн). Осі графіків завжди без копійок."
         ],
         [
          "Режим приватності",
          "Розмиває всі суми, зручно, коли показуєш екран іншим. Вмикається тут, клавішею P або автоматично при відкритті дашборду («Вмикати при відкритті дашборду»). Поки він увімкнений, на екрані видно позначку."
         ],
         [
          "Резервна копія",
          "Експорт зберігає в один .json-файл налаштування дашборду: фільтри, картки, рядки Рахунків, тему. Записи, цілі й бюджети у файл не входять: вони в PFinance. Імпорт з файлу переносить налаштування на інший браузер чи пристрій."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Фільтри і період",
        "items": [
         [
          "Кнопка «Фільтри»",
          "Відкриває панель фільтрів. Закривається кліком поза нею, кнопкою «Закрити» або клавішею Esc."
         ],
         [
          "Швидкі періоди",
          "Цей місяць, Останні 3 міс., З початку року, Минулий рік, Усі дані. Один клік виставляє рік і місяці."
         ],
         [
          "Рік і місяці",
          "Можна вибрати кілька місяців. Усі картки й графіки рахуються лише за вибраний період."
         ],
         [
          "Рахунок, категорія, підкатегорія",
          "Звужують дані до конкретного рахунку чи статті. Список підкатегорій залежить від вибраної категорії."
         ],
         [
          "Примітка містить",
          "Пошук за текстом у примітці, наприклад назва магазину."
         ],
         [
          "Скинути",
          "Повертає всі фільтри до початкового стану."
         ],
         [
          "Місяць / Рік",
          "Перемикач групування графіків: по місяцях або по роках."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Головні картки",
        "items": [
         [
          "Доходи (всього)",
          "Сума доходів за вибраний період. Бейдж у куті порівнює накопичене з початку року з усім минулим роком."
         ],
         [
          "Витрати (всього)",
          "Сума витрат за період і їхня частка від доходу."
         ],
         [
          "Баланс",
          "Доходи мінус витрати. Нижче показано норму заощаджень: яку частку доходу вдалося зберегти."
         ],
         [
          "Заощадження",
          "Скільки ви відклали за обраний період: перекази на рахунки заощаджень мінус перекази з них, плюс записи з вашим словом або тегом у нотатці чи описі (позначена витрата чи переказ додається, дохід віднімається). Відсоток — частка від доходу. Картка з’являється, лише якщо її увімкнено в Налаштування → Заощадження."
         ],
         [
          "Середні за місяць",
          "Середній дохід і середня витрата на місяць у вибраному періоді."
         ],
         [
          "Резерв (подушка)",
          "На скільки місяців вистачить доступних грошей при середніх витратах. Зазвичай ціль 3–6 місяців."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Банки та активи",
        "items": [
         [
          "Картки банків",
          "Праворуч від основних карток: твої рахунки-картки й банківські рахунки й кредитки з PFinance — залишок у валюті рахунку, середні надходження й витрати на місяць і на день та міні-графік. Які рахунки показувати і як, задається в Налаштування → Картки й рахунки; карток може бути стільки, скільки рахунків. Рахунок, показаний карткою, не повторюється в списку «Рахунків», але входить у загальну суму й «Доступно». Відсоток на картці рахується так само, як у застосунку. Знак у кутку картки, як і в рядках, показує галочку «Враховувати в підсумках»: «+» входить, «−» не входить."
         ],
         [
          "Рахунки",
          "Рядки з сумою в кожній групі: готівка, євро, долар, депозит, криптовалюта, метали, трейдинг і ті, що ти додаси сам. Угорі загальна сума, нижче «Доступно». Загальна сума — це всі рахунки, разом із прихованими в PFinance (рядків у них немає). «Доступно» — це «Разом» із застосунку: лише рахунки з галочкою «Враховувати в підсумках». Знак праворуч у рядку показує цю галочку: «+» входить, «−» не входить. Клік по знаку (у рядку чи на картці) перемикає його лише в дашборді, щоб поекспериментувати; при наступному відкритті дашборду знаки знову як у застосунку. Відсоток біля рядка, як у застосунку: частка в Активах, а для мінусового рахунку в Пасивах; у рахунків поза підсумками його немає. Склад і вигляд рядків змінюються в Налаштуваннях. Стрілка біля заголовка згортає картку, клік по заголовку показує графік."
         ],
         [
          "Майно і борги",
          "Якщо додано борги, під загальною сумою видно «Майно … · Борги …». Загальна сума тоді означає чисту вартість: майно мінус борги."
         ],
         [
          "Другий рядок під сумою",
          "Під деякими рядками є підказка: прибуток чи збиток (крипта, метали за ринком), нараховані відсотки й дні до кінця депозиту, дата оцінки ручного активу, місяці до кінця боргу. Помаранчевий колір означає, що щось варто оновити."
         ],
         [
          "Перемикач «Доступно»",
          "Плюс або мінус біля кожного рядка. Увімкнений рядок входить у «Доступно» і в розрахунок резерву. Наприклад, депозит можна вимкнути, якщо ці гроші недоступні. Нові рядки, ручні активи й борги за замовчуванням вимкнені."
         ],
         [
          "Сума неповна",
          "Якщо для якоїсь валюти немає курсу, під сумою з'являється попередження з переліком рядків. Додай курс цієї валюти в застосунку: «Більше → Додаткові валюти»."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Графіки і тренди",
        "items": [
         [
          "Тренди — доходи/витрати",
          "Стовпчики по місяцях або роках і ковзне середнє (MA). Вікно MA задає, за скільки місяців згладжувати."
         ],
         [
          "Доходи за категоріями",
          "Окремі лінії для трьох найбільших категорій доходів по місяцях."
         ],
         [
          "Накопичений грошовий потік",
          "Як зростає (або падає) сума всіх доходів мінус витрат з часом."
         ],
         [
          "Водоспад",
          "Кнопка на графіку перемикає на «водоспад»: як кожна стаття додає або забирає гроші."
         ],
         [
          "Прогноз",
          "Продовжує лінійний тренд останніх місяців. Горизонт задає, на скільки місяців уперед, а вікно тренду, скільки останніх місяців брати за основу. Це орієнтир, а не гарантія."
         ],
         [
          "Доходи і витрати за категоріями",
          "Загальна сума і середня за місяць по кожній категорії. Клік по категорії витрат відкриває її підкатегорії, «← Назад» повертає."
         ],
         [
          "Підказки",
          "Наведи курсор на будь-яку точку чи стовпчик, щоб побачити точні суми."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Аналіз витрат",
        "items": [
         [
          "Найбільші витрати",
          "Топ окремих операцій за період. Клік по рядку показує цю операцію в таблиці транзакцій."
         ],
         [
          "Аномалії за категорією",
          "Операції, які щонайменше втричі більші за середню в своїй категорії. Потрібно хоча б 3 операції в категорії."
         ],
         [
          "Рекурентні витрати",
          "Платежі з однаковою категорією, підкатегорією і сумою щонайменше у двох місяцях: підписки, оренда, страховки. Показано їхню частку в усіх витратах."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Бюджети і цілі",
        "items": [
         [
          "Місячні бюджети",
          "Поруч із графіком витрат за категоріями. Введи ліміт на місяць для кожної категорії, і дашборд покаже, яку частку бюджету вже витрачено."
         ],
         [
          "Факт / Ціль",
          "Порівнює фактичні доходи й витрати з цілями. Ціль доходу вводиш сам, ціль витрат автоматично дорівнює сумі місячних бюджетів."
         ],
         [
          "Фінансова ціль",
          "Цілей може бути кілька: вони перемикаються вкладками вгорі картки, «+» додає нову. Для кожної задай назву, суму і, за бажанням, дату. Дашборд покаже прогрес, скільки залишилось, скільки треба відкладати щомісяця, твій середній темп за 12 місяців і коли за цього темпу ціль буде досягнута."
         ],
         [
          "База для прогресу",
          "«Усі активи» або «Доступно». В «Усіх активах» ручні активи (квартира, авто) і борги за замовчуванням не враховуються, щоб ціль рахувалась по реальних грошах. Перемикач «Враховувати ручні активи й борги» в редакторі цілі це змінює."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Транзакції",
        "items": [
         [
          "Таблиця",
          "Усі операції за поточними фільтрами: дата, рахунок, категорія, тип, сума. Спочатку показано частину, кнопка «Показати всі» розгортає список."
         ],
         [
          "Фільтр одним кліком",
          "Клік по значенню в таблиці (рахунок, категорія тощо) фільтрує весь дашборд за ним. Ще один клік знімає фільтр."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Календар",
        "items": [
         [
          "Огляд по днях",
          "У кожному дні видно доходи й витрати. Клік по дню показує його операції праворуч."
         ],
         [
          "Навігація",
          "Стрілки гортають місяці, клік по назві місяця перемикає на огляд року, кнопка з крапкою повертає на сьогодні."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "На телефоні",
        "items": [
         [
          "Нижня панель",
          "Огляд, Витрати, Тренди, Рахунки, Ще. Кожна вкладка показує свою частину дашборду."
         ],
         [
          "Вкладка «Ще»",
          "Кнопки шапки тими самими групами, а також Календар, Транзакції, Інструкція і Налаштування."
         ],
         [
          "Місяць і стрілки",
          "Перемикач Місяць/Рік і стрілки ‹ › над картками швидко змінюють період."
         ],
         [
          "Фільтри",
          "Відкриваються знизу як окрема панель. Закрий її кнопкою «Закрити» або тапом поза панеллю."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Дані і приватність",
        "items": [
         [
          "Застосунок PFinance",
          "На комп’ютері з широким екраном сайт PFinance сам відкриває цей дашборд. Кнопка «Застосунок» (іконка телефона) угорі сторінки відкриває сам застосунок у цій вкладці, наприклад щоб додати запис. Назад веде пункт «Дашборд» першим у списку «Більше»."
         ],
         [
          "Де зберігаються дані",
          "Тільки в цьому браузері на цьому пристрої, разом із даними застосунку PFinance. Якщо в застосунку ввімкнено синхронізацію, він зберігає копію в хмарі PFinance. Сам дашборд звертається в мережу лише по курси валют і курс біткоїна."
         ],
         [
          "Інший браузер чи пристрій",
          "Відкрий там PFinance і ввімкни синхронізацію тим самим акаунтом: дані з’являться і в застосунку, і в дашборді. Налаштування дашборда переносяться резервною копією (Налаштування → «Резервна копія налаштувань»)."
         ],
         [
          "Налаштування",
          "Тема, мова, валюта, бюджети, цілі й усе з панелі налаштувань запам'ятовуються автоматично."
         ],
         [
          "Режим приватності",
          "Клавіша P розмиває всі суми на екрані й повертає їх назад (див. розділ «Налаштування»)."
         ]
        ]
       }
      ]
     },
     "en": {
      "title": "How to use the dashboard",
      "sub": "A detailed guide to every section",
      "close": "Close",
      "toc": "Contents",
      "quick": "Quick start",
      "quickSteps": [
       "Add records in the PFinance app on this computer (the “App” button at the top): the dashboard shows the same records, accounts, budgets and goals and updates by itself.",
       "Open “Filters” and choose a period: this month, last 3 months, a year or all data.",
       "Read the cards at the top, the charts below and the transaction table. Clicking a bar or a row filters the data right away."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Data from PFinance",
        "items": [
         [
          "Where the data comes from",
          "The dashboard shows the PFinance app data stored in this browser. Nothing needs importing: as soon as a record is added or changed in the app, the dashboard updates by itself."
         ],
         [
          "Sync",
          "If sync is on in the app (“More → Sync”), the dashboard picks up changes from other devices while it is open, just like the app. No separate sign-in in the dashboard is needed."
         ],
         [
          "Add or change a record",
          "The dashboard only shows data. To add, change or delete a record, click the “App” button (phone icon) at the top of the page."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Header and buttons",
        "items": [
         [
          "Button groups",
          "The buttons under the logo form groups with a wider gap between them: “App” (phone icon, wide screens only), calendar, currency, view (theme, full screen, settings)."
         ],
         [
          "Logo",
          "Opens this guide. Next to it is the date of the latest transaction (“as of”)."
         ],
         [
          "Exchange rates",
          "The dashboard takes exchange rates from PFinance (“More → Extra currencies”), so the amounts match the app, and it picks up rates updated in the app by itself. An online rate is used only for a currency the app has no rate for."
         ],
         [
          "Calendar",
          "Transactions by day."
         ],
         [
          "Language",
          "Always the same as in the PFinance app (“More → Language”) and changes with it. It sets all labels and the date and number format."
         ],
         [
          "Currency",
          "Any currency of the PFinance app. All amounts are converted to the chosen currency at the app’s rates, or at the online rate if the app has none for it."
         ],
         [
          "Theme",
          "Switches between dark and light. Your choice is remembered."
         ],
         [
          "Full screen",
          "Expands the dashboard to the whole screen. The F key does the same."
         ],
         [
          "Settings (sliders)",
          "Opens the settings panel (see “Settings”)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Settings",
        "items": [
         [
          "How to open",
          "The sliders button on the right of the header; on a phone, the “More” tab → “Settings”. The list of sections is on the left of the panel. Changes apply and are saved immediately; there is no separate “Save” button."
         ],
         [
          "Cards and accounts",
          "Which accounts appear as bank cards on the right, in which order, with which name, subtitle and design (8 presets or your own colours). The card balance comes from the account movements in PFinance. If the account currency differs from the dashboard currency, the big number is the balance in the account currency with the dashboard currency below it."
         ],
         [
          "Card outside Accounts",
          "If a card’s account is not part of any Accounts row, its editor offers “Counts in the Accounts total”."
         ],
         [
          "Accounts rows",
          "For each row: name, icon, type, currency, link and which PFinance accounts it includes (for example “Cash” = Cash + Wallet). Rows can be hidden, reordered and added for any account. A hidden row counts neither in the total nor in “Available”. Default rows can be hidden but not deleted. “Restore default Accounts” resets everything. “Hide rows with a zero amount” removes empty rows."
         ],
         [
          "Savings",
          "The «Savings» card is hidden by default. Turn on «Show the card», choose the savings accounts (by default of type «Savings» and «Investments»; «Restore default» resets the choice) and, if you like, enter a word or tag (several separated by commas, e.g. saved, #savings)."
         ],
         [
          "Row types",
          "Cash, Bank, Metals, Investments: balance of the account in PFinance. Currency: amount in the row currency, converted for the total. Deposit: like Currency, a negative balance shows as 0. Crypto: BTC quantity × BTC/USDT (bitcoin settings are behind the button on the row in Accounts)."
         ],
         [
          "Manual asset",
          "A flat, a car, money lent to someone: anything that is not in PFinance. Use “+ Manual asset”. Add one or more “date + amount” valuations; the latest one up to today is used. Depreciation in % per year lowers the amount over time (handy for a car). If the valuation is older than 6 months, “please update” appears under the amount."
         ],
         [
          "Debt",
          "A loan or instalment plan, “+ Debt”. Shown in red with a minus and subtracted from the Accounts total. “By payment plan”: amount, rate, monthly payment and start date; the balance is computed and the months left are shown under it. “By PFinance account”: balance = loan amount minus everything paid into the selected accounts (your payments). The plan does not know about early repayments; use the PFinance mode or update the amount and start date."
         ],
         [
          "Metals at market price",
          "In the metals row switch on “Value at market price” and enter the weight in grams, the price per gram and its currency. The PFinance amount is treated as the purchase price; profit or loss is shown under the amount. The price date is set automatically when you change the price; after a month the row asks you to update it."
         ],
         [
          "Deposit interest",
          "In the deposit row switch on “Accrue interest”: rate, tax on interest, start and end dates, monthly compounding or at maturity. The PFinance balance is the principal; the total also gets interest accrued to date after tax. The days left are shown under the amount, and the row is highlighted 7 days before the end. Top-ups during the term earn interest as if they were there from the start date."
         ],
         [
          "Interest already in PFinance",
          "If you already record interest payouts in PFinance, switch on “I already record interest in PFinance” so it is not counted twice. The days left are still shown."
         ],
         [
          "Amount display",
          "0, 1 or 2 decimal places and short large amounts (from 10,000: 12.3K, 1.25M). Chart axes always use whole numbers."
         ],
         [
          "Privacy mode",
          "Blurs all amounts, handy when you show the screen to others. Switch it on here, with the P key or automatically when the dashboard opens (“Turn on when the dashboard opens”). While it is on, a marker is visible on screen."
         ],
         [
          "Backup",
          "Export saves the dashboard settings in one .json file: filters, cards, Accounts rows, theme. Records, goals and budgets are not included: they live in PFinance. Import from the file moves the settings to another browser or device."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filters and period",
        "items": [
         [
          "“Filters” button",
          "Opens the filter panel. Close it by clicking outside, with “Close” or with Esc."
         ],
         [
          "Quick periods",
          "This month, Last 3 months, Year to date, Last year, All data. One click sets the year and months."
         ],
         [
          "Year and months",
          "You can pick several months. All cards and charts use only the selected period."
         ],
         [
          "Account, category, subcategory",
          "Narrow the data to one account or item. The subcategory list depends on the chosen category."
         ],
         [
          "Note contains",
          "Searches the note text, for example a shop name."
         ],
         [
          "Reset",
          "Returns all filters to their defaults."
         ],
         [
          "Month / Year",
          "Switches chart grouping between months and years."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Main cards",
        "items": [
         [
          "Income (total)",
          "Total income for the period. The corner badge compares year-to-date income with the whole previous year."
         ],
         [
          "Expenses (total)",
          "Total expenses for the period and their share of income."
         ],
         [
          "Balance",
          "Income minus expenses. Below it is the savings rate: the share of income you kept."
         ],
         [
          "Savings",
          "How much you put aside in the selected period: transfers to the savings accounts minus transfers from them, plus records with your word or tag in the note or description (a marked expense or transfer is added, an income subtracted). The percentage is the share of income. The card appears only when turned on in Settings → Savings."
         ],
         [
          "Monthly averages",
          "Average income and average expense per month in the selected period."
         ],
         [
          "Emergency fund",
          "How many months your available money lasts at average spending. A common target is 3–6 months."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Banks and assets",
        "items": [
         [
          "Bank cards",
          "To the right of the main cards: your card and bank accounts and credit cards from PFinance with the balance in the account currency, average monthly and daily in- and outflow and a mini chart. Settings → Cards & accounts sets which accounts show and how; there can be as many cards as accounts. An account shown as a card is not repeated in the Accounts list, but it still counts in the total and “Available”. The percentage on a card is worked out as in the app. The sign in the card’s corner, as in the rows, shows “Include in totals”: «+» counted, «−» not."
         ],
         [
          "Accounts",
          "Rows with the amount in each group: cash, euro, dollar, deposit, crypto, metals, trading and any you add. The total is at the top with “Available” below it. The total is every account, including ones hidden in PFinance (they have no row). “Available” is the app’s “Total”: only accounts with “Include in totals” on. The sign on the right of a row shows that setting: «+» counted, «−» not. Clicking the sign (in a row or on a card) switches it in the dashboard only, to experiment; the next time the dashboard opens, the signs follow the app again. The percentage next to a row is worked out as in the app: its share of assets, or of liabilities for a negative account; accounts outside the totals have none. Rows are changed in Settings. The arrow next to the title collapses the card; clicking the title shows the chart."
         ],
         [
          "Property and debts",
          "If debts are added, “Property … · Debts …” appears under the total. The total then means net worth: property minus debts."
         ],
         [
          "Second line under an amount",
          "Some rows show a hint: profit or loss (crypto, metals at market), accrued interest and days left on a deposit, the valuation date of a manual asset, months left on a debt. Orange means something should be updated."
         ],
         [
          "“Available” switch",
          "The plus or minus next to each row. A row that is on counts toward “Available” and the emergency fund. For example, switch off the deposit if that money is locked. New rows, manual assets and debts are off by default."
         ],
         [
          "Total incomplete",
          "If a currency has no exchange rate, a warning with the affected rows appears under the total. Add a rate for that currency in the app: “More → Extra currencies”."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Charts and trends",
        "items": [
         [
          "Trends — income/expenses",
          "Bars by month or year plus a moving average (MA). The MA window sets how many months are smoothed."
         ],
         [
          "Income by category",
          "Separate lines for the three largest income categories by month."
         ],
         [
          "Cumulative cash flow",
          "How the running total of income minus expenses changes over time."
         ],
         [
          "Waterfall",
          "A button on the chart switches to a waterfall: how each item adds or removes money."
         ],
         [
          "Projection",
          "Continues the linear trend of recent months. Horizon sets how far ahead, the trend window how many recent months are used. It is a guide, not a promise."
         ],
         [
          "Income and expenses by category",
          "Total and monthly average per category. Click an expense category to see its subcategories; “← Back” returns."
         ],
         [
          "Tooltips",
          "Hover over any point or bar to see exact amounts."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Spending analysis",
        "items": [
         [
          "Largest expenses",
          "The top single transactions in the period. Clicking a row shows it in the transaction table."
         ],
         [
          "Category outliers",
          "Transactions at least three times the average of their category. The category needs at least 3 transactions."
         ],
         [
          "Recurring expenses",
          "Payments with the same category, subcategory and amount in at least two months: subscriptions, rent, insurance. Their share of all expenses is shown."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Budgets and goals",
        "items": [
         [
          "Monthly budgets",
          "Next to the expenses-by-category chart. Enter a monthly limit per category and the dashboard shows how much of the budget is used."
         ],
         [
          "Actual / Target",
          "Compares actual income and expenses with targets. You enter the income target; the expense target equals the sum of monthly budgets."
         ],
         [
          "Financial goal",
          "You can have several goals: switch between them with the tabs at the top of the card, “+” adds one. For each, enter a name, an amount and optionally a date. The dashboard shows progress, what is left, how much to put aside each month, your average pace over 12 months and when you will reach the goal at that pace."
         ],
         [
          "Progress based on",
          "“All assets” or “Available”. “All assets” leaves out manual assets (flat, car) and debts by default, so the goal tracks real money. The “Include manual assets and debts” switch in the goal editor changes that."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transactions",
        "items": [
         [
          "Table",
          "All transactions for the current filters: date, account, category, type, amount. Only part is shown at first; “Show all” expands the list."
         ],
         [
          "One-click filter",
          "Clicking a value in the table (account, category and so on) filters the whole dashboard by it. Click again to clear."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Calendar",
        "items": [
         [
          "Daily view",
          "Each day shows its income and expenses. Click a day to list its transactions on the right."
         ],
         [
          "Navigation",
          "Arrows move between months, clicking the month name switches to the year view, the dot button returns to today."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "On a phone",
        "items": [
         [
          "Bottom bar",
          "Overview, Spending, Trends, Accounts, More. Each tab shows its part of the dashboard."
         ],
         [
          "“More” tab",
          "The header buttons in the same groups, plus Calendar, Transactions, the guide and Settings."
         ],
         [
          "Month and arrows",
          "The Month/Year switch and the ‹ › arrows above the cards change the period quickly."
         ],
         [
          "Filters",
          "Open from the bottom as a panel. Close with “Close” or by tapping outside."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Data and privacy",
        "items": [
         [
          "PFinance app",
          "On a computer with a wide screen the PFinance site opens this dashboard by itself. The “App” button (phone icon) at the top of the page opens the app itself in this tab, for example to add a record. The “Dashboard” item, first in the “More” list, leads back."
         ],
         [
          "Where data lives",
          "Only in this browser on this device, together with the PFinance app data. If sync is on in the app, the app keeps a copy in the PFinance cloud. The dashboard itself only goes online for exchange rates and the bitcoin price."
         ],
         [
          "Another browser or device",
          "Open PFinance there and turn on sync with the same account: the data appears in both the app and the dashboard. Move the dashboard settings with a backup (Settings → “Settings backup”)."
         ],
         [
          "Settings",
          "Theme, language, currency, budgets, goals and everything in the settings panel are remembered automatically."
         ],
         [
          "Privacy mode",
          "The P key blurs all amounts on screen and shows them again (see “Settings”)."
         ]
        ]
       }
      ]
     },
     "de": {
      "title": "So nutzt du das Dashboard",
      "sub": "Ausführliche Anleitung zu allen Bereichen",
      "close": "Schließen",
      "toc": "Inhalt",
      "quick": "Schnellstart",
      "quickSteps": [
       "Erfasse Buchungen in der PFinance-App auf diesem Computer (Taste „App“ oben): Das Dashboard zeigt dieselben Buchungen, Konten, Budgets und Ziele und aktualisiert sich selbst.",
       "Öffne „Filter“ und wähle einen Zeitraum: dieser Monat, letzte 3 Monate, ein Jahr oder alle Daten.",
       "Lies die Karten oben, die Diagramme darunter und die Transaktionstabelle. Ein Klick auf Balken oder Zeile filtert sofort."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Daten aus PFinance",
        "items": [
         [
          "Woher die Daten kommen",
          "Das Dashboard zeigt die Daten der PFinance-App, die in diesem Browser gespeichert sind. Importieren ist nicht nötig: Sobald eine Buchung in der App hinzugefügt oder geändert wird, aktualisiert sich das Dashboard selbst."
         ],
         [
          "Synchronisierung",
          "Ist in der App die Synchronisierung an („Mehr → Synchronisierung“), holt das Dashboard während der Nutzung Änderungen von anderen Geräten, genau wie die App. Eine eigene Anmeldung im Dashboard ist nicht nötig."
         ],
         [
          "Buchung hinzufügen oder ändern",
          "Das Dashboard zeigt die Daten nur an. Zum Hinzufügen, Ändern oder Löschen einer Buchung klicke oben auf der Seite auf die Taste „App“ (Handy-Symbol)."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Kopfzeile und Tasten",
        "items": [
         [
          "Tastengruppen",
          "Die Tasten unter dem Logo bilden Gruppen mit größerem Abstand dazwischen: „App“ (Handy-Symbol, nur auf breitem Bildschirm), Kalender, Währung, Ansicht (Design, Vollbild, Einstellungen)."
         ],
         [
          "Logo",
          "Öffnet diese Anleitung. Daneben steht das Datum der letzten Buchung („Stand vom“)."
         ],
         [
          "Wechselkurse",
          "Die Wechselkurse übernimmt das Dashboard aus PFinance („Mehr → Weitere Währungen“), daher stimmen die Beträge mit der App überein; in der App aktualisierte Kurse übernimmt es von selbst. Ein Online-Kurs wird nur für eine Währung genutzt, für die die App keinen Kurs hat."
         ],
         [
          "Kalender",
          "Buchungen nach Tagen."
         ],
         [
          "Sprache",
          "Immer dieselbe wie in der PFinance-App („Mehr → Sprache“) und ändert sich mit ihr. Sie bestimmt alle Beschriftungen sowie Datums- und Zahlenformat."
         ],
         [
          "Währung",
          "Jede Währung der PFinance-App. Alle Beträge werden zu den Kursen der App in die gewählte Währung umgerechnet, oder zum Online-Kurs, wenn die App dafür keinen hat."
         ],
         [
          "Design",
          "Wechselt zwischen dunkel und hell. Die Wahl wird gespeichert."
         ],
         [
          "Vollbild",
          "Zeigt das Dashboard bildschirmfüllend. Die Taste F macht dasselbe."
         ],
         [
          "Einstellungen (Schieberegler)",
          "Öffnet das Einstellungsfenster (siehe „Einstellungen“)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Einstellungen",
        "items": [
         [
          "Öffnen",
          "Die Taste mit den Schiebereglern rechts in der Kopfzeile, auf dem Handy der Tab „Mehr“ → „Einstellungen“. Links im Fenster steht die Liste der Bereiche. Änderungen gelten und werden sofort gespeichert, eine eigene „Speichern“-Taste gibt es nicht."
         ],
         [
          "Karten & Konten",
          "Welche Konten rechts als Bankkarten erscheinen, in welcher Reihenfolge, mit welchem Namen, Untertitel und Design (8 Vorlagen oder eigene Farben). Der Kartensaldo ergibt sich aus den Kontobewegungen in PFinance. Weicht die Kontowährung von der Dashboard-Währung ab, zeigt die große Zahl den Saldo in Kontowährung, darunter in Dashboard-Währung."
         ],
         [
          "Karte außerhalb von «Konten»",
          "Gehört das Konto einer Karte zu keiner Zeile von «Konten», bietet ihr Editor „Zählt zur Summe «Konten»“."
         ],
         [
          "Zeilen von «Konten»",
          "Für jede Zeile: Name, Symbol, Typ, Währung, Link und welche PFinance-Konten dazugehören (z. B. „Bargeld“ = Bargeld + Geldbörse). Zeilen lassen sich ausblenden, umsortieren und für jedes Konto hinzufügen. Eine ausgeblendete Zeile zählt weder zur Summe noch zu „Verfügbar“. Standardzeilen sind ausblendbar, aber nicht löschbar. „Standard-Konten wiederherstellen“ setzt alles zurück. „Zeilen mit Betrag 0 ausblenden“ entfernt leere Zeilen."
         ],
         [
          "Ersparnisse",
          "Die Karte «Ersparnisse» ist standardmäßig ausgeblendet. Schalten Sie «Karte anzeigen» ein, wählen Sie die Sparkonten (Standard: Typ «Sparen» und «Investitionen»; «Standard wiederherstellen» setzt die Auswahl zurück) und geben Sie bei Bedarf ein Wort oder einen Tag an (mehrere mit Komma, z. B. gespart, #sparen)."
         ],
         [
          "Zeilentypen",
          "Bargeld, Bank, Metalle, Investments: Saldo des Kontos in PFinance. Währung: Betrag in der Zeilenwährung, in die Summe zum Kurs. Festgeld: wie Währung, ein negativer Saldo wird als 0 gezeigt. Krypto: BTC-Menge × BTC/USDT (Bitcoin-Einstellungen über die Taste in der Zeile bei «Konten»)."
         ],
         [
          "Manueller Wert",
          "Wohnung, verliehenes Geld: alles, was nicht in PFinance steht. Taste „+ Manueller Wert“. Trage eine oder mehrere Bewertungen „Datum + Betrag“ ein, verwendet wird die letzte bis heute. Wertverlust in % pro Jahr senkt den Betrag automatisch (praktisch fürs Auto). Ist die Bewertung älter als 6 Monate, erscheint „bitte aktualisieren“ unter dem Betrag."
         ],
         [
          "Schuld",
          "Kredit oder Ratenkauf, Taste „+ Schuld“. Wird rot mit Minus gezeigt und von der Summe der Konten abgezogen. „Nach Tilgungsplan“: Betrag, Zins, Monatsrate und Beginn, die Restschuld wird berechnet, darunter stehen die restlichen Monate. „Nach PFinance-Konto“: Restschuld = Kreditbetrag minus alles, was auf die gewählten Konten eingegangen ist (deine Zahlungen). Der Plan kennt keine Sondertilgungen; dann besser den PFinance-Modus nutzen oder Betrag und Beginn anpassen."
         ],
         [
          "Metalle zum Marktwert",
          "In der Metallzeile „Zum Marktwert bewerten“ einschalten und Gewicht in Gramm, Preis pro Gramm und Preiswährung eintragen. Der PFinance-Betrag gilt als Kaufpreis, Gewinn oder Verlust steht unter dem Betrag. Das Preisdatum wird beim Ändern des Preises automatisch gesetzt; nach einem Monat bittet die Zeile um eine Aktualisierung."
         ],
         [
          "Festgeldzinsen",
          "In der Festgeldzeile „Zinsen berechnen“ einschalten: Zins, Steuer auf Zinsen, Beginn und Ende, Zinseszins monatlich oder am Laufzeitende. Der PFinance-Saldo gilt als Anlagebetrag, in die Summe gehen zusätzlich die bis heute aufgelaufenen Zinsen nach Steuer. Unter dem Betrag stehen die restlichen Tage, 7 Tage vor dem Ende wird die Zeile hervorgehoben. Einzahlungen während der Laufzeit werden so verzinst, als lägen sie ab Beginn."
         ],
         [
          "Zinsen schon in PFinance",
          "Trägst du ausgezahlte Zinsen bereits in PFinance ein, schalte „Zinsen trage ich schon in PFinance ein“ ein, damit sie nicht doppelt zählen. Die restlichen Tage werden weiterhin angezeigt."
         ],
         [
          "Betragsanzeige",
          "0, 1 oder 2 Nachkommastellen und Kurzform großer Beträge (ab 10 000: 12,3 Tsd., 1,25 Mio.). Diagrammachsen zeigen immer ganze Zahlen."
         ],
         [
          "Privatsphäre-Modus",
          "Verwischt alle Beträge, praktisch, wenn du den Bildschirm zeigst. Einschalten hier, mit der Taste P oder automatisch beim Öffnen („Beim Öffnen einschalten“). Solange er an ist, ist ein Hinweis auf dem Bildschirm zu sehen."
         ],
         [
          "Sicherung",
          "Der Export speichert die Dashboard-Einstellungen in einer .json-Datei: Filter, Karten, Zeilen von «Konten», Design. Einträge, Ziele und Budgets sind nicht enthalten: Sie liegen in PFinance. Der Import aus der Datei überträgt die Einstellungen auf einen anderen Browser oder ein anderes Gerät."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filter und Zeitraum",
        "items": [
         [
          "Taste „Filter“",
          "Öffnet das Filterfeld. Schließen per Klick daneben, mit „Schließen“ oder Esc."
         ],
         [
          "Schnellzeiträume",
          "Dieser Monat, Letzte 3 Mon., Seit Jahresbeginn, Letztes Jahr, Alle Daten. Ein Klick setzt Jahr und Monate."
         ],
         [
          "Jahr und Monate",
          "Mehrere Monate sind wählbar. Alle Karten und Diagramme rechnen nur mit diesem Zeitraum."
         ],
         [
          "Konto, Kategorie, Unterkategorie",
          "Grenzen die Daten auf ein Konto oder einen Posten ein. Die Unterkategorien hängen von der Kategorie ab."
         ],
         [
          "Notiz enthält",
          "Sucht im Notiztext, zum Beispiel nach einem Geschäft."
         ],
         [
          "Zurücksetzen",
          "Setzt alle Filter zurück."
         ],
         [
          "Monat / Jahr",
          "Gruppiert die Diagramme nach Monaten oder Jahren."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Hauptkarten",
        "items": [
         [
          "Einnahmen (gesamt)",
          "Summe der Einnahmen im Zeitraum. Das Abzeichen vergleicht die Einnahmen seit Jahresbeginn mit dem ganzen Vorjahr."
         ],
         [
          "Ausgaben (gesamt)",
          "Summe der Ausgaben und ihr Anteil am Einkommen."
         ],
         [
          "Saldo",
          "Einnahmen minus Ausgaben. Darunter die Sparquote: welcher Anteil des Einkommens übrig blieb."
         ],
         [
          "Ersparnisse",
          "Wie viel Sie im gewählten Zeitraum zurückgelegt haben: Überweisungen auf die Sparkonten minus Überweisungen von ihnen, dazu Buchungen mit Ihrem Wort oder Tag in Notiz oder Beschreibung (markierte Ausgaben oder Überweisungen werden addiert, Einnahmen abgezogen). Der Prozentsatz ist der Anteil am Einkommen. Die Karte erscheint nur, wenn sie unter Einstellungen → Ersparnisse eingeschaltet ist."
         ],
         [
          "Monatsdurchschnitt",
          "Durchschnittliche Einnahmen und Ausgaben pro Monat im Zeitraum."
         ],
         [
          "Notgroschen",
          "Wie viele Monate das verfügbare Geld bei durchschnittlichen Ausgaben reicht. Üblich sind 3–6 Monate."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Banken und Vermögen",
        "items": [
         [
          "Bankkarten",
          "Rechts neben den Hauptkarten: deine Karten- und Bankkonten und Kreditkarten aus PFinance mit Saldo in Kontowährung, durchschnittlichen monatlichen und täglichen Ein- und Ausgängen und einem Mini-Diagramm. Welche Konten und wie, legst du unter Einstellungen → Karten & Konten fest; es kann so viele Karten wie Konten geben. Ein als Karte gezeigtes Konto erscheint nicht noch einmal in der Liste «Konten», zählt aber zur Summe und zu „Verfügbar“. Der Prozentwert auf der Karte wird wie in der App berechnet. Das Zeichen in der Kartenecke zeigt wie in den Zeilen „In Summen einbeziehen“: «+» zählt, «−» nicht."
         ],
         [
          "Konten",
          "Zeilen mit dem Betrag jeder Gruppe: Bargeld, Euro, Dollar, Festgeld, Krypto, Metalle, Trading und eigene Zeilen. Oben steht die Summe, darunter „Verfügbar“. Die Summe umfasst alle Konten, auch die in PFinance ausgeblendeten (sie haben keine Zeile). „Verfügbar“ ist die „Summe“ der App: nur Konten mit „In Summen einbeziehen“. Das Zeichen rechts in der Zeile zeigt diese Einstellung: «+» zählt, «−» nicht. Ein Klick auf das Zeichen (in der Zeile oder auf der Karte) schaltet es nur im Dashboard um, zum Ausprobieren; beim nächsten Öffnen folgen die Zeichen wieder der App. Der Prozentwert neben einer Zeile wie in der App: Anteil an den Aktiva, bei negativem Konto an den Passiva; Konten außerhalb der Summen haben keinen. Die Zeilen werden in den Einstellungen geändert. Der Pfeil neben dem Titel klappt die Karte ein, ein Klick auf den Titel zeigt das Diagramm."
         ],
         [
          "Vermögen und Schulden",
          "Sind Schulden angelegt, steht unter der Summe „Vermögen … · Schulden …“. Die Summe ist dann das Nettovermögen: Vermögen minus Schulden."
         ],
         [
          "Zweite Zeile unter dem Betrag",
          "Manche Zeilen zeigen einen Hinweis: Gewinn oder Verlust (Krypto, Metalle zum Marktwert), aufgelaufene Zinsen und Resttage beim Festgeld, Bewertungsdatum eines manuellen Werts, restliche Monate einer Schuld. Orange heißt: bitte aktualisieren."
         ],
         [
          "Schalter „Verfügbar“",
          "Plus oder Minus neben jeder Zeile. Eine eingeschaltete Zeile zählt zu „Verfügbar“ und zur Notfallreserve. Festgeld kann man z. B. ausschalten, wenn das Geld gebunden ist. Neue Zeilen, manuelle Werte und Schulden sind standardmäßig aus."
         ],
         [
          "Summe unvollständig",
          "Fehlt für eine Währung der Kurs, erscheint unter der Summe ein Hinweis mit den betroffenen Zeilen. Trage in der App einen Kurs für diese Währung ein: „Mehr → Weitere Währungen“."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Diagramme und Trends",
        "items": [
         [
          "Trends — Einnahmen/Ausgaben",
          "Balken nach Monat oder Jahr und gleitender Mittelwert (MA). Das MA-Fenster legt fest, über wie viele Monate geglättet wird."
         ],
         [
          "Einnahmen nach Kategorie",
          "Eigene Linien für die drei größten Einnahmekategorien pro Monat."
         ],
         [
          "Kumulierter Cashflow",
          "Wie sich die laufende Summe aus Einnahmen minus Ausgaben entwickelt."
         ],
         [
          "Wasserfall",
          "Eine Taste am Diagramm schaltet auf Wasserfall: wie jeder Posten Geld hinzufügt oder abzieht."
         ],
         [
          "Prognose",
          "Setzt den linearen Trend der letzten Monate fort. Horizont = wie weit voraus, Trend-Fenster = wie viele Monate als Basis. Nur zur Orientierung."
         ],
         [
          "Einnahmen und Ausgaben nach Kategorie",
          "Summe und Monatsdurchschnitt je Kategorie. Klick auf eine Ausgabenkategorie zeigt die Unterkategorien, „← Zurück“ kehrt zurück."
         ],
         [
          "Tooltips",
          "Mit der Maus über Punkt oder Balken fahren, um genaue Beträge zu sehen."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Ausgabenanalyse",
        "items": [
         [
          "Größte Ausgaben",
          "Die größten Einzelbuchungen im Zeitraum. Klick auf eine Zeile zeigt sie in der Transaktionstabelle."
         ],
         [
          "Auffällige Posten",
          "Buchungen, die mindestens dreimal so hoch sind wie der Durchschnitt ihrer Kategorie. Nötig sind mindestens 3 Buchungen in der Kategorie."
         ],
         [
          "Wiederkehrende Ausgaben",
          "Zahlungen mit gleicher Kategorie, Unterkategorie und gleichem Betrag in mindestens zwei Monaten: Abos, Miete, Versicherung. Ihr Anteil an allen Ausgaben wird gezeigt."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Budgets und Ziele",
        "items": [
         [
          "Monatsbudgets",
          "Neben dem Diagramm Ausgaben nach Kategorie. Monatslimit je Kategorie eintragen, das Dashboard zeigt die Ausschöpfung."
         ],
         [
          "Ist / Ziel",
          "Vergleicht tatsächliche Einnahmen und Ausgaben mit Zielen. Das Einnahmenziel trägst du ein, das Ausgabenziel ist die Summe der Monatsbudgets."
         ],
         [
          "Finanzziel",
          "Es kann mehrere Ziele geben: Sie wechseln über die Tabs oben in der Karte, „+“ fügt eins hinzu. Für jedes Ziel Name, Betrag und optional ein Datum eingeben. Das Dashboard zeigt Fortschritt, Rest, die nötige monatliche Sparrate, dein Durchschnittstempo der letzten 12 Monate und wann du das Ziel in diesem Tempo erreichst."
         ],
         [
          "Basis für den Fortschritt",
          "„Gesamtvermögen“ oder „Verfügbar“. Beim Gesamtvermögen zählen manuelle Werte (Wohnung) und Schulden standardmäßig nicht mit, damit das Ziel echtes Geld misst. Der Schalter „Manuelle Werte und Schulden einbeziehen“ im Ziel-Editor ändert das."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transaktionen",
        "items": [
         [
          "Tabelle",
          "Alle Buchungen der aktuellen Filter: Datum, Konto, Kategorie, Art, Betrag. Zuerst wird ein Teil gezeigt, „Alle anzeigen“ klappt die Liste auf."
         ],
         [
          "Filter per Klick",
          "Ein Klick auf einen Wert in der Tabelle (Konto, Kategorie usw.) filtert das ganze Dashboard danach. Erneuter Klick hebt den Filter auf."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Kalender",
        "items": [
         [
          "Tagesansicht",
          "Jeder Tag zeigt Einnahmen und Ausgaben. Klick auf einen Tag listet seine Buchungen rechts."
         ],
         [
          "Navigation",
          "Pfeile blättern die Monate, Klick auf den Monatsnamen zeigt das Jahr, die Taste mit Punkt springt zu heute."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "Auf dem Handy",
        "items": [
         [
          "Untere Leiste",
          "Übersicht, Ausgaben, Trends, Konten, Mehr. Jeder Tab zeigt seinen Teil des Dashboards."
         ],
         [
          "Tab „Mehr“",
          "Die Tasten der Kopfzeile in denselben Gruppen sowie Kalender, Transaktionen, diese Anleitung und die Einstellungen."
         ],
         [
          "Monat und Pfeile",
          "Der Schalter Monat/Jahr und die Pfeile ‹ › über den Karten ändern den Zeitraum schnell."
         ],
         [
          "Filter",
          "Öffnen sich von unten als Feld. Schließen mit „Schließen“ oder Tippen daneben."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Daten und Datenschutz",
        "items": [
         [
          "App PFinance",
          "Auf einem Computer mit breitem Bildschirm öffnet die PFinance-Seite von selbst dieses Dashboard. Die Taste „App“ (Handy-Symbol) oben auf der Seite öffnet die App selbst in diesem Tab, etwa um eine Buchung hinzuzufügen. Zurück führt der Punkt „Dashboard“ ganz oben in der Liste „Mehr“."
         ],
         [
          "Wo die Daten liegen",
          "Nur in diesem Browser auf diesem Gerät, zusammen mit den Daten der PFinance-App. Ist in der App die Synchronisierung an, legt die App eine Kopie in der PFinance-Cloud ab. Das Dashboard selbst geht nur für Wechselkurse und den Bitcoin-Kurs online."
         ],
         [
          "Anderer Browser oder Gerät",
          "Öffne dort PFinance und schalte die Synchronisierung mit demselben Konto ein: Die Daten erscheinen in der App und im Dashboard. Die Dashboard-Einstellungen überträgst du mit einer Sicherung (Einstellungen → „Sicherung der Einstellungen“)."
         ],
         [
          "Einstellungen",
          "Design, Sprache, Währung, Budgets, Ziele und alles aus dem Einstellungsfenster werden automatisch gespeichert."
         ],
         [
          "Privatsphäre-Modus",
          "Die Taste P verwischt alle Beträge auf dem Bildschirm und zeigt sie wieder (siehe „Einstellungen“)."
         ]
        ]
       }
      ]
     },
     "pl": {
      "title": "Jak korzystać z dashboardu",
      "sub": "Szczegółowy przewodnik po każdej sekcji",
      "close": "Zamknij",
      "toc": "Spis treści",
      "quick": "Szybki start",
      "quickSteps": [
       "Dodawaj zapisy w aplikacji PFinance na tym komputerze (przycisk „Aplikacja” u góry): pulpit pokazuje te same zapisy, konta, budżety i cele i odświeża się sam.",
       "Otwórz „Filtry” i wybierz okres: ten miesiąc, ostatnie 3 miesiące, rok lub wszystkie dane.",
       "Czytaj karty u góry, wykresy poniżej i tabelę transakcji. Kliknięcie słupka lub wiersza od razu filtruje dane."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Dane z PFinance",
        "items": [
         [
          "Skąd są dane",
          "Pulpit pokazuje dane aplikacji PFinance zapisane w tej przeglądarce. Nic nie trzeba importować: gdy tylko zapis zostanie dodany lub zmieniony w aplikacji, pulpit odświeży się sam."
         ],
         [
          "Synchronizacja",
          "Jeśli w aplikacji włączona jest synchronizacja („Więcej → Synchronizacja”), pulpit podczas pracy pobiera zmiany z innych urządzeń tak samo jak aplikacja. Osobne logowanie w pulpicie nie jest potrzebne."
         ],
         [
          "Dodaj lub zmień zapis",
          "Pulpit tylko pokazuje dane. Aby dodać, zmienić lub usunąć zapis, kliknij przycisk „Aplikacja” (ikona telefonu) u góry strony."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Nagłówek i przyciski",
        "items": [
         [
          "Grupy przycisków",
          "Przyciski pod logo tworzą grupy z większym odstępem między nimi: „Aplikacja” (ikona telefonu, tylko na szerokim ekranie), kalendarz, waluta, widok (motyw, pełny ekran, ustawienia)."
         ],
         [
          "Logo",
          "Otwiera ten przewodnik. Obok jest data ostatniej transakcji („stan na”)."
         ],
         [
          "Kursy walut",
          "Kursy walut dashboard bierze z PFinance („Więcej → Dodatkowe waluty”), więc kwoty zgadzają się z aplikacją, a kursy zaktualizowane w aplikacji przejmuje sam. Kurs online jest używany tylko dla waluty, dla której aplikacja nie ma kursu."
         ],
         [
          "Kalendarz",
          "Transakcje według dni."
         ],
         [
          "Język",
          "Zawsze ten sam co w aplikacji PFinance („Więcej → Język”) i zmienia się razem z nim. Od niego zależą wszystkie napisy oraz format dat i liczb."
         ],
         [
          "Waluta",
          "Dowolna waluta aplikacji PFinance. Wszystkie kwoty są przeliczane na wybraną walutę po kursach z aplikacji, a jeśli aplikacja nie ma kursu, po kursie online."
         ],
         [
          "Motyw",
          "Przełącza między ciemnym a jasnym. Wybór jest zapamiętywany."
         ],
         [
          "Pełny ekran",
          "Rozciąga dashboard na cały ekran. Klawisz F robi to samo."
         ],
         [
          "Ustawienia (suwaki)",
          "Otwiera panel ustawień (zob. „Ustawienia”)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Ustawienia",
        "items": [
         [
          "Jak otworzyć",
          "Przycisk z suwakami po prawej stronie nagłówka; na telefonie karta „Więcej” → „Ustawienia”. Lista sekcji jest po lewej stronie panelu. Zmiany są stosowane i zapisywane od razu; nie ma osobnego przycisku „Zapisz”."
         ],
         [
          "Karty i konta",
          "Które konta pojawiają się jako karty bankowe po prawej, w jakiej kolejności, z jaką nazwą, podpisem i wyglądem (8 gotowych wzorów lub własne kolory). Saldo karty pochodzi z ruchów na koncie w PFinance. Jeśli waluta konta różni się od waluty dashboardu, duża liczba to saldo w walucie konta, a poniżej w walucie dashboardu."
         ],
         [
          "Karta poza Kontami",
          "Jeśli konto karty nie należy do żadnego wiersza Kont, jej edytor oferuje „Liczy się do sumy Kont”."
         ],
         [
          "Wiersze Kont",
          "Dla każdego wiersza: nazwa, ikona, typ, waluta, link i które konta z PFinance obejmuje (np. „Gotówka” = Gotówka + Portfel). Wiersze można ukrywać, przestawiać i dodawać dla dowolnego konta. Ukryty wiersz nie liczy się ani do sumy, ani do „Dostępne”. Wiersze domyślne można ukryć, ale nie usunąć. „Przywróć domyślne Konta” resetuje wszystko. „Ukryj wiersze z zerową kwotą” usuwa puste wiersze."
         ],
         [
          "Oszczędności",
          "Karta «Oszczędności» jest domyślnie ukryta. Włącz «Pokaż kartę», wybierz konta oszczędnościowe (domyślnie typu «Oszczędności» i «Inwestycje»; «Przywróć domyślne» resetuje wybór) i w razie potrzeby podaj słowo lub tag (kilka oddziel przecinkami, np. odłożone, #oszczędności)."
         ],
         [
          "Typy wierszy",
          "Gotówka, Bank, Metale, Inwestycje: saldo konta w PFinance. Waluta: kwota w walucie wiersza, przeliczona do sumy. Lokata: jak Waluta, ujemne saldo pokazywane jest jako 0. Krypto: ilość BTC × BTC/USDT (ustawienia bitcoina są pod przyciskiem w wierszu w Kontach)."
         ],
         [
          "Ręczny składnik majątku",
          "Mieszkanie, samochód, pieniądze pożyczone komuś: wszystko, czego nie ma w PFinance. Użyj „+ Ręczny składnik majątku”. Dodaj jedną lub więcej wycen „data + kwota”; używana jest ostatnia do dziś. Amortyzacja w % rocznie z czasem obniża kwotę (przydatne dla samochodu). Jeśli wycena jest starsza niż 6 miesięcy, pod kwotą pojawia się „zaktualizuj”."
         ],
         [
          "Dług",
          "Kredyt lub raty, „+ Dług”. Pokazywany na czerwono z minusem i odejmowany od sumy Kont. „Według harmonogramu spłat”: kwota, oprocentowanie, rata miesięczna i data początkowa; saldo jest obliczane, a pod nim widać pozostałe miesiące. „Według konta w PFinance”: saldo = kwota kredytu minus wszystko wpłacone na wybrane konta (twoje spłaty). Harmonogram nie wie o wcześniejszych spłatach; użyj trybu PFinance albo zaktualizuj kwotę i datę początkową."
         ],
         [
          "Metale po cenie rynkowej",
          "W wierszu metali włącz „Wartość według ceny rynkowej” i wpisz wagę w gramach, cenę za gram i jej walutę. Kwota z PFinance to cena zakupu; zysk lub strata jest pokazana pod kwotą. Data ceny ustawia się automatycznie przy zmianie ceny; po miesiącu wiersz prosi o aktualizację."
         ],
         [
          "Odsetki od lokaty",
          "W wierszu lokaty włącz „Naliczaj odsetki”: oprocentowanie, podatek od odsetek, daty początkowa i końcowa, kapitalizacja miesięczna lub na koniec okresu. Saldo z PFinance to kapitał; suma obejmuje też odsetki naliczone do dziś po podatku. Pod kwotą widać pozostałe dni, a 7 dni przed końcem wiersz jest wyróżniony. Dopłaty w trakcie trwania lokaty są oprocentowane tak, jakby były od daty początkowej."
         ],
         [
          "Odsetki już w PFinance",
          "Jeśli już zapisujesz wypłaty odsetek w PFinance, włącz „Odsetki już ujmuję w PFinance”, aby nie liczyć ich podwójnie. Pozostałe dni nadal są pokazywane."
         ],
         [
          "Wyświetlanie kwot",
          "0, 1 lub 2 miejsca po przecinku i skracanie dużych kwot (od 10 000: 12,3 tys., 1,25 mln). Osie wykresów zawsze używają liczb całkowitych."
         ],
         [
          "Tryb prywatności",
          "Rozmywa wszystkie kwoty, przydatne, gdy pokazujesz ekran innym. Włącz go tutaj, klawiszem P lub automatycznie przy otwarciu dashboardu („Włączaj przy otwarciu dashboardu”). Gdy jest włączony, na ekranie widać znacznik."
         ],
         [
          "Kopia zapasowa",
          "Eksport zapisuje ustawienia dashboardu w jednym pliku .json: filtry, karty, wiersze Kont, motyw. Wpisy, cele i budżety nie są dołączane: są w PFinance. Import z pliku przenosi ustawienia do innej przeglądarki lub urządzenia."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filtry i okres",
        "items": [
         [
          "Przycisk „Filtry”",
          "Otwiera panel filtrów. Zamknij go kliknięciem poza nim, przyciskiem „Zamknij” lub klawiszem Esc."
         ],
         [
          "Szybkie okresy",
          "Ten miesiąc, Ostatnie 3 mies., Od początku roku, Poprzedni rok, Wszystkie dane. Jedno kliknięcie ustawia rok i miesiące."
         ],
         [
          "Rok i miesiące",
          "Możesz wybrać kilka miesięcy. Wszystkie karty i wykresy używają tylko wybranego okresu."
         ],
         [
          "Konto, kategoria, podkategoria",
          "Zawężają dane do jednego konta lub pozycji. Lista podkategorii zależy od wybranej kategorii."
         ],
         [
          "Notatka zawiera",
          "Szuka w tekście notatki, np. nazwy sklepu."
         ],
         [
          "Wyczyść",
          "Przywraca wszystkie filtry do wartości domyślnych."
         ],
         [
          "Miesiąc / Rok",
          "Przełącza grupowanie wykresów między miesiącami a latami."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Główne karty",
        "items": [
         [
          "Przychody (razem)",
          "Łączny przychód za okres. Plakietka w rogu porównuje przychód od początku roku z całym poprzednim rokiem."
         ],
         [
          "Wydatki (razem)",
          "Łączne wydatki za okres i ich udział w przychodach."
         ],
         [
          "Saldo",
          "Przychody minus wydatki. Poniżej stopa oszczędności: część przychodów, którą zatrzymałeś."
         ],
         [
          "Oszczędności",
          "Ile odłożono w wybranym okresie: przelewy na konta oszczędnościowe minus przelewy z nich oraz zapisy z Twoim słowem lub tagiem w notatce lub opisie (oznaczony wydatek lub przelew jest dodawany, przychód odejmowany). Procent to udział w przychodach. Karta pojawia się tylko po włączeniu w Ustawienia → Oszczędności."
         ],
         [
          "Średnie miesięczne",
          "Średni przychód i średni wydatek na miesiąc w wybranym okresie."
         ],
         [
          "Poduszka finansowa",
          "Na ile miesięcy wystarczą dostępne pieniądze przy średnich wydatkach. Typowy cel to 3–6 miesięcy."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Banki i aktywa",
        "items": [
         [
          "Karty bankowe",
          "Na prawo od głównych kart: twoje konta kartowe i bankowe i karty kredytowe z PFinance z saldem w walucie konta, średnimi miesięcznymi i dziennymi wpływami i wydatkami oraz mini wykresem. Które konta i jak, ustawisz w Ustawienia → Karty i konta; kart może być tyle, ile kont. Konto pokazane jako karta nie powtarza się na liście Kont, ale wlicza się do sumy i „Dostępne”. Procent na karcie liczy się tak jak w aplikacji. Znak w rogu karty, jak w wierszach, pokazuje „Uwzględniaj w sumach”: «+» wlicza się, «−» nie."
         ],
         [
          "Konta",
          "Wiersze z kwotą w każdej grupie: gotówka, euro, dolar, lokata, krypto, metale, trading i dowolne dodane. Suma jest u góry, a pod nią „Dostępne”. Suma to wszystkie konta, także ukryte w PFinance (nie mają wiersza). „Dostępne” to „Razem” z aplikacji: tylko konta z opcją „Uwzględniaj w sumach”. Znak po prawej w wierszu pokazuje tę opcję: «+» wlicza się, «−» nie. Kliknięcie znaku (w wierszu lub na karcie) przełącza go tylko w panelu, do eksperymentów; przy następnym otwarciu panelu znaki znów są jak w aplikacji. Procent obok wiersza jak w aplikacji: udział w aktywach, a dla konta na minusie w pasywach; konta poza sumami go nie mają. Wiersze zmienia się w Ustawieniach. Strzałka obok tytułu zwija kartę; kliknięcie tytułu pokazuje wykres."
         ],
         [
          "Majątek i długi",
          "Jeśli dodano długi, pod sumą pojawia się „Majątek … · Długi …”. Suma oznacza wtedy wartość netto: majątek minus długi."
         ],
         [
          "Druga linia pod kwotą",
          "Niektóre wiersze pokazują podpowiedź: zysk lub stratę (krypto, metale po cenie rynkowej), naliczone odsetki i pozostałe dni lokaty, datę wyceny ręcznego składnika, pozostałe miesiące długu. Pomarańczowy oznacza, że coś trzeba zaktualizować."
         ],
         [
          "Przełącznik „Dostępne”",
          "Plus lub minus obok każdego wiersza. Włączony wiersz liczy się do „Dostępne” i poduszki finansowej. Na przykład wyłącz lokatę, jeśli te pieniądze są zablokowane. Nowe wiersze, ręczne składniki i długi są domyślnie wyłączone."
         ],
         [
          "Suma niepełna",
          "Jeśli dla waluty brak kursu, pod sumą pojawia się ostrzeżenie z wierszami, których dotyczy. Dodaj kurs tej waluty w aplikacji: „Więcej → Dodatkowe waluty”."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Wykresy i trendy",
        "items": [
         [
          "Trendy — przychody/wydatki",
          "Słupki według miesięcy lub lat plus średnia krocząca (MA). Okno MA określa, ile miesięcy jest wygładzanych."
         ],
         [
          "Przychody według kategorii",
          "Osobne linie dla trzech największych kategorii przychodów w miesiącach."
         ],
         [
          "Skumulowany przepływ pieniężny",
          "Jak w czasie zmienia się bieżąca suma przychodów minus wydatków."
         ],
         [
          "Kaskada",
          "Przycisk na wykresie przełącza na kaskadę: jak każda pozycja dodaje lub zabiera pieniądze."
         ],
         [
          "Prognoza",
          "Przedłuża trend liniowy z ostatnich miesięcy. Horyzont określa, jak daleko w przód, okno trendu — ile ostatnich miesięcy jest używanych. To wskazówka, nie obietnica."
         ],
         [
          "Przychody i wydatki według kategorii",
          "Suma i średnia miesięczna dla każdej kategorii. Kliknij kategorię wydatków, aby zobaczyć jej podkategorie; „← Wstecz” wraca."
         ],
         [
          "Podpowiedzi",
          "Najedź na dowolny punkt lub słupek, aby zobaczyć dokładne kwoty."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Analiza wydatków",
        "items": [
         [
          "Największe wydatki",
          "Największe pojedyncze transakcje w okresie. Kliknięcie wiersza pokazuje ją w tabeli transakcji."
         ],
         [
          "Odstające w kategoriach",
          "Transakcje co najmniej trzy razy większe od średniej swojej kategorii. Kategoria potrzebuje co najmniej 3 transakcji."
         ],
         [
          "Wydatki cykliczne",
          "Płatności z tą samą kategorią, podkategorią i kwotą w co najmniej dwóch miesiącach: subskrypcje, czynsz, ubezpieczenia. Pokazywany jest ich udział we wszystkich wydatkach."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Budżety i cele",
        "items": [
         [
          "Budżety miesięczne",
          "Obok wykresu wydatków według kategorii. Wpisz miesięczny limit dla kategorii, a dashboard pokaże, ile budżetu wykorzystano."
         ],
         [
          "Faktycznie / Cel",
          "Porównuje faktyczne przychody i wydatki z celami. Cel przychodów wpisujesz sam; cel wydatków równa się sumie budżetów miesięcznych."
         ],
         [
          "Cel finansowy",
          "Możesz mieć kilka celów: przełączaj się między nimi kartami u góry karty, „+” dodaje nowy. Dla każdego wpisz nazwę, kwotę i opcjonalnie datę. Dashboard pokazuje postęp, ile zostało, ile odkładać co miesiąc, twoje średnie tempo z 12 miesięcy i kiedy przy tym tempie osiągniesz cel."
         ],
         [
          "Postęp liczony według",
          "„Wszystkie aktywa” lub „Dostępne”. „Wszystkie aktywa” domyślnie pomija ręczne składniki (mieszkanie, samochód) i długi, aby cel śledził prawdziwe pieniądze. Zmienia to przełącznik „Uwzględniaj ręczne aktywa i długi” w edytorze celu."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transakcje",
        "items": [
         [
          "Tabela",
          "Wszystkie transakcje dla bieżących filtrów: data, konto, kategoria, typ, kwota. Najpierw widać tylko część; „Pokaż wszystko” rozwija listę."
         ],
         [
          "Filtr jednym kliknięciem",
          "Kliknięcie wartości w tabeli (konto, kategoria itd.) filtruje według niej cały dashboard. Kliknij ponownie, aby wyczyścić."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Kalendarz",
        "items": [
         [
          "Widok dzienny",
          "Każdy dzień pokazuje swoje przychody i wydatki. Kliknij dzień, aby wyświetlić jego transakcje po prawej."
         ],
         [
          "Nawigacja",
          "Strzałki przechodzą między miesiącami, kliknięcie nazwy miesiąca przełącza na widok roku, przycisk z kropką wraca do dziś."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "Na telefonie",
        "items": [
         [
          "Dolny pasek",
          "Przegląd, Wydatki, Trendy, Konta, Więcej. Każda karta pokazuje swoją część dashboardu."
         ],
         [
          "Karta „Więcej”",
          "Przyciski nagłówka w tych samych grupach oraz Kalendarz, Transakcje, przewodnik i Ustawienia."
         ],
         [
          "Miesiąc i strzałki",
          "Przełącznik Miesiąc/Rok i strzałki ‹ › nad kartami szybko zmieniają okres."
         ],
         [
          "Filtry",
          "Otwierają się od dołu jako panel. Zamknij przyciskiem „Zamknij” lub stuknięciem poza nim."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Dane i prywatność",
        "items": [
         [
          "Aplikacja PFinance",
          "Na komputerze z szerokim ekranem strona PFinance sama otwiera ten pulpit. Przycisk „Aplikacja” (ikona telefonu) u góry strony otwiera samą aplikację w tej karcie, np. żeby dodać zapis. Z powrotem prowadzi pozycja „Pulpit” na początku listy „Więcej”."
         ],
         [
          "Gdzie są dane",
          "Tylko w tej przeglądarce na tym urządzeniu, razem z danymi aplikacji PFinance. Jeśli w aplikacji włączona jest synchronizacja, aplikacja trzyma kopię w chmurze PFinance. Sam pulpit łączy się z siecią tylko po kursy walut i kurs bitcoina."
         ],
         [
          "Inna przeglądarka lub urządzenie",
          "Otwórz tam PFinance i włącz synchronizację tym samym kontem: dane pojawią się w aplikacji i w pulpicie. Ustawienia pulpitu przenieś kopią zapasową (Ustawienia → „Kopia zapasowa ustawień”)."
         ],
         [
          "Ustawienia",
          "Motyw, język, waluta, budżety, cele i wszystko w panelu ustawień są zapamiętywane automatycznie."
         ],
         [
          "Tryb prywatności",
          "Klawisz P rozmywa wszystkie kwoty na ekranie i pokazuje je z powrotem (zob. „Ustawienia”)."
         ]
        ]
       }
      ]
     },
     "es": {
      "title": "Cómo usar el panel",
      "sub": "Guía detallada de cada sección",
      "close": "Cerrar",
      "toc": "Contenido",
      "quick": "Inicio rápido",
      "quickSteps": [
       "Añade registros en la app PFinance en este ordenador (el botón «App» arriba): el panel muestra los mismos registros, cuentas, presupuestos y objetivos y se actualiza solo.",
       "Abre «Filtros» y elige un periodo: este mes, los últimos 3 meses, un año o todos los datos.",
       "Lee las tarjetas de arriba, los gráficos de abajo y la tabla de transacciones. Al hacer clic en una barra o una fila, los datos se filtran al instante."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Datos de PFinance",
        "items": [
         [
          "De dónde salen los datos",
          "El panel muestra los datos de la app PFinance guardados en este navegador. No hace falta importar nada: en cuanto se añade o cambia un registro en la app, el panel se actualiza solo."
         ],
         [
          "Sincronización",
          "Si la sincronización está activada en la app («Más → Sincronización»), el panel recoge los cambios de otros dispositivos mientras está abierto, igual que la app. No hace falta iniciar sesión aparte en el panel."
         ],
         [
          "Añadir o cambiar un registro",
          "El panel solo muestra los datos. Para añadir, cambiar o borrar un registro, pulsa el botón «App» (icono de teléfono) en la parte superior de la página."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Cabecera y botones",
        "items": [
         [
          "Grupos de botones",
          "Los botones bajo el logotipo forman grupos con más espacio entre ellos: «App» (icono de teléfono, solo en pantalla ancha), calendario, moneda, vista (tema, pantalla completa, ajustes)."
         ],
         [
          "Logotipo",
          "Abre esta guía. A su lado está la fecha de la última transacción («a fecha de»)."
         ],
         [
          "Tipos de cambio",
          "El panel toma los tipos de cambio de PFinance («Más → Monedas adicionales»), así que los importes coinciden con la app, y recoge solo los tipos actualizados en la app. Un tipo en línea solo se usa para una moneda que la app no tiene."
         ],
         [
          "Calendario",
          "Transacciones por día."
         ],
         [
          "Idioma",
          "Siempre el mismo que en la app PFinance («Más → Idioma») y cambia con él. Define todos los textos y el formato de fechas y números."
         ],
         [
          "Moneda",
          "Cualquier moneda de la app PFinance. Todos los importes se convierten a la moneda elegida con los tipos de la app, o con el tipo en línea si la app no lo tiene."
         ],
         [
          "Tema",
          "Cambia entre oscuro y claro. Tu elección se recuerda."
         ],
         [
          "Pantalla completa",
          "Amplía el panel a toda la pantalla. La tecla F hace lo mismo."
         ],
         [
          "Ajustes (controles deslizantes)",
          "Abre el panel de ajustes (ver «Ajustes»)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Ajustes",
        "items": [
         [
          "Cómo abrirlo",
          "El botón de controles deslizantes a la derecha de la cabecera; en el teléfono, la pestaña «Más» → «Ajustes». La lista de secciones está a la izquierda del panel. Los cambios se aplican y se guardan al instante; no hay un botón «Guardar» aparte."
         ],
         [
          "Tarjetas y cuentas",
          "Qué cuentas aparecen como tarjetas bancarias a la derecha, en qué orden, con qué nombre, subtítulo y diseño (8 predefinidos o tus propios colores). El saldo de la tarjeta sale de los movimientos de la cuenta en PFinance. Si la moneda de la cuenta difiere de la del panel, la cifra grande es el saldo en la moneda de la cuenta y debajo aparece en la moneda del panel."
         ],
         [
          "Tarjeta fuera de Cuentas",
          "Si la cuenta de una tarjeta no forma parte de ninguna fila de Cuentas, su editor ofrece «Cuenta en el total de Cuentas»."
         ],
         [
          "Filas de Cuentas",
          "Para cada fila: nombre, icono, tipo, moneda, enlace y qué cuentas de PFinance incluye (por ejemplo, «Efectivo» = Efectivo + Cartera). Las filas se pueden ocultar, reordenar y añadir para cualquier cuenta. Una fila oculta no cuenta ni en el total ni en «Disponible». Las filas predeterminadas se pueden ocultar, pero no eliminar. «Restaurar Cuentas predeterminados» lo restablece todo. «Ocultar filas con importe cero» quita las filas vacías."
         ],
         [
          "Ahorros",
          "La tarjeta «Ahorros» está oculta por defecto. Activa «Mostrar la tarjeta», elige las cuentas de ahorro (por defecto de tipo «Ahorros» e «Inversiones»; «Restablecer» deshace la elección) y, si quieres, indica una palabra o etiqueta (varias separadas por comas, p. ej. ahorrado, #ahorro)."
         ],
         [
          "Tipos de fila",
          "Efectivo, Banco, Metales, Inversiones: saldo de la cuenta en PFinance. Moneda: importe en la moneda de la fila, convertido para el total. Depósito: como Moneda, un saldo negativo se muestra como 0. Cripto: cantidad de BTC × BTC/USDT (los ajustes de bitcoin están en el botón de la fila en Cuentas)."
         ],
         [
          "Activo manual",
          "Un piso, un coche, dinero prestado a alguien: cualquier cosa que no esté en PFinance. Usa «+ Activo manual». Añade una o varias valoraciones «fecha + importe»; se usa la última hasta hoy. La depreciación en % anual reduce el importe con el tiempo (útil para un coche). Si la valoración tiene más de 6 meses, aparece «actualízala» bajo el importe."
         ],
         [
          "Deuda",
          "Un préstamo o pago a plazos, «+ Deuda». Se muestra en rojo con signo menos y se resta del total de Cuentas. «Según el plan de pagos»: importe, interés, cuota mensual y fecha de inicio; el saldo se calcula y debajo se muestran los meses restantes. «Según la cuenta de PFinance»: saldo = importe del préstamo menos todo lo abonado en las cuentas seleccionadas (tus pagos). El plan no conoce las amortizaciones anticipadas; usa el modo PFinance o actualiza el importe y la fecha de inicio."
         ],
         [
          "Metales a precio de mercado",
          "En la fila de metales activa «Valor a precio de mercado» e introduce el peso en gramos, el precio por gramo y su moneda. El importe de PFinance se toma como precio de compra; la ganancia o pérdida se muestra bajo el importe. La fecha del precio se fija automáticamente al cambiar el precio; al cabo de un mes la fila pide actualizarlo."
         ],
         [
          "Intereses del depósito",
          "En la fila del depósito activa «Devengar intereses»: tipo, impuesto sobre intereses, fechas de inicio y fin, capitalización mensual o al vencimiento. El saldo de PFinance es el capital; el total incluye también los intereses devengados hasta hoy después de impuestos. Bajo el importe se muestran los días restantes y la fila se resalta 7 días antes del final. Las aportaciones durante el plazo generan intereses como si estuvieran desde la fecha de inicio."
         ],
         [
          "Intereses ya en PFinance",
          "Si ya registras los pagos de intereses en PFinance, activa «Ya registro los intereses en PFinance» para no contarlos dos veces. Los días restantes se siguen mostrando."
         ],
         [
          "Formato de importes",
          "0, 1 o 2 decimales y abreviación de importes grandes (desde 10 000: 12,3 mil, 1,25 M). Los ejes de los gráficos siempre usan números enteros."
         ],
         [
          "Modo privado",
          "Difumina todos los importes, útil cuando enseñas la pantalla a otras personas. Actívalo aquí, con la tecla P o automáticamente al abrir el panel («Activar al abrir el panel»). Mientras está activo, se ve un indicador en pantalla."
         ],
         [
          "Copia de seguridad",
          "La exportación guarda los ajustes del panel en un único archivo .json: filtros, tarjetas, filas de Cuentas, tema. Los registros, objetivos y presupuestos no se incluyen: están en PFinance. Importar desde el archivo lleva los ajustes a otro navegador o dispositivo."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filtros y periodo",
        "items": [
         [
          "Botón «Filtros»",
          "Abre el panel de filtros. Ciérralo haciendo clic fuera, con «Cerrar» o con Esc."
         ],
         [
          "Periodos rápidos",
          "Este mes, Últimos 3 meses, En lo que va de año, Año pasado, Todos los datos. Un clic fija el año y los meses."
         ],
         [
          "Año y meses",
          "Puedes elegir varios meses. Todas las tarjetas y gráficos usan solo el periodo seleccionado."
         ],
         [
          "Cuenta, categoría, subcategoría",
          "Limitan los datos a una cuenta o partida. La lista de subcategorías depende de la categoría elegida."
         ],
         [
          "La nota contiene",
          "Busca en el texto de la nota, por ejemplo el nombre de una tienda."
         ],
         [
          "Restablecer",
          "Devuelve todos los filtros a sus valores predeterminados."
         ],
         [
          "Mes / Año",
          "Cambia la agrupación de los gráficos entre meses y años."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Tarjetas principales",
        "items": [
         [
          "Ingresos (total)",
          "Ingresos totales del periodo. La insignia de la esquina compara los ingresos del año en curso con todo el año anterior."
         ],
         [
          "Gastos (total)",
          "Gastos totales del periodo y su parte de los ingresos."
         ],
         [
          "Saldo",
          "Ingresos menos gastos. Debajo está la tasa de ahorro: la parte de los ingresos que conservaste."
         ],
         [
          "Ahorros",
          "Cuánto apartaste en el período elegido: transferencias a las cuentas de ahorro menos transferencias desde ellas, más los registros con tu palabra o etiqueta en la nota o descripción (un gasto o transferencia marcado se suma, un ingreso se resta). El porcentaje es la parte de los ingresos. La tarjeta solo aparece si está activada en Ajustes → Ahorros."
         ],
         [
          "Promedios mensuales",
          "Ingreso medio y gasto medio por mes en el periodo seleccionado."
         ],
         [
          "Fondo de emergencia",
          "Cuántos meses dura el dinero disponible con el gasto medio. Un objetivo habitual es de 3–6 meses."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Bancos y activos",
        "items": [
         [
          "Tarjetas bancarias",
          "A la derecha de las tarjetas principales: tus cuentas de tarjeta y bancarias y tarjetas de crédito de PFinance con saldo en la moneda de la cuenta, entradas y salidas medias mensuales y diarias y un minigráfico. Qué cuentas y cómo se elige en Ajustes → Tarjetas y cuentas; puede haber tantas tarjetas como cuentas. Una cuenta mostrada como tarjeta no se repite en la lista de Cuentas, pero cuenta en el total y en «Disponible». El porcentaje de la tarjeta se calcula como en la app. El signo en la esquina de la tarjeta, como en las filas, muestra «Incluir en los totales»: «+» cuenta, «−» no."
         ],
         [
          "Cuentas",
          "Filas con el importe de cada grupo: efectivo, euro, dólar, depósito, cripto, metales, trading y las que añadas. El total está arriba con «Disponible» debajo. El total son todas las cuentas, también las ocultas en PFinance (no tienen fila). «Disponible» es el «Total» de la app: solo las cuentas con «Incluir en los totales». El signo a la derecha de la fila muestra esa opción: «+» cuenta, «−» no. Un clic en el signo (en la fila o en la tarjeta) lo cambia solo en el panel, para experimentar; la próxima vez que se abra el panel, los signos vuelven a ser como en la app. El porcentaje junto a una fila es como en la app: su parte de los activos, o de los pasivos si la cuenta es negativa; las cuentas fuera de los totales no lo tienen. Las filas se cambian en Ajustes. La flecha junto al título contrae la tarjeta; al hacer clic en el título se muestra el gráfico."
         ],
         [
          "Bienes y deudas",
          "Si se añaden deudas, bajo el total aparece «Bienes … · Deudas …». El total significa entonces patrimonio neto: bienes menos deudas."
         ],
         [
          "Segunda línea bajo un importe",
          "Algunas filas muestran una pista: ganancia o pérdida (cripto, metales a precio de mercado), intereses devengados y días restantes de un depósito, fecha de valoración de un activo manual, meses restantes de una deuda. El naranja significa que hay que actualizar algo."
         ],
         [
          "Selector «Disponible»",
          "El más o el menos junto a cada fila. Una fila activada cuenta en «Disponible» y en el fondo de emergencia. Por ejemplo, desactiva el depósito si ese dinero está bloqueado. Las filas nuevas, los activos manuales y las deudas están desactivados por defecto."
         ],
         [
          "Total incompleto",
          "Si una moneda no tiene tipo de cambio, bajo el total aparece un aviso con las filas afectadas. Añade un tipo para esa moneda en la app: «Más → Monedas adicionales»."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Gráficos y tendencias",
        "items": [
         [
          "Tendencias — ingresos/gastos",
          "Barras por mes o año más una media móvil (MA). La ventana MA define cuántos meses se suavizan."
         ],
         [
          "Ingresos por categoría",
          "Líneas separadas para las tres mayores categorías de ingresos por mes."
         ],
         [
          "Flujo de caja acumulado",
          "Cómo cambia con el tiempo el total acumulado de ingresos menos gastos."
         ],
         [
          "Cascada",
          "Un botón del gráfico cambia a una cascada: cómo cada partida añade o quita dinero."
         ],
         [
          "Proyección",
          "Prolonga la tendencia lineal de los últimos meses. El horizonte define hasta dónde y la ventana de tendencia cuántos meses recientes se usan. Es una guía, no una promesa."
         ],
         [
          "Ingresos y gastos por categoría",
          "Total y promedio mensual por categoría. Haz clic en una categoría de gastos para ver sus subcategorías; «← Atrás» vuelve."
         ],
         [
          "Información emergente",
          "Pasa el cursor por cualquier punto o barra para ver los importes exactos."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Análisis de gastos",
        "items": [
         [
          "Mayores gastos",
          "Las mayores transacciones individuales del periodo. Al hacer clic en una fila se muestra en la tabla de transacciones."
         ],
         [
          "Valores atípicos por categoría",
          "Transacciones de al menos tres veces la media de su categoría. La categoría necesita al menos 3 transacciones."
         ],
         [
          "Gastos recurrentes",
          "Pagos con la misma categoría, subcategoría e importe en al menos dos meses: suscripciones, alquiler, seguros. Se muestra su parte del total de gastos."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Presupuestos y objetivos",
        "items": [
         [
          "Presupuestos mensuales",
          "Junto al gráfico de gastos por categoría. Introduce un límite mensual por categoría y el panel muestra cuánto presupuesto se ha usado."
         ],
         [
          "Real / Objetivo",
          "Compara los ingresos y gastos reales con los objetivos. El objetivo de ingresos lo introduces tú; el de gastos es la suma de los presupuestos mensuales."
         ],
         [
          "Objetivo financiero",
          "Puedes tener varios objetivos: cambia entre ellos con las pestañas de la parte superior de la tarjeta; «+» añade uno. Para cada uno introduce un nombre, un importe y, si quieres, una fecha. El panel muestra el progreso, lo que falta, cuánto apartar cada mes, tu ritmo medio de 12 meses y cuándo alcanzarás el objetivo a ese ritmo."
         ],
         [
          "Progreso basado en",
          "«Todos los activos» o «Disponible». «Todos los activos» excluye por defecto los activos manuales (piso, coche) y las deudas, para que el objetivo siga dinero real. El selector «Incluir activos y deudas manuales» del editor del objetivo lo cambia."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transacciones",
        "items": [
         [
          "Tabla",
          "Todas las transacciones de los filtros actuales: fecha, cuenta, categoría, tipo, importe. Al principio solo se muestra una parte; «Mostrar todo» despliega la lista."
         ],
         [
          "Filtro con un clic",
          "Al hacer clic en un valor de la tabla (cuenta, categoría, etc.) se filtra todo el panel por él. Vuelve a hacer clic para quitarlo."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Calendario",
        "items": [
         [
          "Vista diaria",
          "Cada día muestra sus ingresos y gastos. Haz clic en un día para ver sus transacciones a la derecha."
         ],
         [
          "Navegación",
          "Las flechas pasan de un mes a otro, al hacer clic en el nombre del mes se cambia a la vista anual y el botón del punto vuelve a hoy."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "En el teléfono",
        "items": [
         [
          "Barra inferior",
          "Resumen, Gastos, Tendencias, Cuentas, Más. Cada pestaña muestra su parte del panel."
         ],
         [
          "Pestaña «Más»",
          "Los botones de la cabecera en los mismos grupos, además de Calendario, Transacciones, la guía y Ajustes."
         ],
         [
          "Mes y flechas",
          "El selector Mes/Año y las flechas ‹ › sobre las tarjetas cambian el periodo rápidamente."
         ],
         [
          "Filtros",
          "Se abren desde abajo como un panel. Ciérralos con «Cerrar» o tocando fuera."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Datos y privacidad",
        "items": [
         [
          "App PFinance",
          "En un ordenador con pantalla ancha, el sitio de PFinance abre este panel por sí solo. El botón «App» (icono de teléfono) en la parte superior de la página abre la propia app en esta pestaña, por ejemplo para añadir un registro. Para volver, usa la opción «Panel», la primera de la lista «Más»."
         ],
         [
          "Dónde están los datos",
          "Solo en este navegador y en este dispositivo, junto con los datos de la app PFinance. Si la sincronización está activada, la app guarda una copia en la nube de PFinance. El panel solo se conecta a la red para los tipos de cambio y el precio del bitcoin."
         ],
         [
          "Otro navegador o dispositivo",
          "Abre allí PFinance y activa la sincronización con la misma cuenta: los datos aparecen en la app y en el panel. Los ajustes del panel se pasan con una copia de seguridad (Ajustes → «Copia de seguridad de ajustes»)."
         ],
         [
          "Ajustes",
          "El tema, el idioma, la moneda, los presupuestos, los objetivos y todo lo del panel de ajustes se recuerdan automáticamente."
         ],
         [
          "Modo privado",
          "La tecla P difumina todos los importes de la pantalla y los vuelve a mostrar (ver «Ajustes»)."
         ]
        ]
       }
      ]
     },
     "fr": {
      "title": "Comment utiliser le tableau de bord",
      "sub": "Guide détaillé de chaque section",
      "close": "Fermer",
      "toc": "Sommaire",
      "quick": "Démarrage rapide",
      "quickSteps": [
       "Ajoute les opérations dans l’application PFinance sur cet ordinateur (le bouton « Application » en haut) : le tableau de bord affiche les mêmes opérations, comptes, budgets et objectifs et se met à jour tout seul.",
       "Ouvrez « Filtres » et choisissez une période : ce mois-ci, les 3 derniers mois, une année ou toutes les données.",
       "Lisez les cartes en haut, les graphiques en dessous et le tableau des transactions. Un clic sur une barre ou une ligne filtre aussitôt les données."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Données de PFinance",
        "items": [
         [
          "D’où viennent les données",
          "Le tableau de bord affiche les données de l’application PFinance enregistrées dans ce navigateur. Rien à importer : dès qu’une opération est ajoutée ou modifiée dans l’application, le tableau de bord se met à jour tout seul."
         ],
         [
          "Synchronisation",
          "Si la synchronisation est activée dans l’application (« Plus → Synchronisation »), le tableau de bord récupère les changements des autres appareils pendant qu’il est ouvert, comme l’application. Aucune connexion séparée n’est nécessaire."
         ],
         [
          "Ajouter ou modifier une opération",
          "Le tableau de bord ne fait qu’afficher les données. Pour ajouter, modifier ou supprimer une opération, clique sur le bouton « Application » (icône de téléphone) en haut de la page."
         ]
        ]
       },
       {
        "k": "header",
        "t": "En-tête et boutons",
        "items": [
         [
          "Groupes de boutons",
          "Les boutons sous le logo forment des groupes séparés par un espace plus large : « Application » (icône de téléphone, grand écran uniquement), calendrier, devise, affichage (thème, plein écran, paramètres)."
         ],
         [
          "Logo",
          "Ouvre ce guide. À côté figure la date de la dernière transaction (« au »)."
         ],
         [
          "Taux de change",
          "Le tableau de bord prend les taux de change dans PFinance (« Plus → Devises supplémentaires »), les montants correspondent donc à l’application, et il reprend tout seul les taux mis à jour dans l’application. Un taux en ligne ne sert que pour une devise sans taux dans l’application."
         ],
         [
          "Calendrier",
          "Transactions par jour."
         ],
         [
          "Langue",
          "Toujours la même que dans l’application PFinance (« Plus → Langue ») et change avec elle. Elle fixe tous les libellés ainsi que le format des dates et des nombres."
         ],
         [
          "Devise",
          "N’importe quelle devise de l’application PFinance. Tous les montants sont convertis dans la devise choisie aux taux de l’application, ou au taux en ligne si l’application n’en a pas."
         ],
         [
          "Thème",
          "Bascule entre sombre et clair. Votre choix est mémorisé."
         ],
         [
          "Plein écran",
          "Affiche le tableau de bord sur tout l’écran. La touche F fait de même."
         ],
         [
          "Paramètres (curseurs)",
          "Ouvre le panneau des paramètres (voir « Paramètres »)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Paramètres",
        "items": [
         [
          "Comment l’ouvrir",
          "Le bouton à curseurs à droite de l’en-tête ; sur téléphone, l’onglet « Plus » → « Paramètres ». La liste des sections est à gauche du panneau. Les modifications s’appliquent et s’enregistrent immédiatement ; il n’y a pas de bouton « Enregistrer » séparé."
         ],
         [
          "Cartes et comptes",
          "Quels comptes apparaissent comme cartes bancaires à droite, dans quel ordre, avec quel nom, sous-titre et design (8 modèles ou vos propres couleurs). Le solde de la carte provient des mouvements du compte dans PFinance. Si la devise du compte diffère de celle du tableau de bord, le grand chiffre est le solde dans la devise du compte, avec la devise du tableau de bord en dessous."
         ],
         [
          "Carte hors Comptes",
          "Si le compte d’une carte ne fait partie d’aucune ligne de Comptes, son éditeur propose « Compte dans le total des Comptes »."
         ],
         [
          "Lignes des Comptes",
          "Pour chaque ligne : nom, icône, type, devise, lien et comptes PFinance inclus (par exemple « Espèces » = Espèces + Portefeuille). Les lignes peuvent être masquées, réordonnées et ajoutées pour n’importe quel compte. Une ligne masquée ne compte ni dans le total ni dans le « Disponible ». Les lignes par défaut peuvent être masquées mais pas supprimées. « Rétablir les Comptes par défaut » réinitialise tout. « Masquer les lignes à montant nul » retire les lignes vides."
         ],
         [
          "Épargne",
          "La carte « Épargne » est masquée par défaut. Activez « Afficher la carte », choisissez les comptes d’épargne (par défaut de type « Épargne » et « Investissements » ; « Rétablir par défaut » annule le choix) et, si vous voulez, indiquez un mot ou un tag (plusieurs séparés par des virgules, p. ex. épargné, #épargne)."
         ],
         [
          "Types de ligne",
          "Espèces, Banque, Métaux, Investissements : solde du compte dans PFinance. Devise : montant dans la devise de la ligne, converti pour le total. Dépôt à terme : comme Devise, un solde négatif s’affiche comme 0. Crypto : quantité de BTC × BTC/USDT (les réglages bitcoin sont derrière le bouton de la ligne dans Comptes)."
         ],
         [
          "Actif manuel",
          "Un appartement, une voiture, de l’argent prêté à quelqu’un : tout ce qui n’est pas dans PFinance. Utilisez « + Actif manuel ». Ajoutez une ou plusieurs évaluations « date + montant » ; la dernière jusqu’à aujourd’hui est utilisée. L’amortissement en % par an réduit le montant au fil du temps (pratique pour une voiture). Si l’évaluation date de plus de 6 mois, « à mettre à jour » apparaît sous le montant."
         ],
         [
          "Dette",
          "Un prêt ou un paiement échelonné, « + Dette ». Affiché en rouge avec un signe moins et soustrait du total des Comptes. « Selon l’échéancier » : montant, taux, mensualité et date de début ; le solde est calculé et les mois restants s’affichent en dessous. « Selon le compte PFinance » : solde = montant du prêt moins tout ce qui a été versé sur les comptes choisis (vos remboursements). L’échéancier ignore les remboursements anticipés ; utilisez le mode PFinance ou mettez à jour le montant et la date de début."
         ],
         [
          "Métaux au prix du marché",
          "Dans la ligne des métaux, activez « Valeur au prix du marché » et saisissez le poids en grammes, le prix au gramme et sa devise. Le montant PFinance est considéré comme le prix d’achat ; le gain ou la perte s’affiche sous le montant. La date du prix est fixée automatiquement quand vous changez le prix ; au bout d’un mois, la ligne demande une mise à jour."
         ],
         [
          "Intérêts du dépôt",
          "Dans la ligne du dépôt, activez « Calculer les intérêts » : taux, impôt sur les intérêts, dates de début et de fin, capitalisation mensuelle ou à l’échéance. Le solde PFinance est le capital ; le total inclut aussi les intérêts courus à ce jour après impôt. Les jours restants s’affichent sous le montant et la ligne est mise en évidence 7 jours avant la fin. Les versements en cours de terme rapportent des intérêts comme s’ils étaient là depuis la date de début."
         ],
         [
          "Intérêts déjà dans PFinance",
          "Si vous enregistrez déjà les versements d’intérêts dans PFinance, activez « J’enregistre déjà les intérêts dans PFinance » pour ne pas les compter deux fois. Les jours restants restent affichés."
         ],
         [
          "Affichage des montants",
          "0, 1 ou 2 décimales et abréviation des grands montants (à partir de 10 000 : 12,3 k, 1,25 M). Les axes des graphiques utilisent toujours des nombres entiers."
         ],
         [
          "Mode confidentialité",
          "Floute tous les montants, pratique quand vous montrez l’écran à d’autres. Activez-le ici, avec la touche P ou automatiquement à l’ouverture du tableau de bord (« Activer à l’ouverture du tableau de bord »). Tant qu’il est actif, un repère est visible à l’écran."
         ],
         [
          "Sauvegarde",
          "L’export enregistre les paramètres du tableau de bord dans un seul fichier .json : filtres, cartes, lignes des Comptes, thème. Les opérations, objectifs et budgets ne sont pas inclus : ils sont dans PFinance. L’import depuis le fichier transfère les paramètres vers un autre navigateur ou appareil."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filtres et période",
        "items": [
         [
          "Bouton « Filtres »",
          "Ouvre le panneau des filtres. Fermez-le en cliquant à l’extérieur, avec « Fermer » ou avec Échap."
         ],
         [
          "Périodes rapides",
          "Ce mois-ci, 3 derniers mois, Depuis le début de l’année, Année dernière, Toutes les données. Un clic règle l’année et les mois."
         ],
         [
          "Année et mois",
          "Vous pouvez choisir plusieurs mois. Toutes les cartes et tous les graphiques n’utilisent que la période sélectionnée."
         ],
         [
          "Compte, catégorie, sous-catégorie",
          "Restreignent les données à un compte ou un poste. La liste des sous-catégories dépend de la catégorie choisie."
         ],
         [
          "La note contient",
          "Recherche dans le texte de la note, par exemple le nom d’un magasin."
         ],
         [
          "Réinitialiser",
          "Remet tous les filtres à leurs valeurs par défaut."
         ],
         [
          "Mois / Année",
          "Bascule le regroupement des graphiques entre mois et années."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Cartes principales",
        "items": [
         [
          "Revenus (total)",
          "Revenus totaux de la période. Le badge dans le coin compare les revenus depuis le début de l’année avec toute l’année précédente."
         ],
         [
          "Dépenses (total)",
          "Dépenses totales de la période et leur part des revenus."
         ],
         [
          "Solde",
          "Revenus moins dépenses. En dessous, le taux d’épargne : la part des revenus que vous avez gardée."
         ],
         [
          "Épargne",
          "Combien vous avez mis de côté sur la période choisie : virements vers les comptes d’épargne moins virements depuis eux, plus les opérations avec votre mot ou tag dans la note ou la description (une dépense ou un virement marqué est ajouté, un revenu soustrait). Le pourcentage est la part du revenu. La carte n’apparaît que si elle est activée dans Paramètres → Épargne."
         ],
         [
          "Moyennes mensuelles",
          "Revenu moyen et dépense moyenne par mois sur la période sélectionnée."
         ],
         [
          "Épargne de précaution",
          "Combien de mois votre argent disponible tient avec les dépenses moyennes. L’objectif courant est de 3 à 6 mois."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Banques et actifs",
        "items": [
         [
          "Cartes bancaires",
          "À droite des cartes principales : vos comptes carte et bancaires et cartes de crédit de PFinance avec solde dans la devise du compte, entrées et sorties moyennes mensuelles et quotidiennes et un mini-graphique. Les comptes affichés se règlent dans Paramètres → Cartes et comptes ; il peut y avoir autant de cartes que de comptes. Un compte affiché en carte n’est pas répété dans la liste des Comptes, mais il compte dans le total et le « Disponible ». Le pourcentage de la carte se calcule comme dans l’application. Le signe dans le coin de la carte, comme dans les lignes, montre « Inclure dans les totaux » : « + » compté, « − » non."
         ],
         [
          "Comptes",
          "Lignes avec le montant de chaque groupe : espèces, euro, dollar, dépôt, crypto, métaux, trading et celles que vous ajoutez. Le total est en haut avec « Disponible » en dessous. Le total regroupe tous les comptes, y compris ceux masqués dans PFinance (sans ligne). « Disponible » est le « Total » de l’application : seulement les comptes avec « Inclure dans les totaux ». Le signe à droite de la ligne montre ce réglage : « + » compté, « − » non. Un clic sur le signe (dans une ligne ou sur une carte) le change seulement dans le tableau de bord, pour essayer ; à la prochaine ouverture, les signes suivent de nouveau l’application. Le pourcentage à côté d’une ligne est calculé comme dans l’application : sa part des actifs, ou des passifs pour un compte négatif ; les comptes hors totaux n’en ont pas. Les lignes se modifient dans les Paramètres. La flèche à côté du titre replie la carte ; un clic sur le titre affiche le graphique."
         ],
         [
          "Biens et dettes",
          "Si des dettes sont ajoutées, « Biens … · Dettes … » apparaît sous le total. Le total représente alors la valeur nette : biens moins dettes."
         ],
         [
          "Deuxième ligne sous un montant",
          "Certaines lignes affichent une indication : gain ou perte (crypto, métaux au prix du marché), intérêts courus et jours restants d’un dépôt, date d’évaluation d’un actif manuel, mois restants d’une dette. L’orange signifie qu’il faut mettre quelque chose à jour."
         ],
         [
          "Interrupteur « Disponible »",
          "Le plus ou le moins à côté de chaque ligne. Une ligne activée compte dans le « Disponible » et l’épargne de précaution. Par exemple, désactivez le dépôt si cet argent est bloqué. Les nouvelles lignes, les actifs manuels et les dettes sont désactivés par défaut."
         ],
         [
          "Total incomplet",
          "Si une devise n’a pas de taux de change, un avertissement avec les lignes concernées apparaît sous le total. Ajoutez un taux pour cette devise dans l’application : « Plus → Devises supplémentaires »."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Graphiques et tendances",
        "items": [
         [
          "Tendances — revenus/dépenses",
          "Barres par mois ou par année plus une moyenne mobile (MM). La fenêtre MM définit combien de mois sont lissés."
         ],
         [
          "Revenus par catégorie",
          "Courbes séparées pour les trois plus grandes catégories de revenus par mois."
         ],
         [
          "Flux de trésorerie cumulé",
          "Comment évolue dans le temps le cumul des revenus moins les dépenses."
         ],
         [
          "Cascade",
          "Un bouton sur le graphique bascule vers une cascade : comment chaque poste ajoute ou retire de l’argent."
         ],
         [
          "Projection",
          "Prolonge la tendance linéaire des derniers mois. L’horizon définit jusqu’où, la fenêtre de tendance combien de mois récents sont utilisés. C’est un repère, pas une promesse."
         ],
         [
          "Revenus et dépenses par catégorie",
          "Total et moyenne mensuelle par catégorie. Cliquez sur une catégorie de dépenses pour voir ses sous-catégories ; « ← Retour » revient en arrière."
         ],
         [
          "Infobulles",
          "Survolez n’importe quel point ou barre pour voir les montants exacts."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Analyse des dépenses",
        "items": [
         [
          "Plus grosses dépenses",
          "Les plus grosses transactions individuelles de la période. Un clic sur une ligne l’affiche dans le tableau des transactions."
         ],
         [
          "Valeurs atypiques par catégorie",
          "Transactions d’au moins trois fois la moyenne de leur catégorie. La catégorie doit compter au moins 3 transactions."
         ],
         [
          "Dépenses récurrentes",
          "Paiements avec la même catégorie, sous-catégorie et le même montant sur au moins deux mois : abonnements, loyer, assurances. Leur part de toutes les dépenses est affichée."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Budgets et objectifs",
        "items": [
         [
          "Budgets mensuels",
          "À côté du graphique des dépenses par catégorie. Saisissez une limite mensuelle par catégorie et le tableau de bord indique quelle part du budget est utilisée."
         ],
         [
          "Réel / Objectif",
          "Compare les revenus et dépenses réels aux objectifs. Vous saisissez l’objectif de revenus ; l’objectif de dépenses est égal à la somme des budgets mensuels."
         ],
         [
          "Objectif financier",
          "Vous pouvez avoir plusieurs objectifs : passez de l’un à l’autre avec les onglets en haut de la carte, « + » en ajoute un. Pour chacun, saisissez un nom, un montant et éventuellement une date. Le tableau de bord affiche la progression, ce qui reste, combien mettre de côté chaque mois, votre rythme moyen sur 12 mois et quand vous atteindrez l’objectif à ce rythme."
         ],
         [
          "Progression basée sur",
          "« Tous les actifs » ou « Disponible ». « Tous les actifs » exclut par défaut les actifs manuels (appartement, voiture) et les dettes, pour que l’objectif suive de l’argent réel. L’interrupteur « Inclure les actifs et dettes manuels » de l’éditeur d’objectif change cela."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transactions",
        "items": [
         [
          "Tableau",
          "Toutes les transactions des filtres actuels : date, compte, catégorie, type, montant. Seule une partie est affichée au début ; « Tout afficher » déplie la liste."
         ],
         [
          "Filtre en un clic",
          "Un clic sur une valeur du tableau (compte, catégorie, etc.) filtre tout le tableau de bord sur cette valeur. Cliquez à nouveau pour l’effacer."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Calendrier",
        "items": [
         [
          "Vue par jour",
          "Chaque jour affiche ses revenus et dépenses. Cliquez sur un jour pour lister ses transactions à droite."
         ],
         [
          "Navigation",
          "Les flèches passent d’un mois à l’autre, un clic sur le nom du mois bascule vers la vue annuelle, le bouton à point revient à aujourd’hui."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "Sur téléphone",
        "items": [
         [
          "Barre inférieure",
          "Aperçu, Dépenses, Tendances, Comptes, Plus. Chaque onglet affiche sa partie du tableau de bord."
         ],
         [
          "Onglet « Plus »",
          "Les boutons de l’en-tête dans les mêmes groupes, plus Calendrier, Transactions, le guide et Paramètres."
         ],
         [
          "Mois et flèches",
          "Le sélecteur Mois/Année et les flèches ‹ › au-dessus des cartes changent rapidement la période."
         ],
         [
          "Filtres",
          "S’ouvrent depuis le bas sous forme de panneau. Fermez avec « Fermer » ou en touchant à l’extérieur."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Données et confidentialité",
        "items": [
         [
          "Application PFinance",
          "Sur un ordinateur à grand écran, le site PFinance ouvre ce tableau de bord tout seul. Le bouton « Application » (icône de téléphone) en haut de la page ouvre l’application elle-même dans cet onglet, par exemple pour ajouter une opération. L’élément « Tableau de bord », en tête de la liste « Plus », ramène ici."
         ],
         [
          "Où sont les données",
          "Uniquement dans ce navigateur sur cet appareil, avec les données de l’application PFinance. Si la synchronisation est activée, l’application garde une copie dans le cloud PFinance. Le tableau de bord ne se connecte au réseau que pour les taux de change et le cours du bitcoin."
         ],
         [
          "Autre navigateur ou appareil",
          "Ouvre PFinance là-bas et active la synchronisation avec le même compte : les données apparaissent dans l’application et dans le tableau de bord. Transfère les paramètres du tableau de bord avec une sauvegarde (Paramètres → « Sauvegarde des paramètres »)."
         ],
         [
          "Paramètres",
          "Le thème, la langue, la devise, les budgets, les objectifs et tout le panneau des paramètres sont mémorisés automatiquement."
         ],
         [
          "Mode confidentialité",
          "La touche P floute tous les montants à l’écran et les réaffiche (voir « Paramètres »)."
         ]
        ]
       }
      ]
     },
     "it": {
      "title": "Come usare la dashboard",
      "sub": "Guida dettagliata a ogni sezione",
      "close": "Chiudi",
      "toc": "Indice",
      "quick": "Avvio rapido",
      "quickSteps": [
       "Aggiungi i movimenti nell’app PFinance su questo computer (il pulsante «App» in alto): la dashboard mostra gli stessi movimenti, conti, budget e obiettivi e si aggiorna da sola.",
       "Apri «Filtri» e scegli un periodo: questo mese, gli ultimi 3 mesi, un anno o tutti i dati.",
       "Leggi le schede in alto, i grafici sotto e la tabella delle transazioni. Un clic su una barra o una riga filtra subito i dati."
      ],
      "sections": [
       {
        "k": "start",
        "t": "Dati da PFinance",
        "items": [
         [
          "Da dove vengono i dati",
          "La dashboard mostra i dati dell’app PFinance salvati in questo browser. Non serve importare nulla: appena un movimento viene aggiunto o modificato nell’app, la dashboard si aggiorna da sola."
         ],
         [
          "Sincronizzazione",
          "Se nell’app la sincronizzazione è attiva («Altro → Sincronizzazione»), la dashboard riceve le modifiche dagli altri dispositivi mentre è aperta, come l’app. Non serve un accesso separato nella dashboard."
         ],
         [
          "Aggiungere o modificare un movimento",
          "La dashboard mostra soltanto i dati. Per aggiungere, modificare o eliminare un movimento fai clic sul pulsante «App» (icona del telefono) in alto nella pagina."
         ]
        ]
       },
       {
        "k": "header",
        "t": "Intestazione e pulsanti",
        "items": [
         [
          "Gruppi di pulsanti",
          "I pulsanti sotto il logo formano gruppi con uno spazio maggiore tra loro: «App» (icona del telefono, solo su schermo ampio), calendario, valuta, vista (tema, schermo intero, impostazioni)."
         ],
         [
          "Logo",
          "Apre questa guida. Accanto c’è la data dell’ultima transazione («al»)."
         ],
         [
          "Cambi",
          "La dashboard prende i cambi da PFinance («Altro → Valute aggiuntive»), quindi gli importi coincidono con l’app, e riprende da sola i cambi aggiornati nell’app. Un cambio online serve solo per una valuta che l’app non ha."
         ],
         [
          "Calendario",
          "Transazioni per giorno."
         ],
         [
          "Lingua",
          "Sempre la stessa dell’app PFinance («Altro → Lingua») e cambia con essa. Determina tutte le etichette e il formato di date e numeri."
         ],
         [
          "Valuta",
          "Qualsiasi valuta dell’app PFinance. Tutti gli importi vengono convertiti nella valuta scelta ai cambi dell’app, o al cambio online se l’app non ce l’ha."
         ],
         [
          "Tema",
          "Passa da scuro a chiaro. La scelta viene ricordata."
         ],
         [
          "Schermo intero",
          "Espande la dashboard a tutto lo schermo. Il tasto F fa lo stesso."
         ],
         [
          "Impostazioni (cursori)",
          "Apre il pannello delle impostazioni (vedi «Impostazioni»)."
         ]
        ]
       },
       {
        "k": "settings",
        "t": "Impostazioni",
        "items": [
         [
          "Come aprirle",
          "Il pulsante con i cursori a destra dell’intestazione; sul telefono, la scheda «Altro» → «Impostazioni». L’elenco delle sezioni è a sinistra del pannello. Le modifiche si applicano e si salvano subito; non c’è un pulsante «Salva» separato."
         ],
         [
          "Carte e conti",
          "Quali conti compaiono come carte bancarie a destra, in che ordine, con quale nome, sottotitolo e design (8 modelli o colori personalizzati). Il saldo della carta deriva dai movimenti del conto in PFinance. Se la valuta del conto è diversa da quella della dashboard, il numero grande è il saldo nella valuta del conto e sotto compare nella valuta della dashboard."
         ],
         [
          "Carta fuori dai Conti",
          "Se il conto di una carta non fa parte di nessuna riga dei Conti, il suo editor offre «Conta nel totale dei Conti»."
         ],
         [
          "Righe dei Conti",
          "Per ogni riga: nome, icona, tipo, valuta, link e quali conti PFinance include (per esempio «Contanti» = Contanti + Portafoglio). Le righe si possono nascondere, riordinare e aggiungere per qualsiasi conto. Una riga nascosta non conta né nel totale né in «Disponibile». Le righe predefinite si possono nascondere ma non eliminare. «Ripristina le Conti predefinite» azzera tutto. «Nascondi le righe con importo zero» toglie le righe vuote."
         ],
         [
          "Risparmi",
          "La scheda «Risparmi» è nascosta per impostazione predefinita. Attiva «Mostra la scheda», scegli i conti di risparmio (per impostazione predefinita di tipo «Risparmi» e «Investimenti»; «Ripristina predefiniti» annulla la scelta) e, se vuoi, inserisci una parola o un tag (più voci separate da virgole, es. risparmiato, #risparmio)."
         ],
         [
          "Tipi di riga",
          "Contanti, Banca, Metalli, Investimenti: saldo del conto in PFinance. Valuta: importo nella valuta della riga, convertito per il totale. Deposito: come Valuta, un saldo negativo viene mostrato come 0. Cripto: quantità BTC × BTC/USDT (le impostazioni bitcoin sono nel pulsante della riga nelle Conti)."
         ],
         [
          "Attività manuale",
          "Un appartamento, un’auto, denaro prestato a qualcuno: tutto ciò che non è in PFinance. Usa «+ Attività manuale». Aggiungi una o più valutazioni «data + importo»; si usa l’ultima fino a oggi. L’ammortamento in % annuo riduce l’importo nel tempo (utile per un’auto). Se la valutazione ha più di 6 mesi, sotto l’importo compare «da aggiornare»."
         ],
         [
          "Debito",
          "Un prestito o un pagamento rateale, «+ Debito». Mostrato in rosso con il segno meno e sottratto dal totale dei Conti. «Secondo il piano di rimborso»: importo, tasso, rata mensile e data di inizio; il saldo viene calcolato e sotto compaiono i mesi rimanenti. «Secondo il conto PFinance»: saldo = importo del prestito meno tutto ciò che è stato versato sui conti scelti (i tuoi pagamenti). Il piano non conosce i rimborsi anticipati; usa la modalità PFinance o aggiorna importo e data di inizio."
         ],
         [
          "Metalli a prezzo di mercato",
          "Nella riga dei metalli attiva «Valore a prezzo di mercato» e inserisci il peso in grammi, il prezzo al grammo e la sua valuta. L’importo PFinance è considerato il prezzo di acquisto; guadagno o perdita compaiono sotto l’importo. La data del prezzo si imposta automaticamente quando cambi il prezzo; dopo un mese la riga chiede di aggiornarlo."
         ],
         [
          "Interessi del deposito",
          "Nella riga del deposito attiva «Matura interessi»: tasso, imposta sugli interessi, date di inizio e fine, capitalizzazione mensile o a scadenza. Il saldo PFinance è il capitale; il totale include anche gli interessi maturati a oggi al netto delle imposte. Sotto l’importo compaiono i giorni rimanenti e la riga viene evidenziata 7 giorni prima della fine. I versamenti durante la durata maturano interessi come se fossero presenti dalla data di inizio."
         ],
         [
          "Interessi già in PFinance",
          "Se registri già gli interessi in PFinance, attiva «Registro già gli interessi in PFinance» per non contarli due volte. I giorni rimanenti restano visibili."
         ],
         [
          "Visualizzazione importi",
          "0, 1 o 2 decimali e abbreviazione degli importi grandi (da 10.000: 12,3 mila, 1,25 Mln). Gli assi dei grafici usano sempre numeri interi."
         ],
         [
          "Modalità privacy",
          "Sfoca tutti gli importi, utile quando mostri lo schermo ad altri. Attivala qui, con il tasto P o automaticamente all’apertura della dashboard («Attiva all’apertura della dashboard»). Finché è attiva, sullo schermo è visibile un indicatore."
         ],
         [
          "Backup",
          "L’esportazione salva le impostazioni della dashboard in un unico file .json: filtri, carte, righe dei Conti, tema. Movimenti, obiettivi e budget non sono inclusi: sono in PFinance. L’importazione dal file porta le impostazioni su un altro browser o dispositivo."
         ]
        ]
       },
       {
        "k": "filters",
        "t": "Filtri e periodo",
        "items": [
         [
          "Pulsante «Filtri»",
          "Apre il pannello dei filtri. Chiudilo facendo clic fuori, con «Chiudi» o con Esc."
         ],
         [
          "Periodi rapidi",
          "Questo mese, Ultimi 3 mesi, Da inizio anno, Anno scorso, Tutti i dati. Un clic imposta anno e mesi."
         ],
         [
          "Anno e mesi",
          "Puoi scegliere più mesi. Tutte le schede e i grafici usano solo il periodo selezionato."
         ],
         [
          "Conto, categoria, sottocategoria",
          "Restringono i dati a un conto o a una voce. L’elenco delle sottocategorie dipende dalla categoria scelta."
         ],
         [
          "La nota contiene",
          "Cerca nel testo della nota, per esempio il nome di un negozio."
         ],
         [
          "Azzera",
          "Riporta tutti i filtri ai valori predefiniti."
         ],
         [
          "Mese / Anno",
          "Cambia il raggruppamento dei grafici tra mesi e anni."
         ]
        ]
       },
       {
        "k": "kpi",
        "t": "Schede principali",
        "items": [
         [
          "Entrate (totale)",
          "Entrate totali del periodo. Il badge nell’angolo confronta le entrate da inizio anno con l’intero anno precedente."
         ],
         [
          "Uscite (totale)",
          "Uscite totali del periodo e la loro quota sulle entrate."
         ],
         [
          "Saldo",
          "Entrate meno uscite. Sotto c’è il tasso di risparmio: la quota delle entrate che hai conservato."
         ],
         [
          "Risparmi",
          "Quanto hai messo da parte nel periodo scelto: trasferimenti verso i conti di risparmio meno trasferimenti da essi, più i movimenti con la tua parola o tag nella nota o descrizione (una spesa o un trasferimento marcato viene sommato, un’entrata sottratta). La percentuale è la quota sulle entrate. La scheda appare solo se attivata in Impostazioni → Risparmi."
         ],
         [
          "Medie mensili",
          "Entrata media e uscita media al mese nel periodo selezionato."
         ],
         [
          "Fondo di emergenza",
          "Quanti mesi dura il denaro disponibile con la spesa media. Un obiettivo comune è 3–6 mesi."
         ]
        ]
       },
       {
        "k": "assets",
        "t": "Banche e attività",
        "items": [
         [
          "Carte bancarie",
          "A destra delle schede principali: i tuoi conti carta e bancari e carte di credito di PFinance con saldo nella valuta del conto, entrate e uscite medie mensili e giornaliere e un mini grafico. Quali conti mostrare si sceglie in Impostazioni → Carte e conti; le carte possono essere tante quanti i conti. Un conto mostrato come carta non si ripete nell’elenco dei Conti, ma conta nel totale e in «Disponibile». La percentuale sulla carta si calcola come nell’app. Il segno nell’angolo della carta, come nelle righe, mostra «Includi nei totali»: «+» conta, «−» no."
         ],
         [
          "Conti",
          "Righe con l’importo di ogni gruppo: contanti, euro, dollaro, deposito, cripto, metalli, trading e quelle che aggiungi. Il totale è in alto con «Disponibile» sotto. Il totale comprende tutti i conti, anche quelli nascosti in PFinance (senza riga). «Disponibile» è il «Totale» dell’app: solo i conti con «Includi nei totali». Il segno a destra della riga mostra questa opzione: «+» conta, «−» no. Un clic sul segno (nella riga o sulla carta) lo cambia solo nella dashboard, per provare; alla prossima apertura i segni tornano come nell’app. La percentuale accanto a una riga è come nell’app: la quota delle attività, o delle passività per un conto negativo; i conti fuori dai totali non ce l’hanno. Le righe si modificano nelle Impostazioni. La freccia accanto al titolo comprime la scheda; un clic sul titolo mostra il grafico."
         ],
         [
          "Beni e debiti",
          "Se sono stati aggiunti debiti, sotto il totale compare «Beni … · Debiti …». Il totale indica allora il patrimonio netto: beni meno debiti."
         ],
         [
          "Seconda riga sotto un importo",
          "Alcune righe mostrano un’indicazione: guadagno o perdita (cripto, metalli a prezzo di mercato), interessi maturati e giorni rimanenti di un deposito, data di valutazione di un’attività manuale, mesi rimanenti di un debito. L’arancione indica che qualcosa va aggiornato."
         ],
         [
          "Interruttore «Disponibile»",
          "Il più o il meno accanto a ogni riga. Una riga attiva conta in «Disponibile» e nel fondo di emergenza. Per esempio, disattiva il deposito se quel denaro è vincolato. Le nuove righe, le attività manuali e i debiti sono disattivati per impostazione predefinita."
         ],
         [
          "Totale incompleto",
          "Se una valuta non ha un cambio, sotto il totale compare un avviso con le righe interessate. Aggiungi un cambio per quella valuta nell’app: «Altro → Valute aggiuntive»."
         ]
        ]
       },
       {
        "k": "charts",
        "t": "Grafici e tendenze",
        "items": [
         [
          "Tendenze — entrate/uscite",
          "Barre per mese o anno più una media mobile (MM). La finestra MM stabilisce quanti mesi vengono smussati."
         ],
         [
          "Entrate per categoria",
          "Linee separate per le tre maggiori categorie di entrate per mese."
         ],
         [
          "Flusso di cassa cumulato",
          "Come cambia nel tempo il totale progressivo di entrate meno uscite."
         ],
         [
          "Cascata",
          "Un pulsante sul grafico passa a una cascata: come ogni voce aggiunge o toglie denaro."
         ],
         [
          "Previsione",
          "Prolunga la tendenza lineare degli ultimi mesi. L’orizzonte stabilisce fin dove, la finestra della tendenza quanti mesi recenti vengono usati. È un’indicazione, non una promessa."
         ],
         [
          "Entrate e uscite per categoria",
          "Totale e media mensile per categoria. Fai clic su una categoria di spesa per vederne le sottocategorie; «← Indietro» torna indietro."
         ],
         [
          "Suggerimenti",
          "Passa il cursore su qualsiasi punto o barra per vedere gli importi esatti."
         ]
        ]
       },
       {
        "k": "spend",
        "t": "Analisi delle spese",
        "items": [
         [
          "Spese maggiori",
          "Le singole transazioni più grandi del periodo. Un clic su una riga la mostra nella tabella delle transazioni."
         ],
         [
          "Anomalie per categoria",
          "Transazioni pari ad almeno tre volte la media della loro categoria. La categoria deve avere almeno 3 transazioni."
         ],
         [
          "Spese ricorrenti",
          "Pagamenti con stessa categoria, sottocategoria e importo in almeno due mesi: abbonamenti, affitto, assicurazioni. Viene mostrata la loro quota su tutte le spese."
         ]
        ]
       },
       {
        "k": "goals",
        "t": "Budget e obiettivi",
        "items": [
         [
          "Budget mensili",
          "Accanto al grafico delle uscite per categoria. Inserisci un limite mensile per categoria e la dashboard mostra quanto budget è stato usato."
         ],
         [
          "Effettivo / Obiettivo",
          "Confronta entrate e uscite effettive con gli obiettivi. L’obiettivo di entrata lo inserisci tu; quello di uscita è la somma dei budget mensili."
         ],
         [
          "Obiettivo finanziario",
          "Puoi avere più obiettivi: passa dall’uno all’altro con le schede in alto nella scheda, «+» ne aggiunge uno. Per ciascuno inserisci un nome, un importo e, se vuoi, una data. La dashboard mostra l’avanzamento, quanto manca, quanto mettere da parte ogni mese, il tuo ritmo medio su 12 mesi e quando raggiungerai l’obiettivo a quel ritmo."
         ],
         [
          "Avanzamento basato su",
          "«Tutte le attività» o «Disponibile». «Tutte le attività» esclude per impostazione predefinita le attività manuali (appartamento, auto) e i debiti, così l’obiettivo segue denaro reale. L’interruttore «Includi attività e debiti manuali» nell’editor dell’obiettivo lo cambia."
         ]
        ]
       },
       {
        "k": "tx",
        "t": "Transazioni",
        "items": [
         [
          "Tabella",
          "Tutte le transazioni per i filtri attuali: data, conto, categoria, tipo, importo. All’inizio se ne vede solo una parte; «Mostra tutto» espande l’elenco."
         ],
         [
          "Filtro con un clic",
          "Un clic su un valore della tabella (conto, categoria e così via) filtra l’intera dashboard su quel valore. Fai di nuovo clic per rimuoverlo."
         ]
        ]
       },
       {
        "k": "calendar",
        "t": "Calendario",
        "items": [
         [
          "Vista giornaliera",
          "Ogni giorno mostra le sue entrate e uscite. Fai clic su un giorno per elencarne le transazioni a destra."
         ],
         [
          "Navigazione",
          "Le frecce passano da un mese all’altro, un clic sul nome del mese passa alla vista annuale, il pulsante con il punto torna a oggi."
         ]
        ]
       },
       {
        "k": "phone",
        "t": "Sul telefono",
        "items": [
         [
          "Barra inferiore",
          "Panoramica, Spese, Tendenze, Conti, Altro. Ogni scheda mostra la sua parte della dashboard."
         ],
         [
          "Scheda «Altro»",
          "I pulsanti dell’intestazione negli stessi gruppi, più Calendario, Transazioni, la guida e Impostazioni."
         ],
         [
          "Mese e frecce",
          "Il selettore Mese/Anno e le frecce ‹ › sopra le schede cambiano rapidamente il periodo."
         ],
         [
          "Filtri",
          "Si aprono dal basso come pannello. Chiudi con «Chiudi» o toccando fuori."
         ]
        ]
       },
       {
        "k": "data",
        "t": "Dati e privacy",
        "items": [
         [
          "App PFinance",
          "Su un computer con schermo ampio il sito di PFinance apre da solo questa dashboard. Il pulsante «App» (icona del telefono) in alto nella pagina apre l’app stessa in questa scheda, ad esempio per aggiungere un movimento. La voce «Dashboard», la prima dell’elenco «Altro», riporta qui."
         ],
         [
          "Dove sono i dati",
          "Solo in questo browser su questo dispositivo, insieme ai dati dell’app PFinance. Se la sincronizzazione è attiva, l’app conserva una copia nel cloud PFinance. La dashboard si collega alla rete solo per i cambi valuta e il prezzo del bitcoin."
         ],
         [
          "Altro browser o dispositivo",
          "Apri lì PFinance e attiva la sincronizzazione con lo stesso account: i dati compaiono nell’app e nella dashboard. Trasferisci le impostazioni della dashboard con un backup (Impostazioni → «Backup delle impostazioni»)."
         ],
         [
          "Impostazioni",
          "Tema, lingua, valuta, budget, obiettivi e tutto il pannello delle impostazioni vengono ricordati automaticamente."
         ],
         [
          "Modalità privacy",
          "Il tasto P sfoca tutti gli importi sullo schermo e li mostra di nuovo (vedi «Impostazioni»)."
         ]
        ]
       }
      ]
     }
    };
    const GuideIcon = ({ k }) => React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
        React.createElement("path", { d: GUIDE_ICONS[k] || GUIDE_ICONS.data }));
    function pfGuideFor(lang) {
        return GUIDE_TEXT[lang] || GUIDE_TEXT.uk;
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
