# Zvn Market Agent — Paket Demo + Submission (disiapkan 4 Des 2026)

Deadline submit: 9 Des 2026 23:59 UTC (= 10 Des 06:59 WIB). Judging 10–25 Des, hasil 30 Des.
Hadiah Top 3 = grant API CMC 12 bulan (bukan tunai). Track: AI Agents and Automation.

## Status kesiapan (4 Des 17:xx WIB)
- [x] Kode lengkap: src/cmc.js (7 endpoint), agent.js, bot.js, cli.js, llm.js, watch.js
- [x] `npm run check` lolos (sintaks semua file bersih, 4 Des)
- [x] Smoke test formatter tanpa API key lolos (lihat bawah)
- [x] README lengkap (fitur, endpoint, contoh respons statis dari dokumentasi CMC)
- [ ] API key CMC gratis — langkah user di browser (API-KEY-STEPS.md, ±5 menit, tanpa kartu)
- [ ] Daftar hackathon DoraHacks dengan email yang sama → upgrade Startup tier otomatis
- [ ] Uji live: `npm run cli` → `/price BTC`, `/movers`, `/watch PULSE 25` (tempel output asli ke README)
- [ ] Rekam demo ±2 menit (skrip di bawah)
- [ ] Push repo GitHub (cek `git status`, `.env` TIDAK ikut)
- [ ] Post X #BuildWithCMC (draf di bawah) + submit di DoraHacks

## Skrip demo ±2 menit (CLI, tanpa perlu bot Telegram)
1. (0:00) "Zvn Market Agent — tanya crypto pakai bahasa sehari-hari, datanya live dari CoinMarketCap API."
2. (0:15) Ketik: `harga BTC berapa?` → tunjukkan jawaban harga/24h/market cap/volume dari quotes/latest.
3. (0:40) Ketik: `/movers` → tunjukkan gainers/losers 24h dari listings/latest.
4. (1:00) Ketik: `/market` → total market cap + dominasi BTC/ETH dari global-metrics.
5. (1:20) Ketik: `pantau PULSE kalau naik 25%` → tunjukkan watch terdaftar + harga acuan;
   jelaskan: alert terkirim saat gerakan ≥ ambang dari harga acuan, dicek berkala.
6. (1:45) Tutup: "7 endpoint CMC dipakai eksplisit; parser 3 lapis — command, LLM intent, fallback regex —
   tanpa LLM pun tetap jalan. Repo + README di deskripsi."

## Draf post X (#BuildWithCMC)
Built Zvn Market Agent for the Build with CMC API hackathon 🤖

Ask crypto questions in plain language — "harga BTC berapa?", "coin apa yang paling naik hari ini?" —
and get live answers from the CoinMarketCap API: prices, movers, market dominance, and price-move alerts
for the tokens you watch.

7 CMC endpoints wired in, 3-layer intent parser (commands → LLM → regex fallback).
Demo + repo below 👇 #BuildWithCMC

[LINK VIDEO DEMO]
[LINK REPO GITHUB]

## Draf teks submission DoraHacks
**Project:** Zvn Market Agent
**Track:** AI Agents and Automation
**What it does:** A Telegram + CLI AI agent that answers crypto questions in everyday language
(Indonesian + English commands) using live CoinMarketCap API data, and alerts the user when a
watched token moves beyond a chosen % threshold from its reference price.
**CMC API usage:** 7 endpoints — quotes/latest, listings/latest, info, ohlcv/historical,
market-pairs/latest, global-metrics/quotes/latest, price-performance-stats/latest.
**How it works:** 3-layer intent parsing (explicit commands → LLM intent via free model →
regex fallback), watchlist with periodic threshold checks, formatted answers with 24h/7d change,
market cap and volume.
**Links:** [repo GitHub] · [video demo] · [post X]
**Built with:** Node.js 20, CoinMarketCap API (Startup tier via hackathon), UnoRouter free models (optional).

## Catatan jujur untuk submit
- Contoh respons di README saat ini statis dari dokumentasi CMC (belum ada key saat repo dibuat).
  Setelah uji live, ganti dengan output asli + screenshot CLI sebelum submit — juri menilai bukti pakai API.
- Jangan commit `.env`. Key bocor = Code Quality turun; rotate segera bila ter-commit.
