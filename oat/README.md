# OAT JMeter — MegaCrystal Web API

Operational Acceptance Testing terhadap backend Cloudflare Worker (`https://megacrystal-web-api.gandhidhuta123123.workers.dev`) memakai Apache JMeter 5.6.3.

## Uji fungsional lokal cepat

Test plan `oat-local.jmx` menjalankan 13 kasus secara berurutan, satu thread dan satu iterasi, hanya ke `http://127.0.0.1:18878`. Uji ini memakai emulator Worker dan D1 lokal terisolasi; tidak mengukur performa jaringan, edge, atau kuota produksi. Skenario dan hasil run tercatat di [HASIL-LOKAL.md](HASIL-LOKAL.md).

Untuk menyiapkan emulator dari direktori backend `../megacrystal-web-api`:

```sh
npx wrangler d1 migrations apply megacrystal-db --local --persist-to /tmp/megacrystal-oat-local
npx wrangler dev --local --persist-to /tmp/megacrystal-oat-local --port 18878 \
  --var MIDTRANS_SERVER_KEY: \
  --var AUTH_SECRET:oat-local-only-secret-not-for-production-12345
```

Gunakan database dan secret **khusus lokal**; jangan gunakan binding remote atau kunci pembayaran sungguhan. Pada terminal lain, dari root repo Android:

```sh
nix-shell -p jmeter --run 'jmeter -n -t oat/oat-local.jmx -l /tmp/oat-local-run.jtl'
```

Pilih nama hasil baru atau hapus hasil lama sebelum run: JMeter tidak akan menimpa JTL yang sudah ada. Plan juga dapat dibuka di GUI lewat **File → Open**. JMX dihasilkan dari `node oat/create-local-plan.js`; edit sumber generator jika mengubah kasus. Setiap run membuat akun uji baru pada D1 lokal dan membatalkan pesanan yang berhasil.

## Skenario (`megacrystal-oat.jmx`)

| # | Thread Group | Beban | Durasi/Loop | Kriteria lulus |
| --- | --- | --- | --- | --- |
| 1 | `01 Katalog Public Load` | 50 users, ramp-up 30 s | 300 s | p95 < 1000 ms, error < 1% |
| 2 | `02 Login Repeated` | 30 users, ramp-up 20 s | 200 loop/thread (max 60 s) | p95 < 1500 ms, error < 1% |
| 3 | `03 Order Cancel Transaction` | 10 users CSV (`users.csv`), ramp-up 20 s | 60 loop (max 180 s) | error < 2% |
| 4 | `04 Soak Mixed` | 15 users, ramp-up 30 s | 600 s | error < 1% |

- Skenario 3 memakai CSV `users.csv` (email,password) dan mengeksekusi `POST /api/orders` (`paymentMethod: bank_transfer`, 1 item produk 2) lalu `POST /api/orders/<orderNumber>/cancel`. Cancel melepas reservasi stok seketika, sehingga beban transaksi tidak menguras stok.
- Skenario 4 (soak) mencampur GET katalog dan POST login, runtime 10 menit.
- Semua respons diverifikasi JSON assertion `$.success` tidak dicek; cukup HTTP 200/201/200-poli dan kegagalan jaringan dihitung error oleh JMeter.

## Menjalankan

```sh
nix-shell -p jmeter --run "oat/run-oat.sh"          # dari root repo android
# atau langsung:
jmeter -n -t oat/megacrystal-oat.jmx -l oat/results/aggregate.jtl -e -o oat/results/report -Dusers_csv=oat/users.csv
```

`run-oat.sh` menjalankan keempat skenario berurutan dengan hasil terpisah di `oat/results/<skenario>/`.

> **Catatan operasional:** target adalah worker production berbagi akun Cloudflare gratis dan kredensial Midtrans sandbox. Beban dirancang rendah (≤50 concurrent, ≤10 menit) agar tetap dalam batas wajar; jangan menaikkan thread/durasi tanpa pertimbangan.

## Hasil

Rekap angka setelah eksekusi: [HASIL-OAT.md](HASIL-OAT.md).
