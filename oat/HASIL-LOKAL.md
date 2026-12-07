# Hasil pengujian fungsional lokal — MegaCrystal

Pelaksanaan: 24 November 2026, Apache JMeter 5.6.3 CLI terhadap emulator Worker `127.0.0.1:18878` dan D1 lokal terisolasi. Satu thread, satu iterasi; 13 sampel dalam sekitar 3 detik. Hasil mentah: [`results/oat-local-13.jtl`](results/oat-local-13.jtl). Test plan: [`oat-local.jmx`](oat-local.jmx).

Pendekatan: OAT fungsional. Teknik desain yang diterapkan: **scenario-based testing** (alur registrasi, login, order dan cancel), **equivalence partitioning** (kredensial/token valid dan tidak valid) dan **boundary value analysis** (kuantitas 0, 1, 2 di sekitar batas minimum 1). Ini bukan pengujian performa produksi.

| ID | Kasus | Ekspektasi | Aktual | Status |
| --- | --- | --- | --- | --- |
| TC01 | Registrasi pengguna uji | 201 | 201 | Lulus |
| TC02 | Login valid dan memperoleh token | 200 + token | 200 + token | Lulus |
| TC03 | Login password salah | 401 | 401 | Lulus |
| TC04 | Login password kosong | 400 | 400 | Lulus |
| TC05 | Membaca katalog publik | 200 | 200 | Lulus |
| TC06 | Membaca order tanpa token | 401 | 401 | Lulus |
| TC07 | Membaca order dengan token tidak valid | 401 | 401 | Lulus |
| TC08 | Membaca order dengan token valid | 200 | 200 | Lulus |
| TC09 | Membuat order kuantitas 0 | 400 | 400 | Lulus |
| TC10 | Membuat order kuantitas 1 | 201 + nomor order | 201 + nomor order | Lulus |
| TC11 | Membatalkan order sendiri dari TC10 | 200 | 200 | Lulus |
| TC12 | Membuat order melebihi stok | 409 | 409 | Lulus |
| TC13 | Membuat order kuantitas 2 lalu membatalkannya | 201 lalu 200 | 201 lalu 200 | Lulus |

HTTP 400, 401 dan 409 di atas adalah **hasil yang diharapkan** untuk kasus negatif, sehingga sampelnya berstatus sukses jika sesuai ekspektasi. TC13 memuat dua request; response code JTL-nya adalah respons cancel terakhir. Setelah run, query D1 lokal menunjukkan `stock_reserved=0` untuk produk 2.

Setiap kasus memverifikasi kode status; TC02 memverifikasi token dan TC10/TC13 memverifikasi nomor order. Kasus yang membutuhkan token atau order bergantung pada keberhasilan kasus sebelumnya. Hasil ini tidak membuktikan kapasitas, latensi, perilaku Cloudflare edge, atau integrasi pembayaran nyata di production. Hasil run lama di `HASIL-OAT.md` dan `LAMPIRAN-OAT.md` memiliki keterbatasan: file katalog/soak tercampur atau salah label, dan klaim penyebab rate-limit belum terbukti; jangan gunakan klaim tersebut sebagai kesimpulan terverifikasi.
