# Langkah Mendapatkan API Key Gratis (CoinMarketCap — Build with CMC API Hackathon)

> Untuk dieksekusi nanti via browser / HP user. JANGAN commit key ke repo mana pun.

## Langkah 1 — Buat akun CoinMarketCap API (gratis, tanpa kartu)
1. Buka https://coinmarketcap.com/api/ di browser.
2. Klik **Get API Key** / **Sign Up**, buat akun gratis (email + password).
3. Setelah login, buka dashboard API — kamu akan dapat 1 API key gratis.
4. Salin key itu. Simpan di `.env` lokal sebagai `CMC_API_KEY=...` — jangan tempel di chat, issue, atau repo.

## Langkah 2 — Daftar hackathon di DoraHacks (pakai email yang sama)
1. Buka halaman hackathon **Build with CMC API** di DoraHacks.
2. Klik **Apply / Register**, daftar dengan **email yang sama dengan akun CMC API** di Langkah 1.
3. Pilih track **AI Agents and Automation**.
4. Setelah terdaftar, akun CMC API kamu di-upgrade ke **Startup tier** pada key yang sudah ada (tidak perlu key baru).
5. Tidak ada kartu, tidak ada antrean approval — upgrade terjadi karena pendaftaran hackathon.

## Langkah 3 — Verifikasi key jalan
```bash
cp .env.example .env
# isi CMC_API_KEY di .env
npm install
npm run cli
# di CLI ketik: /price BTC
```

## Peringatan keamanan
- **JANGAN PERNAH commit `.env` atau API key ke repo publik.** Key bocor = nilai Code Quality turun di penilaian juri, dan key bisa disalahgunakan orang lain.
- Repo ini sudah punya `.gitignore` untuk `.env` dan `data/*.json` — tapi tetap cek `git status` sebelum commit.
- Kalau key tidak sengaja ter-commit, revoke/rotate key di dashboard CMC API segera.
- Event access (Startup tier) berakhir saat submit ditutup (9 Des 2026 23:59 UTC).

## Deadline penting
- Submit tutup: **9 Des 2026 23:59 UTC**
- Judging: 10–25 Des 2026
- Hasil: 30 Des 2026
