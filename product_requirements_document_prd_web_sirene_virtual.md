# Product Requirements Document (PRD) — Web Sirene Virtual (SiagaDAS)

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Produk** | Web Sirene Virtual SiagaDAS |
| **Repositori Utama** | `https://github.com/krisnanugrah002/Sirine-SiagaDAS.git` |
| **Peran dalam Ekosistem** | Repositori *Downstream* — Pengganti perangkat sirine & pengeras suara rumah ibadah per nagari |
| **Tech Stack Utama** | **Frontend:** React JS (Vite) · **Audio:** Web Audio API + Web Speech API (`id-ID` TTS) · **Local DB:** IndexedDB (`idb`) · **Realtime:** WebSocket + REST Fallback |
| **Routing Utama** | `/` (Launcher pilih DAS), `/das1`, `/das2`, `/das3` (Grid ala Zoom/Google Meet), `/siren/:sirenId` (Opsional mode 1 layar 1 tiang) |
| **Versi / Konteks** | v1.0 — Proyek Mata Kuliah (Simulasi Perangkat Sirene Fisik) |
| **Dokumen Terkait** | `prd_siagadas.md`, `api_contract_siagadas.md`, `database_schema_siagadas.md`, `AGENTS.md`, `Konteks-Penyesuaian-SiagaDAS.md` |

## 1. Ringkasan Produk & Latar Belakang

**Web Sirene Virtual** adalah aplikasi web independen yang menggantikan tiang sirine fisik dan pengeras suara rumah ibadah di 18 nagari pada 3 Daerah Aliran Sungai (DAS). Aplikasi ini hanya berkomunikasi dengan **SiagaDAS** melalui **WebSocket** dan **REST API** (tanpa akses langsung ke PostgreSQL), sehingga prinsip *decoupling* dan bebas *vendor lock-in* (ADR-05) tetap terjaga.

Untuk memudahkan demonstrasi dan pengujian proyek mata kuliah, antarmuka utama per DAS (`/das1`, `/das2`, `/das3`) dirancang sebagai **grid ala Zoom/Google Meet**, di mana setiap *tile* mewakili satu `siren_id` / `nagari_id` nyata dari SiagaDAS:

* *Tile* yang menerima *trigger* peringatan berubah warna secara tegas dan solid (**kuning `#F4A261`** untuk `SIAGA`, **merah `#E76F51`** untuk `AWAS`) disertai indikator suara aktif dan nama titik kumpul aman.
* Satu ***audio controller* terpusat** per halaman mencegah bunyi bertumpuk jika beberapa nagari aktif bersamaan (prioritas: `AWAS` di atas `SIAGA`).
* Setiap *tile* memiliki **toggle Online/Offline independen** sehingga penguji dapat mematikan satu sirine tertentu untuk mendemokan kasus tiang sirine rusak/offline di dashboard SiagaDAS.

## 2. Tujuan & Prinsip Desain Utama

1. **Real-time & Tahan Putus:** Menerima *trigger* `ALERT` dan `ALERT_CANCELLED` secara instan melalui WebSocket dengan mekanisme cadangan *polling* REST tiap 10 detik bila koneksi terputus.
2. **Tepat Sasaran per Nagari:** Meskipun ditampilkan dalam grid per DAS (`/das1`–`/das3`), status bunyi, warna, *heartbeat*, dan ACK tetap terikat secara ketat ke masing-masing `siren_id` / `nagari_id` agar tidak memicu alarm salah sasaran (*cry-wolf*).
3. **Kepatuhan Browser Autoplay:** Menyediakan tombol inisialisasi **"Aktifkan Sirene"** (sekaligus uji bunyi singkat) dan dukungan **Wake Lock API** agar layar perangkat demo tetap menyala.
4. **Inklusif (TTS):** Memadukan bunyi sirine dengan pengumuman suara **Text-to-Speech (TTS)** berbahasa Indonesia (`id-ID`) untuk meniru pengeras suara masjid/nagari bagi warga tanpa ponsel.

## 3. Arsitektur & Tech Stack

* **Frontend Framework:** React JS + Vite + React Router v6.
* **Styling:** Tailwind CSS (*flat solid*, tanpa gradien/shadow/efek glow/pulse, mengikuti palet `#264653`, `#2A9D8F`, `#E9C46A`, `#F4A261`, `#EE8959`, `#E76F51`).
* **Realtime Komunikasi:**
  * Native `WebSocket` ke `wss://<domain-siagadas>/ws/v1/sirens/das/{das_id}?token=<siren_hub_token>`.
  * *Auto-reconnect* dengan *exponential backoff* dan *fallback polling* ke `GET /api/v1/das/{das_id}/sirens/active-alerts`.
* **Audio Engine:**
  * **Web Audio API** (osilator sintetis bebas file eksternal atau file audio `.mp3` cadangan) untuk pola `SIAGA` (putus-putus) dan `AWAS` (panjang terus-menerus).
  * **Web Speech API** (`window.speechSynthesis`, `lang = 'id-ID'`) untuk membacakan `message` peringatan setelah jeda singkat sirine.
* **Layar Tetap Menyala:** `navigator.wakeLock.request('screen')` (dengan *graceful fallback* bila browser tidak mendukung).
* **Penyimpanan Lokal (`IndexedDB` — `siagadas_siren_sim`):**
  * Store **`siren_tiles`**: state independen tiap `siren_id` (`is_online`, `audio_state`, `active_alert_id`, `active_message`, `assembly_points`, `acked_locally`, `last_heartbeat_sent_at`).
  * Store **`pending_acks`**: antrean tombol **"Diterima/Matikan"** bila jaringan sempat putus saat dikirim ke SiagaDAS.

## 4. Aktor Pengguna

| Kode | Aktor | Peran pada Web Sirene Virtual |
| :--- | :--- | :--- |
| **A8** | Penguji / Operator Simulator | Membuka `/das1`, `/das2`, `/das3`, mengaktifkan audio awal, dan menguji toggle Online/Offline per *tile*. |
| **A3** | Petugas Nagari | Melihat status peringatan, mendengar sirine + TTS, dan menekan tombol **"Diterima/Matikan"** (`ACK`) pada *tile* nagari miliknya. |
| **A5** | Warga Nagari *(Pasif)* | Mendengar bunyi sirine dan pengumuman suara TTS saat berada di sekitar perangkat yang berperan sebagai tiang sirine. |

## 5. Spesifikasi Fitur & Sub-Fitur (SR1 – SR6)

### SR1 — Launcher & Routing Grid per DAS (`Prioritas: Must`)

* **SR1.1 Halaman Launcher (`/`):** Menampilkan 3 kartu pilihan cepat (`DAS 1`, `DAS 2`, `DAS 3`) beserta ringkasan jumlah sirine aktif/online dari `GET /api/v1/das/{das_id}/sirens`.
* **SR1.2 Grid Room per DAS (`/das1`, `/das2`, `/das3`):** Menampilkan seluruh *tile* sirine nagari dalam DAS tersebut secara responsif layaknya ruang Zoom/Google Meet.
* **SR1.3 Mode Tunggal (`/siren/:sirenId`):** Opsional untuk membuka 1 tiang sirine layar penuh di HP/laptop terpisah.

### SR2 — Aktivasi Audio, Wake Lock & Audio Controller Terpusat (`Prioritas: Must`)

* **SR2.1 Banner/Modal "Aktifkan Sirene":** Wajib diklik satu kali saat halaman dibuka untuk membuka kunci *autoplay* audio browser sekaligus menjalankan tes bunyi 1 detik.
* **SR2.2 Pola Bunyi Berjenjang:**
  * **`SIAGA`:** Bunyi sirine putus-putus + pengumuman TTS.
  * **`AWAS`:** Bunyi sirine panjang terus-menerus + pengumuman TTS.
  * **`WASPADA`:** **Tidak boleh** berbunyi maupun menyalakan *tile* (sesuai ADR-03).
* **SR2.3 Audio Controller Terpusat (Anti-Tumpuk):** Jika beberapa *tile* aktif bersamaan, hanya **1 audio controller** yang berbunyi dengan prioritas `AWAS` > `SIAGA`.
* **SR2.4 Pengumuman Suara (TTS):** Membacakan pesan `ALERT.message` dan nama titik kumpul menggunakan Web Speech API (`id-ID`) secara berulang teratur selama peringatan belum di-ACK atau dibatalkan.
* **SR2.5 Wake Lock:** Mengaktifkan `navigator.wakeLock` saat audio aktif dan menampilkan indikator status Wake Lock di top bar.

### SR3 — Koneksi Real-Time WebSocket & Fallback Polling (`Prioritas: Must`)

* **SR3.1 Koneksi WebSocket Per DAS:** Terhubung ke `wss://<domain-siagadas>/ws/v1/sirens/das/{das_id}?token=<siren_hub_token>`.
* **SR3.2 Handler Event `ALERT`:** Memperbarui *tile* yang `siren_id`-nya tercantum di `siren_ids[]` ke state `SIAGA` atau `AWAS`, menampilkan pesan dan daftar titik kumpul, serta memicu audio controller.
* **SR3.3 Handler Event `ALERT_CANCELLED`:** Menghentikan bunyi pada *tile* terkait, mengembalikan tampilan ke `STANDBY`, dan menampilkan banner singkat pembatalan (alarm palsu).
* **SR3.4 Auto-Reconnect & Fallback Polling:** Jika WebSocket terputus, indikator berubah ke `Terputus / Polling` (`#E76F51`) dan aplikasi otomatis melakukan polling tiap 10 detik ke `GET /api/v1/das/{das_id}/sirens/active-alerts`.

### SR4 — Heartbeat & Simulasi Online/Offline per Tile (`Prioritas: Must`)

* **SR4.1 Toggle Online/Offline per Tile:** Penguji dapat mematikan atau menyalakan simulasi koneksi masing-masing *tile* secara independen. state disimpan di `IndexedDB.siren_tiles`.
* **SR4.2 Pengiriman `HEARTBEAT` Berkala:** Tiap **30 detik**, mengirim event WebSocket `HEARTBEAT` (atau cadangan `POST /api/v1/sirens/{siren_id}/heartbeat`) yang **hanya memuat `siren_id` dengan toggle `is_online = true`**.

### SR5 — Konfirmasi Penerimaan (`ACK` / "Diterima/Matikan") (`Prioritas: Must`)

* **SR5.1 Tombol "Diterima/Matikan" per Tile:** Hanya muncul/aktif saat *tile* berstatus `SIAGA` atau `AWAS`.
* **SR5.2 Pengiriman Event `ACK`:** Mengirim event WebSocket `ACK` (dengan cadangan `POST /api/v1/sirens/{siren_id}/ack`) berisi `alert_id`, `siren_id`, `acked_by`, dan `acked_at`.
* **SR5.3 Antrean `pending_acks` Offline:** Jika pengiriman gagal karena jaringan putus, simpan ke IndexedDB `pending_acks` dan kirim ulang otomatis saat koneksi pulih.
* **SR5.4 Matikan Suara Terkendali:** Setelah *tile* di-ACK, *tile* tersebut keluar dari daftar bunyi aktif; audio controller baru benar-benar berhenti apabila tidak ada lagi *tile* lain yang masih `SIAGA`/`AWAS` dan belum di-ACK.

### SR6 — Tampilan Detail Titik Kumpul & Status (`Prioritas: Should`)

* **SR6.1 Daftar Titik Kumpul di Tile Aktif:** Menampilkan nama titik kumpul aman nagari terkait dan tautan cepat ke `public_info_url` SiagaDAS.
* **SR6.2 Legenda & Status Global Header:** Menampilkan ringkasan jumlah *tile* `STANDBY`, `SIAGA`, `AWAS`, `OFFLINE`, serta tombol **Mute Darurat** sementara untuk keperluan presentasi/demo.

## 6. Kepatuhan Kontrak API & WebSocket

Mengacu penuh pada `api_contract_siagadas.md`:

* `GET /api/v1/das/{das_id}/sirens` — Inisialisasi grid sirine per DAS.
* `wss://.../ws/v1/sirens/das/{das_id}?token=<siren_hub_token>` — Kanal utama real-time (`ALERT`, `ALERT_CANCELLED`, `HEARTBEAT`, `ACK`).
* `GET /api/v1/das/{das_id}/sirens/active-alerts` — Cadangan *polling* saat WebSocket putus.
* `POST /api/v1/sirens/{siren_id}/heartbeat` — Cadangan *heartbeat* REST.
* `POST /api/v1/sirens/{siren_id}/ack` — Cadangan ACK REST.

## 7. Kebutuhan Nonfungsional (NFR)

1. **Kejelasan Visual Darurat:** Warna solid tegas (tanpa efek berkedip, glow, atau gradient) dengan teks kontras tinggi (`#264653` di atas `#F4A261`/`#E9C46A`, `#FFFFFF` di atas `#E76F51`/`#264653`).
2. **Keandalan Audio:** Tidak boleh terjadi *overlapping* suara dari beberapa *tile* bersamaan.
3. **Latensi Rendah:** Perubahan warna *tile* dan pemicuan audio terjadi $\le 2$ detik setelah pesan WebSocket `ALERT` diterima browser.
4. **Ketahanan State:** Refresh halaman pada `/das1` mempertahankan state toggle `is_online` dari IndexedDB dan segera menyinkronkan `active-alerts` terbaru dari server.

## 8. Batasan & Di Luar Lingkup

1. Tidak menggunakan perangkat keras sirine fisik maupun pengeras suara masjid sungguhan.
2. Tidak memiliki backend atau database server sendiri (seluruh data master & alert diambil dari SiagaDAS).
3. Tidak mengelola autentikasi pengguna RBAC penuh (cukup menggunakan token perangkat/hub sirine minimal sesuai kontrak).
4. Tidak mengimplementasikan pengiriman pesan WhatsApp/SMS warga.

## 9. Panduan Referensi UI (`ui-reference/`)

Sebelum membangun atau mengubah antarmuka, AI Agent **wajib memeriksa folder `ui-reference/`** pada repositori ini dan mengikuti standar desain berikut:

* **Palet Warna Flat Solid:** `#264653` (header/sidebar/teks utama), `#2A9D8F` (`ONLINE`/`STANDBY`/WebSocket aktif), `#E9C46A` (peringatan ringan, teks `#264653`), `#F4A261` (`SIAGA`, teks `#264653`), `#EE8959` (aksen sekunder), `#E76F51` (`AWAS`/`OFFLINE`, teks `#FFFFFF`).
* **Netral:** Kanvas `#F4F6F7`, kartu `#FFFFFF`, border `1px solid #D8DFE2`.
* **Larangan:** Tanpa gradien, *drop shadow*, *glassmorphism*, emoji, maupun animasi berkedip/bercahaya.
* **Bahasa UI:** Seluruh teks antarmuka wajib menggunakan **Bahasa Indonesia**.

## 10. Backlog Tugas Agent (Format Issue S/M & Acceptance Criteria)

> **Aturan Pengerjaan:** Patuhi seluruh aturan pada `AGENTS.md` — dilarang berasumsi, patuh pada kontrak `api_contract_siagadas.md`, cek `ui-reference/`, verifikasi seluruh *Acceptance Criteria*, lalu langsung *commit* dan *push* ke GitHub.

| ID | Judul Issue | Ukuran | Acceptance Criteria |
| :--- | :--- | :---: | :--- |
| **SRN-01** | Setup Vite React, Tailwind, Routing & Env Config | **S** | • Route `/`, `/das1`, `/das2`, `/das3`, `/siren/:sirenId` berjalan tanpa error.<br>• File `.env.example` memuat `VITE_API_BASE_URL`, `VITE_WS_BASE_URL`, dan `VITE_SIREN_HUB_TOKEN`.<br>• Build produksi (`npm run build`) sukses. |
| **SRN-02** | Setup IndexedDB (`siagadas_siren_sim`) | **S** | • Store `siren_tiles` dan `pending_acks` terbuat otomatis saat aplikasi dibuka.<br>• Toggle `is_online` per `siren_id` tetap bertahan setelah halaman di-*refresh*. |
| **SRN-03** | API Client & Inisialisasi Grid (`GET /das/{das_id}/sirens`) | **S** | • Halaman `/` menampilkan 3 kartu launcher (`DAS 1`, `DAS 2`, `DAS 3`).<br>• Halaman `/das1`–`/das3` mengambil daftar sirine sesuai `url_slug` dan menampilkan nama nagari, nama sirine, dan status awal. |
| **SRN-04** | WebSocket Manager + Auto-Reconnect + Polling Fallback | **M** | • Terhubung ke `wss://.../ws/v1/sirens/das/{das_id}?token=...`.<br>• Saat WebSocket putus, indikator status berubah ke `Terputus / Polling` dan *fallback polling* ke `/active-alerts` berjalan tiap 10 detik.<br>• Otomatis mencoba reconnect saat jaringan pulih. |
| **SRN-05** | Audio Controller Terpusat (Web Audio API + TTS `id-ID`) | **M** | • Tombol **"Aktifkan Sirene"** membuka izin audio browser dan menjalankan tes bunyi singkat.<br>• Pola `SIAGA` = putus-putus, `AWAS` = panjang terus-menerus, disertai pembacaan TTS Bahasa Indonesia.<br>• Jika 2+ *tile* aktif bersamaan, hanya 1 audio berjalan dengan prioritas `AWAS` > `SIAGA`. |
| **SRN-06** | UI Grid Ala Zoom/Google Meet & Tile States | **M** | • Seluruh *tile* tampil rapi dalam grid responsif sesuai `ui-reference/`.<br>• Warna solid tegas: netral/`#2A9D8F` (`STANDBY`), `#F4A261` (`SIAGA`), `#E76F51` (`AWAS`), abu-abu (`OFFLINE`).<br>• Tidak ada efek glow, shadow, atau animasi berkedip. |
| **SRN-07** | Handler Event `ALERT` & `ALERT_CANCELLED` | **S** | • Hanya *tile* di dalam `siren_ids[]` yang menyala dan memicu suara.<br>• Level `WASPADA` (jika secara tidak sengaja diterima) diabaikan dan tidak membunyikan sirine.<br>• Event `ALERT_CANCELLED` menghentikan suara, mengembalikan warna ke `STANDBY`, dan menampilkan banner pembatalan. |
| **SRN-08** | Heartbeat Berkala & Toggle Online/Offline per Tile | **S** | • Setiap *tile* memiliki toggle Online/Offline independen.<br>• Tiap 30 detik, `HEARTBEAT` hanya mengirim array `siren_ids` yang sedang `is_online = true`.<br>• Cadangan REST `POST /sirens/{siren_id}/heartbeat` terpicu saat WebSocket putus. |
| **SRN-09** | Tombol "Diterima/Matikan" (`ACK`) & Antrean `pending_acks` | **M** | • Tombol `ACK` muncul hanya pada *tile* `SIAGA`/`AWAS`.<br>• Mengirim event WebSocket `ACK` (atau cadangan REST `POST /sirens/{siren_id}/ack`).<br>• Jika gagal kirim, tersimpan di `pending_acks` dan dikirim ulang saat online.<br>• Suara hanya berhenti bila seluruh *tile* aktif di halaman sudah di-ACK. |
| **SRN-10** | Wake Lock API, Mode Tunggal & Uji Integrasi End-to-End | **S** | • Wake Lock aktif setelah pengguna menekan "Aktifkan Sirene" (dengan fallback aman bila tidak didukung browser).<br>• Route `/siren/:sirenId` menampilkan 1 *tile* layar penuh.<br>• Lulus uji demo: *trigger* 1 nagari di `DAS 1`, multi-nagari, alarm palsu, 1 sirine offline, dan ACK tercatat `ACKED` di SiagaDAS. |