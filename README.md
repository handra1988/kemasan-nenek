# kemasan-nenek

PWA pencatatan penjualan offline untuk toko Kemasan Nenek.

## Menjalankan lokal

```bash
python3 -m http.server 4173
```

Buka `http://localhost:4173`.

## Fitur versi 1

- Manajemen produk
- Kasir dan pencatatan penjualan
- Riwayat, rincian, dan pembatalan transaksi hari yang sama
- Laporan harian, bulanan, tahunan
- Kunci PIN 6 digit, ubah PIN melalui Profil
- Ekspor/pemulihan JSON dan ekspor laporan CSV
- Penyimpanan IndexedDB dan dukungan offline PWA
- Pemasangan dari Chrome di Android serta petunjuk Tambahkan ke Layar Utama di Safari untuk iPhone

Data hanya tersimpan di browser perangkat. Cadangan JSON disarankan disimpan di Google Drive atau penyimpanan eksternal.
PIN mengunci tampilan aplikasi, bukan mengenkripsi data. Tidak tersedia pemulihan PIN melalui email.
