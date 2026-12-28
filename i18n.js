/* Kodify Kids: interface language (uz default, ru, en) and per-device settings shared by all pages.
   KKI.t("Uzbek text", {n:1}) -> translated text; KKI.apply(root) translates text nodes and labels that match the dictionary. */
(function () {
  var L = "uz"; try { L = localStorage.getItem("kk-lang") || "uz"; } catch (e) {}
  if (!/^(uz|ru|en)$/.test(L)) L = "uz";
  document.documentElement.lang = L;
  var D = {
    "Bosh": ["Главная", "Home"], "O'yinlar": ["Игры", "Games"], "Liga": ["Лига", "League"], "Hisob": ["Аккаунт", "Account"], "Sozlamalar": ["Настройки", "Settings"],
    "Xush kelibsiz,": ["Добро пожаловать,", "Welcome,"], "Xayrli tong,": ["Доброе утро,", "Good morning,"], "Xayrli kun,": ["Добрый день,", "Good afternoon,"], "Xayrli kech,": ["Добрый вечер,", "Good evening,"],
    "kunlik seriya": ["дней подряд", "day streak"], "bugun o'ynab saqla!": ["сыграй сегодня!", "play today!"], "o'yin ochding": ["игр открыто", "games opened"], "XP bu hafta": ["XP за неделю", "XP this week"], "liga": ["лига", "league"],
    "Bugungi maqsad": ["Цель на сегодня", "Today's goal"], "10 ta savolga to'g'ri javob ber": ["Ответь правильно на 10 вопросов", "Answer 10 questions correctly"],
    "Maqsad bajarildi!": ["Цель выполнена!", "Goal reached!"], "Zo'r ketyapsan!": ["Отлично идёшь!", "You're doing great!"],
    "Bugun 10 ta to'g'ri javob — barakalla!": ["Сегодня 10 правильных ответов — молодец!", "10 correct answers today — well done!"],
    "Yana {n} ta to'g'ri javob qoldi": ["Осталось {n} правильных ответов", "{n} more correct answers to go"],
    "Bugungi tavsiya": ["Совет дня", "Today's pick"], "Davom ettirish": ["Продолжить", "Continue"],
    "Yakka": ["Один", "Solo"], "Online": ["Онлайн", "Online"], "Sinf bilan": ["С классом", "With class"], "Hammasi": ["Все", "All"], "Hammasi →": ["Все →", "All →"],
    "Eng sevimli": ["Самые любимые", "Favourites"], "Barcha o'yinlar": ["Все игры", "All games"],
    "Ilovani yuklang": ["Установи приложение", "Get the app"], "Bir bosishda ochiladi": ["Открывается одним касанием", "Opens with one tap"], "Yuklab olish": ["Скачать", "Download"],
    "Haftalik liga": ["Недельная лига", "Weekly league"], "Ligadagi taxallusing": ["Твой ник в лиге", "Your league nickname"], "Liga yuklanmoqda...": ["Загрузка лиги...", "Loading league..."],
    "Seriyani boshlash uchun bugun bitta o'yin o'yna!": ["Сыграй сегодня, чтобы начать серию!", "Play today to start a streak!"],
    "Seriyani boshlash uchun bugun bitta savolga to'g'ri javob ber!": ["Ответь сегодня правильно хотя бы на один вопрос, чтобы начать серию!", "Answer one question correctly today to start a streak!"],
    "Har to'g'ri javob — 10 XP, kuniga 300 XP gacha. Haftaning eng yaxshi 10 tasi keyingi ligaga o'tadi. Hafta dushanba kuni yangilanadi.": ["Каждый правильный ответ — 10 XP, до 300 XP в день. Лучшие 10 за неделю переходят в следующую лигу. Неделя обновляется в понедельник.", "Every correct answer is 10 XP, up to 300 XP a day. The week's top 10 move up a league. The week resets on Monday."],
    "Ism": ["Имя", "Name"], "Telefon": ["Телефон", "Phone"], "Obuna": ["Подписка", "Subscription"],
    "Ota-ona kabineti": ["Кабинет родителей", "Parents' area"], "Natijalar, fanlar bo'yicha o'sish, o'yin vaqti chegarasi": ["Результаты, рост по предметам, лимит игрового времени", "Results, progress by subject, play-time limit"],
    "Hisobdan chiqish": ["Выйти из аккаунта", "Log out"], "Kirish": ["Войти", "Log in"], "Yordam kerakmi?": ["Нужна помощь?", "Need help?"],
    "Telegram'da yozing": ["напишите в Telegram", "write to us on Telegram"], "Saytni ochish": ["Открыть сайт", "Open website"],
    "Internet yo'q — saqlangan o'yinlar ochiladi": ["Нет интернета — откроются сохранённые игры", "No internet — saved games will open"],
    "Matematika": ["Математика", "Maths"], "Ingliz tili": ["Английский", "English"], "Rus tili": ["Русский", "Russian"], "Sinf": ["Класс", "Class"], "Yangi": ["Новое", "New"],
    "Tezlik": ["Скорость", "Speed"], "Strategiya": ["Стратегия", "Strategy"], "Do'stlar bilan": ["С друзьями", "With friends"], "3D poyga": ["3D гонка", "3D race"], "Botlar bilan mashq": ["Тренировка с ботами", "Practice with bots"],
    "Online 1×1": ["Онлайн 1×1", "Online 1×1"], "Bot bilan": ["С ботом", "With a bot"], "Jamoalar": ["Команды", "Teams"], "Har qanday fan": ["Любой предмет", "Any subject"], "IT savollari": ["Вопросы по IT", "IT questions"],
    "6–10 yosh": ["6–10 лет", "ages 6–10"], "6–12 yosh": ["6–12 лет", "ages 6–12"], "8–12 yosh": ["8–12 лет", "ages 8–12"],
    "Bilim eshiklari": ["Двери знаний", "Doors of Knowledge"], "Kodify oroli": ["Остров Kodify", "Kodify Island"], "Bilim shahri": ["Город знаний", "City of Knowledge"], "Sehrli duel": ["Волшебная дуэль", "Magic Duel"],
    "Bilim bog'i": ["Сад знаний", "Garden of Knowledge"], "Lava obby": ["Лава обби", "Lava Obby"], "Qal'a himoyasi": ["Защита замка", "Castle Defence"], "Poyga maydoni": ["Гоночная арена", "Race Arena"],
    "Sinf jangi": ["Битва класса", "Class Battle"], "Sinf poygasi": ["Гонка класса", "Class Race"], "Minora jangi": ["Битва башен", "Tower Battle"],
    "Har kuni bitta yangi eshik: matematika, ingliz va rus tili. 4 fasl × 30 eshik, yulduzlar, tangalar va sovg'a sandiqlari.": ["Каждый день новая дверь: математика, английский и русский. 4 сезона × 30 дверей, звёзды, монеты и сундуки.", "A new door every day: maths, English and Russian. 4 seasons × 30 doors, stars, coins and gift chests."],
    "3D yugurish va ko'prik qurish. 4 fasl, 20 bosqich, Boss bosqichlari, do'kon va o'zbekcha qahramonlar.": ["3D бег и строительство мостов. 4 сезона, 20 уровней, боссы, магазин и узбекские герои.", "3D running and bridge building. 4 seasons, 20 levels, boss stages, a shop and Uzbek heroes."],
    "Ikki sehrgar bellashadi: tez va to'g'ri javob sehrni kuchaytiradi. Bot bilan yoki do'st bilan online, 4 xonali kod orqali.": ["Два волшебника сражаются: быстрый и верный ответ усиливает заклинание. С ботом или с другом онлайн по 4-значному коду.", "Two wizards duel: fast, correct answers power up your spell. Play a bot or a friend online with a 4-digit code."],
    "Har to'g'ri javob bir tomchi suv beradi. Urug' ek, hosil yig', oltin va kamalak hosil, tuxumdan uy hayvonlari chiqar.": ["Каждый правильный ответ даёт каплю воды. Сажай семена, собирай урожай, выводи питомцев из яиц.", "Every correct answer gives a drop of water. Plant seeds, harvest gold and rainbow crops, hatch pets from eggs."],
    "Lava ko'tarilmoqda! To'g'ri javob yozilgan plitaga sakrab cho'qqiga chiq. Xato plita sinadi, nazorat nuqtasidan davom etasan.": ["Лава поднимается! Прыгай на плиту с правильным ответом и забирайся на вершину. Неверная плита ломается.", "The lava is rising! Jump onto the tile with the right answer and climb to the top. Wrong tiles break."],
    "Savollarga javob berib tanga yig', kamonchi, to'p va muz minoralarini qur, 10 to'lqin maxluqdan qal'ani saqla.": ["Отвечай на вопросы, собирай монеты, строй башни лучников, пушки и льда и защити замок от 10 волн монстров.", "Answer questions to collect coins, build archer, cannon and ice towers and save the castle from 10 monster waves."],
    "Blur kabi 3D poyga: lobby ochib, do'stlaring bilan kod orqali bitta trassada poyga qil. Savol darvozasidan to'g'ri javob bilan o'tsang nitro, raketa, mina, qalqon olasan.": ["3D гонка как Blur: открой лобби и гоняй с друзьями по коду. Правильный ответ в воротах даёт нитро, ракету, мину или щит.", "A Blur-style 3D race: open a lobby and race friends with a code. Pass a question gate correctly to get nitro, rockets, mines or a shield."],
    "Kahoot kabi sinf o'yini: ustoz proyektorda ochadi, o'quvchilar telefondan kod bilan ro'yxatsiz kiradi. 4 rejim: Bilim jangi, Arqon tortish, Hudud zabt etish, Boss jangi.": ["Игра для класса как Kahoot: учитель открывает на проекторе, ученики входят с телефона по коду. 4 режима.", "A Kahoot-style class game: the teacher opens it on the projector, pupils join from phones with a code. 4 modes."],
    "Ustoz savol yozadi, o'quvchilar o'z telefonidan kod bilan kirib uch yo'lakda poyga qiladi. To'g'ri javob tezlashtiradi.": ["Учитель пишет вопросы, ученики входят по коду и гоняют по трём полосам. Правильный ответ ускоряет.", "The teacher writes questions, pupils join with a code and race in three lanes. Correct answers speed you up."],
    "Uzun savollar, 4 tagacha variant. To'g'ri javob uchun sandiq: g'isht, chaqmoq, muzlatish va qalqon.": ["Длинные вопросы, до 4 вариантов. За правильный ответ — сундук: кирпич, молния, заморозка и щит.", "Longer questions with up to 4 options. A correct answer opens a chest: brick, lightning, freeze or shield."],
    /* settings */
    "Til": ["Язык", "Language"], "Ko'rinish": ["Оформление", "Appearance"], "Kunduzgi": ["Светлая", "Light"], "Tungi": ["Тёмная", "Dark"], "Avtomatik": ["Авто", "Auto"],
    "Ovoz va harakat": ["Звук и движение", "Sound and motion"], "O'yin ovozlari": ["Звуки в играх", "Game sounds"], "Tebranish": ["Вибрация", "Vibration"],
    "Animatsiyalarni kamaytirish": ["Меньше анимаций", "Reduce animations"], "Bola": ["Ребёнок", "Child"], "Yosh guruhi": ["Возраст", "Age group"], "Savollar fani": ["Предмет вопросов", "Question subject"], "Hamma o'yinlarda shu fandan savol chiqadi": ["Во всех играх будут вопросы по этому предмету", "All games will ask questions in this subject"], "Aralash": ["Всё вместе", "Mixed"], "Ingliz": ["Английский", "English"], "Rus tili": ["Русский язык", "Russian"],
    "Savollar shu yoshga moslanadi": ["Вопросы подстраиваются под возраст", "Questions adapt to this age"], "Matn o'lchami": ["Размер текста", "Text size"],
    "Kichik": ["Мелкий", "Small"], "O'rta": ["Средний", "Medium"], "Katta": ["Крупный", "Large"], "Ilova": ["Приложение", "App"],
    "Ilovani o'rnatish": ["Установить приложение", "Install the app"], "Ilovani yangilash": ["Обновить приложение", "Update the app"],
    "Eng so'nggi versiyani yuklaydi": ["Загрузит последнюю версию", "Loads the latest version"], "Yordam": ["Помощь", "Help"],
    "Admin bilan bog'lanish": ["Связаться с админом", "Contact us"], "Telegram kanal": ["Telegram-канал", "Telegram channel"],
    "Versiya": ["Версия", "Version"], "Yangilanmoqda…": ["Обновляется…", "Updating…"], "Tilni almashtirish sahifani qayta ochadi": ["Смена языка перезагрузит страницу", "Changing the language reloads the page"],
    "O'yinlar ichidagi ba'zi matnlar hozircha o'zbekcha qoladi": ["Часть текстов внутри игр пока на узбекском", "Some text inside the games is still in Uzbek"],
    "Ota-ona kabineti, natijalar va vaqt chegarasi": ["Кабинет родителей, результаты и лимит времени", "Parents' area, results and time limit"]
  };
  var IX = L === "ru" ? 0 : L === "en" ? 1 : -1;
  function t(s, v) {
    var r = IX >= 0 && D[s] ? D[s][IX] : s;
    if (v) for (var k in v) r = r.split("{" + k + "}").join(v[k]);
    return r;
  }
  function apply(root) {
    if (IX < 0) return;
    root = root || document.body;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) { var s = n.nodeValue.trim(); if (s && D[s]) n.nodeValue = n.nodeValue.replace(s, D[s][IX]); });
    root.querySelectorAll("[aria-label]").forEach(function (e) { var s = e.getAttribute("aria-label"); if (D[s]) e.setAttribute("aria-label", D[s][IX]); });
  }
  window.KKI = { lang: L, t: t, apply: apply };
})();
