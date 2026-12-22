// Mesin aturan (rule-based) JejakSehat Assistant.
// Modul murni tanpa akses database/network agar mudah diuji dan tetap bekerja saat offline.

const DISCLAIMER =
  "ℹ️ Informasi ini bersifat edukasi, bukan diagnosis medis. Jika keluhan berat atau berlanjut, segera konsultasikan ke dokter/faskes terdekat.";

const EMERGENCY_KEYWORDS = [
  "nyeri dada",
  "sakit dada",
  "sesak napas",
  "sulit bernapas",
  "tidak bisa bernapas",
  "pingsan",
  "kejang",
  "perdarahan hebat",
  "muntah darah",
  "bab berdarah",
  "lumpuh mendadak",
  "bicara pelo",
  "overdosis",
  "ingin bunuh diri",
  "bunuh diri",
  "stroke",
  "serangan jantung"
];

const TOPICS = [
  {
    id: "demam",
    title: "Demam",
    keywords: ["demam", "panas badan", "badan panas", "meriang", "suhu tubuh naik"],
    reply: [
      "🌡️ **Demam**",
      "• Istirahat cukup dan perbanyak cairan (air putih, oralit bila perlu).",
      "• Kompres hangat dahi, leher, atau ketiak; pakai pakaian tipis.",
      "• Obat penurun panas seperti parasetamol dapat dipakai sesuai dosis kemasan.",
      "• Segera ke dokter/faskes bila demam >3 hari, suhu ≥39°C, disertai sesak, kejang, ruam, atau pada bayi <3 bulan."
    ].join("\n"),
    suggestions: ["Tips flu dan batuk", "Cara mencatat riwayat kesehatan", "Cari faskes di Bandung"]
  },
  {
    id: "batuk_pilek",
    title: "Batuk & Pilek",
    keywords: ["batuk", "pilek", "flu", "influenza", "hidung tersumbat", "bersin", "common cold"],
    reply: [
      "🤧 **Batuk & pilek (flu)**",
      "• Istirahat cukup, minum air hangat, dan jaga udara tetap lembap.",
      "• Madu (untuk usia >1 tahun) dapat membantu meredakan batuk.",
      "• Cuci tangan dan pakai masker agar tidak menular ke anggota keluarga lain.",
      "• Konsultasi ke dokter bila sesak napas, batuk >2 minggu, demam tinggi, atau batuk berdarah."
    ].join("\n"),
    suggestions: ["Tips meredakan demam", "Cara mencegah alergi kambuh", "Cari faskes di kota saya"]
  },
  {
    id: "sakit_kepala",
    title: "Sakit Kepala",
    keywords: ["sakit kepala", "pusing", "migrain", "cephalgia", "kepala berat"],
    reply: [
      "🤕 **Sakit kepala**",
      "• Istirahat di ruangan tenang, cukup tidur, dan hindari layar terlalu lama.",
      "• Perbanyak minum air; dehidrasi sering memicu sakit kepala.",
      "• Kompres dingin atau pijat lembut pelipis dapat membantu.",
      "• Waspadai sakit kepala mendadak sangat hebat, disertai muntah, kelemahan anggota gerak, atau gangguan penglihatan — segera ke IGD."
    ].join("\n"),
    suggestions: ["Tips tidur lebih berkualitas", "Tips mengurangi stres", "Cari faskes di Bandung"]
  },
  {
    id: "alergi",
    title: "Alergi",
    keywords: ["alergi", "biduran", "gatal", "ruam", "urtikaria", "bentol"],
    reply: [
      "🤧 **Alergi**",
      "• Catat dan hindari pemicunya (makanan, debu, serbuk sari, obat, cuaca).",
      "• Bersihkan sprei/bantal rutin dan gunakan masker saat bersih-bersih.",
      "• Antihistamin dapat membantu, tetapi konsultasikan dulu ke dokter/apoteker.",
      "• Segera ke IGD bila muncul sesak napas, bengkak bibir/lidah, atau pingsan (anafilaksis)."
    ].join("\n"),
    suggestions: ["Cara mencatat riwayat alergi", "Cara menambah anggota keluarga", "Cari faskes di Bandung"]
  },
  {
    id: "maag",
    title: "Maag / Asam Lambung",
    keywords: ["maag", "asam lambung", "gerd", "perut perih", "nyeri ulu hati", "mual", "kembung"],
    reply: [
      "🍽️ **Maag / asam lambung**",
      "• Makan porsi kecil tetapi sering, jangan langsung berbaring setelah makan.",
      "• Hindari kopi, soda, makanan pedas/berlemak, dan rokok.",
      "• Tidur dengan kepala sedikit lebih tinggi dapat membantu.",
      "• Ke dokter bila nyeri dada hebat, muntah darah, BAB hitam, atau sulit menelan."
    ].join("\n"),
    suggestions: ["Tips pola makan sehat", "Cara mencatat kunjungan", "Cari faskes di Bandung"]
  },
  {
    id: "diare",
    title: "Diare",
    keywords: ["diare", "mencret", "bab cair", "buang air besar cair"],
    reply: [
      "💧 **Diare**",
      "• Ganti cairan yang hilang dengan oralit/air garam-gula, minum sedikit-sedikit tapi sering.",
      "• Tetap makan makanan lunak dan bersih; hindari makanan berminyak/susu.",
      "• Jaga kebersihan tangan dan air minum.",
      "• Ke faskes bila diare >2 hari, ada darah, tanda dehidrasi (lekas haus, mata cekung, kencing sedikit), atau pada anak/bayi."
    ].join("\n"),
    suggestions: ["Tips meredakan demam", "Tips pola makan sehat", "Cari faskes di Bandung"]
  },
  {
    id: "hipertensi",
    title: "Tekanan Darah Tinggi",
    keywords: ["hipertensi", "darah tinggi", "tekanan darah", "tensi tinggi"],
    reply: [
      "🩺 **Tekanan darah tinggi (hipertensi)**",
      "• Batasi garam (<5 gram/hari), makanan olahan, dan gorengan.",
      "• Rutin aktivitas fisik 30 menit/hari dan jaga berat badan ideal.",
      "• Berhenti merokok, kelola stres, dan cek tekanan darah secara berkala.",
      "• Jangan menghentikan obat antihipertensi tanpa arahan dokter; segera ke faskes bila tensi sangat tinggi disertai nyeri kepala/nyeri dada."
    ].join("\n"),
    suggestions: ["Tips olahraga harian", "Tips pola makan sehat", "Cara mencatat riwayat penyakit"]
  },
  {
    id: "diabetes",
    title: "Diabetes / Gula Darah",
    keywords: [
      "diabetes",
      "gula darah",
      "gula darah tinggi",
      "kadar gula",
      "kencing manis",
      "glukosa darah",
      "hba1c"
    ],
    reply: [
      "🩸 **Diabetes / gula darah tinggi**",
      "• Pilih karbohidrat kompleks (nasi merah, oat, sayur) dan kurangi minuman manis.",
      "• Makan teratur, pantau porsi, dan rutin cek gula darah sesuai arahan tenaga kesehatan.",
      "• Olahraga teratur membantu kerja insulin.",
      "• Waspadai luka sulit sembuh, kesemutan, pandangan kabur, atau napas berbau aseton — segera ke faskes."
    ].join("\n"),
    suggestions: ["Tips pola makan sehat", "Tips olahraga harian", "Cari faskes di Bandung"]
  },
  {
    id: "kolesterol",
    title: "Kolesterol",
    keywords: ["kolesterol", "lemak darah", "trigliserida", "ldl", "hdl"],
    reply: [
      "🥗 **Kolesterol tinggi**",
      "• Kurangi lemak jenuh/trans: gorengan, mentega, jeroan, kulit ayam.",
      "• Perbanyak serat: sayur, buah, kacang-kacangan, dan ikan.",
      "• Olahraga aerobik rutin dan jaga berat badan ideal.",
      "• Cek profil lipid berkala dan diskusikan kebutuhan obat dengan dokter."
    ].join("\n"),
    suggestions: ["Tips olahraga harian", "Tips pola makan sehat", "Cari faskes di Bandung"]
  },
  {
    id: "anemia",
    title: "Anemia",
    keywords: ["anemia", "kurang darah", "hb rendah", "hemoglobin rendah", "lemas", "mudah lelah"],
    reply: [
      "🩸 **Anemia (kurang darah)**",
      "• Konsumsi sumber zat besi: daging merah tanpa lemak, hati, telur, bayam, kacang-kacangan.",
      "• Padukan dengan vitamin C (jeruk, jambu) agar penyerapan zat besi lebih baik.",
      "• Hindari teh/kopi berdekatan dengan waktu makan karena mengganggu penyerapan zat besi.",
      "• Ke faskes untuk cek Hb bila pucat, lemas, pusing, atau berdebar — anemia bisa memiliki penyebab lain."
    ].join("\n"),
    suggestions: ["Tips pola makan sehat", "Tips meredakan sakit kepala", "Cari faskes di Bandung"]
  },
  {
    id: "asma",
    title: "Asma / Gangguan Napas",
    keywords: ["asma", "wheezing", "mengi", "sesak", "gangguan napas", "bronkitis"],
    reply: [
      "🫁 **Keluhan sesak / asma**",
      "• Jauhkan dari pemicu: asap rokok, debu, bulu hewan, udara dingin, dan kecemasan berlebih.",
      "• Gunakan inhaler sesuai resep dan pastikan teknik penggunaan benar.",
      "• Duduk tegak, tarik napas pelan, dan jaga ruangan berventilasi.",
      "• Sesak berat, bibir kebiruan, atau sulit berbicara adalah darurat — segera ke IGD."
    ].join("\n"),
    suggestions: ["Tips alergi", "Cari faskes terdekat", "Apa itu JejakSehat?"]
  },
  {
    id: "tidur_stres",
    title: "Tidur & Stres",
    keywords: ["insomnia", "sulit tidur", "tidur", "stres", "stress", "cemas", "anxiety", "lelah mental", "burnout"],
    reply: [
      "😴 **Tidur & kesehatan mental**",
      "• Buat jadwal tidur teratur; hindari layar 1 jam sebelum tidur.",
      "• Batasi kafein sore/malam, atur napas dalam, dan tulis jurnal rasa cemas.",
      "• Ceritakan keluhan kepada orang yang dipercaya atau tenaga profesional bila mengganggu aktivitas.",
      "• Segera cari bantuan bila ada pikiran menyakiti diri sendiri atau orang lain (hubungi 119/psikolog/psikiater)."
    ].join("\n"),
    suggestions: ["Tips olahraga harian", "Tips meredakan sakit kepala", "Apa itu JejakSehat?"]
  },
  {
    id: "pola_makan",
    title: "Pola Makan Sehat",
    keywords: ["diet", "pola makan", "gizi", "nutrisi", "berat badan", "obesitas", "menu sehat", "makan sehat"],
    reply: [
      "🥗 **Pola makan sehat**",
      "• Isi piring: setengah sayur/buah, seperempat protein, seperempat karbohidrat kompleks.",
      "• Batasi gula, garam, dan lemak; perbanyak minum air putih.",
      "• Jangan melewatkan makan pagi dan atur porsi secara konsisten.",
      "• Untuk program diet/penurunan berat badan, konsultasikan target yang aman dengan ahli gizi/dokter."
    ].join("\n"),
    suggestions: ["Tips olahraga harian", "Tips diabetes", "Tips kolesterol"]
  },
  {
    id: "olahraga",
    title: "Olahraga",
    keywords: ["olahraga", "senam", "jalan kaki", "lari", "aktivitas fisik", "workout", "gym"],
    reply: [
      "🏃 **Olahraga rutin**",
      "• Target 150 menit aktivitas aerobik sedang per minggu (mis. 30 menit, 5x seminggu).",
      "• Mulai dari jalan cepat 10–15 menit lalu tingkatkan bertahap.",
      "• Tambahkan latihan kekuatan 2x seminggu dan jangan lupa pemanasan/pendinginan.",
      "• Hentikan bila nyeri dada, pusing berat, atau sesak, lalu segera periksa ke faskes."
    ].join("\n"),
    suggestions: ["Tips pola makan sehat", "Tips hipertensi", "Cari faskes di Bandung"]
  },
  {
    id: "pertolongan_luka",
    title: "Pertolongan Pertama Luka",
    keywords: ["luka", "tergores", "teriris", "luka bakar", "keseleo", "mimisan", "pingsan", "pertolongan pertama"],
    reply: [
      "🩹 **Pertolongan pertama sederhana**",
      "• Luka gores/iris: cuci tangan, bilas luka dengan air bersih, tekan lembut untuk menghentikan pendarahan, lalu tutup dengan plester/kain bersih.",
      "• Luka bakar ringan: alirkan air mengalir bersuhu ruang 10–20 menit, jangan oleskan mentega/pasta gigi.",
      "• Keseleo: istirahat, kompres dingin, dan naikkan bagian yang cedera.",
      "• Ke IGD bila pendarahan tidak berhenti, luka dalam/kotor, atau luka bakar luas di wajah/tangan."
    ].join("\n"),
    suggestions: ["Cara mencatat kunjungan", "Cari faskes terdekat", "Tips alergi"]
  },
  {
    id: "anak_imunisasi",
    title: "Kesehatan Anak & Imunisasi",
    keywords: ["anak", "bayi", "imunisasi", "vaksin", "tumbuh kembang", "demam anak", "asi"],
    reply: [
      "👶 **Kesehatan anak & imunisasi**",
      "• Lengkapi imunisasi dasar sesuai jadwal posyandu/puskesmas dan catat di buku KIA.",
      "• Beri ASI eksklusif 6 bulan, lalu MPASI bergizi dan tetap lanjutkan ASI.",
      "• Pantau berat/tinggi badan dan perkembangan motorik-bahasa anak secara rutin.",
      "• Demam ringan setelah imunisasi umumnya normal; segera ke faskes bila bayi <3 bulan demam, kejang, atau lemas."
    ].join("\n"),
    suggestions: ["Cara menambah anggota keluarga", "Cari faskes di Bandung", "Tips demam"]
  },
  {
    id: "kehamilan",
    title: "Kehamilan",
    keywords: ["hamil", "kehamilan", "ibu hamil", "trimester", "janin", "prenatal"],
    reply: [
      "🤰 **Kehamilan**",
      "• Lakukan pemeriksaan kehamilan (ANC) rutin minimal 6 kali, termasuk 2 kali dengan dokter.",
      "• Konsumsi asam folat/zat besi sesuai anjuran, hindari alkohol dan rokok.",
      "• Kenali tanda bahaya: perdarahan, sakit kepala hebat, pandangan kabur, bengkak mendadak, atau janin jarang bergerak — segera ke faskes.",
      "• Catat jadwal kontrol dan hasil pemeriksaan di JejakSehat agar mudah diingat."
    ].join("\n"),
    suggestions: ["Cara mencatat kunjungan", "Cari faskes di Bandung", "Tips pola makan sehat"]
  },
  {
    id: "obat",
    title: "Obat & Antibiotik",
    keywords: ["obat", "antibiotik", "resep", "dosis", "parasetamol", "obat generik", "efek samping"],
    reply: [
      "💊 **Penggunaan obat yang aman**",
      "• Antibiotik hanya untuk infeksi bakteri dan harus sesuai resep dokter — jangan berhenti di tengah dosis.",
      "• Baca aturan pakai dan perhatikan tanggal kedaluwarsa.",
      "• Jangan menggunakan obat sisa orang lain atau menggandakan dosis.",
      "• Tanyakan interaksi obat ke apoteker/dokter, terutama bila rutin mengonsumsi obat penyakit kronis."
    ].join("\n"),
    suggestions: ["Cara menambah dokumen medis", "Cari faskes di Bandung", "Apa itu JejakSehat?"]
  },
  {
    id: "kesehatan_gigi",
    title: "Kesehatan Gigi & Mulut",
    keywords: ["gigi", "sakit gigi", "gusi", "sariawan", "karang gigi", "mulut"],
    reply: [
      "🦷 **Kesehatan gigi & mulut**",
      "• Sikat gigi 2x sehari selama 2 menit dengan pasta berfluoride dan gunakan benang gigi.",
      "• Kurangi makanan/minuman manis dan asam, jangan merokok.",
      "• Periksa gigi ke dokter gigi minimal 6 bulan sekali.",
      "• Sakit gigi hebat disertai bengkak wajah/demam perlu segera diperiksa."
    ].join("\n"),
    suggestions: ["Cara mencatat kunjungan", "Cari faskes di Bandung", "Tips pola makan sehat"]
  },
  {
    id: "kesehatan_mata",
    title: "Kesehatan Mata",
    keywords: ["mata", "mata lelah", "mata kering", "iritasi mata", "kacamata", "penglihatan kabur"],
    reply: [
      "👁️ **Kesehatan mata**",
      "• Terapkan aturan 20-20-20: tiap 20 menit lihat objek 6 meter selama 20 detik.",
      "• Cukupi istirahat, kedipkan mata lebih sering saat menatap layar, dan atur pencahayaan ruangan.",
      "• Jangan menggosok mata; kompres dingin membantu meredakan mata lelah.",
      "• Ke faskes bila penglihatan kabur mendadak, nyeri hebat, atau kemerahan berkepanjangan."
    ].join("\n"),
    suggestions: ["Tips tidur lebih berkualitas", "Cari faskes di Bandung", "Apa itu JejakSehat?"]
  },
  {
    id: "kesehatan_kulit",
    title: "Kesehatan Kulit",
    keywords: ["kulit", "jerawat", "eksim", "panu", "jamur kulit", "kering", "gatal kulit"],
    reply: [
      "🧴 **Kesehatan kulit**",
      "• Bersihkan kulit dengan sabun lembut 2x sehari dan hindari menggosok terlalu keras.",
      "• Gunakan pelembap setelah mandi; untuk kulit berminyak pilih yang non-komedogenik.",
      "• Jangan memencet jerawat atau menggaruk area gatal agar tidak infeksi.",
      "• Ke dokter bila ruam meluas, bernanah, nyeri, atau muncul reaksi alergi berat."
    ].join("\n"),
    suggestions: ["Tips alergi", "Cari faskes di Bandung", "Apa itu JejakSehat?"]
  }
];

const DEFAULT_SUGGESTIONS = [
  "Apa itu JejakSehat?",
  "Tips meredakan demam",
  "Cara menambah anggota keluarga",
  "Ringkasan data saya",
  "Cari faskes di Bandung"
];

const PERSONAL_SUGGESTIONS = [
  "Ringkasan data saya",
  "Riwayat alergi saya",
  "Kunjungan terakhir saya",
  "Cari faskes di Bandung"
];

const APP_HELP = [
  {
    id: "register",
    keywords: ["cara daftar", "cara register", "buat akun", "bikin akun", "registrasi", "mendaftar"],
    title: "Cara mendaftar akun",
    reply: [
      "📝 **Cara mendaftar akun JejakSehat**",
      "1. Panggil `POST /api/auth/register` dengan body: `nama` (min. 3 karakter), `email` valid, dan `password` (min. 8 karakter).",
      "2. Akun otomatis mendapat role `PASIEN`.",
      "3. Lakukan login melalui `POST /api/auth/login` untuk mendapatkan `access_token` dan `refresh_token`.",
      "4. Di aplikasi Android, buka layar Daftar lalu isi nama, email, dan password.",
      "Contoh: `POST /api/auth/register` { \"nama\": \"Budi\", \"email\": \"budi@example.com\", \"password\": \"Budi12345\" }"
    ].join("\n")
  },
  {
    id: "login",
    keywords: ["cara login", "cara masuk", "login", "lupa password", "reset password"],
    title: "Cara login",
    reply: [
      "🔐 **Cara login**",
      "1. Panggil `POST /api/auth/login` dengan `email` dan `password`.",
      "2. Simpan `access_token` (berlaku 15 menit) dan `refresh_token` (berlaku 7 hari).",
      "3. Kirim `Authorization: Bearer <access_token>` pada setiap request ke endpoint terproteksi.",
      "4. Jika access token kedaluwarsa, panggil `POST /api/auth/refresh` dengan `refresh_token`.",
      "Catatan: fitur lupa/reset password belum tersedia di API; hubungi admin bila terkendala."
    ].join("\n")
  },
  {
    id: "anggota",
    keywords: ["tambah anggota", "menambah anggota", "anggota keluarga", "cara tambah anggota", "kelola anggota"],
    title: "Mengelola anggota keluarga",
    reply: [
      "👨‍👩‍👧 **Mengelola anggota keluarga**",
      "• Tambah: `POST /api/anggota` dengan `nama_lengkap`, `hubungan`, serta opsional `tanggal_lahir`, `jenis_kelamin` (L/P), `golongan_darah`, `tinggi_cm` (30–250), `berat_kg` (1–300), dan `catatan`.",
      "• Lihat/cari: `GET /api/anggota?q=nama`.",
      "• Ubah: `PUT /api/anggota/:id` (kirim data lengkap). Hapus: `DELETE /api/anggota/:id`.",
      "• Semua data hanya dapat diakses pemiliknya dengan role `PASIEN`."
    ].join("\n")
  },
  {
    id: "riwayat",
    keywords: ["tambah riwayat", "cara tambah riwayat", "riwayat penyakit", "riwayat alergi", "mencatat riwayat", "riwayat kesehatan"],
    title: "Mencatat riwayat kesehatan",
    reply: [
      "📋 **Riwayat kesehatan (penyakit & alergi)**",
      "• Tambah: `POST /api/riwayat` dengan `anggota_id`, `kategori` (`PENYAKIT`/`ALERGI`), dan `nama`.",
      "• Alergi wajib menyertakan `tingkat_keparahan` (mis. RINGAN/SEDANG/BERAT).",
      "• Filter daftar: `GET /api/riwayat?anggota_id=1&kategori=ALERGI&q=debu`.",
      "• Ubah: `PUT /api/riwayat/:id`. Hapus: `DELETE /api/riwayat/:id`."
    ].join("\n")
  },
  {
    id: "kunjungan",
    keywords: ["tambah kunjungan", "cara tambah kunjungan", "catat kunjungan", "kunjungan", "berobat", "catatan dokter"],
    title: "Mencatat kunjungan",
    reply: [
      "🏥 **Mencatat kunjungan layanan kesehatan**",
      "• Tambah: `POST /api/kunjungan` dengan `anggota_id`, `faskes_id`, `tanggal_kunjungan` (YYYY-MM-DD, tidak boleh masa depan), serta minimal salah satu dari `keluhan` atau `diagnosis`.",
      "• Opsional: `riwayat_id`, `nama_dokter`, `tindakan_terapi`, `catatan`.",
      "• Lihat/cari: `GET /api/kunjungan?q=demam`. Ubah: `PUT /api/kunjungan/:id`. Hapus: `DELETE /api/kunjungan/:id`.",
      "• Daftar faskes tersedia di `GET /api/faskes?q=kota`."
    ].join("\n")
  },
  {
    id: "dokumen",
    keywords: ["tambah dokumen", "upload dokumen", "unggah dokumen", "dokumen medis", "dokumen", "foto resep", "hasil lab"],
    title: "Dokumen medis",
    reply: [
      "📄 **Dokumen medis**",
      "• Backend menyimpan metadata: `POST /api/dokumen` dengan `kunjungan_id`, `judul`, `jenis`, `nama_berkas`, `mime_type`, `ukuran_kb`.",
      "• Hanya `image/jpeg` atau `image/png`, maksimal 5120 KB (5 MB).",
      "• Berkas gambar disimpan di perangkat Android; server menyimpan metadatanya.",
      "• Cari: `GET /api/dokumen?q=lab`. Ubah: `PUT /api/dokumen/:id`. Hapus: `DELETE /api/dokumen/:id`."
    ].join("\n")
  },
  {
    id: "faskes_admin",
    keywords: ["tambah faskes", "kelola faskes", "admin", "role admin", "akun admin", "menambah faskes"],
    title: "Kelola faskes (Admin)",
    reply: [
      "🏨 **Kelola faskes (khusus ADMIN)**",
      "• Role `ADMIN` dapat menambah, mengubah, dan menghapus faskes: `POST /api/faskes`, `PUT /api/faskes/:id`, `DELETE /api/faskes/:id`.",
      "• Semua role dapat melihat daftar faskes: `GET /api/faskes?q=nama&jenis=RUMAH_SAKIT`.",
      "• Nama + kota faskes harus unik; faskes yang masih dipakai kunjungan tidak dapat dihapus (409).",
      "• Akun admin dibuat lewat `npm run seed:admin` (default `admin@jejaksehat.local`)."
    ].join("\n")
  },
  {
    id: "swagger",
    keywords: ["swagger", "api docs", "dokumentasi", "openapi", "endpoint", "postman", "cara tes api", "api dokumentasi"],
    title: "Dokumentasi API",
    reply: [
      "📚 **Dokumentasi API**",
      "• Swagger UI tersedia di `/api-docs` (klik Authorize lalu tempel access token).",
      "• Spesifikasi OpenAPI 3.0.3 tersedia di `/openapi.json`.",
      "• Endpoint chatbot: `POST /api/chat` (token opsional), `GET /api/chat/history` dan `DELETE /api/chat/history` (wajib login).",
      "• Tampilan chatbot ada di `/chat`."
    ].join("\n")
  },
  {
    id: "token",
    keywords: ["token", "refresh token", "access token", "kedaluwarsa", "expired", "logout", "keluar akun"],
    title: "Token & sesi",
    reply: [
      "🔑 **Token & sesi login**",
      "• `access_token` berlaku 15 menit; `refresh_token` berlaku 7 hari dan disimpan sebagai hash di database.",
      "• Saat menerima 401, panggil `POST /api/auth/refresh` dengan `refresh_token`, lalu ulangi request sekali.",
      "• `POST /api/auth/logout` mencabut seluruh refresh token milik pengguna.",
      "• Jangan bagikan token kepada siapa pun."
    ].join("\n")
  }
];

const ABOUT_REPLY = [
  "🏥 **Tentang JejakSehat**",
  "JejakSehat adalah backend layanan kesehatan keluarga yang membantu pasien mencatat:",
  "• Anggota keluarga (profil, tinggi/berat, golongan darah)",
  "• Riwayat penyakit & alergi",
  "• Kunjungan ke faskes beserta diagnosis dan tindakan",
  "• Dokumen medis (metadata hasil lab, resep, radiologi)",
  "Backend ini juga menyediakan manajemen faskes untuk Admin, dokumentasi Swagger, dan saya — JejakSehat Assistant — untuk bantuan cepat seputar kesehatan dan penggunaan API."
].join("\n");

const GREETING_REPLY = [
  "Halo! 👋 Saya **JejakSehat Assistant**.",
  "Saya bisa membantu menjelaskan cara memakai API/aplikasi JejakSehat, memberi tips kesehatan umum, mencari faskes, dan merangkum data kesehatan Anda setelah masuk (login).",
  "Coba tanyakan salah satu topik di bawah ini."
].join("\n");

const THANKS_REPLY =
  "Sama-sama! 😊 Semoga informasi ini membantu. Kalau ada pertanyaan lain seputar kesehatan atau penggunaan JejakSehat, silakan tanya lagi ya.";

const GOODBYE_REPLY =
  "Terima kasih sudah berkunjung ke JejakSehat Assistant. Jaga kesehatan dan semoga lekas sembuh! 👋";

const EMERGENCY_REPLY = [
  "🚨 **Perhatian: ini bisa merupakan kondisi darurat medis.**",
  "Segera hubungi **119** (layanan darurat) atau langsung menuju IGD rumah sakit terdekat. Jangan menyetir sendiri.",
  "Sambil menunggu bantuan: tetap tenang, posisikan nyaman (mis. duduk/half-sitting bila sesak), longgarkan pakaian ketat, dan jangan memberikan obat/makanan/minuman bila tidak sadar.",
  "JejakSehat Assistant tidak dapat menangani kondisi darurat."
].join("\n");

const EMERGENCY_SUGGESTIONS = ["Cari faskes terdekat", "Apa itu JejakSehat?", "Cara mencatat kunjungan"];

const LOGIN_PROMPT_REPLY = [
  "🔐 Untuk melihat data pribadi Anda (ringkasan, riwayat, kunjungan, atau mencari faskes), silakan masuk terlebih dahulu.",
  "Caranya: klik tombol **Masuk** di kanan atas halaman ini, atau kirim request `POST /api/auth/login` dengan email dan password.",
  "Setelah login, tanyakan lagi ya — misalnya \"Ringkasan data saya\"."
].join("\n");

const LOGIN_SUGGESTIONS = ["Apa itu JejakSehat?", "Tips meredakan demam", "Cara menambah anggota keluarga"];

const ADMIN_RESTRICTED_REPLY = [
  "🛡️ Akun **ADMIN** hanya dapat mengelola data faskes dan tidak memiliki akses ke data medis pasien.",
  "Gunakan akun dengan role PASIEN untuk melihat ringkasan, riwayat, kunjungan, dan dokumen medis.",
  "Admin tetap bisa mencari faskes, misalnya \"Cari faskes di Bandung\"."
].join("\n");

const FALLBACK_REPLY = [
  "Maaf, saya belum menemukan jawaban yang spesifik untuk pertanyaan itu. 🤔",
  "Saya dapat membantu untuk topik berikut:",
  "• **Penggunaan JejakSehat**: cara daftar, login, menambah anggota, riwayat, kunjungan, dokumen, faskes, Swagger.",
  "• **Tips kesehatan umum**: demam, batuk/flu, sakit kepala, alergi, maag, diare, hipertensi, diabetes, kolesterol, kehamilan, imunisasi, dll.",
  "• **Data Anda** (setelah login): ringkasan data, riwayat alergi, kunjungan terakhir.",
  "• **Faskes** (setelah login): cari faskes di kota tertentu.",
  "Coba gunakan kata kunci yang lebih spesifik, misalnya \"tips meredakan demam\"."
].join("\n");

const FALLBACK_SUGGESTIONS = [
  "Tips meredakan demam",
  "Cara menambah anggota keluarga",
  "Apa itu JejakSehat?",
  "Cari faskes di Bandung"
];

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasPhrase(normalized, phrase) {
  return ` ${normalized} `.includes(` ${normalize(phrase)} `);
}

function hasAny(normalized, phrases) {
  return phrases.some(phrase => hasPhrase(normalized, phrase));
}

function isEmergency(normalized) {
  return hasAny(normalized, EMERGENCY_KEYWORDS);
}

function isGreeting(normalized) {
  return /^(halo|hallo|hai|hi|hello|hey|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|assalamualaikum|assalamu alaikum|permisi|p)(\s|$)/.test(
    normalized
  );
}

function isThanks(normalized) {
  return hasAny(normalized, ["terima kasih", "makasih", "thanks", "thank you", "trims", "tq"]);
}

function isGoodbye(normalized) {
  return hasAny(normalized, ["bye", "sampai jumpa", "dadah", "selamat tinggal", "sampai nanti"]);
}

function isAbout(normalized) {
  return (
    hasAny(normalized, ["apa itu jejaksehat", "tentang jejaksehat", "jejak sehat itu", "jejaksehat itu", "fungsi aplikasi", "kegunaan aplikasi", "fitur aplikasi", "tentang aplikasi"]) ||
    normalized === "jejaksehat"
  );
}

function isFaskesSearchIntent(normalized) {
  const faskesWords = ["faskes", "rumah sakit", "puskesmas", "klinik", "apotek", "laboratorium", "fasilitas kesehatan"];
  if (!hasAny(normalized, faskesWords)) return false;

  if (["faskes", "daftar faskes", "faskes terdekat", "fasilitas kesehatan"].includes(normalized)) {
    return true;
  }

  if (/^(cari|carikan|temukan|rekomendasi|daftar)\b/.test(normalized)) {
    return true;
  }

  return hasAny(normalized, [
    "faskes di",
    "faskes terdekat",
    "rumah sakit di",
    "rumah sakit terdekat",
    "puskesmas di",
    "puskesmas terdekat",
    "klinik di",
    "klinik terdekat",
    "apotek di",
    "apotek terdekat",
    "laboratorium di"
  ]);
}

function extractFaskesKeyword(raw, normalized) {
  const original = String(raw || "").trim();
  const match = original.match(/\bdi\s+([A-Za-z\u00C0-\u024F' .-]{3,40})$/i);

  if (match) {
    let keyword = match[1]
      .replace(/\b(dong|ya|yah|kak|min|terdekat|dekat|mana)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    keyword = keyword.replace(/^kota\s+/i, "").trim();
    if (keyword.length >= 3) return keyword;
  }

  let text = normalized;
  text = text.replace(/^(tolong\s+)?(cari|carikan|temukan|rekomendasi|daftar)\s+/, "");
  text = text.replace(/^(faskes|rumah sakit|puskesmas|klinik|apotek|laboratorium|fasilitas kesehatan)\s*/, "");
  text = text.replace(/^(terdekat|dekat|di|kota|daerah)\s*/, "");
  text = text.replace(/\b(dong|ya|yah|kak|min|terdekat|dekat|mana)\b/g, " ").replace(/\s+/g, " ").trim();
  return text.length >= 3 ? text : "";
}

function isPersonalSummaryIntent(normalized) {
  return hasAny(normalized, [
    "ringkasan data",
    "ringkasan saya",
    "ringkasan kesehatan",
    "data saya",
    "data medis saya",
    "data kesehatan saya",
    "anggota keluarga saya",
    "anggota saya",
    "berapa anggota",
    "daftar anggota",
    "riwayat saya",
    "riwayat alergi saya",
    "riwayat penyakit saya",
    "alergi saya",
    "penyakit saya",
    "kunjungan saya",
    "kunjungan terakhir",
    "status kesehatan saya",
    "rekam medis saya",
    "profil kesehatan saya"
  ]);
}

function matchTopic(normalized) {
  let best = null;
  let bestScore = 0;

  for (const topic of TOPICS) {
    let score = 0;
    for (const keyword of topic.keywords) {
      const nk = normalize(keyword);
      if (!nk) continue;
      if (hasPhrase(normalized, nk)) {
        // Frasa yang lebih panjang dan spesifik (mis. "gula darah tinggi")
        // mendapat bobot lebih besar agar tidak kalah oleh frasa umum.
        score += nk.length >= 8 ? 3 + nk.length / 10 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }

  return best;
}

function matchAppHelp(normalized) {
  let best = null;
  let bestScore = 0;

  for (const help of APP_HELP) {
    let score = 0;
    for (const keyword of help.keywords) {
      const nk = normalize(keyword);
      if (nk && hasPhrase(normalized, nk)) {
        score += Math.max(1, nk.split(" ").length);
        if (nk.length >= 8) score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = help;
    }
  }

  return best;
}

/**
 * Menghasilkan balasan berbasis aturan.
 * Untuk intent yang membutuhkan data pengguna, kembalikan `needsData` agar
 * pemanggil (chatService) mengisi data dari database.
 */
function createReply({ message, user = null }) {
  const normalized = normalize(message);

  if (isEmergency(normalized)) {
    return {
      intent: "emergency",
      reply: EMERGENCY_REPLY,
      suggestions: EMERGENCY_SUGGESTIONS
    };
  }

  if (isGreeting(normalized)) {
    return {
      intent: "greeting",
      reply: GREETING_REPLY,
      suggestions: user ? PERSONAL_SUGGESTIONS : DEFAULT_SUGGESTIONS
    };
  }

  if (isThanks(normalized)) {
    return {
      intent: "thanks",
      reply: THANKS_REPLY,
      suggestions: user ? PERSONAL_SUGGESTIONS : DEFAULT_SUGGESTIONS
    };
  }

  if (isGoodbye(normalized)) {
    return {
      intent: "goodbye",
      reply: GOODBYE_REPLY,
      suggestions: DEFAULT_SUGGESTIONS
    };
  }

  if (isAbout(normalized)) {
    return {
      intent: "about",
      reply: ABOUT_REPLY,
      suggestions: DEFAULT_SUGGESTIONS
    };
  }

  if (isFaskesSearchIntent(normalized)) {
    if (!user) {
      return {
        intent: "login_required",
        reply: LOGIN_PROMPT_REPLY,
        suggestions: LOGIN_SUGGESTIONS
      };
    }

    return {
      intent: "faskes_search",
      needsData: "faskes_search",
      faskesQuery: extractFaskesKeyword(message, normalized),
      suggestions: [
        "Cari faskes di Jakarta",
        "Cari faskes di Bandung",
        "Cari faskes di Surabaya"
      ]
    };
  }

  if (isPersonalSummaryIntent(normalized)) {
    if (!user) {
      return {
        intent: "login_required",
        reply: LOGIN_PROMPT_REPLY,
        suggestions: LOGIN_SUGGESTIONS
      };
    }

    if (user.role !== "PASIEN") {
      return {
        intent: "admin_restricted",
        reply: ADMIN_RESTRICTED_REPLY,
        suggestions: [
          "Cari faskes di Bandung",
          "Cara menambah faskes",
          "Apa itu JejakSehat?"
        ]
      };
    }

    return {
      intent: "personal_summary",
      needsData: "summary",
      suggestions: [
        "Riwayat alergi saya",
        "Kunjungan terakhir saya",
        "Cari faskes di Bandung"
      ]
    };
  }

  const appHelp = matchAppHelp(normalized);
  if (appHelp) {
    return {
      intent: `app_help_${appHelp.id}`,
      reply: appHelp.reply,
      suggestions: ["Apa itu JejakSehat?", "Lihat dokumentasi API", "Tips meredakan demam"]
    };
  }

  const topic = matchTopic(normalized);
  if (topic) {
    return {
      intent: `health_${topic.id}`,
      reply: `${topic.reply}\n\n${DISCLAIMER}`,
      suggestions: topic.suggestions || DEFAULT_SUGGESTIONS
    };
  }

  if (/^(cara|gimana|bagaimana)\b/.test(normalized)) {
    return {
      intent: "app_help_general",
      reply: [
        "Saya bisa menjelaskan langkah-langkah berikut:",
        "• Cara daftar & login (`POST /api/auth/register`, `POST /api/auth/login`)",
        "• Cara menambah anggota keluarga, riwayat, kunjungan, dan dokumen medis",
        "• Cara mengelola faskes untuk Admin",
        "• Cara membuka Swagger di `/api-docs`",
        "Sebutkan saja, misalnya \"cara menambah anggota keluarga\"."
      ].join("\n"),
      suggestions: [
        "Cara menambah anggota keluarga",
        "Cara mencatat riwayat kesehatan",
        "Cara mencatat kunjungan",
        "Lihat dokumentasi API"
      ]
    };
  }

  return {
    intent: "fallback",
    reply: FALLBACK_REPLY,
    suggestions: FALLBACK_SUGGESTIONS
  };
}

function formatSummaryReply({ user, data }) {
  const {
    anggota = [],
    riwayat = [],
    kunjungan = []
  } = data || {};

  const penyakit = riwayat.filter(item => item.kategori === "PENYAKIT");
  const alergi = riwayat.filter(item => item.kategori === "ALERGI");
  const anggotaNames = anggota.slice(0, 5).map(item => item.nama_lengkap).join(", ");
  const latest = kunjungan[0];
  const alergiNames = alergi.slice(0, 3).map(item => item.nama).join(", ");

  const lines = [
    `Halo, **${user?.nama || "Pasien"}**! Berikut ringkasan data JejakSehat Anda:`,
    "",
    `• Anggota keluarga: **${anggota.length} orang**${anggotaNames ? ` (${anggotaNames}${anggota.length > 5 ? ", ..." : ""})` : ""}`,
    `• Riwayat kesehatan: **${riwayat.length} data** — ${penyakit.length} penyakit, ${alergi.length} alergi${alergiNames ? ` (${alergiNames}${alergi.length > 3 ? ", ..." : ""})` : ""}`,
    `• Kunjungan tercatat: **${kunjungan.length} kunjungan**`
  ];

  if (latest) {
    const faskesName = latest.faskes?.nama || latest.faskes_nama || "faskes";
    const keterangan = latest.diagnosis || latest.keluhan || "tanpa keterangan";
    lines.push(
      `• Kunjungan terakhir: **${latest.tanggal_kunjungan}** di ${faskesName} — ${keterangan}`
    );
  }

  if (!anggota.length) {
    lines.push(
      "",
      "Belum ada anggota keluarga yang tercatat. Mulai dengan menambahkan anggota keluarga di menu **Anggota** (atau `POST /api/anggota`)."
    );
  } else if (!kunjungan.length) {
    lines.push(
      "",
      "Belum ada kunjungan tercatat. Anda dapat menambahkannya lewat `POST /api/kunjungan`."
    );
  }

  lines.push("", "Mau lihat detail lain? Tanyakan \"riwayat alergi saya\" atau \"kunjungan terakhir saya\".");

  return {
    intent: "personal_summary",
    reply: lines.join("\n"),
    suggestions: ["Riwayat alergi saya", "Kunjungan terakhir saya", "Cari faskes di Bandung", "Cara menambah anggota keluarga"]
  };
}

function formatFaskesReply(keyword, rows = []) {
  if (!rows.length) {
    const text = keyword
      ? `Maaf, belum ada data faskes yang cocok dengan **"${keyword}"** di JejakSehat. Coba gunakan nama kota lain, atau minta Admin menambahkan faskes tersebut.`
      : "Belum ada data faskes yang tersimpan di JejakSehat. Admin dapat menambahkan faskes melalui `POST /api/faskes` atau `npm run seed:demo` untuk data contoh.";

    return {
      intent: "faskes_search",
      reply: [
        text,
        "",
        "Tips: sebutkan nama kota, misalnya \"Cari faskes di Bandung\"."
      ].join("\n"),
      suggestions: ["Cari faskes di Bandung", "Cari faskes di Jakarta", "Cara menambah faskes"]
    };
  }

  const list = rows
    .slice(0, 5)
    .map((item, index) => {
      const jenis = String(item.jenis || "").replace(/_/g, " ").toLowerCase();
      const lokasi = [item.alamat, item.kota].filter(Boolean).join(", ");
      const telepon = item.telepon ? ` • Telp: ${item.telepon}` : "";
      return `${index + 1}. **${item.nama}** (${jenis})${lokasi ? `\n   ${lokasi}` : ""}${telepon}`;
    })
    .join("\n");

  const title = keyword
    ? `Berikut faskes yang cocok dengan **"${keyword}"**:`
    : "Berikut faskes yang terdaftar di JejakSehat:";

  return {
    intent: "faskes_search",
    reply: [
      title,
      "",
      list,
      "",
      rows.length > 5 ? `Menampilkan 5 dari ${rows.length} faskes. Persempit dengan nama kota tertentu.` : "Semoga lekas sehat! Anda juga bisa mencatat kunjungan lewat menu **Kunjungan**."
    ].join("\n"),
    suggestions: ["Cari faskes di Bandung", "Cari faskes di Jakarta", "Cara mencatat kunjungan"]
  };
}

function getSuggestions(user = null) {
  return user ? PERSONAL_SUGGESTIONS : DEFAULT_SUGGESTIONS;
}

module.exports = {
  DISCLAIMER,
  TOPICS,
  normalize,
  createReply,
  formatSummaryReply,
  formatFaskesReply,
  getSuggestions,
  extractFaskesKeyword
};
