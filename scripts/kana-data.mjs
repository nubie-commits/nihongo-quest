// Source tables for the Kana level. `npm run gen:kana` turns these into src/content/kana/*.json.
// Hiragana is the master table; katakana is derived by code-point shift (+0x60).
//
// Each kana: [kana, primaryRomaji, ...alternativeSpellingsAcceptedWhenTyping]

export const ROWS = {
  a: [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
  k: [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
  s: [['さ', 'sa'], ['し', 'shi', 'si'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
  t: [['た', 'ta'], ['ち', 'chi', 'ti'], ['つ', 'tsu', 'tu'], ['て', 'te'], ['と', 'to']],
  n: [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
  h: [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu', 'hu'], ['へ', 'he'], ['ほ', 'ho']],
  m: [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
  y: [['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo']],
  r: [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
  w: [['わ', 'wa'], ['を', 'wo', 'o'], ['ん', 'n', 'nn']],
  g: [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
  z: [['ざ', 'za'], ['じ', 'ji', 'zi'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
  d: [['だ', 'da'], ['ぢ', 'ji', 'di'], ['づ', 'zu', 'du'], ['で', 'de'], ['ど', 'do']],
  b: [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
  p: [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']],
  yoon: [
    ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'],
    ['しゃ', 'sha', 'sya'], ['しゅ', 'shu', 'syu'], ['しょ', 'sho', 'syo'],
    ['ちゃ', 'cha', 'tya', 'cya'], ['ちゅ', 'chu', 'tyu', 'cyu'], ['ちょ', 'cho', 'tyo', 'cyo'],
    ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'],
    ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'],
    ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'],
    ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'],
  ],
  yoonVoiced: [
    ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'],
    ['じゃ', 'ja', 'zya', 'jya'], ['じゅ', 'ju', 'zyu', 'jyu'], ['じょ', 'jo', 'zyo', 'jyo'],
    ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
    ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo'],
  ],
}

// Katakana-only combinations for loanwords (written directly in katakana).
export const EXTENDED = [
  ['ティ', 'ti'], ['ディ', 'di'], ['ファ', 'fa'], ['フィ', 'fi'], ['フェ', 'fe'], ['フォ', 'fo'],
  ['ウィ', 'wi'], ['ウェ', 'we'], ['ウォ', 'wo'], ['シェ', 'she', 'sye'], ['ジェ', 'je', 'zye', 'jye'], ['チェ', 'che', 'tye', 'cye'],
]

/** Kana never used as a wrong option: they sound identical to another kana (ぢ=じ, づ=ず, を=お). */
export const NEVER_DISTRACTOR = ['を', 'ぢ', 'づ', 'ヲ', 'ヂ', 'ヅ', 'ウォ']
/** Kana with no romaji→kana / listening question (the sound alone cannot tell them apart). */
export const NO_REVERSE = ['ぢ', 'づ', 'ヂ', 'ヅ', 'を', 'ヲ']

// Look-alike groups with a note explaining the difference.
export const LOOKALIKES = [
  { set: ['あ', 'お'], id: 'あ (a) punya garis tegak melengkung yang menembus garis mendatar; お (o) punya coretan kecil di kanan atas.', en: 'あ (a) has a curved vertical stroke crossing the horizontal one; お (o) has a small extra dash at the top right.' },
  { set: ['ぬ', 'め'], id: 'ぬ (nu) diakhiri lingkaran kecil; め (me) tidak.', en: 'ぬ (nu) ends with a small loop; め (me) does not.' },
  { set: ['ね', 'れ', 'わ'], id: 'Ujungnya berbeda: ね (ne) diakhiri lingkaran, れ (re) diakhiri tendangan ke kanan, わ (wa) diakhiri lengkung membulat.', en: 'Look at the ending: ね (ne) ends in a loop, れ (re) kicks out to the right, わ (wa) ends in a rounded curve.' },
  { set: ['る', 'ろ'], id: 'る (ru) punya lingkaran di bawah; ろ (ro) tidak.', en: 'る (ru) has a loop at the bottom; ろ (ro) does not.' },
  { set: ['は', 'ほ'], id: 'ほ (ho) punya dua garis mendatar di kanan; は (ha) hanya satu.', en: 'ほ (ho) has two horizontal lines on the right; は (ha) has one.' },
  { set: ['け', 'は'], id: 'は (ha) diakhiri lingkaran di bawah; け (ke) tidak.', en: 'は (ha) ends with a loop at the bottom; け (ke) does not.' },
  { set: ['ま', 'も'], id: 'Garis tegak ま (ma) menembus ke atas dan diakhiri lingkaran; garis tegak も (mo) tidak menembus ke atas dan diakhiri lengkung terbuka.', en: 'The vertical line of ま (ma) sticks out at the top and ends in a loop; in も (mo) it does not stick out and ends in an open hook.' },
  { set: ['き', 'さ'], id: 'き (ki) punya dua garis mendatar; さ (sa) hanya satu.', en: 'き (ki) has two horizontal lines; さ (sa) has one.' },
  { set: ['さ', 'ち'], id: 'さ (sa) dan ち (chi) seperti bayangan cermin: perhatikan arah lengkung bawahnya.', en: 'さ (sa) and ち (chi) are near mirror images: check which way the lower curve faces.' },
  { set: ['い', 'り'], id: 'Pada り (ri) garis kanan jauh lebih panjang; pada い (i) kedua garis hampir sama pendek.', en: 'In り (ri) the right stroke is much longer; in い (i) both strokes are short.' },
  { set: ['こ', 'い'], id: 'こ (ko) terdiri dari dua garis mendatar; い (i) dua garis tegak.', en: 'こ (ko) is two horizontal strokes; い (i) is two vertical strokes.' },
  { set: ['し', 'つ'], id: 'し (shi) turun ke bawah seperti huruf J; つ (tsu) melengkung mendatar.', en: 'し (shi) goes down like a J; つ (tsu) curves horizontally.' },
  { set: ['く', 'へ'], id: 'く (ku) terbuka ke kanan seperti tanda <; へ (he) seperti puncak gunung.', en: 'く (ku) opens to the right like <; へ (he) looks like a mountain top.' },
  { set: ['た', 'な'], id: 'た (ta) diakhiri bentuk こ; な (na) diakhiri lingkaran.', en: 'た (ta) ends with a こ shape; な (na) ends with a loop.' },
  { set: ['シ', 'ツ'], id: 'シ (shi): dua titik berjajar di kiri dan garis panjang ditarik dari bawah ke atas. ツ (tsu): dua titik di atas dan garis panjang ditarik dari atas ke bawah.', en: 'シ (shi): two dots on the left, long stroke drawn upward. ツ (tsu): two dots on top, long stroke drawn downward.' },
  { set: ['ソ', 'ン'], id: 'ソ (so): coretan pendek di atas, garis panjang dari atas ke bawah. ン (n): titik di kiri, garis panjang dari bawah ke atas.', en: 'ソ (so): short stroke on top, long stroke drawn downward. ン (n): dot on the left, long stroke drawn upward.' },
  { set: ['ク', 'ケ', 'タ'], id: 'タ (ta) = ク (ku) + coretan kecil di dalam. ケ (ke) punya garis mendatar yang menjulur ke kanan.', en: 'タ (ta) = ク (ku) + a small stroke inside. ケ (ke) has a horizontal line sticking out to the right.' },
  { set: ['ウ', 'ワ', 'フ'], id: 'ウ (u) punya coretan kecil di atas; ワ (wa) seperti ウ tanpa coretan itu; フ (fu) hanya satu garis melengkung tanpa sisi kiri.', en: 'ウ (u) has a small stroke on top; ワ (wa) is ウ without it; フ (fu) is a single curved stroke with no left side.' },
  { set: ['ヌ', 'ス'], id: 'ヌ (nu) punya coretan miring tambahan yang menyilang; ス (su) tidak.', en: 'ヌ (nu) has an extra diagonal stroke crossing it; ス (su) does not.' },
  { set: ['コ', 'ユ'], id: 'コ (ko) seperti kotak terbuka di kiri; garis bawah ユ (yu) memanjang melewati sisi tegaknya.', en: 'コ (ko) is a box open on the left; the bottom line of ユ (yu) extends past its vertical side.' },
  { set: ['コ', 'ロ'], id: 'ロ (ro) adalah kotak tertutup; コ (ko) terbuka di kiri.', en: 'ロ (ro) is a closed box; コ (ko) is open on the left.' },
  { set: ['チ', 'テ'], id: 'チ (chi): garis tegak menembus garis mendatar. テ (te): dua garis mendatar sejajar, garis bawahnya tidak tertembus.', en: 'チ (chi): the vertical stroke crosses the horizontal one. テ (te): two parallel horizontal lines, nothing crosses them.' },
  { set: ['マ', 'ア'], id: 'マ (ma) diakhiri coretan kecil ke kanan bawah; ア (a) punya garis panjang melengkung ke kiri bawah.', en: 'マ (ma) ends with a small stroke to the lower right; ア (a) has a long stroke curving down to the left.' },
  { set: ['ノ', 'メ'], id: 'メ (me) = ノ (no) + coretan yang menyilang.', en: 'メ (me) = ノ (no) + a crossing stroke.' },
]

// Short tips shown with a kana's explanation. Keyed by hiragana; katakana reuse them.
export const TIPS = {
  し: { id: 'Dalam romaji Hepburn ditulis "shi", bunyinya mirip "syi". Sistem lain menulis "si".', en: 'Hepburn romaji writes "shi" (some systems write "si").' },
  ち: { id: 'Ditulis "chi", bunyinya seperti "ci" dalam bahasa Indonesia.', en: 'Written "chi", pronounced like "chee".' },
  つ: { id: 'Ditulis "tsu": bunyi "ts" seperti di akhir kata bahasa Inggris "cats".', en: 'Written "tsu": the "ts" sound at the end of "cats".' },
  ふ: { id: 'Ditulis "fu": bibir tidak bersentuhan, bunyinya di antara "f" dan "h".', en: 'Written "fu": the lips do not touch, a sound between "f" and "h".' },
  を: { id: 'Ditulis "wo" di tabel kana, tetapi diucapkan "o". Hanya dipakai sebagai partikel objek.', en: 'Written "wo" in kana charts but pronounced "o". Used only as the object particle.' },
  ん: { id: 'Satu-satunya huruf tanpa vokal. Muncul di akhir suku kata, seperti di ほん (hon, buku).', en: 'The only kana without a vowel. It closes a syllable, as in ほん (hon, book).' },
  は: { id: 'Biasanya dibaca "ha", tetapi sebagai partikel topik dibaca "wa".', en: 'Normally "ha", but read "wa" when used as the topic particle.' },
  へ: { id: 'Biasanya dibaca "he", tetapi sebagai partikel arah dibaca "e".', en: 'Normally "he", but read "e" when used as the direction particle.' },
  ら: { id: 'Bunyi "r" Jepang lembut, di antara "r" dan "l": lidah hanya menyentuh langit-langit sekali.', en: 'The Japanese "r" is a light tap between "r" and "l".' },
  じ: { id: 'Dibaca "ji" seperti dalam kata "jika".', en: 'Read "ji" as in "jeep".' },
  ぢ: { id: 'Dibaca "ji", sama seperti じ. Jarang dipakai; contohnya はなぢ (mimisan).', en: 'Read "ji", same as じ. Rare; e.g. はなぢ (nosebleed).' },
  づ: { id: 'Dibaca "zu", sama seperti ず. Jarang dipakai; contohnya つづく (berlanjut).', en: 'Read "zu", same as ず. Rare; e.g. つづく (to continue).' },
}
for (const k of ['り', 'る', 'れ', 'ろ']) TIPS[k] = TIPS['ら']

// Example word for each kana: [word, romaji, Indonesian, English]. Optional for rare kana.
export const HIRA_EXAMPLES = {
  あ: ['あさ', 'asa', 'pagi', 'morning'], い: ['いぬ', 'inu', 'anjing', 'dog'], う: ['うみ', 'umi', 'laut', 'sea'], え: ['えき', 'eki', 'stasiun', 'station'], お: ['おかね', 'okane', 'uang', 'money'],
  か: ['かさ', 'kasa', 'payung', 'umbrella'], き: ['きた', 'kita', 'utara', 'north'], く: ['くるま', 'kuruma', 'mobil', 'car'], け: ['けさ', 'kesa', 'tadi pagi', 'this morning'], こ: ['こども', 'kodomo', 'anak', 'child'],
  さ: ['さかな', 'sakana', 'ikan', 'fish'], し: ['しお', 'shio', 'garam', 'salt'], す: ['すし', 'sushi', 'sushi', 'sushi'], せ: ['せかい', 'sekai', 'dunia', 'world'], そ: ['そら', 'sora', 'langit', 'sky'],
  た: ['たまご', 'tamago', 'telur', 'egg'], ち: ['ちず', 'chizu', 'peta', 'map'], つ: ['つくえ', 'tsukue', 'meja', 'desk'], て: ['て', 'te', 'tangan', 'hand'], と: ['とり', 'tori', 'burung', 'bird'],
  な: ['なつ', 'natsu', 'musim panas', 'summer'], に: ['にく', 'niku', 'daging', 'meat'], ぬ: ['いぬ', 'inu', 'anjing', 'dog'], ね: ['ねこ', 'neko', 'kucing', 'cat'], の: ['のみもの', 'nomimono', 'minuman', 'drink'],
  は: ['はな', 'hana', 'bunga', 'flower'], ひ: ['ひと', 'hito', 'orang', 'person'], ふ: ['ふね', 'fune', 'kapal', 'ship'], へ: ['へや', 'heya', 'kamar', 'room'], ほ: ['ほし', 'hoshi', 'bintang', 'star'],
  ま: ['まど', 'mado', 'jendela', 'window'], み: ['みみ', 'mimi', 'telinga', 'ear'], む: ['むし', 'mushi', 'serangga', 'insect'], め: ['め', 'me', 'mata', 'eye'], も: ['もり', 'mori', 'hutan', 'forest'],
  や: ['やま', 'yama', 'gunung', 'mountain'], ゆ: ['ゆき', 'yuki', 'salju', 'snow'], よ: ['よる', 'yoru', 'malam', 'night'],
  ら: ['らいねん', 'rainen', 'tahun depan', 'next year'], り: ['りんご', 'ringo', 'apel', 'apple'], る: ['はる', 'haru', 'musim semi', 'spring'], れ: ['れきし', 'rekishi', 'sejarah', 'history'], ろ: ['いろ', 'iro', 'warna', 'colour'],
  わ: ['わたし', 'watashi', 'saya', 'I'], を: ['ほんをよむ', 'hon o yomu', 'membaca buku', 'to read a book'], ん: ['ほん', 'hon', 'buku', 'book'],
  が: ['がっこう', 'gakkou', 'sekolah', 'school'], ぎ: ['ぎんこう', 'ginkou', 'bank', 'bank'], ぐ: ['かぐ', 'kagu', 'perabot', 'furniture'], げ: ['げんき', 'genki', 'sehat, bersemangat', 'well, energetic'], ご: ['ごはん', 'gohan', 'nasi, makanan', 'rice, meal'],
  ざ: ['ざっし', 'zasshi', 'majalah', 'magazine'], じ: ['じかん', 'jikan', 'waktu', 'time'], ず: ['みず', 'mizu', 'air', 'water'], ぜ: ['かぜ', 'kaze', 'angin', 'wind'], ぞ: ['かぞく', 'kazoku', 'keluarga', 'family'],
  だ: ['だれ', 'dare', 'siapa', 'who'], ぢ: ['はなぢ', 'hanaji', 'mimisan', 'nosebleed'], づ: ['つづく', 'tsuzuku', 'berlanjut', 'to continue'], で: ['でんわ', 'denwa', 'telepon', 'telephone'], ど: ['どこ', 'doko', 'di mana', 'where'],
  ば: ['ばんごはん', 'bangohan', 'makan malam', 'dinner'], び: ['くび', 'kubi', 'leher', 'neck'], ぶ: ['ぶた', 'buta', 'babi', 'pig'], べ: ['たべもの', 'tabemono', 'makanan', 'food'], ぼ: ['ぼうし', 'boushi', 'topi', 'hat'],
  ぱ: ['かんぱい', 'kanpai', 'bersulang', 'cheers'], ぴ: ['えんぴつ', 'enpitsu', 'pensil', 'pencil'], ぷ: ['てんぷら', 'tenpura', 'tempura', 'tempura'], ぺ: ['ぺらぺら', 'perapera', 'lancar (berbahasa)', 'fluent'], ぽ: ['さんぽ', 'sanpo', 'jalan-jalan', 'a walk'],
  きゃ: ['きゃく', 'kyaku', 'tamu', 'guest'], きゅ: ['きゅう', 'kyuu', 'sembilan', 'nine'], きょ: ['きょう', 'kyou', 'hari ini', 'today'],
  しゃ: ['しゃしん', 'shashin', 'foto', 'photo'], しゅ: ['しゅくだい', 'shukudai', 'PR (pekerjaan rumah)', 'homework'], しょ: ['しょくどう', 'shokudou', 'kantin', 'cafeteria'],
  ちゃ: ['おちゃ', 'ocha', 'teh', 'tea'], ちゅ: ['ちゅうい', 'chuui', 'perhatian, hati-hati', 'caution'], ちょ: ['ちょっと', 'chotto', 'sebentar, sedikit', 'a little'],
  にゃ: ['こんにゃく', 'konnyaku', 'konyaku (makanan dari umbi)', 'konnyaku (yam jelly)'], にゅ: ['ぎゅうにゅう', 'gyuunyuu', 'susu', 'milk'], にょ: ['にょろにょろ', 'nyoronyoro', 'meliuk-liuk (seperti ular)', 'slithering'],
  ひゃ: ['ひゃく', 'hyaku', 'seratus', 'one hundred'], ひょ: ['だいひょう', 'daihyou', 'perwakilan', 'representative'],
  みゃ: ['みゃく', 'myaku', 'denyut nadi', 'pulse'], みょ: ['みょうじ', 'myouji', 'nama keluarga', 'surname'],
  りゃ: ['りゃくご', 'ryakugo', 'singkatan', 'abbreviation'], りゅ: ['りゅうがくせい', 'ryuugakusei', 'pelajar asing', 'international student'], りょ: ['りょこう', 'ryokou', 'perjalanan wisata', 'trip'],
  ぎゃ: ['ぎゃく', 'gyaku', 'kebalikan', 'opposite'], ぎゅ: ['ぎゅうにゅう', 'gyuunyuu', 'susu', 'milk'], ぎょ: ['きんぎょ', 'kingyo', 'ikan mas koki', 'goldfish'],
  じゃ: ['じゃあね', 'jaa ne', 'dah, sampai jumpa', 'bye, see you'], じゅ: ['じゅぎょう', 'jugyou', 'pelajaran di kelas', 'class, lesson'], じょ: ['じょうず', 'jouzu', 'pandai', 'skilful'],
  びゃ: ['さんびゃく', 'sanbyaku', 'tiga ratus', 'three hundred'], びょ: ['びょういん', 'byouin', 'rumah sakit', 'hospital'],
  ぴゃ: ['はっぴゃく', 'happyaku', 'delapan ratus', 'eight hundred'], ぴょ: ['ぴょんぴょん', 'pyonpyon', 'melompat-lompat', 'hopping'],
}

export const KATA_EXAMPLES = {
  ア: ['アイス', 'aisu', 'es krim', 'ice cream'], イ: ['イギリス', 'igirisu', 'Inggris', 'the UK'], ウ: ['ウイルス', 'uirusu', 'virus', 'virus'], エ: ['エアコン', 'eakon', 'AC (pendingin ruangan)', 'air conditioner'], オ: ['オレンジ', 'orenji', 'jeruk, oranye', 'orange'],
  カ: ['カメラ', 'kamera', 'kamera', 'camera'], キ: ['キロ', 'kiro', 'kilo', 'kilo'], ク: ['クラス', 'kurasu', 'kelas', 'class'], ケ: ['ケーキ', 'keeki', 'kue', 'cake'], コ: ['コーヒー', 'koohii', 'kopi', 'coffee'],
  サ: ['サラダ', 'sarada', 'salad', 'salad'], シ: ['システム', 'shisutemu', 'sistem', 'system'], ス: ['スポーツ', 'supootsu', 'olahraga', 'sports'], セ: ['セーター', 'seetaa', 'sweter', 'sweater'], ソ: ['ソファ', 'sofa', 'sofa', 'sofa'],
  タ: ['タクシー', 'takushii', 'taksi', 'taxi'], チ: ['チーズ', 'chiizu', 'keju', 'cheese'], ツ: ['ツアー', 'tsuaa', 'tur', 'tour'], テ: ['テレビ', 'terebi', 'televisi', 'TV'], ト: ['トイレ', 'toire', 'toilet', 'toilet'],
  ナ: ['ナイフ', 'naifu', 'pisau', 'knife'], ニ: ['テニス', 'tenisu', 'tenis', 'tennis'], ヌ: ['カヌー', 'kanuu', 'kano', 'canoe'], ネ: ['ネクタイ', 'nekutai', 'dasi', 'necktie'], ノ: ['ノート', 'nooto', 'buku tulis', 'notebook'],
  ハ: ['ハンカチ', 'hankachi', 'sapu tangan', 'handkerchief'], ヒ: ['コーヒー', 'koohii', 'kopi', 'coffee'], フ: ['フランス', 'furansu', 'Prancis', 'France'], ヘ: ['ヘリコプター', 'herikoputaa', 'helikopter', 'helicopter'], ホ: ['ホテル', 'hoteru', 'hotel', 'hotel'],
  マ: ['マスク', 'masuku', 'masker', 'mask'], ミ: ['ミルク', 'miruku', 'susu', 'milk'], ム: ['ゲーム', 'geemu', 'permainan, gim', 'game'], メ: ['メロン', 'meron', 'melon', 'melon'], モ: ['モデル', 'moderu', 'model', 'model'],
  ヤ: ['タイヤ', 'taiya', 'ban', 'tyre'], ユ: ['ユニフォーム', 'yunifoomu', 'seragam', 'uniform'], ヨ: ['ヨーロッパ', 'yooroppa', 'Eropa', 'Europe'],
  ラ: ['ラジオ', 'rajio', 'radio', 'radio'], リ: ['リモコン', 'rimokon', 'remote control', 'remote control'], ル: ['ルール', 'ruuru', 'aturan', 'rule'], レ: ['レストラン', 'resutoran', 'restoran', 'restaurant'], ロ: ['ロボット', 'robotto', 'robot', 'robot'],
  ワ: ['ワイン', 'wain', 'anggur (minuman), wine', 'wine'], ン: ['パン', 'pan', 'roti', 'bread'],
  ガ: ['ガム', 'gamu', 'permen karet', 'chewing gum'], ギ: ['ギター', 'gitaa', 'gitar', 'guitar'], グ: ['グラス', 'gurasu', 'gelas', 'glass'], ゲ: ['ゲーム', 'geemu', 'permainan, gim', 'game'], ゴ: ['ゴルフ', 'gorufu', 'golf', 'golf'],
  ザ: ['デザイン', 'dezain', 'desain', 'design'], ジ: ['ジュース', 'juusu', 'jus', 'juice'], ズ: ['チーズ', 'chiizu', 'keju', 'cheese'], ゼ: ['ゼロ', 'zero', 'nol', 'zero'], ゾ: ['ゾーン', 'zoon', 'zona', 'zone'],
  ダ: ['ダンス', 'dansu', 'tarian', 'dance'], デ: ['デパート', 'depaato', 'toserba (department store)', 'department store'], ド: ['ドア', 'doa', 'pintu', 'door'],
  バ: ['バス', 'basu', 'bus', 'bus'], ビ: ['ビル', 'biru', 'gedung', 'building'], ブ: ['ブラシ', 'burashi', 'sikat', 'brush'], ベ: ['ベッド', 'beddo', 'tempat tidur', 'bed'], ボ: ['ボール', 'booru', 'bola', 'ball'],
  パ: ['パン', 'pan', 'roti', 'bread'], ピ: ['ピアノ', 'piano', 'piano', 'piano'], プ: ['プール', 'puuru', 'kolam renang', 'swimming pool'], ペ: ['ペン', 'pen', 'pena', 'pen'], ポ: ['ポスト', 'posuto', 'kotak pos', 'postbox'],
  キャ: ['キャベツ', 'kyabetsu', 'kol', 'cabbage'], キュ: ['バーベキュー', 'baabekyuu', 'barbekyu', 'barbecue'],
  シャ: ['シャツ', 'shatsu', 'kemeja', 'shirt'], シュ: ['シューズ', 'shuuzu', 'sepatu', 'shoes'], ショ: ['ショッピング', 'shoppingu', 'belanja', 'shopping'],
  チャ: ['チャンス', 'chansu', 'kesempatan', 'chance'], チュ: ['チューリップ', 'chuurippu', 'bunga tulip', 'tulip'], チョ: ['チョコレート', 'chokoreeto', 'cokelat', 'chocolate'],
  ニュ: ['ニュース', 'nyuusu', 'berita', 'news'], ミャ: ['ミャンマー', 'myanmaa', 'Myanmar', 'Myanmar'], ミュ: ['ミュージック', 'myuujikku', 'musik', 'music'], リュ: ['リュック', 'ryukku', 'ransel', 'backpack'],
  ギャ: ['ギャラリー', 'gyararii', 'galeri', 'gallery'], ジャ: ['ジャム', 'jamu', 'selai', 'jam'], ジュ: ['ジュース', 'juusu', 'jus', 'juice'], ジョ: ['ジョギング', 'jogingu', 'joging', 'jogging'],
  ビュ: ['ビュッフェ', 'byuffe', 'prasmanan', 'buffet'], ピュ: ['コンピューター', 'konpyuutaa', 'komputer', 'computer'],
  ティ: ['パーティー', 'paatii', 'pesta', 'party'], ディ: ['ディナー', 'dinaa', 'makan malam', 'dinner'], ファ: ['ファイル', 'fairu', 'map berkas, file', 'file'], フィ: ['フィルム', 'firumu', 'film (rol)', 'film (roll)'],
  フェ: ['カフェ', 'kafe', 'kafe', 'café'], フォ: ['フォーク', 'fooku', 'garpu', 'fork'], ウィ: ['ウィーン', 'wiin', 'Wina (Austria)', 'Vienna'], ウェ: ['ウェブ', 'webu', 'web', 'web'],
  ウォ: ['ウォーキング', 'wookingu', 'jalan kaki (olahraga)', 'walking (exercise)'], シェ: ['シェフ', 'shefu', 'koki', 'chef'], ジェ: ['ジェット', 'jetto', 'jet', 'jet'], チェ: ['チェック', 'chekku', 'cek, pemeriksaan', 'check'],
}

// Words used for reading questions, per stage: [word, romaji, Indonesian, English].
// Every kana in a stage's words must already be taught by that stage (the generator checks).
export const WORDS = {
  h01: [['あい', 'ai', 'cinta', 'love'], ['いえ', 'ie', 'rumah', 'house'], ['うえ', 'ue', 'atas', 'above'], ['あか', 'aka', 'merah', 'red'], ['かお', 'kao', 'wajah', 'face'], ['えき', 'eki', 'stasiun', 'station'], ['いけ', 'ike', 'kolam', 'pond'], ['あき', 'aki', 'musim gugur', 'autumn'], ['ここ', 'koko', 'sini', 'here'], ['いく', 'iku', 'pergi', 'to go']],
  h02: [['さけ', 'sake', 'sake, minuman beralkohol', 'sake, alcohol'], ['すし', 'sushi', 'sushi', 'sushi'], ['あさ', 'asa', 'pagi', 'morning'], ['かさ', 'kasa', 'payung', 'umbrella'], ['いす', 'isu', 'kursi', 'chair'], ['あし', 'ashi', 'kaki', 'leg, foot'], ['たこ', 'tako', 'gurita', 'octopus'], ['くつ', 'kutsu', 'sepatu', 'shoes'], ['そと', 'soto', 'luar', 'outside'], ['した', 'shita', 'bawah', 'below'], ['つくえ', 'tsukue', 'meja', 'desk'], ['あつい', 'atsui', 'panas', 'hot']],
  h03: [['いぬ', 'inu', 'anjing', 'dog'], ['ねこ', 'neko', 'kucing', 'cat'], ['はな', 'hana', 'bunga', 'flower'], ['ひと', 'hito', 'orang', 'person'], ['ふね', 'fune', 'kapal', 'ship'], ['ほし', 'hoshi', 'bintang', 'star'], ['なつ', 'natsu', 'musim panas', 'summer'], ['にく', 'niku', 'daging', 'meat'], ['おかね', 'okane', 'uang', 'money'], ['ふたつ', 'futatsu', 'dua (buah)', 'two (things)'], ['なに', 'nani', 'apa', 'what']],
  h04: [['やま', 'yama', 'gunung', 'mountain'], ['みみ', 'mimi', 'telinga', 'ear'], ['むし', 'mushi', 'serangga', 'insect'], ['もも', 'momo', 'buah persik', 'peach'], ['ゆき', 'yuki', 'salju', 'snow'], ['へや', 'heya', 'kamar', 'room'], ['やすみ', 'yasumi', 'libur, istirahat', 'day off, break'], ['さむい', 'samui', 'dingin (cuaca)', 'cold (weather)'], ['ゆめ', 'yume', 'mimpi', 'dream'], ['みせ', 'mise', 'toko', 'shop'], ['なまえ', 'namae', 'nama', 'name']],
  h05: [['さくら', 'sakura', 'bunga sakura', 'cherry blossom'], ['ほん', 'hon', 'buku', 'book'], ['わたし', 'watashi', 'saya', 'I, me'], ['くるま', 'kuruma', 'mobil', 'car'], ['みかん', 'mikan', 'jeruk mandarin', 'mandarin orange'], ['よる', 'yoru', 'malam', 'night'], ['はる', 'haru', 'musim semi', 'spring'], ['かわ', 'kawa', 'sungai', 'river'], ['しろ', 'shiro', 'putih', 'white'], ['くろ', 'kuro', 'hitam', 'black'], ['ふるい', 'furui', 'lama, tua (benda)', 'old (things)'], ['にわ', 'niwa', 'taman, halaman', 'garden'], ['てんき', 'tenki', 'cuaca', 'weather']],
  h07: [['かぞく', 'kazoku', 'keluarga', 'family'], ['ごはん', 'gohan', 'nasi, makanan', 'rice, meal'], ['でんわ', 'denwa', 'telepon', 'telephone'], ['かばん', 'kaban', 'tas', 'bag'], ['がくせい', 'gakusei', 'pelajar, mahasiswa', 'student'], ['ひだり', 'hidari', 'kiri', 'left'], ['ぶた', 'buta', 'babi', 'pig'], ['みず', 'mizu', 'air', 'water'], ['かぜ', 'kaze', 'angin', 'wind'], ['でぐち', 'deguchi', 'pintu keluar', 'exit'], ['りんご', 'ringo', 'apel', 'apple'], ['どこ', 'doko', 'di mana', 'where'], ['だれ', 'dare', 'siapa', 'who']],
  h08: [['えんぴつ', 'enpitsu', 'pensil', 'pencil'], ['さんぽ', 'sanpo', 'jalan-jalan', 'a walk'], ['てんぷら', 'tenpura', 'tempura', 'tempura'], ['しんぱい', 'shinpai', 'khawatir', 'worry'], ['かんぱい', 'kanpai', 'bersulang', 'cheers'], ['ぺらぺら', 'perapera', 'lancar (berbahasa)', 'fluent'], ['たんぽぽ', 'tanpopo', 'bunga dandelion', 'dandelion']],
  h09: [['しゃしん', 'shashin', 'foto', 'photo'], ['おちゃ', 'ocha', 'teh', 'tea'], ['ひゃく', 'hyaku', 'seratus', 'one hundred'], ['しゅくだい', 'shukudai', 'PR (pekerjaan rumah)', 'homework'], ['りょこう', 'ryokou', 'perjalanan wisata', 'trip'], ['きょねん', 'kyonen', 'tahun lalu', 'last year'], ['きょう', 'kyou', 'hari ini', 'today'], ['ちょきん', 'chokin', 'tabungan', 'savings'], ['みょうじ', 'myouji', 'nama keluarga', 'surname'], ['かいしゃ', 'kaisha', 'perusahaan', 'company'], ['でんしゃ', 'densha', 'kereta', 'train'], ['としょかん', 'toshokan', 'perpustakaan', 'library']],
  h10: [['じゅぎょう', 'jugyou', 'pelajaran di kelas', 'class, lesson'], ['ぎゅうにゅう', 'gyuunyuu', 'susu', 'milk'], ['びょういん', 'byouin', 'rumah sakit', 'hospital'], ['びよういん', 'biyouin', 'salon kecantikan', 'beauty salon'], ['びょうき', 'byouki', 'sakit, penyakit', 'illness'], ['じょうず', 'jouzu', 'pandai', 'skilful'], ['さんびゃく', 'sanbyaku', 'tiga ratus', 'three hundred'], ['きんぎょ', 'kingyo', 'ikan mas koki', 'goldfish'], ['ぎゃく', 'gyaku', 'kebalikan', 'opposite'], ['じしょ', 'jisho', 'kamus', 'dictionary']],
  h11: [['きって', 'kitte', 'perangko', 'postage stamp'], ['きいて', 'kiite', 'dengarkan', 'listen'], ['おばあさん', 'obaasan', 'nenek', 'grandmother'], ['おばさん', 'obasan', 'bibi, tante', 'aunt'], ['おじいさん', 'ojiisan', 'kakek', 'grandfather'], ['おじさん', 'ojisan', 'paman, om', 'uncle'], ['おかあさん', 'okaasan', 'ibu', 'mother'], ['おとうさん', 'otousan', 'ayah', 'father'], ['おねえさん', 'oneesan', 'kakak perempuan', 'older sister'], ['がっこう', 'gakkou', 'sekolah', 'school'], ['ざっし', 'zasshi', 'majalah', 'magazine'], ['きっぷ', 'kippu', 'tiket', 'ticket'], ['せんせい', 'sensei', 'guru', 'teacher'], ['とけい', 'tokei', 'jam', 'clock, watch'], ['えいが', 'eiga', 'film', 'movie'], ['こうこう', 'koukou', 'SMA', 'high school'], ['ちょっと', 'chotto', 'sebentar, sedikit', 'a little'], ['いっしょ', 'issho', 'bersama', 'together']],
  k01: [['ココア', 'kokoa', 'cokelat panas', 'cocoa'], ['カカオ', 'kakao', 'kakao', 'cacao']],
  k02: [['テスト', 'tesuto', 'ujian, tes', 'test'], ['タコス', 'takosu', 'taco', 'tacos'], ['アイス', 'aisu', 'es krim', 'ice cream']],
  k03: [['ネクタイ', 'nekutai', 'dasi', 'necktie'], ['テニス', 'tenisu', 'tenis', 'tennis'], ['ナイフ', 'naifu', 'pisau', 'knife']],
  k04: [['トマト', 'tomato', 'tomat', 'tomato'], ['マスク', 'masuku', 'masker', 'mask'], ['メモ', 'memo', 'catatan', 'memo'], ['ハム', 'hamu', 'ham (daging asap)', 'ham'], ['ミス', 'misu', 'kesalahan', 'mistake']],
  k05: [['ホテル', 'hoteru', 'hotel', 'hotel'], ['レモン', 'remon', 'lemon', 'lemon'], ['ワイン', 'wain', 'anggur (minuman), wine', 'wine'], ['カメラ', 'kamera', 'kamera', 'camera'], ['メロン', 'meron', 'melon', 'melon'], ['トイレ', 'toire', 'toilet', 'toilet'], ['アニメ', 'anime', 'anime', 'anime'], ['ミルク', 'miruku', 'susu', 'milk'], ['レストラン', 'resutoran', 'restoran', 'restaurant'], ['インク', 'inku', 'tinta', 'ink']],
  k07: [['テレビ', 'terebi', 'televisi', 'TV'], ['ラジオ', 'rajio', 'radio', 'radio'], ['バナナ', 'banana', 'pisang', 'banana'], ['ドア', 'doa', 'pintu', 'door'], ['ガム', 'gamu', 'permen karet', 'chewing gum'], ['ビル', 'biru', 'gedung', 'building'], ['ズボン', 'zubon', 'celana panjang', 'trousers'], ['デザイン', 'dezain', 'desain', 'design'], ['バス', 'basu', 'bus', 'bus'], ['ゴルフ', 'gorufu', 'golf', 'golf'], ['オレンジ', 'orenji', 'jeruk, oranye', 'orange']],
  k08: [['パン', 'pan', 'roti', 'bread'], ['ペン', 'pen', 'pena', 'pen'], ['ピアノ', 'piano', 'piano', 'piano'], ['パソコン', 'pasokon', 'komputer pribadi (PC)', 'personal computer'], ['プリン', 'purin', 'puding', 'pudding'], ['ポスト', 'posuto', 'kotak pos', 'postbox'], ['ピザ', 'piza', 'pizza', 'pizza']],
  k09: [['シャツ', 'shatsu', 'kemeja', 'shirt'], ['キャベツ', 'kyabetsu', 'kol', 'cabbage'], ['チョコ', 'choko', 'cokelat', 'chocolate'], ['チャンス', 'chansu', 'kesempatan', 'chance']],
  k10: [['ジャム', 'jamu', 'selai', 'jam'], ['ジャズ', 'jazu', 'musik jazz', 'jazz'], ['ジョギング', 'jogingu', 'joging', 'jogging']],
  k11: [['コーヒー', 'koohii', 'kopi', 'coffee'], ['ケーキ', 'keeki', 'kue', 'cake'], ['ノート', 'nooto', 'buku tulis', 'notebook'], ['スーパー', 'suupaa', 'supermarket', 'supermarket'], ['ベッド', 'beddo', 'tempat tidur', 'bed'], ['カップ', 'kappu', 'cangkir', 'cup'], ['サッカー', 'sakkaa', 'sepak bola', 'football'], ['ネット', 'netto', 'internet', 'the internet'], ['ラーメン', 'raamen', 'ramen', 'ramen'], ['タクシー', 'takushii', 'taksi', 'taxi'], ['チーズ', 'chiizu', 'keju', 'cheese'], ['ゲーム', 'geemu', 'permainan, gim', 'game'], ['ニュース', 'nyuusu', 'berita', 'news'], ['ボール', 'booru', 'bola', 'ball'], ['ロボット', 'robotto', 'robot', 'robot'], ['ビール', 'biiru', 'bir', 'beer'], ['ビル', 'biru', 'gedung', 'building'], ['コンピューター', 'konpyuutaa', 'komputer', 'computer']],
  k12: [['パーティー', 'paatii', 'pesta', 'party'], ['ディナー', 'dinaa', 'makan malam', 'dinner'], ['ファイル', 'fairu', 'map berkas, file', 'file'], ['フィルム', 'firumu', 'film (rol)', 'film (roll)'], ['カフェ', 'kafe', 'kafe', 'café'], ['フォーク', 'fooku', 'garpu', 'fork'], ['ウェブ', 'webu', 'web', 'web'], ['シェフ', 'shefu', 'koki', 'chef'], ['ジェット', 'jetto', 'jet', 'jet'], ['チェック', 'chekku', 'cek, pemeriksaan', 'check'], ['ソファ', 'sofa', 'sofa', 'sofa'], ['ウィーン', 'wiin', 'Wina (Austria)', 'Vienna']],
}
