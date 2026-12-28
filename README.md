# Kodify Kids

6–12 yoshli bolalar uchun matematika va ingliz tilini o'yin orqali o'rgatadigan sayt.

- `index.html` — bosh sahifa: 3D aylanadigan orol, o'yinlar bo'limi, "G'oyalar" (mashhur o'yinlardan ilhom), ota-onalar, narxlar
- `games/oyin/` — Kodify oroli: 3D yugurish va ko'prik qurish, 4 fasl, 20 bosqich
- `games/shahar/` — Bilim shahri: Brookhaven uslubidagi ochiq 3D shahar (do'kon, kafe, maktab, pochta, avtosalon, o'z uying), do'stlar bilan online
- `games/duel/` — Sehrli duel: 3D sehrgarlar jangi, bot bilan yoki do'st bilan online (4 xonali kod)
- `games/bog/` — Bilim bog'i: to'g'ri javob suv beradi, ekin o'stirish, mutatsiyalar, uy hayvonlari
- `games/obby/` — Lava obby: lava ko'tariladi, to'g'ri plitaga sakrab cho'qqiga chiqish
- `games/qala/` — Qal'a himoyasi: tanga yig'ib minoralar qurish, 10 to'lqin
- `games/poyga/` — Sinf poygasi (ustoz + o'quvchilar, online)
- `games/minora/` — Minora jangi (ustoz + o'quvchilar, online)
- `games/sinf/` — Sinf jangi (4 rejim). Ustoz "Sinflarim"da o'quvchilar ro'yxatini tuzadi, o'yindan keyin dars hisoboti saqlanadi
- `games/shared/savol.js` — umumiy savol generatori: 3 yosh guruhi (6–7, 8–10, 11–12), matematika, ingliz tili, mantiq
- `games/shared/kroom.js` — online ulanish: PeerJS (WebRTC) orqali qurilmalarni to'g'ridan-to'g'ri ulaydi. Xona ochgan qurilma "hub" bo'ladi, qolganlar 4 xonali kod bilan kiradi. Har 2.5 soniyada "tirikman" signali yuboriladi.

Statik sayt, build kerak emas: Vercel'da Framework Preset = "Other".

3D qahramonlar: Kenney Mini Characters (CC0, kenney.nl). 3D kutubxona: three.js r128 (MIT). Online ulanish: PeerJS 1.5.4 (MIT) va uning bepul signal serveri.

## Online o'yinlar haqida

Hozir server yo'q: qurilmalar PeerJS'ning bepul ochiq serveri orqali bir-birini topadi, keyin ma'lumot to'g'ridan-to'g'ri yuboriladi. Ba'zi mobil tarmoqlarda (qattiq NAT) ulanish ishlamasligi mumkin. Ko'p foydalanuvchi bo'lganda o'z signal serverini (`peer` npm paketi) va TURN serverini qo'yish tavsiya etiladi; `window.KROOM_PEER` orqali boshqa server manzilini berish mumkin.

## Joylash

Sayt Vercel'ga GitHub orqali ulangan: `main` tarmog'iga yuklangan har bir o'zgarish avtomatik ravishda saytga chiqadi.

## Obuna va login tizimi

- `kirish.html` — mijozlar telefon raqam va parol bilan kiradi.
- `admin/` — boshqaruv paneli: mijozga login yaratish, obunani uzaytirish, parolni yangilash, to'xtatish, o'chirish.
- `middleware.js` — `/games/*` sahifalarini faqat faol obunasi bor mijozlarga ochadi.
- `api/_lib/seriya.js` — seriya qoidasi: istalgan 7 kunda 2 kungacha dam olish seriyani uzmaydi. Kunlik XP chegarasi `api/xp.js` da (300).
- `maxfiylik.html` — maxfiylik siyosati. Matn mazmunan o'zgarsa, `api/_lib/kv.js` dagi `CONSENT_V` ni yangilang.
- `api/class.js` — sinflar va dars hisobotlari (bir yildan eski hisobot o'chiriladi).
- `api/_lib/taxallus.js` — haftalik ligadagi tasodifiy taxalluslar. Ligada bolaning ismi va yoshi ko'rsatilmaydi.
- `api/auth.js`, `api/admin.js` — Vercel Functions; ma'lumotlar Upstash Redis'da (parollar scrypt bilan xeshlanadi).

Yoqish uchun Vercel'da: (1) Storage → Upstash for Redis bazasini loyihaga ulang (`KV_REST_API_URL`, `KV_REST_API_TOKEN`);
(2) `ADMIN_PASSWORD` muhit o'zgaruvchisini qo'shing; (3) Redeploy. Baza ulanmaguncha o'yinlar ochiq qoladi.
