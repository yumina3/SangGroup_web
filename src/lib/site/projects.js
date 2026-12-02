/**
 * Konten halaman detail proyek (/sang-dipa, /sang-wira, /sang-naya).
 *
 * Halaman memakai satu template bersama (`ProjectDetail`) agar tata letak dan
 * gaya ketiga proyek identik. Isi Sang Dipa diambil apa adanya dari
 * docs/site/sang_dipa_proyek_residensial_property_kita/code.html sehingga
 * tampilan publiknya tidak berubah; Sang Wira dan Sang Naya melengkapi dua
 * kawasan lain yang sebelumnya belum punya halaman detail.
 */

const IMG = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/** Material & konstruksi sama untuk seluruh kawasan SANG Group. */
const MATERIALS = [
  { no: "01", label: "Pondasi", value: "Tiang Pancang Mini Pile & Batu Kali" },
  { no: "02", label: "Struktur", value: "Beton Bertulang Standar SNI" },
  { no: "03", label: "Rangka Atap", value: "Baja Ringan Zincalume Anti-Karat" },
  { no: "04", label: "Penutup Atap", value: "Genteng Keramik Glazur Premium" },
  { no: "05", label: "Plafon", value: "Gypsum Board Rangka Galvanis" },
  { no: "06", label: "Dinding", value: "Bata Merah Plester Weatherbond" },
  { no: "07", label: "Lantai Utama", value: "Homogeneous Tile 80x80 Granit" },
  { no: "08", label: "Sanitair", value: "Toto Sanitary Eco-Washer Series" },
  { no: "09", label: "Kusen & Jendela", value: "Aluminium YKK Powder Coating" },
  { no: "10", label: "Daun Pintu", value: "Solid Engineered Wood Teak" },
  { no: "11", label: "Cat Exterior", value: "Jotun Jotashield Weather Extreme" },
  { no: "12", label: "Cat Interior", value: "Dulux Pentalite Smooth Silk" },
  { no: "13", label: "Daya Listrik", value: "3.500 VA / 4.400 VA Underground" },
  { no: "14", label: "Air Bersih", value: "Artesis Mandiri & Tandon 1.000L" },
];

export const PROJECT_PAGES = {
  "sang-dipa": {
    slug: "sang-dipa",
    meta: {
      title: "Sang Dipa Residence",
      description:
        "Sang Dipa Residence di perbukitan Candisari: hunian tropis kontemporer dengan legalitas SHM, taman 40%, dan clubhouse eksklusif.",
    },
    hero: {
      eyebrow: "Kawasan Residensial Eksklusif",
      title: "Selamat Datang di Sang Dipa",
      body: "Nikmati ketenangan hidup di perbukitan hijau Candisari dengan ketinggian 160 mdpl. Udara sejuk pegunungan berpadu dengan arsitektur tropis kontemporer, dirancang khusus untuk kenyamanan harmonis hunian lintas generasi Anda.",
      badges: [
        "Kawasan Candisari • Elevasi 160 MDPL • Suhu Rata-rata 24°C",
        "Sertipikat Hak Milik (SHM)",
        "Akses Tol 8 Menit",
      ],
      image: IMG("1600585154340-be6161a56a0c", 1920),
      alt: "Kawasan Sang Dipa di perbukitan Candisari",
    },
    ambience: [
      {
        id: "gerbang",
        eyebrow: "Ambience",
        title: "Gerbang Utama Eksklusif",
        body: "Kemewahan yang menyambut setiap kepulangan Anda. Dirancang dengan presisi arsitektural tropis kontemporer dan sistem pengawasan berlapis untuk ketenangan privasi keluarga Anda seutuhnya.",
        image: IMG("1600585154526-990dced4db0d", 1200),
        alt: "Gerbang utama Sang Dipa",
        features: [
          { title: "Keamanan 24 Jam", body: "Patroli berkala" },
          { title: "Sistem RFID", body: "Akses nirkontak" },
          { title: "Gerbang Otomatis", body: "Barrier cerdas" },
          { title: "CCTV Terintegrasi", body: "Pemantauan 360°" },
        ],
      },
      {
        id: "taman",
        eyebrow: "Fasilitas",
        title: "Taman Sang Dipa",
        body: "Dedikasi 40% area kawasan untuk ruang terbuka hijau lestari. Menghadirkan suaka botani alami dengan jalur refleksi, danau retensi air alami, serta taman kontur yang menjaga ekosistem tanah perbukitan tetap sejuk dan asri sepanjang tahun.",
        image: IMG("1470071459604-3b5ec3a7fe05", 1200),
        alt: "Taman berkontur Sang Dipa",
        caption: "Hillside Panoramic Park & Reflexology Path",
        note: "Elevasi tertinggi menghadap panorama Semarang Bawah",
        zone: "Zone A",
        features: [],
      },
      {
        id: "clubhouse",
        eyebrow: "Fasilitas",
        title: "Clubhouse Sang Dipa",
        body: "Pusat kebugaran dan interaksi sosial eksklusif bagi para penghuni. Dilengkapi ruang perjamuan privat, dek santai terbuka, dan teras yoga yang menghadap langsung ke panorama lembah kota Semarang.",
        image: IMG("1571896349842-33c89424de2d", 1200),
        alt: "Clubhouse Sang Dipa",
        caption: "Infinity Leisure Pool & Sky Lounge",
        note: "Kapasitas 120 tamu untuk acara privat keluarga",
        features: [
          { title: "Ruang Serbaguna", body: "" },
          { title: "Playground Anak", body: "" },
          { title: "Kolam Renang", body: "" },
        ],
      },
    ],
    specifications: {
      eyebrow: "Spesifikasi",
      titleMaterial: "Material & Konstruksi SNI",
      titleTypes: "Hunian Luas & Nyaman",
      intro:
        "Tersedia pilihan tipe hunian eksklusif yang dirancang adaptif terhadap topografi perbukitan dan sirkulasi udara alami:",
      materials: MATERIALS,
      types: [
        {
          id: "t36",
          label: "Tipe 36/72",
          name: "Kompak Tropis",
          image: IMG("1580587771525-78b9dba3b914", 900),
          alt: "Rumah tipe 36/72",
        },
        {
          id: "t45",
          label: "Tipe 45/84",
          name: "Modern Eksekutif",
          image: IMG("1568605114967-8130f3a36994", 900),
          alt: "Rumah tipe 45/84",
        },
        {
          id: "t60",
          label: "Tipe 60/96",
          name: "Villa Bertingkat",
          image: IMG("1613490493576-7fde63acd811", 900),
          alt: "Rumah tipe 60/96",
        },
      ],
      footnote: "*Harga sudah termasuk PPN 11%, BPHTB, & Balik Nama SHM",
    },
    gallery: {
      eyebrow: "Arsitektur & Tata Ruang",
      title: "Galeri Visual & Blueprint Denah Sang Dipa",
      image: IMG("1600585154340-be6161a56a0c", 800),
      items: [
        "Fasad Tropis Kontemporer Kayu & Kaca Lebar",
        "Double-Height Living Room Berlimpah Cahaya Alami",
        "Kamar Tidur Utama dengan Balkon Panorama Lembah",
        "Gerbang Batu Alam Berkanopi Tropis Modern",
        "Taman Hijau Berkontur Alami Pegunungan Candisari",
        "Marketing Gallery dan Show Unit",
      ],
      blueprint: {
        label: "SANG DIPA – TIPE 36/72",
        floors: [
          { name: "Lantai 1", level: "±0.00", detail: "Carport, R. Tamu, Taman" },
          { name: "Lantai 2", level: "+3.60", detail: "2 KT, Balkon, KM Luas" },
        ],
        scale: "Skala Presisi 1:100",
        orientation: "Orientasi: Hadap Utara/Selatan",
      },
      showUnit: {
        title: "Ingin Melihat Show Unit Sang Dipa Secara Langsung?",
        body: "Marketing Gallery dan Show Unit buka setiap hari pukul 08:30 – 18:00 WIB. Nikmati penjemputan VIP dan pendampingan konsultan arsitektur kami.",
        cta: "Jadwalkan Survey",
        tag: "Kunjungan Lokasi Langsung",
      },
    },
  },

  "sang-wira": {
    slug: "sang-wira",
    meta: {
      title: "Sang Wira Residence",
      description:
        "Sang Wira Residence di koridor Tembalang: rumah tapak dan ruko dua lantai dengan legalitas SHM, lima menit dari kampus UNDIP dan dekat akses tol.",
    },
    hero: {
      eyebrow: "Kawasan Residensial & Komersial",
      title: "Selamat Datang di Sang Wira",
      body: "Hunian dan ruko modern di koridor Tembalang yang tumbuh pesat. Berada dekat kampus UNDIP, fasilitas kesehatan, dan akses tol, Sang Wira dirancang untuk keluarga muda serta pelaku usaha yang membutuhkan mobilitas tinggi setiap hari.",
      badges: [
        "Kawasan Tembalang • 5 Menit ke UNDIP",
        "Sertipikat Hak Milik (SHM)",
        "Akses Tol 10 Menit",
      ],
      image: IMG("1580587771525-78b9dba3b914", 1920),
      alt: "Kawasan Sang Wira di koridor Tembalang",
    },
    ambience: [
      {
        id: "gerbang",
        eyebrow: "Ambience",
        title: "Gerbang Utama Sang Wira",
        body: "Pintu masuk kawasan yang memisahkan lalu lintas hunian dari koridor komersial. Sistem one-gate dengan pemindaian RFID dan pemantauan CCTV menjaga ketertiban kawasan sepanjang hari.",
        image: IMG("1600585154526-990dced4db0d", 1200),
        alt: "Gerbang utama Sang Wira",
        features: [
          { title: "Keamanan 24 Jam", body: "Patroli berkala" },
          { title: "Sistem RFID", body: "Akses nirkontak" },
          { title: "Gerbang Otomatis", body: "Barrier cerdas" },
          { title: "CCTV Terintegrasi", body: "Pemantauan 360°" },
        ],
      },
      {
        id: "taman",
        eyebrow: "Fasilitas",
        title: "Taman Lingkungan Sang Wira",
        body: "Ruang terbuka hijau di tengah kawasan hunian, dilengkapi jalur pedestrian, area bermain anak, dan taman duduk yang menjadi titik temu penghuni. Pepohonan peneduh menjaga suhu lingkungan tetap nyaman sepanjang hari.",
        image: IMG("1470071459604-3b5ec3a7fe05", 1200),
        alt: "Taman lingkungan Sang Wira",
        caption: "Community Green & Playground",
        note: "Terhubung jalur pedestrian ke area komersial",
        zone: "Zone B",
        features: [],
      },
      {
        id: "clubhouse",
        eyebrow: "Fasilitas",
        title: "Plaza & Clubhouse Sang Wira",
        body: "Plaza komunal dengan ruang serbaguna, kedai kopi, dan area kerja bersama yang mendukung gaya hidup urban. Tempat praktis untuk berdiskusi, menerima tamu, atau sekadar beristirahat di antara jam sibuk.",
        image: IMG("1497366754035-f200968a6e72", 1200),
        alt: "Plaza dan clubhouse Sang Wira",
        caption: "Community Plaza & Co-working Lounge",
        note: "Dekat dengan deretan ruko dua lantai",
        features: [
          { title: "Ruang Serbaguna", body: "" },
          { title: "Playground Anak", body: "" },
          { title: "Area Kerja Bersama", body: "" },
        ],
      },
    ],
    specifications: {
      eyebrow: "Spesifikasi",
      titleMaterial: "Material & Konstruksi SNI",
      titleTypes: "Hunian & Unit Usaha",
      intro:
        "Tersedia rumah tapak dan ruko dua lantai yang dirancang efisien untuk keluarga muda maupun pelaku usaha:",
      materials: MATERIALS,
      types: [
        {
          id: "t45",
          label: "Tipe 45/84",
          name: "Rumah Tumbuh",
          image: IMG("1568605114967-8130f3a36994", 900),
          alt: "Rumah tipe 45/84 Sang Wira",
        },
        {
          id: "t60",
          label: "Tipe 60/108",
          name: "Keluarga Modern",
          image: IMG("1600596542815-ffad4c1539a9", 900),
          alt: "Rumah tipe 60/108 Sang Wira",
        },
        {
          id: "ruko",
          label: "Ruko 2 Lantai",
          name: "Unit Usaha",
          image: IMG("1441986300917-64674bd600d8", 900),
          alt: "Ruko dua lantai Sang Wira",
        },
      ],
      footnote: "*Harga sudah termasuk PPN 11%, BPHTB, & Balik Nama SHM",
    },
    gallery: {
      eyebrow: "Arsitektur & Tata Ruang",
      title: "Galeri Visual & Blueprint Denah Sang Wira",
      image: IMG("1580587771525-78b9dba3b914", 800),
      items: [
        "Fasad Rumah Tapak Tropis Modern",
        "Ruko Dua Lantai dengan Fasad Kaca",
        "Ruang Keluarga Terbuka dengan Taman Dalam",
        "Gerbang Kawasan One-Gate RFID",
        "Jalur Pedestrian Menuju Koridor Kampus",
        "Marketing Gallery dan Show Unit Sang Wira",
      ],
      blueprint: {
        label: "SANG WIRA – TIPE 45/84",
        floors: [
          { name: "Lantai 1", level: "±0.00", detail: "Carport, R. Tamu, Dapur" },
          { name: "Lantai 2", level: "+3.40", detail: "3 KT, 2 KM, Balkon" },
        ],
        scale: "Skala Presisi 1:100",
        orientation: "Orientasi: Hadap Timur/Barat",
      },
      showUnit: {
        title: "Ingin Melihat Show Unit Sang Wira Secara Langsung?",
        body: "Marketing Gallery dan Show Unit buka setiap hari pukul 08:30 – 18:00 WIB. Tim kami siap menemani Anda meninjau rumah tapak maupun unit ruko.",
        cta: "Jadwalkan Survey",
        tag: "Kunjungan Lokasi Langsung",
      },
    },
  },

  "sang-naya": {
    slug: "sang-naya",
    meta: {
      title: "Sang Naya Residence",
      description:
        "Sang Naya Residence di Sambiroto: rumah tapak dan kavling siap bangun dengan taman lingkungan, danau retensi, legalitas SHM, dan akses tol yang praktis.",
    },
    hero: {
      eyebrow: "Kawasan Hunian Keluarga",
      title: "Selamat Datang di Sang Naya",
      body: "Hunian keluarga di Sambiroto dengan taman lingkungan yang luas dan akses tol yang praktis. Sang Naya menghadirkan rumah tapak serta kavling siap bangun bagi keluarga yang menginginkan ketenangan tanpa jauh dari pusat aktivitas kota.",
      badges: [
        "Kawasan Sambiroto • Dekat Akses Tol",
        "Sertipikat Hak Milik (SHM)",
        "Taman Lingkungan & Danau Retensi",
      ],
      image: IMG("1568605114967-8130f3a36994", 1920),
      alt: "Kawasan Sang Naya di Sambiroto",
    },
    ambience: [
      {
        id: "gerbang",
        eyebrow: "Ambience",
        title: "Gerbang Utama Sang Naya",
        body: "Akses masuk kawasan yang tenang dan terkendali. Sistem one-gate dengan RFID dan pemantauan CCTV memastikan hanya penghuni dan tamu terdaftar yang dapat melintas.",
        image: IMG("1600585154526-990dced4db0d", 1200),
        alt: "Gerbang utama Sang Naya",
        features: [
          { title: "Keamanan 24 Jam", body: "Patroli berkala" },
          { title: "Sistem RFID", body: "Akses nirkontak" },
          { title: "Gerbang Otomatis", body: "Barrier cerdas" },
          { title: "CCTV Terintegrasi", body: "Pemantauan 360°" },
        ],
      },
      {
        id: "taman",
        eyebrow: "Fasilitas",
        title: "Taman & Danau Retensi Sang Naya",
        body: "Taman lingkungan yang menjadi jantung kawasan, dilengkapi danau retensi untuk menjaga keseimbangan air hujan. Jalur refleksi dan area bermain anak membuat ruang terbuka ini hidup sepanjang hari.",
        image: IMG("1470071459604-3b5ec3a7fe05", 1200),
        alt: "Taman dan danau retensi Sang Naya",
        caption: "Neighbourhood Park & Retention Pond",
        note: "Sistem resapan mandiri untuk kawasan bebas genangan",
        zone: "Zone C",
        features: [],
      },
      {
        id: "clubhouse",
        eyebrow: "Fasilitas",
        title: "Clubhouse & Kolam Sang Naya",
        body: "Fasilitas komunitas untuk bersantai dan berolahraga bersama keluarga. Terdiri dari kolam renang, ruang serbaguna, dan dek santai yang menghadap taman lingkungan.",
        image: IMG("1571896349842-33c89424de2d", 1200),
        alt: "Clubhouse dan kolam Sang Naya",
        caption: "Family Pool & Community Lounge",
        note: "Kolam terpisah untuk dewasa dan anak",
        features: [
          { title: "Ruang Serbaguna", body: "" },
          { title: "Playground Anak", body: "" },
          { title: "Kolam Renang", body: "" },
        ],
      },
    ],
    specifications: {
      eyebrow: "Spesifikasi",
      titleMaterial: "Material & Konstruksi SNI",
      titleTypes: "Hunian & Kavling Siap Bangun",
      intro:
        "Pilihan rumah tapak dan kavling siap bangun yang dapat disesuaikan dengan kebutuhan tumbuh keluarga Anda:",
      materials: MATERIALS,
      types: [
        {
          id: "t45",
          label: "Tipe 45/84",
          name: "Modern Minimalis",
          image: IMG("1568605114967-8130f3a36994", 900),
          alt: "Rumah tipe 45/84 Sang Naya",
        },
        {
          id: "t60",
          label: "Tipe 60/96",
          name: "Keluarga Nyaman",
          image: IMG("1600596542815-ffad4c1539a9", 900),
          alt: "Rumah tipe 60/96 Sang Naya",
        },
        {
          id: "kavling",
          label: "Kavling 120 m²",
          name: "Siap Bangun",
          image: IMG("1500382017468-9049fed747ef", 900),
          alt: "Kavling siap bangun Sang Naya",
        },
      ],
      footnote: "*Harga sudah termasuk PPN 11%, BPHTB, & Balik Nama SHM",
    },
    gallery: {
      eyebrow: "Arsitektur & Tata Ruang",
      title: "Galeri Visual & Blueprint Denah Sang Naya",
      image: IMG("1568605114967-8130f3a36994", 800),
      items: [
        "Fasad Rumah Keluarga Bergaya Minimalis Tropis",
        "Ruang Keluarga dengan Bukaan Lebar ke Taman",
        "Dapur Terbuka dan Area Makan Keluarga",
        "Gerbang Kawasan dengan Sistem One-Gate",
        "Taman Lingkungan dan Danau Retensi",
        "Marketing Gallery dan Show Unit Sang Naya",
      ],
      blueprint: {
        label: "SANG NAYA – TIPE 60/96",
        floors: [
          { name: "Lantai 1", level: "±0.00", detail: "Carport, R. Tamu, Dapur, Taman" },
          { name: "Lantai 2", level: "+3.50", detail: "3 KT, 2 KM, Balkon" },
        ],
        scale: "Skala Presisi 1:100",
        orientation: "Orientasi: Hadap Utara/Selatan",
      },
      showUnit: {
        title: "Ingin Melihat Show Unit Sang Naya Secara Langsung?",
        body: "Marketing Gallery dan Show Unit buka setiap hari pukul 08:30 – 18:00 WIB. Nikmati pendampingan konsultan untuk memilih tipe rumah atau kavling yang sesuai.",
        cta: "Jadwalkan Survey",
        tag: "Kunjungan Lokasi Langsung",
      },
    },
  },
};

export function getProjectPageContent(slug) {
  return PROJECT_PAGES[slug] ?? null;
}
