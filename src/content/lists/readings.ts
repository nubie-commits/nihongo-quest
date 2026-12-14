// Study lists of fixed readings: numbers, counters and calendar words. Each entry is written in
// kanji (or kana) with its reading; readings marked `sp` change sound (いっぽん, ついたち …) and
// have to be learnt by heart. Readings were checked against JMdict and standard N5–N4 tables.
import type { Bilingual } from '../schema'

export interface Entry {
  /** The number this entry shows, when it counts something. */
  n?: number
  /** Label instead of a number (month, weekday, or the question word). */
  label?: Bilingual
  jp: string
  /** Readings in kana; the first is the most common. */
  kana: string[]
  /** Sound change or special reading to learn by heart. */
  sp?: boolean
}

export interface ReadingList {
  slug: string
  group: 'counting' | 'calendar'
  title: Bilingual
  intro: Bilingual
  entries: Entry[]
}

const ASK: Bilingual = { id: 'berapa?', en: 'how many?' }

/** One row: [number (0 = the question word), written form, readings split by '/', '!' if special]. */
type Row = [number, string, string, '!'?]
const rows = (list: Row[], ask: Bilingual = ASK): Entry[] =>
  list.map(([n, jp, kana, sp]) => ({ ...(n ? { n } : { label: ask }), jp, kana: kana.split('/'), ...(sp ? { sp: true } : {}) }))

/** Counter 1–10 plus the question word, from one row per number. */
const counter = (slug: string, title: Bilingual, intro: Bilingual, list: Row[], ask?: Bilingual): ReadingList => ({
  slug, group: 'counting', title, intro, entries: rows(list, ask),
})

export const READING_LISTS: ReadingList[] = [
  {
    slug: 'numbers',
    group: 'counting',
    title: { id: 'Angka', en: 'Numbers' },
    intro: {
      id: 'Angka dasar Jepang. 4, 7 dan 9 punya dua bacaan; よん, なな dan きゅう lebih umum. Ratusan dan ribuan tertentu berubah bunyi.',
      en: 'Basic Japanese numbers. 4, 7 and 9 have two readings; よん, なな and きゅう are more common. Some hundreds and thousands change sound.',
    },
    entries: [{ n: 0, jp: '零', kana: ['れい', 'ゼロ'] }, ...rows([
      [1, '一', 'いち'], [2, '二', 'に'], [3, '三', 'さん'], [4, '四', 'よん/し', '!'], [5, '五', 'ご'],
      [6, '六', 'ろく'], [7, '七', 'なな/しち', '!'], [8, '八', 'はち'], [9, '九', 'きゅう/く', '!'], [10, '十', 'じゅう'],
      [11, '十一', 'じゅういち'], [12, '十二', 'じゅうに'], [20, '二十', 'にじゅう'], [30, '三十', 'さんじゅう'],
      [40, '四十', 'よんじゅう'], [50, '五十', 'ごじゅう'], [60, '六十', 'ろくじゅう'], [70, '七十', 'ななじゅう'],
      [80, '八十', 'はちじゅう'], [90, '九十', 'きゅうじゅう'],
      [100, '百', 'ひゃく'], [200, '二百', 'にひゃく'], [300, '三百', 'さんびゃく', '!'], [400, '四百', 'よんひゃく'],
      [500, '五百', 'ごひゃく'], [600, '六百', 'ろっぴゃく', '!'], [700, '七百', 'ななひゃく'], [800, '八百', 'はっぴゃく', '!'],
      [900, '九百', 'きゅうひゃく'],
      [1000, '千', 'せん'], [2000, '二千', 'にせん'], [3000, '三千', 'さんぜん', '!'], [4000, '四千', 'よんせん'],
      [8000, '八千', 'はっせん', '!'], [10000, '一万', 'いちまん'], [100000, '十万', 'じゅうまん'],
      [1000000, '百万', 'ひゃくまん'], [10000000, '一千万', 'いっせんまん', '!'], [100000000, '一億', 'いちおく'],
    ])],
  },
  counter('counting', { id: 'Benda umum (～つ)', en: 'Things in general (～つ)' }, {
    id: 'Hitungan asli Jepang untuk hampir semua benda. Hanya sampai 10; setelah itu pakai angka biasa (11 = じゅういち).',
    en: 'Native Japanese counting for almost any object. It only goes up to 10; after that, use plain numbers (11 = じゅういち).',
  }, [
    [1, '一つ', 'ひとつ'], [2, '二つ', 'ふたつ'], [3, '三つ', 'みっつ'], [4, '四つ', 'よっつ'], [5, '五つ', 'いつつ'],
    [6, '六つ', 'むっつ'], [7, '七つ', 'ななつ'], [8, '八つ', 'やっつ'], [9, '九つ', 'ここのつ'], [10, '十', 'とお', '!'],
    [0, 'いくつ', 'いくつ'],
  ]),
  counter('people', { id: 'Orang (～人)', en: 'People (～人)' }, {
    id: '1 dan 2 orang memakai bacaan asli Jepang; mulai 3 memakai ～にん. 4 orang adalah よにん.',
    en: 'One and two people use native readings; from three on, use ～にん. Four people is よにん.',
  }, [
    [1, '一人', 'ひとり', '!'], [2, '二人', 'ふたり', '!'], [3, '三人', 'さんにん'], [4, '四人', 'よにん', '!'], [5, '五人', 'ごにん'],
    [6, '六人', 'ろくにん'], [7, '七人', 'ななにん/しちにん'], [8, '八人', 'はちにん'], [9, '九人', 'きゅうにん'], [10, '十人', 'じゅうにん'],
    [0, '何人', 'なんにん'],
  ]),
  counter('age', { id: 'Umur (～歳)', en: 'Age (～歳)' }, {
    id: '歳 sering ditulis 才. Umur 20 punya bacaan khusus: はたち. Bertanya dengan sopan: おいくつですか.',
    en: '歳 is often written 才. Age 20 has a special reading: はたち. To ask politely: おいくつですか.',
  }, [
    [1, '一歳', 'いっさい', '!'], [2, '二歳', 'にさい'], [3, '三歳', 'さんさい'], [4, '四歳', 'よんさい'], [5, '五歳', 'ごさい'],
    [6, '六歳', 'ろくさい'], [7, '七歳', 'ななさい'], [8, '八歳', 'はっさい', '!'], [9, '九歳', 'きゅうさい'],
    [10, '十歳', 'じゅっさい/じっさい', '!'], [20, '二十歳', 'はたち/にじゅっさい', '!'],
    [0, '何歳', 'なんさい'],
  ]),
  counter('flat', { id: 'Benda tipis datar (～枚)', en: 'Thin, flat things (～枚)' }, {
    id: 'Kertas, kaos, piring, tiket, foto, prangko. Bacaannya teratur.',
    en: 'Paper, shirts, plates, tickets, photos, stamps. The readings are regular.',
  }, [
    [1, '一枚', 'いちまい'], [2, '二枚', 'にまい'], [3, '三枚', 'さんまい'], [4, '四枚', 'よんまい'], [5, '五枚', 'ごまい'],
    [6, '六枚', 'ろくまい'], [7, '七枚', 'ななまい'], [8, '八枚', 'はちまい'], [9, '九枚', 'きゅうまい'], [10, '十枚', 'じゅうまい'],
    [0, '何枚', 'なんまい'],
  ]),
  counter('long', { id: 'Benda panjang (～本)', en: 'Long, thin things (～本)' }, {
    id: 'Pensil, botol, payung, pohon, jalan. ほん berubah jadi ぽん atau ぼん setelah beberapa angka.',
    en: 'Pencils, bottles, umbrellas, trees, roads. ほん becomes ぽん or ぼん after some numbers.',
  }, [
    [1, '一本', 'いっぽん', '!'], [2, '二本', 'にほん'], [3, '三本', 'さんぼん', '!'], [4, '四本', 'よんほん'], [5, '五本', 'ごほん'],
    [6, '六本', 'ろっぽん', '!'], [7, '七本', 'ななほん'], [8, '八本', 'はっぽん/はちほん', '!'], [9, '九本', 'きゅうほん'],
    [10, '十本', 'じゅっぽん/じっぽん', '!'], [0, '何本', 'なんぼん', '!'],
  ]),
  counter('cups', { id: 'Gelas, cangkir (～杯)', en: 'Cups and glasses (～杯)' }, {
    id: 'Minuman dalam gelas, cangkir atau mangkuk. はい berubah jadi ぱい atau ばい.',
    en: 'Drinks in glasses, cups or bowls. はい becomes ぱい or ばい.',
  }, [
    [1, '一杯', 'いっぱい', '!'], [2, '二杯', 'にはい'], [3, '三杯', 'さんばい', '!'], [4, '四杯', 'よんはい'], [5, '五杯', 'ごはい'],
    [6, '六杯', 'ろっぱい', '!'], [7, '七杯', 'ななはい'], [8, '八杯', 'はっぱい/はちはい', '!'], [9, '九杯', 'きゅうはい'],
    [10, '十杯', 'じゅっぱい/じっぱい', '!'], [0, '何杯', 'なんばい', '!'],
  ]),
  counter('machines', { id: 'Mesin, kendaraan (～台)', en: 'Machines and vehicles (～台)' }, {
    id: 'Mobil, sepeda, komputer, televisi, kulkas. Bacaannya teratur.',
    en: 'Cars, bicycles, computers, TVs, fridges. The readings are regular.',
  }, [
    [1, '一台', 'いちだい'], [2, '二台', 'にだい'], [3, '三台', 'さんだい'], [4, '四台', 'よんだい'], [5, '五台', 'ごだい'],
    [6, '六台', 'ろくだい'], [7, '七台', 'ななだい'], [8, '八台', 'はちだい'], [9, '九台', 'きゅうだい'], [10, '十台', 'じゅうだい'],
    [0, '何台', 'なんだい'],
  ]),
  counter('books', { id: 'Buku (～冊)', en: 'Books (～冊)' }, {
    id: 'Buku, buku tulis, majalah.',
    en: 'Books, notebooks, magazines.',
  }, [
    [1, '一冊', 'いっさつ', '!'], [2, '二冊', 'にさつ'], [3, '三冊', 'さんさつ'], [4, '四冊', 'よんさつ'], [5, '五冊', 'ごさつ'],
    [6, '六冊', 'ろくさつ'], [7, '七冊', 'ななさつ'], [8, '八冊', 'はっさつ', '!'], [9, '九冊', 'きゅうさつ'],
    [10, '十冊', 'じゅっさつ/じっさつ', '!'], [0, '何冊', 'なんさつ'],
  ]),
  counter('clothes', { id: 'Setelan pakaian (～着)', en: 'Clothes (～着)' }, {
    id: 'Setelan, jas, gaun, mantel. Kaos dan kemeja biasa dihitung dengan 枚.',
    en: 'Suits, jackets, dresses, coats. Shirts are usually counted with 枚.',
  }, [
    [1, '一着', 'いっちゃく', '!'], [2, '二着', 'にちゃく'], [3, '三着', 'さんちゃく'], [4, '四着', 'よんちゃく'], [5, '五着', 'ごちゃく'],
    [6, '六着', 'ろくちゃく'], [7, '七着', 'ななちゃく'], [8, '八着', 'はっちゃく', '!'], [9, '九着', 'きゅうちゃく'],
    [10, '十着', 'じゅっちゃく/じっちゃく', '!'], [0, '何着', 'なんちゃく'],
  ]),
  counter('small', { id: 'Benda kecil (～個)', en: 'Small things (～個)' }, {
    id: 'Apel, telur, kue, batu kecil: benda kecil yang bulat atau padat.',
    en: 'Apples, eggs, cakes, small stones: small round or solid things.',
  }, [
    [1, '一個', 'いっこ', '!'], [2, '二個', 'にこ'], [3, '三個', 'さんこ'], [4, '四個', 'よんこ'], [5, '五個', 'ごこ'],
    [6, '六個', 'ろっこ', '!'], [7, '七個', 'ななこ'], [8, '八個', 'はっこ', '!'], [9, '九個', 'きゅうこ'],
    [10, '十個', 'じゅっこ/じっこ', '!'], [0, '何個', 'なんこ'],
  ]),
  counter('shoes', { id: 'Pasang sepatu, kaus kaki (～足)', en: 'Pairs of shoes and socks (～足)' }, {
    id: 'Satu 足 adalah sepasang. そく berubah jadi ぞく setelah 3 dan 何.',
    en: 'One 足 is one pair. そく becomes ぞく after 3 and 何.',
  }, [
    [1, '一足', 'いっそく', '!'], [2, '二足', 'にそく'], [3, '三足', 'さんぞく', '!'], [4, '四足', 'よんそく'], [5, '五足', 'ごそく'],
    [6, '六足', 'ろくそく'], [7, '七足', 'ななそく'], [8, '八足', 'はっそく', '!'], [9, '九足', 'きゅうそく'],
    [10, '十足', 'じゅっそく/じっそく', '!'], [0, '何足', 'なんぞく', '!'],
  ]),
  counter('houses', { id: 'Rumah, toko (～軒)', en: 'Houses and shops (～軒)' }, {
    id: 'Rumah, toko, gedung kecil. けん berubah jadi げん setelah 3 dan 何.',
    en: 'Houses, shops, small buildings. けん becomes げん after 3 and 何.',
  }, [
    [1, '一軒', 'いっけん', '!'], [2, '二軒', 'にけん'], [3, '三軒', 'さんげん', '!'], [4, '四軒', 'よんけん'], [5, '五軒', 'ごけん'],
    [6, '六軒', 'ろっけん', '!'], [7, '七軒', 'ななけん'], [8, '八軒', 'はっけん/はちけん', '!'], [9, '九軒', 'きゅうけん'],
    [10, '十軒', 'じゅっけん/じっけん', '!'], [0, '何軒', 'なんげん', '!'],
  ]),
  counter('floors', { id: 'Lantai (～階)', en: 'Floors (～階)' }, {
    id: 'Lantai gedung. Lantai 1 adalah lantai dasar. Lantai bawah tanah: 地下一階 (ちかいっかい).',
    en: 'Floors of a building. The 1st floor is the ground floor. Basement: 地下一階 (ちかいっかい).',
  }, [
    [1, '一階', 'いっかい', '!'], [2, '二階', 'にかい'], [3, '三階', 'さんがい/さんかい', '!'], [4, '四階', 'よんかい'], [5, '五階', 'ごかい'],
    [6, '六階', 'ろっかい', '!'], [7, '七階', 'ななかい'], [8, '八階', 'はっかい/はちかい', '!'], [9, '九階', 'きゅうかい'],
    [10, '十階', 'じゅっかい/じっかい', '!'], [0, '何階', 'なんがい/なんかい', '!'],
  ]),
  counter('small-animals', { id: 'Hewan kecil (～匹)', en: 'Small animals (～匹)' }, {
    id: 'Kucing, anjing, ikan, serangga. ひき berubah jadi ぴき atau びき.',
    en: 'Cats, dogs, fish, insects. ひき becomes ぴき or びき.',
  }, [
    [1, '一匹', 'いっぴき', '!'], [2, '二匹', 'にひき'], [3, '三匹', 'さんびき', '!'], [4, '四匹', 'よんひき'], [5, '五匹', 'ごひき'],
    [6, '六匹', 'ろっぴき', '!'], [7, '七匹', 'ななひき'], [8, '八匹', 'はっぴき/はちひき', '!'], [9, '九匹', 'きゅうひき'],
    [10, '十匹', 'じゅっぴき/じっぴき', '!'], [0, '何匹', 'なんびき', '!'],
  ]),
  counter('big-animals', { id: 'Hewan besar (～頭)', en: 'Large animals (～頭)' }, {
    id: 'Sapi, kuda, gajah, paus.',
    en: 'Cows, horses, elephants, whales.',
  }, [
    [1, '一頭', 'いっとう', '!'], [2, '二頭', 'にとう'], [3, '三頭', 'さんとう'], [4, '四頭', 'よんとう'], [5, '五頭', 'ごとう'],
    [6, '六頭', 'ろくとう'], [7, '七頭', 'ななとう'], [8, '八頭', 'はっとう', '!'], [9, '九頭', 'きゅうとう'],
    [10, '十頭', 'じゅっとう/じっとう', '!'], [0, '何頭', 'なんとう'],
  ]),
  counter('hours', { id: 'Jam (～時)', en: 'Hours (～時)' }, {
    id: 'Pukul berapa. Perhatikan よじ, しちじ dan くじ. Untuk lamanya waktu tambahkan 間: 一時間 (いちじかん) = satu jam.',
    en: 'What time it is. Note よじ, しちじ and くじ. For a length of time add 間: 一時間 (いちじかん) = one hour.',
  }, [
    [1, '一時', 'いちじ'], [2, '二時', 'にじ'], [3, '三時', 'さんじ'], [4, '四時', 'よじ', '!'], [5, '五時', 'ごじ'],
    [6, '六時', 'ろくじ'], [7, '七時', 'しちじ', '!'], [8, '八時', 'はちじ'], [9, '九時', 'くじ', '!'], [10, '十時', 'じゅうじ'],
    [11, '十一時', 'じゅういちじ'], [12, '十二時', 'じゅうにじ'], [0, '何時', 'なんじ'],
  ], { id: 'jam berapa?', en: 'what time?' }),
  counter('minutes', { id: 'Menit (～分)', en: 'Minutes (～分)' }, {
    id: 'ふん berubah jadi ぷん setelah 1, 3, 4, 6, 8, 10 dan 何. Setengah jam: 半 (はん).',
    en: 'ふん becomes ぷん after 1, 3, 4, 6, 8, 10 and 何. Half past: 半 (はん).',
  }, [
    [1, '一分', 'いっぷん', '!'], [2, '二分', 'にふん'], [3, '三分', 'さんぷん', '!'], [4, '四分', 'よんぷん', '!'], [5, '五分', 'ごふん'],
    [6, '六分', 'ろっぷん', '!'], [7, '七分', 'ななふん'], [8, '八分', 'はっぷん/はちふん', '!'], [9, '九分', 'きゅうふん'],
    [10, '十分', 'じゅっぷん/じっぷん', '!'], [30, '三十分', 'さんじゅっぷん/さんじっぷん', '!'], [0, '何分', 'なんぷん', '!'],
  ]),
  counter('positions', { id: 'Urutan, nomor (～番)', en: 'Order and numbers (～番)' }, {
    id: 'Nomor urut: ke-1, ke-2 … 一番 juga berarti "paling": 一番好き = paling suka.',
    en: 'Position in order: No. 1, No. 2 … 一番 also means "most": 一番好き = like best.',
  }, [
    [1, '一番', 'いちばん'], [2, '二番', 'にばん'], [3, '三番', 'さんばん'], [4, '四番', 'よんばん'], [5, '五番', 'ごばん'],
    [6, '六番', 'ろくばん'], [7, '七番', 'ななばん'], [8, '八番', 'はちばん'], [9, '九番', 'きゅうばん'], [10, '十番', 'じゅうばん'],
    [0, '何番', 'なんばん'],
  ], { id: 'nomor berapa?', en: 'which number?' }),
  counter('times', { id: 'Kali (～回)', en: 'Times (～回)' }, {
    id: 'Berapa kali sesuatu terjadi. 度 (ど) juga dipakai: 一度 (いちど) = sekali.',
    en: 'How many times something happens. 度 (ど) is also used: 一度 (いちど) = once.',
  }, [
    [1, '一回', 'いっかい', '!'], [2, '二回', 'にかい'], [3, '三回', 'さんかい'], [4, '四回', 'よんかい'], [5, '五回', 'ごかい'],
    [6, '六回', 'ろっかい', '!'], [7, '七回', 'ななかい'], [8, '八回', 'はっかい/はちかい', '!'], [9, '九回', 'きゅうかい'],
    [10, '十回', 'じゅっかい/じっかい', '!'], [0, '何回', 'なんかい'],
  ]),
  {
    slug: 'months',
    group: 'calendar',
    title: { id: 'Bulan', en: 'Months' },
    intro: {
      id: 'Nama bulan = angka + 月 (がつ). Perhatikan しがつ, しちがつ dan くがつ.',
      en: 'Month names are number + 月 (がつ). Note しがつ, しちがつ and くがつ.',
    },
    entries: (
      [
        ['一月', 'いちがつ', 'Januari', 'January'], ['二月', 'にがつ', 'Februari', 'February'], ['三月', 'さんがつ', 'Maret', 'March'],
        ['四月', 'しがつ', 'April', 'April', '!'], ['五月', 'ごがつ', 'Mei', 'May'], ['六月', 'ろくがつ', 'Juni', 'June'],
        ['七月', 'しちがつ', 'Juli', 'July', '!'], ['八月', 'はちがつ', 'Agustus', 'August'], ['九月', 'くがつ', 'September', 'September', '!'],
        ['十月', 'じゅうがつ', 'Oktober', 'October'], ['十一月', 'じゅういちがつ', 'November', 'November'],
        ['十二月', 'じゅうにがつ', 'Desember', 'December'], ['何月', 'なんがつ', 'bulan apa?', 'which month?'],
      ] as [string, string, string, string, '!'?][]
    ).map(([jp, kana, id, en, sp]) => ({ label: { id, en }, jp, kana: [kana], ...(sp ? { sp: true } : {}) })),
  },
  {
    slug: 'days-of-month',
    group: 'calendar',
    title: { id: 'Tanggal', en: 'Days of the month' },
    intro: {
      id: 'Tanggal 1–10, 14, 20 dan 24 memakai bacaan khusus. Tanggal lain = angka + 日 (にち). 一日 juga bisa berarti "satu hari" (いちにち).',
      en: 'Days 1–10, 14, 20 and 24 have special readings. Other days are number + 日 (にち). 一日 can also mean "one day" (いちにち).',
    },
    entries: rows([
      [1, '一日', 'ついたち', '!'], [2, '二日', 'ふつか', '!'], [3, '三日', 'みっか', '!'], [4, '四日', 'よっか', '!'], [5, '五日', 'いつか', '!'],
      [6, '六日', 'むいか', '!'], [7, '七日', 'なのか', '!'], [8, '八日', 'ようか', '!'], [9, '九日', 'ここのか', '!'], [10, '十日', 'とおか', '!'],
      [11, '十一日', 'じゅういちにち'], [12, '十二日', 'じゅうににち'], [13, '十三日', 'じゅうさんにち'], [14, '十四日', 'じゅうよっか', '!'],
      [15, '十五日', 'じゅうごにち'], [16, '十六日', 'じゅうろくにち'], [17, '十七日', 'じゅうしちにち', '!'], [18, '十八日', 'じゅうはちにち'],
      [19, '十九日', 'じゅうくにち', '!'], [20, '二十日', 'はつか', '!'], [21, '二十一日', 'にじゅういちにち'], [22, '二十二日', 'にじゅうににち'],
      [23, '二十三日', 'にじゅうさんにち'], [24, '二十四日', 'にじゅうよっか', '!'], [25, '二十五日', 'にじゅうごにち'],
      [26, '二十六日', 'にじゅうろくにち'], [27, '二十七日', 'にじゅうしちにち', '!'], [28, '二十八日', 'にじゅうはちにち'],
      [29, '二十九日', 'にじゅうくにち', '!'], [30, '三十日', 'さんじゅうにち'], [31, '三十一日', 'さんじゅういちにち'],
      [0, '何日', 'なんにち'],
    ], { id: 'tanggal berapa?', en: 'what day?' }),
  },
  {
    slug: 'days-of-week',
    group: 'calendar',
    title: { id: 'Hari', en: 'Days of the week' },
    intro: {
      id: 'Setiap hari = unsur alam + 曜日 (ようび): matahari, bulan, api, air, kayu, logam, tanah.',
      en: 'Each day is an element + 曜日 (ようび): sun, moon, fire, water, wood, metal, earth.',
    },
    entries: (
      [
        ['月曜日', 'げつようび', 'Senin', 'Monday'], ['火曜日', 'かようび', 'Selasa', 'Tuesday'], ['水曜日', 'すいようび', 'Rabu', 'Wednesday'],
        ['木曜日', 'もくようび', 'Kamis', 'Thursday'], ['金曜日', 'きんようび', 'Jumat', 'Friday'], ['土曜日', 'どようび', 'Sabtu', 'Saturday'],
        ['日曜日', 'にちようび', 'Minggu', 'Sunday'], ['何曜日', 'なんようび', 'hari apa?', 'which day?'],
      ] as [string, string, string, string][]
    ).map(([jp, kana, id, en]) => ({ label: { id, en }, jp, kana: [kana] })),
  },
]
