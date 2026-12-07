# Zvn Market Agent

**Track:** AI Agents and Automation — Build with CMC API Hackathon (DoraHacks)
**Deadline submit:** 9 Des 2026 23:59 UTC

Agen AI di **Telegram + CLI** yang menjawab pertanyaan crypto pakai **bahasa sehari-hari**,
dengan data live dari CoinMarketCap API. Dibuat untuk orang yang memantau token sendiri
tiap jam dan mau di-alert kalau ada gerakan besar — tanpa harus buka chart terus.

Contoh: ketik `harga PULSE berapa?` atau `/price BTC`, agen menjawab harga, 24h %,
market cap, dan volume — dari data CMC, bukan dari ingatan model.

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
| `/v2/cryptocurrency/quotes/latest` | Harga + 24h % + market cap + volume satu/beberapa simbol | `getQuotes()` — perintah `/price`, dan harga acuan watch |
| `/v2/cryptocurrency/listings/latest` | Top coin by market cap; gainers/losers 24h (sort by `percent_change_24h`) | `getTop()`, `getMovers()` — `/top`, `/movers` |
| `/v2/cryptocurrency/info` | Metadata coin (nama, deskripsi, website, logo) — dipakai untuk memperkaya jawaban `/price` | `getInfo()` |
| `/v2/cryptocurrency/ohlcv/historical` | OHLCV historis (konteks tren 7 hari terakhir) | `getHistorical()` |
| `/v2/cryptocurrency/market-pairs/latest` | Exchange mana yang memperdagangkan simbol ini | `getMarketPairs()` |
| `/v2/global-metrics/quotes/latest` | Total market cap, volume 24h, dominasi BTC/ETH | `getGlobalMetrics()` — `/market` |
| `/v2/cryptocurrency/price-performance-stats/latest` | Performa 1h/24h/7d/30d/90d/1y per simbol | `getPricePerformance()` |

## Contoh panggilan + respons (contoh statis dari dokumentasi CMC)

> **Catatan:** contoh di bawah ini ditulis dari dokumentasi CMC, BUKAN hasil panggilan
> API sungguhan — belum ada key saat repo ini dibuat. Respons live akan dilampirkan
> setelah key didapat dan diuji.

### 1. Quotes — `GET /v2/cryptocurrency/quotes/latest?symbol=BTC`

```json
{
  "status": { "error_code": 0, "error_message": null },
  "data": {
    "BTC": {
      "id": 1,
      "name": "Bitcoin",
      "symbol": "BTC",
      "quote": {
        "USD": {
          "price": 92412.55,
          "volume_24h": 48231000000,
          "percent_change_1h": 0.42,
          "percent_change_24h": 2.31,
          "percent_change_7d": -1.84,
          "market_cap": 1835120000000
        }
      }
    }
  }
}
```

Agen menjawab: `Bitcoin (BTC) — Harga: $92,412.55 — 24h: +2.31% | 7d: -1.84% — Market cap: $1.84T — Volume 24h: $48.23B`

### 2. Listings — `GET /v2/cryptocurrency/listings/latest?limit=10&sort=market_cap`

Respons: array coin terurut market cap, masing-masing dengan `quote.USD` (price,
`percent_change_24h`, `market_cap`, `volume_24h`) — dipakai `/top` dan `/movers`.

### 3. Global metrics — `GET /v2/global-metrics/quotes/latest`

```json
{
  "data": {
    "quote": {
      "USD": {
        "total_market_cap": 3180000000000,
        "total_volume_24h": 98500000000,
        "btc_dominance": 58.4,
        "eth_dominance": 12.1
      }
    }
  }
}
```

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

> **DRAFT — akan dilengkapi setelah API key didapat dan dicoba langsung.**
> Catatan di bawah ini jujur dari yang diketahui dari dokumentasi CMC saat repo dibuat.

**Yang API mudahkan:**
- Satu endpoint `quotes/latest` sudah memberi harga + 24h % + market cap + volume
  sekaligus — agen tidak perlu gabung banyak sumber untuk satu jawaban `/price`.
- `listings/latest` dengan `sort=percent_change_24h` membuat `/movers` jadi satu
  panggilan, tanpa perlu ambil semua coin lalu sort sendiri di kode.
- `global-metrics/quotes/latest` memberi total market cap + dominasi BTC dalam
  satu respons — `/market` jadi murah (1 credit).
- Format respons konsisten (`status.error_code`, `data`, `quote.USD`) sehingga
  satu helper `request()` cukup untuk semua endpoint.

**Di mana API menghambat / yang masih harus diuji:**
- (DRAFT) Belum teruji: limit rate Startup tier vs kebutuhan watch per menit —
  watch cek tiap 60 detik, perlu dipastikan tidak kena 429 saat memantau banyak simbol.
- (DRAFT) Belum teruji: apakah simbol kecil yang user pantau (mis. PULSE, IDTD,
  MAOAI, PRINTER) tersedia di `quotes/latest` dan seberapa segar datanya.
- (DRAFT) Belum teruji: error handling untuk simbol tidak dikenal — apakah API
  mengembalikan error_code yang jelas atau data kosong.
- (DRAFT) Tidak ada endpoint fear/greed di CMC — kalau mau tampil di `/market`,
  perlu sumber lain atau dihapus dari fitur.
- Daftar ini akan diperbarui dengan bukti nyata (kode + respons) setelah key ada.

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
