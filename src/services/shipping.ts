export interface ProvinceData {
  id: string;
  name: string;
  zone: 'jabodetabek' | 'jawa' | 'sumatera_bali' | 'kalimantan_sulawesi' | 'indonesia_timur';
  cities: string[];
}

export const PROVINCES_DATA: ProvinceData[] = [
  {
    id: 'dki_jakarta',
    name: 'DKI Jakarta',
    zone: 'jabodetabek',
    cities: [
      'Jakarta Selatan',
      'Jakarta Pusat',
      'Jakarta Barat',
      'Jakarta Timur',
      'Jakarta Utara',
      'Kepulauan Seribu'
    ]
  },
  {
    id: 'jawa_barat',
    name: 'Jawa Barat',
    zone: 'jabodetabek', // Near Jakarta (Depok, Bogor, Bekasi are jabodetabek)
    cities: [
      'Kota Bogor',
      'Kabupaten Bogor',
      'Kota Depok',
      'Kota Bekasi',
      'Kabupaten Bekasi',
      'Kota Bandung',
      'Kabupaten Bandung',
      'Kota Cimahi',
      'Kota Cirebon',
      'Kota Sukabumi',
      'Kota Tasikmalaya',
      'Kabupaten Karawang',
      'Kabupaten Garut'
    ]
  },
  {
    id: 'banten',
    name: 'Banten',
    zone: 'jabodetabek',
    cities: [
      'Kota Tangerang',
      'Kota Tangerang Selatan',
      'Kabupaten Tangerang',
      'Kota Serang',
      'Kota Cilegon',
      'Kabupaten Lebak',
      'Kabupaten Pandeglang'
    ]
  },
  {
    id: 'jawa_tengah',
    name: 'Jawa Tengah',
    zone: 'jawa',
    cities: [
      'Kota Semarang',
      'Kota Surakarta (Solo)',
      'Kota Magelang',
      'Kota Pekalongan',
      'Kota Salatiga',
      'Kota Tegal',
      'Kabupaten Banyumas (Purwokerto)',
      'Kabupaten Kudus',
      'Kabupaten Cilacap',
      'Kabupaten Klaten'
    ]
  },
  {
    id: 'di_yogyakarta',
    name: 'DI Yogyakarta',
    zone: 'jawa',
    cities: [
      'Kota Yogyakarta',
      'Kabupaten Sleman',
      'Kabupaten Bantul',
      'Kabupaten Gunungkidul',
      'Kabupaten Kulon Progo'
    ]
  },
  {
    id: 'jawa_timur',
    name: 'Jawa Timur',
    zone: 'jawa',
    cities: [
      'Kota Surabaya',
      'Kota Malang',
      'Kabupaten Sidoarjo',
      'Kabupaten Gresik',
      'Kota Kediri',
      'Kota Madiun',
      'Kota Pasuruan',
      'Kabupaten Jember',
      'Kabupaten Banyuwangi',
      'Kota Probolinggo'
    ]
  },
  {
    id: 'bali',
    name: 'Bali',
    zone: 'sumatera_bali',
    cities: [
      'Kota Denpasar',
      'Kabupaten Badung (Kuta)',
      'Kabupaten Gianyar (Ubud)',
      'Kabupaten Tabanan',
      'Kabupaten Buleleng',
      'Kabupaten Karangasem'
    ]
  },
  {
    id: 'sumatera_utara',
    name: 'Sumatera Utara',
    zone: 'sumatera_bali',
    cities: [
      'Kota Medan',
      'Kota Binjai',
      'Kota Pematangsiantar',
      'Kabupaten Deli Serdang',
      'Kabupaten Karo',
      'Kota Tebing Tinggi'
    ]
  },
  {
    id: 'sumatera_barat',
    name: 'Sumatera Barat',
    zone: 'sumatera_bali',
    cities: [
      'Kota Padang',
      'Kota Bukittinggi',
      'Kota Payakumbuh',
      'Kota Solok',
      'Kabupaten Agam'
    ]
  },
  {
    id: 'riau',
    name: 'Riau & Kep. Riau',
    zone: 'sumatera_bali',
    cities: [
      'Kota Pekanbaru',
      'Kota Batam',
      'Kota Tanjungpinang',
      'Kota Dumai',
      'Kabupaten Kampar'
    ]
  },
  {
    id: 'sumatera_selatan',
    name: 'Sumatera Selatan & Lampung',
    zone: 'sumatera_bali',
    cities: [
      'Kota Palembang',
      'Kota Bandar Lampung',
      'Kota Metro',
      'Kota Prabumulih',
      'Kabupaten Ogan Ilir'
    ]
  },
  {
    id: 'kalimantan_timur',
    name: 'Kalimantan Timur (IKN)',
    zone: 'kalimantan_sulawesi',
    cities: [
      'Kota Samarinda',
      'Kota Balikpapan',
      'Kawasan Inti IKN Nusantara',
      'Kota Bontang',
      'Kabupaten Kutai Kartanegara'
    ]
  },
  {
    id: 'sulawesi_selatan',
    name: 'Sulawesi Selatan',
    zone: 'kalimantan_sulawesi',
    cities: [
      'Kota Makassar',
      'Kota Parepare',
      'Kota Palopo',
      'Kabupaten Gowa',
      'Kabupaten Maros'
    ]
  },
  {
    id: 'indonesia_timur',
    name: 'NTT, Maluku & Papua',
    zone: 'indonesia_timur',
    cities: [
      'Kota Kupang',
      'Kota Mataram (Lombok)',
      'Kota Ambon',
      'Kota Jayapura',
      'Kota Sorong',
      'Kota Manokwari'
    ]
  }
];

export interface ShippingMethodOption {
  id: string;
  courierId: string;
  courierName: string;
  serviceName: string;
  speedCategory: 'instant' | 'sameday' | 'nextday' | 'reguler' | 'cargo';
  badge: string;
  badgeColor: string;
  etd: string;
  baseRatePerKg: number;
  totalFee: number;
  isPromoDiscounted?: boolean;
  notes?: string;
}

export function calculateShippingOptions(
  provinceId: string,
  city: string,
  totalWeightGrams: number,
  subtotal: number
): ShippingMethodOption[] {
  // Find province
  const province = PROVINCES_DATA.find((p) => p.id === provinceId) || PROVINCES_DATA[0];
  const zone = province.zone;

  // Weight in kg (round up, minimum 1 kg)
  const weightKg = Math.max(1, Math.ceil(totalWeightGrams / 1000));

  // Base rate multiplier by geographic destination zone
  let multiplier = 1.0;
  if (zone === 'jabodetabek') {
    multiplier = 1.0;
  } else if (zone === 'jawa') {
    multiplier = 1.35;
  } else if (zone === 'sumatera_bali') {
    multiplier = 1.85;
  } else if (zone === 'kalimantan_sulawesi') {
    multiplier = 2.65;
  } else {
    multiplier = 3.9;
  }

  // Free shipping subsidization: If subtotal >= 200.000, apply Rp 20.000 discount
  const freeOngkirDiscount = subtotal >= 200000 ? 20000 : subtotal >= 100000 ? 10000 : 0;

  const options: ShippingMethodOption[] = [];

  // Instant & Sameday only for Jabodetabek
  if (zone === 'jabodetabek') {
    const instantBase = 26000;
    const instantFee = Math.max(8000, instantBase - freeOngkirDiscount);
    options.push({
      id: 'gosend_instant',
      courierId: 'gosend',
      courierName: 'GoSend Instant',
      serviceName: 'Instant Delivery (1-2 Jam)',
      speedCategory: 'instant',
      badge: 'Tiba Hari Ini (Cepat)',
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      etd: '1 - 2 Jam (Driver Langsung Antar)',
      baseRatePerKg: instantBase,
      totalFee: instantFee,
      isPromoDiscounted: freeOngkirDiscount > 0,
      notes: 'Khusus pesanan area Jabodetabek. Dikirim langsung dari warehouse kami.'
    });

    const samedayBase = 18000;
    const samedayFee = Math.max(5000, samedayBase - freeOngkirDiscount);
    options.push({
      id: 'grab_sameday',
      courierId: 'grab',
      courierName: 'GrabExpress Sameday',
      serviceName: 'Sameday Delivery (6-8 Jam)',
      speedCategory: 'sameday',
      badge: 'Sameday',
      badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
      etd: '6 - 8 Jam Sampai',
      baseRatePerKg: samedayBase,
      totalFee: samedayFee,
      isPromoDiscounted: freeOngkirDiscount > 0,
      notes: 'Driver tiba sebelum jam 20:00 WIB'
    });
  }

  // SiCepat REG
  const sicepatRegBase = Math.round(11000 * multiplier);
  const sicepatRegTotal = sicepatRegBase * weightKg;
  const sicepatRegFee = Math.max(0, sicepatRegTotal - freeOngkirDiscount);
  options.push({
    id: 'sicepat_reg',
    courierId: 'sicepat',
    courierName: 'SiCepat Ekspres',
    serviceName: 'REG (Reguler)',
    speedCategory: 'reguler',
    badge: 'Paling Populer',
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    etd: zone === 'jabodetabek' ? '1-2 Hari' : zone === 'jawa' ? '2-3 Hari' : '3-5 Hari',
    baseRatePerKg: sicepatRegBase,
    totalFee: sicepatRegFee,
    isPromoDiscounted: freeOngkirDiscount > 0,
    notes: 'Pelacakan real-time akurat via SiCepat HALO'
  });

  // JNE YES (Yakin Esok Sampai)
  const jneYesBase = Math.round(22000 * multiplier);
  const jneYesTotal = jneYesBase * weightKg;
  const jneYesFee = Math.max(10000, jneYesTotal - freeOngkirDiscount);
  options.push({
    id: 'jne_yes',
    courierId: 'jne',
    courierName: 'JNE Express',
    serviceName: 'YES (Yakin Esok Sampai)',
    speedCategory: 'nextday',
    badge: 'Besok Sampai',
    badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    etd: '1 Hari (Besok Sampai Garansi)',
    baseRatePerKg: jneYesBase,
    totalFee: jneYesFee,
    isPromoDiscounted: freeOngkirDiscount > 0,
    notes: 'Jaminan uang ongkir kembali bila lewat 1 hari kerja'
  });

  // J&T Express EZ
  const jntBase = Math.round(12000 * multiplier);
  const jntTotal = jntBase * weightKg;
  const jntFee = Math.max(0, jntTotal - freeOngkirDiscount);
  options.push({
    id: 'jnt_ez',
    courierId: 'jnt',
    courierName: 'J&T Express',
    serviceName: 'EZ (Reguler Express)',
    speedCategory: 'reguler',
    badge: 'Buka Setiap Hari (365 Hari)',
    badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    etd: zone === 'jabodetabek' ? '1-2 Hari' : '2-4 Hari',
    baseRatePerKg: jntBase,
    totalFee: jntFee,
    isPromoDiscounted: freeOngkirDiscount > 0,
    notes: 'Kurir aktif kirim sabtu, minggu & hari libur'
  });

  // Anteraja Reguler
  const anterajaBase = Math.round(10500 * multiplier);
  const anterajaTotal = anterajaBase * weightKg;
  const anterajaFee = Math.max(0, anterajaTotal - freeOngkirDiscount);
  options.push({
    id: 'anteraja_reg',
    courierId: 'anteraja',
    courierName: 'Anteraja',
    serviceName: 'Reguler (Eco Delivery)',
    speedCategory: 'reguler',
    badge: 'Ekonomis',
    badgeColor: 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-300',
    etd: zone === 'jabodetabek' ? '1-3 Hari' : '3-5 Hari',
    baseRatePerKg: anterajaBase,
    totalFee: anterajaFee,
    isPromoDiscounted: freeOngkirDiscount > 0,
    notes: 'Didukung armada Satria kurir profesional'
  });

  // Kargo untuk berat >= 3kg atau pilihan hemat
  if (weightKg >= 3 || zone !== 'jabodetabek') {
    const cargoBase = Math.round(30000 * (multiplier * 0.7));
    options.push({
      id: 'jne_jtr',
      courierId: 'jne',
      courierName: 'JNE Trucking (JTR)',
      serviceName: 'Kargo Hemat (Berat > 3kg)',
      speedCategory: 'cargo',
      badge: 'Hemat Belanja Banyak',
      badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
      etd: '4 - 7 Hari',
      baseRatePerKg: Math.round(cargoBase / weightKg),
      totalFee: Math.max(15000, cargoBase - freeOngkirDiscount),
      isPromoDiscounted: freeOngkirDiscount > 0,
      notes: 'Paling hemat untuk pembelian paket novel & komik tebal'
    });
  }

  return options;
}
