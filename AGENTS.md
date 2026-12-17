# Aturan Kerja AI Agent — Repositori Sirine-SiagaDAS

> **WAJIB DIBACA DAN DIPATUHI.** Mengacu pada aturan induk di `SiagaDAS/agent-information-context/aturan_kerja_agent_siagadas.md`.

1. **Wajib `git pull` Sebelum Mulai Issue:**
   * Sebelum memulai pekerjaan pada *issue* apa pun, jalankan `git pull origin main` pada `Sirine-SiagaDAS` (dan `SiagaDAS` untuk mengecek pembaruan endpoint `BE-10` / `BE-09`) agar selalu sinkron antar laptop.
2. **Dilarang Berasumsi & Wajib Konfirmasi:**
   * Seluruh rute (`/`, `/das1`, `/das2`, `/das3`, `/siren/:sirenId`), event WebSocket (`ALERT`, `ALERT_CANCELLED`, `HEARTBEAT`, `ACK`), fallback polling REST, dan aturan audio (`AWAS` > `SIAGA`, `WASPADA` diam) wajib patuh pada `product_requirements_document_prd_web_sirene_virtual.md` serta `kontrak_integrasi_api_websocket_siagadas.md`.
   * Jika ada ambiguitas, berhenti dan konfirmasi ke pengguna sebelum menulis kode.
3. **Kepatuhan Desain UI (`reference-ui.html`):**
   * Periksa `reference-ui.html` sebelum membangun komponen UI. Gunakan palet *flat solid* (`#264653`, `#2A9D8F`, `#E9C46A`, `#F4A261`, `#EE8959`, `#E76F51`) tanpa gradien, *drop shadow*, *glassmorphism*, emoji, maupun animasi berkedip/glow, dengan bahasa antarmuka Bahasa Indonesia.
4. **Verifikasi, Commit & Push:**
   * Verifikasi seluruh *Acceptance Criteria* dan pastikan `npm run build` sukses tanpa error.
   * Jangan pernah meng-commit `.env` atau *secret*.
   * Setelah terverifikasi, langsung `git add`, `git commit`, dan `git push` dengan format pesan `feat(SRN-XX): ...`.
