/* Sinf jangi: tayyor testlar kutubxonasi. Har savolda birinchi yozilgan javob to'g'ri;
   u har savolda boshqa joyga qo'yiladi (tartib doimiy, har safar bir xil). */
(function () {
  function Q(t, ok, wrong, time, type) {
    var o = [ok].concat(wrong), h = 0, i;
    for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    var pos = type === "tf" ? (ok === "To'g'ri" ? 0 : 1) : h % o.length;
    if (type === "tf") o = ["To'g'ri", "Noto'g'ri"];
    else { o.splice(0, 1); o.splice(pos, 0, ok); }
    return { t: t, o: o, a: pos, time: time || 20, pts: 1, type: type || "quiz", img: "" };
  }
  function TF(t, yes, time) { return Q(t, yes ? "To'g'ri" : "Noto'g'ri", [], time || 10, "tf"); }
  window.KK_LIB = [
    { id: "lib-qoshish", title: "Qo'shish va ayirish (20 gacha)", subj: "Matematika", age: "6–7", questions: [
      Q("7 + 5 = ?", "12", ["11", "13", "10"]), Q("9 + 8 = ?", "17", ["16", "18", "15"]), Q("15 − 6 = ?", "9", ["8", "11", "7"]),
      Q("13 − 7 = ?", "6", ["5", "7", "8"]), Q("6 + 6 = ?", "12", ["10", "14", "11"]), TF("8 + 4 = 12", true), TF("14 − 5 = 8", false),
      Q("Qaysi son katta?", "19", ["16", "9", "11"]), Q("10 + 10 = ?", "20", ["100", "1010", "19"]), Q("18 − 9 = ?", "9", ["8", "10", "7"]) ] },
    { id: "lib-karra", title: "Karra jadvali", subj: "Matematika", age: "8–10", questions: [
      Q("6 × 7 = ?", "42", ["36", "48", "43"]), Q("8 × 8 = ?", "64", ["56", "72", "48"]), Q("9 × 6 = ?", "54", ["56", "45", "63"]),
      Q("7 × 7 = ?", "49", ["42", "56", "47"]), Q("4 × 9 = ?", "36", ["32", "45", "40"]), Q("56 : 8 = ?", "7", ["6", "8", "9"]),
      TF("3 × 8 = 24", true), TF("7 × 8 = 54", false), Q("9 × 9 = ?", "81", ["72", "99", "91"]), Q("72 : 9 = ?", "8", ["7", "9", "6"]) ] },
    { id: "lib-masala", title: "Matnli masalalar", subj: "Matematika", age: "8–10", questions: [
      Q("Alida 12 ta olma bor edi. U 5 tasini do'stiga berdi. Nechta qoldi?", "7", ["8", "17", "6"], 30),
      Q("Bir qutida 6 ta qalam bor. 4 ta qutida nechta qalam?", "24", ["10", "20", "28"], 30),
      Q("Non 3000 so'm. 2 ta non qancha turadi?", "6000 so'm", ["5000 so'm", "3000 so'm", "9000 so'm"], 30),
      Q("Sinfda 28 o'quvchi bor, ulardan 15 tasi qiz. O'g'il bolalar nechta?", "13", ["12", "14", "43"], 30),
      Q("20 ta konfetni 4 bolaga teng bo'lishdi. Har biriga nechta?", "5", ["4", "6", "16"], 30),
      Q("Soat 9:00 da dars boshlandi, 45 daqiqa davom etdi. Qachon tugadi?", "9:45", ["9:30", "10:00", "9:54"], 30),
      Q("1 metrda necha santimetr bor?", "100", ["10", "1000", "60"]), Q("Bir haftada necha kun bor?", "7", ["5", "6", "10"], 15) ] },
    { id: "lib-ranglar", title: "Ingliz tili: ranglar va sonlar", subj: "Ingliz tili", age: "6–7", questions: [
      Q("\"Red\" — qaysi rang?", "Qizil", ["Ko'k", "Yashil", "Sariq"]), Q("\"Blue\" — qaysi rang?", "Ko'k", ["Qora", "Oq", "Qizil"]),
      Q("Yashil inglizcha qanday?", "Green", ["Grey", "Yellow", "Brown"]), Q("\"Yellow\" — qaysi rang?", "Sariq", ["Pushti", "Ko'k", "Yashil"]),
      Q("\"Five\" — qaysi son?", "5", ["4", "15", "50"]), Q("8 inglizcha qanday?", "Eight", ["Six", "Nine", "Seven"]),
      Q("\"Ten\" — qaysi son?", "10", ["2", "12", "100"]), TF("\"White\" — oq degani", true), TF("\"Black\" — sariq degani", false) ] },
    { id: "lib-hayvonlar", title: "Ingliz tili: hayvonlar va mevalar", subj: "Ingliz tili", age: "8–10", questions: [
      Q("\"Cat\" nima?", "Mushuk", ["It", "Sichqon", "Quyon"]), Q("It inglizcha qanday?", "Dog", ["Duck", "Cow", "Pig"]),
      Q("\"Horse\" nima?", "Ot", ["Uy", "Sigir", "Qo'y"]), Q("\"Apple\" nima?", "Olma", ["Nok", "Uzum", "Anor"]),
      Q("Tarvuz inglizcha qanday?", "Watermelon", ["Lemon", "Melon", "Cherry"]), Q("\"Bird\" nima?", "Qush", ["Baliq", "Ari", "Ilon"]),
      Q("\"Lion\" nima?", "Sher", ["Ayiq", "Bo'ri", "Tulki"]), TF("\"Fish\" — baliq degani", true), TF("\"Grapes\" — banan degani", false) ] },
    { id: "lib-english-qa", title: "English: savol-javoblar", subj: "Ingliz tili", age: "11–12", questions: [
      Q("What's your name?", "My name is Ali.", ["I am ten.", "I'm from Tashkent.", "It is blue."], 30),
      Q("How old are you?", "I am eleven years old.", ["I am fine.", "My name is Lola.", "Yes, I do."], 30),
      Q("I ___ a student.", "am", ["is", "are", "be"]), Q("She ___ two brothers.", "has", ["have", "is", "are"]),
      Q("They ___ football every day.", "play", ["plays", "playing", "is play"]), Q("Can you swim? — Yes, I ___.", "can", ["do", "am", "swim"]),
      Q("\"Kutubxona\" inglizcha qanday?", "Library", ["Laboratory", "Bookshop", "Classroom"]), TF("\"I'm from Uzbekistan\" — Men O'zbekistondanman", true, 15) ] },
    { id: "lib-rus", title: "Rus tili: so'zlar", subj: "Rus tili", age: "8–10", questions: [
      Q("\"Кошка\" nima?", "Mushuk", ["It", "Sigir", "Qush"]), Q("\"Собака\" nima?", "It", ["Baliq", "Mushuk", "Ot"]),
      Q("Olma ruscha qanday?", "Яблоко", ["Груша", "Банан", "Арбуз"]), Q("\"Школа\" nima?", "Maktab", ["Do'kon", "Uy", "Kitob"]),
      Q("\"Красный\" qaysi rang?", "Qizil", ["Ko'k", "Yashil", "Oq"]), Q("\"Спасибо\" nima degani?", "Rahmat", ["Salom", "Xayr", "Iltimos"]),
      Q("Kitob ruscha qanday?", "Книга", ["Ручка", "Тетрадь", "Стол"]), TF("\"Привет\" — Salom degani", true) ] },
    { id: "lib-vatan", title: "O'zbekiston bo'ylab", subj: "Atrof-olam", age: "8–10", questions: [
      Q("O'zbekiston poytaxti qaysi shahar?", "Toshkent", ["Samarqand", "Buxoro", "Xiva"]),
      Q("Registon maydoni qaysi shaharda?", "Samarqand", ["Toshkent", "Termiz", "Namangan"]),
      Q("O'zbekiston bayrog'ida nechta rang bor?", "4 ta", ["3 ta", "2 ta", "5 ta"], 30),
      Q("Ichan qal'a qaysi shaharda joylashgan?", "Xiva", ["Buxoro", "Qo'qon", "Navoiy"]),
      Q("Mustaqillik kuni qachon nishonlanadi?", "1-sentabr", ["9-may", "8-dekabr", "21-mart"], 30),
      Q("Navro'z qachon nishonlanadi?", "21-mart", ["1-yanvar", "1-iyun", "1-oktabr"]),
      TF("Amudaryo O'zbekistondagi daryo", true), TF("O'zbekiston dengiz bilan chegaradosh", false, 15) ] },
    { id: "lib-it", title: "Kompyuter va IT asoslari", subj: "Informatika", age: "11–12", questions: [
      Q("Kompyuterning \"miyasi\" qaysi qism?", "Protsessor", ["Monitor", "Sichqoncha", "Kolonka"]),
      Q("Matn yozish uchun qaysi qurilma kerak?", "Klaviatura", ["Printer", "Monitor", "Mikrofon"]),
      Q("1 bayt necha bitga teng?", "8", ["2", "10", "16"]), Q("Internetda sayt manzili nima deyiladi?", "URL", ["CPU", "USB", "RAM"]),
      Q("Kuchli parol qaysi?", "Kd7!mQ2#x", ["123456", "parol", "ismim"], 30),
      Q("Dasturda takrorlanuvchi amal nima deyiladi?", "Sikl", ["Fayl", "Rasm", "Papka"]),
      TF("Parolni do'stlarga aytish xavfsiz", false), TF("Notanish havolani ochishdan oldin o'ylash kerak", true) ] },
    { id: "lib-htmlcss", title: "HTML va CSS asoslari", subj: "Informatika", age: "11–12", questions: [
      Q("HTML nimaning qisqartmasi?", "HyperText Markup Language", ["High Text Machine Language", "Home Tool Markup Language", "Hyper Transfer Main Link"], 30),
      Q("Eng katta sarlavha qaysi teg?", "<h1>", ["<h6>", "<head>", "<title>"]),
      Q("Paragraf qaysi teg bilan yoziladi?", "<p>", ["<par>", "<text>", "<pg>"]),
      Q("Havola (link) qaysi teg?", "<a>", ["<link>", "<href>", "<url>"]),
      Q("Rasm qo'yish uchun qaysi teg kerak?", "<img>", ["<pic>", "<image>", "<src>"]),
      Q("Havola manzili qaysi atributda yoziladi?", "href", ["src", "alt", "link"]),
      Q("Qatorni yangi satrga o'tkazadigan teg?", "<br>", ["<hr>", "<lb>", "<break>"]),
      Q("Raqamlangan ro'yxat qaysi teg?", "<ol>", ["<ul>", "<li>", "<list>"]),
      TF("Ro'yxatning har bir bandi <li> teg bilan yoziladi", true),
      TF("<head> ichidagi matn sahifada katta harflar bilan ko'rinadi", false),
      Q("CSS nima uchun kerak?", "Sahifani bezash uchun", ["Rasm chizish uchun", "Internetga ulanish uchun", "Fayl saqlash uchun"]),
      Q("Matn rangini qaysi xossa o'zgartiradi?", "color", ["background", "font-color", "text-color"]),
      Q("Fon rangini qaysi xossa beradi?", "background-color", ["color", "bg", "fill"]),
      Q("Harf o'lchamini qaysi xossa o'zgartiradi?", "font-size", ["text-size", "size", "font-weight"]),
      Q("Matnni o'rtaga qo'yish: text-align: ?", "center", ["middle", "mid", "centre"]),
      Q("class=\"box\" elementini CSS da qanday tanlaymiz?", ".box", ["#box", "box()", "*box"], 30),
      Q("id=\"logo\" elementini CSS da qanday tanlaymiz?", "#logo", [".logo", "@logo", "logo#"], 30),
      Q("Element ichidagi bo'sh joy (ichki chekka) qaysi xossa?", "padding", ["margin", "border", "space"]),
      TF("CSS da har bir qoida oxiriga ; (nuqtali vergul) qo'yiladi", true),
      TF("CSS fayli .html kengaytmasi bilan saqlanadi", false) ] },
  ];
})();
