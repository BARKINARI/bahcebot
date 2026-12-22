/*
 * BahçeBot seviyeleri (12 seviye, 6×6 → 12×12).
 *
 * Harita karakterleri:
 *   .  çimen          F  çiçek (hedef)
 *   #  taş            T  ağaç
 *   ~  gölet
 *   ^ > v <  robotun başladığı yer ve baktığı yön
 *
 * allowed:     bu seviyede görünen komut düğmeleri (forward, left, right, wait, repeat)
 * maxCommands: en fazla kaç komut eklenebilir (Tekrarla bloğu ve içindekiler ayrı ayrı sayılır)
 * preset:      seviye açıldığında hazır gelen komutlar
 * actors:      hareketli engeller [{ kind: 'cat'|'badbot', mode: 'patrol'|'chase', x, y, dir, every?, path? }]
 * routes:      final seviyesinde robotun hangi yoldan gittiğini anlamak için kullanılan hücreler
 */
(function (root) {
  'use strict';

  var F = { type: 'forward' };
  var L = { type: 'left' };
  var R = { type: 'right' };

  var LEVELS = [
    {
      id: 1,
      title: 'İlk adımlar',
      concept: 'Komutların sırası',
      goal: 'İleri düğmesine bas, sonra Çalıştır!',
      hint: 'Çiçeğe kadar 5 kare var. 5 kez İleri ekle.',
      allowed: ['forward'],
      maxCommands: 7,
      map: [
        'T..T.T',
        '.#..#.',
        'T....T',
        '>....F',
        '.~..#.',
        'T~~..T'
      ]
    },
    {
      id: 2,
      title: 'Sağa ve sola',
      concept: 'Sıra ve yön',
      goal: 'Yeni komutlar: Sola dön ve Sağa dön!',
      hint: 'Taştan önce sola dön, yukarı çık, sonra sağa dön.',
      allowed: ['forward', 'left', 'right'],
      maxCommands: 12,
      map: [
        'TT..TT',
        'T#...F',
        '.#.#~.',
        '.T.#~~',
        '>..#~~',
        'T..#TT'
      ]
    },
    {
      id: 3,
      title: 'Hatayı bul',
      concept: 'Hata ayıklama',
      goal: 'Hazır komutlarda bir hata var. Adım adım izle ve düzelt!',
      hint: '7. komuta dokun, Sola dön ile değiştir.',
      allowed: ['forward', 'left', 'right'],
      maxCommands: 12,
      preset: [F, F, R, F, F, F, R, F, F, F],
      map: [
        'T..#FT',
        '.#.#.T',
        '.#.#..',
        '.....#',
        'T..~#T',
        'T^~~.T'
      ]
    },
    {
      id: 4,
      title: 'Bahçe yolu',
      concept: 'Planlama',
      goal: 'Göletin ve taşların etrafından dolaş.',
      hint: 'Önce sağa git, sonra göletin sağından yukarı çık.',
      allowed: ['forward', 'left', 'right'],
      maxCommands: 16,
      map: [
        'T..#..T',
        '.....#F',
        '.###...',
        '.#~~.#.',
        '.#~~...',
        '>....#.',
        'T..#..T'
      ]
    },
    {
      id: 5,
      title: 'Merdiven',
      concept: 'Tekrar',
      goal: 'En fazla 6 komut! Tekrarla bloğunu kullan.',
      hint: 'Bir basamak: İleri, Sola, İleri, Sağa. Bunu 5 kez tekrarla.',
      allowed: ['forward', 'left', 'right', 'repeat'],
      maxCommands: 6,
      map: [
        'TTT#TTT',
        'TTT#.FT',
        'TT#...T',
        'T#...#T',
        '#...##T',
        '#..###T',
        '>.#####'
      ]
    },
    {
      id: 6,
      title: 'Yaramaz kedi',
      concept: 'Zamanlama',
      goal: 'Kedi yolda devriye geziyor! Bekle komutuyla sıranı kolla.',
      hint: 'Kedinin geçmesi için bir kez Bekle ekle, sonra devam et.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 10,
      map: [
        'TTTTTTTT',
        'T#.#.#.T',
        '.#.#.#~.',
        '####.###',
        '>......F',
        '####.###',
        '.~.#.#.T',
        'TTTTTTTT'
      ],
      actors: [
        { kind: 'cat', mode: 'patrol', x: 4, y: 2, dir: 0 }
      ]
    },
    {
      id: 7,
      title: 'İki kedi',
      concept: 'Örüntü ve zamanlama',
      goal: 'İki kediye de yakalanmadan çiçeğe ulaş.',
      hint: 'İlk kediyi geçtikten sonra yukarı çıkarken ikinci kediyi Bekle ile atlat.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 14,
      map: [
        'TTTTTTTT',
        'T#.##..F',
        'T#.#...#',
        'T......T',
        'T#~.#.#T',
        'T~~.#.#T',
        '>.....#T',
        'TTT.TTTT'
      ],
      actors: [
        { kind: 'cat', mode: 'patrol', x: 3, y: 5, dir: 2 },
        { kind: 'cat', mode: 'patrol', x: 3, y: 3, dir: 1 }
      ]
    },
    {
      id: 8,
      title: 'Kötü robot devriyesi',
      concept: 'Devriye analizi',
      goal: 'Kötü robot göletin etrafında tur atıyor, kedi ise çıkışı bekliyor!',
      hint: 'Kötü robot saat yönünde dönüyor. Ortadan zamanlayarak geçip sağdan çık.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 18,
      map: [
        'TTTT#TTTT',
        'T###....F',
        'T##...#.#',
        'T.#...#.#',
        'T.#.~.#.#',
        'T.#...#.#',
        'T##...#.T',
        '>.....#.T',
        'TTTT#TTTT'
      ],
      actors: [
        {
          kind: 'badbot',
          mode: 'patrol',
          path: [
            [3, 3], [4, 3], [5, 3], [5, 4], [5, 5], [4, 5], [3, 5], [3, 4]
          ]
        },
        { kind: 'cat', mode: 'patrol', x: 7, y: 4, dir: 0 }
      ]
    },
    {
      id: 9,
      title: 'Peşindeki kedi',
      concept: 'Kaçış planı',
      goal: 'Bu kedi her 2 adımda bir sana yaklaşıyor! Göleti arana al.',
      hint: 'Yukarı çıkıp göletin üstünden dolaş; kedi suya takılır.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 14,
      map: [
        'TTTT..TTTT',
        'T........F',
        'T.##.###.#',
        'T.#..~...T',
        '..#.~~~..T',
        '..#.~~~#.T',
        'T.#..~.#.T',
        'T.#....#.T',
        '>........T',
        'TTTT..TTTT'
      ],
      actors: [
        { kind: 'cat', mode: 'chase', x: 5, y: 8, dir: 3, every: 2 }
      ]
    },
    {
      id: 10,
      title: 'Kötü robot takibi',
      concept: 'Stratejik planlama',
      goal: 'Kötü robot seni takip ediyor, kedi de üst geçidi kesiyor!',
      hint: 'Soldan yukarı çık, kediyi Bekle ile geç; kötü robot taşların arkasında kalır.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 16,
      map: [
        'TTTTT.TTTT',
        'T........F',
        'T.###.##.T',
        'T.#...##.T',
        'T.#.#..#.T',
        'T.#.##.#.T',
        'T.#.~~.#.T',
        'T.#.~~.#.T',
        '>........T',
        'TTTTT#TTTT'
      ],
      actors: [
        { kind: 'badbot', mode: 'chase', x: 5, y: 8, dir: 3, every: 2 },
        { kind: 'cat', mode: 'patrol', x: 5, y: 1, dir: 2 }
      ]
    },
    {
      id: 11,
      title: 'Büyük bahçe',
      concept: 'Bileşik strateji',
      goal: '11×11 bahçede iki kediyi ve takipçi kötü robotu aş!',
      hint: 'Uzun yolları Tekrarla ile kısalt, kedi geçitlerinde Bekle kullan.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 18,
      map: [
        'TTTTT.TTTTT',
        'T........FT',
        'T.###.###.T',
        'T.#...#.#.T',
        'T.#.~~~.#.T',
        'T...~~~...T',
        'T.#.~~~.#.T',
        'T.#.....#.T',
        'T.###.###.T',
        '>.........T',
        'TTTTT#TTTTT'
      ],
      actors: [
        { kind: 'cat', mode: 'patrol', x: 2, y: 5, dir: 3 },
        { kind: 'cat', mode: 'patrol', x: 5, y: 2, dir: 0 },
        { kind: 'badbot', mode: 'chase', x: 6, y: 9, dir: 3, every: 2 }
      ]
    },
    {
      id: 12,
      title: 'Büyük final: İki yol',
      concept: 'Çözümü gerekçelendirme',
      goal: '12×12 bahçede iki yol var: üst yol kısa ama tehlikeli, alt yol uzun ama güvenli!',
      hint: 'İstediğin yolu seç; uzun düz adımları Tekrarla ile kısalt.',
      allowed: ['forward', 'left', 'right', 'wait', 'repeat'],
      maxCommands: 20,
      map: [
        'TTTT.TT.TTTT',
        'T..........T',
        'T.##.##.##.T',
        '>..#.~~.#..F',
        'T..#~~~~#..T',
        'T..#~~~~#..T',
        'T..#~~~~#..T',
        'T..#~~~~#..T',
        'T..#.~~.#..T',
        'T.##.##.##.T',
        'T..........T',
        'TTTTTT#TTTTT'
      ],
      actors: [
        { kind: 'cat', mode: 'patrol', x: 4, y: 2, dir: 0 },
        { kind: 'badbot', mode: 'patrol', x: 7, y: 0, dir: 2 }
      ],
      routes: [
        { name: 'Üst yol (kısa, tehlikeli)', cells: [[4, 1], [5, 1], [6, 1], [7, 1]] },
        { name: 'Alt yol (uzun, güvenli)', cells: [[4, 10], [5, 10], [6, 10], [7, 10]] }
      ],
      reasons: [
        'Daha kısa',
        'Kediden ve kötü robottan uzak',
        'Tekrarla ile daha kolay',
        'Daha az dönüş var'
      ]
    }
  ];

  if (typeof module === 'object' && module.exports) module.exports = LEVELS;
  else root.BahceBotLevels = LEVELS;
})(this);
