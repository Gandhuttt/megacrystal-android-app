# LAPORAN UJI KUALITAS PERANGKAT LUNAK

**Judul studi kasus:** Pengujian Penerimaan Operasional API MegaCrystal pada Lingkungan Lokal  
**Nama aplikasi/sistem:** MegaCrystal Web API  
**Kelompok:**  
**Anggota kelompok:**  
**Mata kuliah:**  
**Pertemuan:**  
**Dosen pengampu:**  
**Tanggal pengumpulan:**  
**Program studi/fakultas/universitas:**  

# 1. PENDAHULUAN

## 1.1 Latar Belakang

MegaCrystal menyediakan API untuk registrasi dan autentikasi pelanggan, membaca katalog serta mengelola pesanan. Kesalahan pada validasi, otorisasi atau pembatalan pesanan dapat mengganggu transaksi dan pengelolaan stok. Pengujian diperlukan untuk memeriksa perilaku layanan pada kondisi normal dan input yang tidak valid. Pengujian dilakukan secara lokal agar tidak menggunakan kuota layanan produksi.

## 1.2 Tujuan Pengujian

1. Memeriksa fungsi registrasi, login, katalog dan akses pesanan.
2. Memeriksa batas minimum kuantitas, kondisi stok tidak mencukupi, serta pembuatan dan pembatalan pesanan.
3. Mendokumentasikan hasil tiap kasus dan keterbatasan pengujian.

## 1.3 Ruang Lingkup Pengujian

Pengujian mencakup API backend pada emulator Worker dengan database D1 lokal: registrasi, login, katalog, otorisasi order, validasi kuantitas, ketersediaan stok, pembuatan dan pembatalan order. Pengujian ini tidak mencakup antarmuka Android, pembayaran nyata, pengujian beban, keamanan secara menyeluruh, maupun performa atau kuota Cloudflare production.

# 2. DESKRIPSI SISTEM YANG DIUJI

MegaCrystal Web API adalah backend aplikasi MegaCrystal berbasis SvelteKit pada Cloudflare Workers dengan database D1. Pada pengujian ini Worker dan database dijalankan secara lokal, sedangkan pembayaran menggunakan mode simulasi.

## 2.1 Fitur Utama yang Diuji

| No. | Fitur | Deskripsi |
| --- | --- | --- |
| 1 | Registrasi dan login | Membuat akun uji dan memperoleh token akses. |
| 2 | Katalog | Mengakses daftar produk tanpa autentikasi. |
| 3 | Akses pesanan | Memeriksa akses dengan token valid, tanpa token, dan token tidak valid. |
| 4 | Order dan cancel | Validasi kuantitas dan stok, pembuatan order, serta pembatalan order sendiri. |

## 2.2 Diagram Sistem

Alur lingkungan uji: JMeter → HTTP localhost → emulator Cloudflare Worker / SvelteKit → D1 lokal terisolasi. Tidak ada panggilan yang disengaja ke API Worker production.

# 3. METODE, MODEL, DAN TOOLS PENGUJIAN

## 3.1 Metode/Pendekatan Pengujian

Pendekatan yang digunakan adalah Operational Acceptance Testing (OAT) dengan fokus pada pemeriksaan fungsional alur operasional API pada lingkungan lokal. Setiap kasus membandingkan respons aktual dengan hasil yang diharapkan. Ruang lingkupnya adalah pemeriksaan fungsional, bukan penerimaan operasional menyeluruh pada production.

## 3.2 Teknik Pengujian yang Diterapkan

1. **Scenario-Based Testing:** rangkaian registrasi, login, pembuatan order dan pembatalan order.
2. **Equivalence Partitioning:** kelompok input atau kondisi autentikasi valid dan tidak valid, seperti password benar/salah dan token valid/tidak valid/tidak ada.
3. **Boundary Value Analysis:** kuantitas 0, 1 dan 2 di sekitar batas minimum yang diperbolehkan, yaitu 1.

## 3.3 Tools yang Digunakan

| Tools | Fungsi | Alasan pemilihan |
| --- | --- | --- |
| Apache JMeter 5.6.3 | Menjalankan 13 kasus dan merekam hasil JTL. | Kasus dapat dijalankan berurutan dan hasilnya dapat diperiksa ulang. |
| Wrangler | Menjalankan emulator Worker dan database D1 lokal. | Lingkungan terisolasi dari database production. |
| Node.js | Menghasilkan file test plan JMeter dari `create-local-plan.js`. | Test plan dapat direproduksi dari sumbernya. |

# 4. PERENCANAAN PENGUJIAN

## 4.1 Test Plan Ringkas

| Komponen | Keterangan |
| --- | --- |
| Objektif | Memeriksa 13 kasus fungsional API sesuai ekspektasi respons. |
| Strategi | Satu thread, satu iterasi, kasus dijalankan berurutan pada localhost. |
| Kriteria masuk | Emulator lokal aktif, migrasi D1 lokal diterapkan, produk 2 tersedia, pembayaran dalam mode simulasi. |
| Kriteria keluar | Semua kasus memiliki hasil aktual dan status yang tercatat; order uji yang berhasil dibatalkan. |
| Resource/peran | JMeter sebagai pelaksana uji; emulator Worker dan D1 sebagai lingkungan uji. Identitas anggota dan pembagian peran belum tersedia. |
| Pelaksanaan | 24 November 2026; eksekusi sampel sekitar 3 detik. |

## 4.2 Identifikasi Risiko Kualitas

| Risiko | Dampak | Prioritas | Mitigasi dalam uji |
| --- | --- | --- | --- |
| Akses order tanpa otorisasi | Data pesanan dapat diakses tanpa hak. | Tinggi | Uji token valid, tidak valid dan tidak ada. |
| Kuantitas tidak valid atau stok kurang diterima | Pesanan dan stok dapat menjadi tidak konsisten. | Tinggi | Uji kuantitas 0, 1, 2 dan melebihi stok. |
| Order tidak dibatalkan | Reservasi stok tertinggal. | Tinggi | Cancel order uji dan periksa `stock_reserved` lokal. |

# 5. DESAIN DAN PELAKSANAAN PENGUJIAN

## 5.1 Daftar Test Case

| ID | Judul test case | Teknik | Prioritas | Hasil aktual | Status |
| --- | --- | --- | --- | --- | --- |
| TC01 | Registrasi pengguna uji | Scenario | Tinggi | 201 | Lulus |
| TC02 | Login valid | Equivalence / scenario | Tinggi | 200 + token | Lulus |
| TC03 | Login password salah | Equivalence | Tinggi | 401 | Lulus |
| TC04 | Login password kosong | Equivalence | Tinggi | 400 | Lulus |
| TC05 | Katalog publik | Scenario | Sedang | 200 | Lulus |
| TC06 | Akses order tanpa token | Equivalence | Tinggi | 401 | Lulus |
| TC07 | Akses order dengan token tidak valid | Equivalence | Tinggi | 401 | Lulus |
| TC08 | Akses order dengan token valid | Equivalence | Tinggi | 200 | Lulus |
| TC09 | Order kuantitas 0 | Boundary | Tinggi | 400 | Lulus |
| TC10 | Order kuantitas 1 | Boundary | Tinggi | 201 + nomor order | Lulus |
| TC11 | Cancel order sendiri | Scenario | Tinggi | 200 | Lulus |
| TC12 | Order melebihi stok | Equivalence | Tinggi | 409 | Lulus |
| TC13 | Order kuantitas 2 dan cancel | Boundary / scenario | Tinggi | 201 lalu 200 | Lulus |

Kode 400, 401 dan 409 pada kasus negatif adalah respons yang diharapkan, sehingga kasus dinyatakan lulus ketika respons cocok. Pada TC13, satu sampel JMeter menjalankan dua request; kode yang tercatat di JTL adalah respons cancel terakhir.

## 5.2 Detail Test Case

Prekondisi bersama: emulator tersedia di `127.0.0.1:18878`, database D1 lokal dimigrasikan dan produk 2 tersedia. Kasus yang memerlukan token bergantung pada TC02; TC11 bergantung pada order TC10. Rincian input dan langkah yang dijalankan dapat dilihat pada sumber `create-local-plan.js` dan test plan `oat-local.jmx`.

| ID | Langkah dan data uji | Expected result | Actual result |
| --- | --- | --- | --- |
| TC01 | POST registrasi memakai email dan nomor uji baru serta password lokal. | HTTP 201 | 201 |
| TC02 | POST login memakai kredensial TC01. | HTTP 200 dan token tersedia. | 200 dan token tersedia |
| TC03 | POST login dengan email uji dan password salah. | HTTP 401 | 401 |
| TC04 | POST login dengan password kosong. | HTTP 400 | 400 |
| TC05 | GET `/api/products` tanpa token. | HTTP 200 | 200 |
| TC06 | GET `/api/orders` tanpa token. | HTTP 401 | 401 |
| TC07 | GET `/api/orders` dengan token tidak valid. | HTTP 401 | 401 |
| TC08 | GET `/api/orders` dengan token valid TC02. | HTTP 200 | 200 |
| TC09 | POST order produk 2, kuantitas 0, token valid. | HTTP 400 | 400 |
| TC10 | POST order produk 2, kuantitas 1, token valid. | HTTP 201 dan nomor order tersedia. | 201 dan nomor order tersedia |
| TC11 | POST cancel nomor order TC10 dengan token pemilik. | HTTP 200 | 200 |
| TC12 | POST order produk 2, kuantitas 1.000.000. | HTTP 409 | 409 |
| TC13 | POST order produk 2, kuantitas 2; kemudian cancel nomor order yang diterima. | HTTP 201 lalu 200 | 201 lalu 200 |

Semua 13 kasus berstatus lulus; tidak ada defect ID yang terkait dengan run lokal ini.

## 5.3 Ringkasan Defect / Bug yang Ditemukan

Tidak ada kegagalan kasus pada run lokal ini; tidak ada defect baru yang dapat disimpulkan dari 13 kasus tersebut. Ini tidak membuktikan bahwa sistem bebas defect. Respons HTTP 503 pada pengujian production sebelumnya tidak dimasukkan sebagai hasil run lokal; penyebabnya belum dipastikan.

# 6. HASIL DAN ANALISIS

## 6.1 Rekapitulasi Hasil Pengujian

| Metrik | Jumlah | Persentase |
| --- | --- | --- |
| Total test case | 13 | 100% |
| Passed | 13 | 100% |
| Failed | 0 | 0% |
| Blocked / not executed | 0 | 0% |
| Defect baru dari run lokal ini | 0 | — |

## 6.2 Analisis Kualitas

Ketiga belas respons yang diuji cocok dengan ekspektasi. Token tersedia pada login valid dan nomor order tersedia pada pembuatan order yang berhasil. Pengujian negatif menghasilkan 400, 401 atau 409 sebagaimana diharapkan. Setelah run, pemeriksaan D1 lokal menunjukkan `stock_reserved=0` untuk produk 2.

Hasil tersebut terbatas pada satu eksekusi berurutan dan pemeriksaan status/token/nomor order sesuai skrip. Hasil ini tidak mengukur kapasitas, keandalan jangka panjang, latensi jaringan, perilaku Cloudflare production, semua aspek keamanan, atau integrasi pembayaran nyata. File hasil lama katalog/soak tidak digunakan untuk rekap ini karena diketahui tercampur atau salah label.

## 6.3 Lessons Learned

1. Kode HTTP kegagalan bisa menjadi hasil yang benar pada kasus negatif bila sesuai ekspektasi.
2. Data uji lokal dan cleanup order mengurangi risiko terhadap production.
3. Hasil fungsional lokal tidak dapat disamakan dengan hasil load dan soak production.

# 7. KESIMPULAN DAN SARAN

## 7.1 Kesimpulan

Pada lingkungan lokal, 13 dari 13 kasus fungsional yang dirancang menghasilkan respons sesuai ekspektasi. Tujuan pengujian fungsional yang dibatasi pada kasus tersebut tercapai; kesiapan keseluruhan production belum dapat disimpulkan dari run ini.

## 7.2 Saran

1. Lakukan pengujian kinerja dan soak pada lingkungan staging yang menyerupai production dengan batas beban yang disepakati.
2. Perluas pengujian otorisasi, integrasi pembayaran dan aplikasi Android secara terpisah.
3. Simpan hasil JTL setiap run secara terpisah dan cantumkan lingkungan, konfigurasi, serta batasan pengujian.

# 8. LAMPIRAN

**A. Detail test case:** tabel bagian 5.2 serta `oat/create-local-plan.js` dan `oat/oat-local.jmx`.

**B. Screenshot:** screenshot JMeter belum tersedia dalam bukti run CLI. Hasil yang tersimpan dapat dibuka di listener JMeter untuk diambil screenshot tanpa menjalankan tes ulang.

**C. Log/output:** `oat/results/oat-local-13.jtl`; ringkasan JMeter: 13 sampel dalam 00:00:03, error 0 (0,00%).

**D. Defect:** tidak ada kegagalan dari 13 kasus lokal pada run ini; lihat keterbatasan di bagian 6.2.

**E. Artefak pendukung:** `oat/HASIL-LOKAL.md`, `oat/oat-local.jmx`, `oat/create-local-plan.js`, `oat/results/oat-local-13.jtl` dan petunjuk di `oat/README.md`.
