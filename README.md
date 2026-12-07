# Zvn Market Agent

**Track:** AI Agents and Automation — Build with CMC API Hackathon (DoraHacks)
**Deadline submit:** 9 Des 2026 23:59 UTC

Agen AI di **Telegram + CLI** yang menjawab pertanyaan crypto pakai **bahasa sehari-hari**,
dengan data live dari CoinMarketCap API. Dibuat untuk orang yang memantau token sendiri
tiap jam dan mau di-alert kalau ada gerakan besar — tanpa harus buka chart terus.

Contoh: ketik `harga PULSE berapa?` atau `/price BTC`, agen menjawab harga, 24h %,
market cap, dan volume — dari data CMC, bukan dari ingatan model.

![Demo CLI Zvn Market Agent](demo.gif)

## Fitur

| Perintah | Fungsi |
|---|---|
| `/price <simbol>` | Harga, 24h %, 7d %, market cap, volume 24h |
| `/top [n]` | Top N coin by market cap |
| `/movers` | Top gainers & losers 24h |
| `/market` | Total market cap, volume 24h, dominasi BTC/ETH |
| `/watch <simbol> <ambang%>` | **Fitur andalan:** alert saat coin bergerak ≥ ambang % dari harga acuan |
| `/unwatch <simbol>` | Berhenti memantau simbol itu |
| `/help` | Daftar perintah |

Selain perintah, agen juga paham bahasa natural: `"coin apa yang paling naik hari ini?"`,
`"pantau PULSE kalau naik 25%"`. Parser bekerja 3 lapis: regex cepat → LLM intent
(UnoRouter, model free) → fallback regex. Tanpa LLM pun agen tetap jalan.

## Cara jalanin

```bash
# 1. Isi key (lihat API-KEY-STEPS.md untuk cara dapat key gratis)
cp .env.example .env
# isi CMC_API_KEY, TELEGRAM_BOT_TOKEN (opsional), UNO_ROUTER_API_KEY (opsional)

# 2. Install & jalanin
npm install
npm start        # bot Telegram
npm run cli      # atau CLI interaktif tanpa Telegram
npm run check    # cek sintaks semua file .js
```

Kebutuhan: Node.js 20+, npm. Tanpa kartu, tanpa biaya — CMC key gratis (Startup tier
via pendaftaran hackathon), LLM pakai model free UnoRouter.

## Endpoint CMC yang dipakai

Semua endpoint di bawah dipakai eksplisit oleh `src/cmc.js`:

| Endpoint | Dipakai untuk | Fungsi |
|---|---|---|
| `/v1/cryptocurrency/quotes/latest` | Harga + 24h % + market cap + volume satu/beberapa simbol | `getQuotes()` — perintah `/price`, dan harga acuan watch |
| `/v1/cryptocurrency/listings/latest` | Top coin by market cap; gainers/losers 24h (100 coin terlikuid, diurutkan client-side) | `getTop()`, `getMovers()` — `/top`, `/movers` |
| `/v1/cryptocurrency/info` | Metadata coin (nama, deskripsi, website, logo) — dipakai untuk memperkaya jawaban `/price` | `getInfo()` |
| `/v1/cryptocurrency/ohlcv/historical` | OHLCV historis (konteks tren 7 hari terakhir) | `getHistorical()` |
| `/v1/cryptocurrency/market-pairs/latest` | Exchange mana yang memperdagangkan simbol ini | `getMarketPairs()` |
| `/v1/global-metrics/quotes/latest` | Total market cap, volume 24h, dominasi BTC/ETH | `getGlobalMetrics()` — `/market` |
| `/v1/cryptocurrency/price-performance-stats/latest` | Performa 1h/24h/7d/30d/90d/1y per simbol | `getPricePerformance()` |

## Contoh panggilan + respons (live, 7 Des 2026)

> Contoh di bawah adalah hasil panggilan API sungguhan (7 Des 2026, ~23:00 WIB),
> bukan contoh statis. Angka berubah tiap menit; bentuk responsnya tetap.

### 1. Quotes — `GET /v1/cryptocurrency/quotes/latest?symbol=BTC`

Agen menjawab pertanyaan natural `"harga BTC berapa?"`:

```
Bitcoin (BTC)
Harga: $47,792.4
24h: +2.88% | 7d: -18.96%
Market cap: $961.58B
Volume 24h: $45.24B
```

### 2. Listings — `GET /v1/cryptocurrency/listings/latest?limit=100&sort=market_cap`

Dipakai `/top` dan `/movers`. Untuk movers, 100 coin terlikuid diurutkan
client-side by `percent_change_24h` (sort server-side by persen mengembalikan
microcap tidak likuid — lihat catatan di bawah). Hasil live `/movers`:

```
Top gainers 24h:
  ▲ M +24.44% — $0.64
  ▲ KAS +13.28% — $0.03
  ▲ PIEVERSE +12.38% — $3.79
  ▲ XMR +7.21% — $318.81
  ▲ BCH +5.58% — $188.38

Top losers 24h:
  ▼ ALGO -16.18% — $0.11
  ▼ STRK -14.93% — $0.06
  ▼ ARB -7.56% — $0.11
  ▼ ZEC -6.48% — $778.32
  ▼ NEAR -6.16% — $2.79
```

### 3. Global metrics — `GET /v1/global-metrics/quotes/latest`

Hasil live `/market`:

```
Kondisi pasar (CoinMarketCap):
Total market cap: $1.74T
Volume 24h: $92.19B
Dominasi BTC: 55.4% | ETH: 10.4%
```

Catatan bentuk respons: `btc_dominance`/`eth_dominance` berada di level `data`,
bukan di dalam `data.quote.USD` — mudah terlewat dan menghasilkan `NaN%`
kalau dibaca dari path yang salah.

## Arsitektur

```
src/
  cmc.js    — client CMC (fetch + header X-CMC_PRO_API_KEY dari env)
  llm.js    — hook LLM UnoRouter (intent parsing + rangkuman jawaban)
  agent.js  — logika agen: parse (regex → LLM → regex) → panggil CMC → format jawaban
  watch.js  — logika watch/alert (setInterval 60 dtk, state di data/watches.json)
  bot.js    — bot Telegram (node-telegram-bot-api, polling)
  cli.js    — CLI interaktif, fitur sama tanpa Telegram
```

**Kenapa `node-telegram-bot-api`, bukan Telegraf?** Keduanya bisa, tapi
`node-telegram-bot-api` lebih cocok untuk repo sekecil ini: API-nya langsung
(`bot.onText`, `bot.sendMessage`), polling built-in tanpa middleware/router,
tanpa dep tambahan, dan cukup untuk 6 perintah. Telegraf lebih kuat untuk bot
kompleks (scene, middleware), tapi itu overhead yang tidak dibutuhkan di sini.

## What the API made possible / where it got in the way

> Diperbarui 7 Des 2026 setelah uji live dengan key sungguhan. Catatan di bawah
> adalah temuan nyata dari integrasi, bukan dari dokumentasi saja.

**Yang API mudahkan:**
- Satu endpoint `quotes/latest` sudah memberi harga + 24h % + market cap + volume
  sekaligus — agen tidak perlu gabung banyak sumber untuk satu jawaban `/price`.
- `global-metrics/quotes/latest` memberi total market cap + dominasi BTC dalam
  satu respons — `/market` jadi murah (1 credit).
- Format respons konsisten (`status.error_code`, `data`, `quote.USD`) sehingga
  satu helper `request()` cukup untuk semua endpoint.

**Di mana API menghambat (temuan uji live):**
- **Versi endpoint tidak seragam.** Kode awal memakai `/v2/...` untuk semua
  endpoint; uji live menunjukkan `listings` dan `global-metrics` v2 menjawab
  404, dan `quotes` v2 mengembalikan array per simbol (bukan objek) sehingga
  parser v1 gagal. Perbaikan: semua endpoint memakai `/v1/...`.
- **Sort server-side by `percent_change_24h` menyesatkan.** `listings` yang
  diurutkan by persen mengembalikan microcap tidak likuid (+24.242% untuk coin
  berharga nyaris nol) dan "losers"-nya pun masih positif. Perbaikan: ambil
  100 coin terlikuid by market cap, urutkan client-side.
- **Field dominasi di level `data`.** `btc_dominance` tidak berada di
  `data.quote.USD`; membaca dari path yang salah menghasilkan `NaN%` diam-diam.
- **Harga sub-sen butuh presisi adaptif.** Format 2 desimal menampilkan `$0`
  untuk coin seperti PEPE; formatter kini memakai presisi signifikan untuk
  harga < $0.01.
- Belum teruji tuntas: perilaku 429 saat watch memantau banyak simbol tiap
  60 detik di tier Basic (50 req/menit) — watch menggabungkan simbol dalam
  satu panggilan `quotes` untuk menekan jumlah request.

## Rencana demo video (~2 menit)

| Waktu | Adegan |
|---|---|
| 0:00–0:15 | Intro: masalah — pantau token tiap jam manual, capek buka chart. Tampilkan bot Telegram. |
| 0:15–0:40 | `/price BTC` + tanya natural `"harga PULSE berapa?"` — jawaban live dari CMC. |
| 0:40–1:00 | `/top 5` dan `/movers` — gainers/losers 24h. |
| 1:00–1:20 | `/market` — total market cap + dominasi BTC. |
| 1:20–1:50 | **Fitur andalan:** `/watch PULSE 25` → tunjukkan alert masuk saat ambang tercapai (atau simulasi dengan ambang kecil + penjelasan). |
| 1:50–2:00 | Penutup: repo GitHub publik + cara jalanin + track AI Agents and Automation. |

Rekaman layar Telegram + terminal CLI, narasi Bahasa Indonesia, tanpa musik keras.

## Keamanan

- API key HANYA di `.env` (tidak pernah di-commit — lihat `.gitignore`).
- Key bocor = nilai Code Quality turun + key bisa disalahgunakan.
- Tidak ada pembayaran, tidak ada transaksi on-chain, tidak ada akses wallet.
