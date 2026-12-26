# Qibla Diagram Praktik V3.1 — SamawatLab

Created by Muhammad Thoyfur. Pendamping pengukuran arah kiblat dengan Matahari dan bayangan pada segala waktu siang yang sesuai.

## Cara membuka / GitHub Pages
Buka index.html pada browser modern; semua data inti tertanam, tanpa CDN. Folder src dan audit opsional untuk aplikasi tetapi disediakan untuk pengembangan/reproduksi. Ekstrak ZIP, unggah isi ke root repositori, lalu Settings → Pages → Deploy from a branch → main / root. .nojekyll opsional.
GPS otomatis diminta pada pembukaan; perlu izin browser dan konteks aman seperti GitHub Pages HTTPS. Jika gagal, pilih kota atau input manual; lokasi contoh MAJT tidak dianggap sebagai lokasi GPS. GPS tidak mengukur arah. Zona waktu GPS mengikuti zona perangkat; kota berasal dari basis GeoNames (34.309). Zona IANA dapat diedit. Jam manual membutuhkan offset UTC untuk tanggal/jam tersebut, terutama saat DST. Pastikan jam perangkat benar.

## Perubahan V3.1: koreksi alidade dua arah
Semua selisih azimut dan animasi otomatis memakai `(azimut tujuan − azimut acuan) mod 360°` (0° ≤ hasil < 360°), dari Utara → Timur → Selatan → Barat, searah jarum jam. Tidak lagi memakai nilai selisih terpendek/negatif. Contoh: 295° menuju 294° adalah 359°, bukan −1°. Busur besar ditampilkan untuk selisih >180°. Tiga jarum tetap memakai azimut absolut. Alidade manual dapat maju atau mundur dengan seret, slider, keyboard, atau tombol ±1°/±10°. Saran koreksi manual terpisah dari selisih UTSB; misalnya jika alidade melewati target 1°, sisa UTSB adalah 359°, tetapi koreksi manual dapat mundur 1°.

## Fitur dari versi sebelumnya
Skala diagram kini absolut 0° utara sejati, searah jarum jam: timur 90°, selatan 180°, barat 270°. Skala tidak pernah diputar berdasarkan bayangan. Jarum Matahari (jingga) selalu menunjukkan azimut Matahari sejati; jarum bayangan (gelap) selalu berlawanan 180° saat bayangan valid; jarum hijau adalah alidade interaktif, awalnya pada arah kiblat. Segitiga hijau pada rim menandai arah kiblat hasil hitung tetap. Jika diputar manual, label hijau berubah menjadi ALIDADE dan angka sisa ke kiblat diperbarui. 
- Pilih Matahari → Kiblat atau Bayangan → Kiblat; hanya acuan sudut dan busur berubah.
- Mulai dari acuan menempatkan alidade pada azimut Matahari/bayangan yang dipilih. Putar jarum hijau secara manual ke dua arah dengan seret mouse/jari, slider relatif dari acuan, dan tombol ±1°/±10°. Gunakan Mulai dari acuan untuk reset, atau tombol Putar ke kiblat untuk animasi UTSB. Animasi melewati 0° jika perlu, dan mengambil rute UTSB penuh menuju target. Nilai sudut putaran aktual dan sisa ke arah kiblat disajikan.
- Nilai azimut, altitude, deklinasi tampak geosentrik, equation of time (tampak−rata-rata), panjang bayangan, selisih azimut dua acuan ditampilkan.
- Koordinat pengamat dapat dari GPS, kota, atau DMS manual; titik Kakbah dari sistem atau input DMS custom, tanpa mengubah ephemeris Matahari.
- Tanggal/jam dapat dikunci. Jarum hijau manual tidak ikut bergerak karena pergantian waktu. Pada malam hari, posisi Matahari masih ditampilkan secara teoretis bila azimut terdefinisi; jarum bayangan hilang. Saat zenit azimut bisa tidak terdefinisi.

## Praktik fisik
Ratakan alas dan tegakkan gnomon. Sejajarkan garis aktual bayangan dari pangkal ke ujung dengan azimut bayangan pada skala alas fisik, atau gunakan instrumen dengan 0° pada garis acuan dan baca sudut relatif yang dihitung aplikasi. Kunci waktu saat sejajar, putar alidade dari acuan yang benar ke kiblat. Jangan mencampur selisih dari arah Matahari dengan selisih dari bayangan (beda 180°). Semua selisih menggunakan arah searah jarum jam (UTSB). JANGAN melihat langsung ke Matahari; gunakan bayangan sebagai acuan. Aplikasi tidak membaca arah fisik HP.
Tinggi gnomon dan radius bidang tangkap dapat diubah di Algoritma; default 100 mm dan 178 mm. Diagram layar bukan skala cetak. Peringatan bayangan panjang/pendek, ufuk, dan lokasi contoh tersedia.

## Sumber ilmiah, ketelitian, dan rentang
JPL DE421 asli diproses dengan Skyfield 1.55; tabel vektor tampak geosentrik 65.774 titik pada grid 6 jam TT dengan interpolasi kubik; WGS84 topocentric azimut dan ketinggian geometris, paralaks, aberasi diurnal. Deklinasi diambil dari vektor tampak geosentrik pada ekuator/equinox tanggal. Equation of time dihitung dari apparent solar hour angle di Greenwich dan jam rata-rata UT1 menggunakan tabel Delta-T Skyfield pada grid yang sama. EoT = waktu Matahari tampak − waktu Matahari rata-rata, mengikuti definisi USNO. Rentang lokal 2006–2050, tanpa refraksi atmosfer/polar motion. UT1/DeltaT masa depan adalah model, bukan observasi yang sudah terjadi. Posisi kiblat menggunakan azimut awal lingkaran besar bola seperti metode asli. Sumber dan checksum pada src/ephemeris-metadata.json. Kernel BSP asli tidak disertakan.
Definisi USNO: https://aa.usno.navy.mil/faq/eqtime
Dokumentasi Skyfield: https://rhodesmill.org/skyfield/time.html
Sumber penelitian: Muhammad Thoyfur (2019), Formulasi Raṣdul Qiblat Lokal dalam Qibla Diagram; (2021) Digitalization of Local Rashdul Qibla by Qibla Diagram; Modul Penggunaan Qibla Diagram (2021); Qibla Diagram V.3. Lihat audit/SOURCES.md.

## Audit dan reproduksi
```bash
node src/validate.cjs audit/reference.json audit
python src/build.py index.html
```
Untuk membangun ulang tabel dan pembanding dari kernel:
```bash
pip install skyfield==1.55 jplephem==2.24 skyfield-data==7.0.0 numpy
python src/generate_ephemeris.py /path/to/de421.bsp src
python src/validate_de421.py /path/to/de421.bsp audit/reference.json
python src/generate_eot.py /path/to/de421.bsp src audit/reference.json
node src/validate.cjs audit/reference.json audit
python src/build.py index.html
```
Data audit 1.512 posisi. Azimut (713 posisi dengan altitude 5–85°) residual maksimum 0,007182 detik busur, altitude 0,001447 detik busur. Deklinasi 0,000101 detik busur, EOT 0,000058 detik waktu (semua sampel, dibanding pembacaan penuh DE421 dan Skyfield). Pengujian UI mencakup kasus sintetis 114°/294°, koordinat ujung aktual path SVG, perubahan mode, busur dan animasi hampir 360° searah jarum jam, gerak koreksi manual maju/mundur dan lintasan melewati 0°, gerakan drag, pergantian waktu, custom Kakbah, GPS simulasi dan fallback, mobile viewport, malam, offline. Angka residual hanya konsistensi numerik terhadap sumber/model sama, bukan ketelitian alat fisik. Pengukuran fisik, GPS Android asli, dan praktik lapangan belum diuji.
