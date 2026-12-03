# PrimeGuard — ehtimollikka asoslangan tublikni tekshirish laboratoriyasi

**Loyiha mavzusi:** «Sonlarni tublikka tekshiruvchi ehtimollikka asoslangan algoritmlarning kompleks dasturiy ta’minotini ishlab chiqish».

PrimeGuard — natural sonlarning tubligini **Ferma**, **Solovay–Strassen** va **Miller–Rabin** ehtimoliy algoritmlari yordamida tekshiradigan, har bir raundning matematik qadamlarini KaTeX formulalari bilan izohlaydigan va bir xil nomzodlar ustida algoritmlar samaradorligini taqqoslaydigan akademik laboratoriya.

> **Eslatma:** Bu loyiha RSA kalit yaratish tizimi, shifrlash dasturi yoki sertifikatlangan kriptografik kutubxona emas.

## Arxitektura va ishga tushirish

Ushbu muhitda ilova yagona **Node.js + Express + Vite (React 19 + TypeScript)** jarayonida `3000`-portda ishlaydi va barcha hisoblashlar aniq `BigInt` hamda `node:crypto` tasodifiy asos tanlash moduli orqali server tomonida bajariladi.

```bash
npm install
npm test
npm run build
npm run dev
```

Brauzerda ochish: `http://localhost:3000` (hech qanday majburiy muhit o‘zgaruvchisi talab etilmaydi; API so‘rovlari nisbiy `/api/*` yo‘llariga yuboriladi).

## API endpointlari

- `GET /api/health` — server holati
- `POST /api/check` — `n` (o‘nlik satr, ≤ 2048 raqam) va `k` (`1..64`) bo‘yicha uch algoritm natijasi
- `POST /api/trace` — saqlangan `RoundLog` asosi bo‘yicha qadam-baqadam matematik tahlil
- `POST /api/carmichael` — `5..1 000 000` oralig‘idagi toq sonlar uchun Korselt mezoni va o‘zaro tub asoslar tajribasi
- `POST /api/benchmark` — `64, 128, 256, 512` bitli tub va yarimtub (`p × q`) nomzodlarda ko‘p takrorli vaqt o‘lchovi
