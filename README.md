# PrimeGuard v3.3 — ehtimollikka asoslangan tublikni tekshirish laboratoriyasi

**Loyiha mavzusi:** «Sonlarni tublikka tekshiruvchi ehtimollikka asoslangan algoritmlarning kompleks dasturiy ta’minotini ishlab chiqish».

PrimeGuard — natural sonlarning tubligini **Ferma**, **Solovay–Strassen** va **Miller–Rabin** ehtimoliy algoritmlari yordamida tekshiradigan, har bir raundning matematik qadamlarini KaTeX formulalari hamda Miller–Rabin kvadratlash zanjiri bilan izohlaydigan va bir xil nomzodlar ustida algoritmlar samaradorligini taqqoslaydigan akademik laboratoriya.

> **Eslatma:** Bu loyiha RSA kalit yaratish tizimi, shifrlash dasturi yoki sertifikatlangan kriptografik kutubxona emas.

## Arxitektura va ishga tushirish

Ushbu muhitda ilova yagona **Node.js + Express + Vite (React 19 + TypeScript)** jarayonida `3000`-portda ishlaydi. Barcha hisoblashlar aniq `BigInt` va `node:crypto` tasodifiy asos tanlash moduli orqali bajariladi; og‘ir hisob-kitoblar (`benchmark`, `carmichael`, katta `check`) cheklangan `node:worker_threads` hovuziga ajratiladi, shu bois `/api/health` javobgarligi bloklanmaydi.

```bash
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Brauzerda ochish: `http://localhost:3000` (hech qanday majburiy muhit o‘zgaruvchisi talab etilmaydi; API so‘rovlari nisbiy `/api/*` yo‘llariga yuboriladi).

## API endpointlari

- `GET /api/health` — non-bloklovchi server holati tekshiruvi
- `POST /api/check` — `n` (o‘nlik satr, ≤ 2048 raqam) va `k` (`1..64`) bo‘yicha uch algoritm natijasi hamda aniq dastlabki bo‘luvchi dalili (`prefilter_detail`, `prefilter_factor`)
- `POST /api/trace` — saqlangan `RoundLog` asosi bo‘yicha qadam-baqadam tahlil yoki `educational: true` rejimida tanlangan `n` va `witness_a` asosida deterministik o‘quv izi
- `POST /api/carmichael` — `5..1 000 000` oralig‘idagi toq sonlar uchun Korselt mezoni va o‘zaro tub asoslar tajribasi
- `POST /api/benchmark` — `64, 128, 256, 512` bitli tub va yarimtub (`p × q`) nomzodlarda agregat statistika (`rows`), aniq tekshirilgan nomzodlar (`candidates`) va har bir sinov bo‘yicha xom o‘lchovlar (`trials_log`)
