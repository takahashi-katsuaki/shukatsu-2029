/* =========================================================
   キャリパス29 — 2Dぷにキャラ無限育成 ＆ 自己分析文章生成エンジン「ななちゃん」
   ・全10種の2Dぷにキャラ衣装 × 8カラー演出 × 12オーラ × 256+ランダム称号 ＝ 永遠に成長！
   ・成長スピード 1/100（50.00 EXP/Lv、アクション +0.02〜+0.80 EXP、上限なし Lv.∞）
   ・ユーザーの企業フォルダ・締切実績・ES本文を分析して自己PR/就活の軸をランダム生成！
   ========================================================= */
(function (global) {
  'use strict';

  const EXP_PER_LEVEL = 50; // 1/100 slow growth: e.g. on-time swipe = +0.65 EXP (1.30% of a level)

  const STAGES = [
    {
      id: 'lv1',
      index: 1,
      name: 'レッスン生',
      outfitName: '練習着パーカー',
      rarity: 'N',
      img: './icons/chara/lv1.png',
      faceImg: './icons/chara/lv1_face.png',
      desc: 'ノートを抱えて一緒に29卒就活をスタートする初心のスタイル！',
      lines: [
        'えへへ、コツコツ積み上げていこうね！焦らず一歩ずつだよっ！',
        '1/100のじっくり育成だけど、毎日の小さな提出がぜんぶ力になるんだからっ！',
        'ノートにメモばっちり！次は何から調べよっか？'
      ]
    },
    {
      id: 'lv2',
      index: 2,
      name: 'フレッシュ候補生',
      outfitName: '就活ブレザー制服',
      rarity: 'R',
      img: './icons/chara/lv2.png',
      faceImg: './icons/chara/lv2_face.png',
      desc: 'びしっとブレザー＆ミントリボン！説明会や面談で好印象なスタイル。',
      lines: [
        'どうどう？このブレザーとミントリボン、似合ってるかなっ！？',
        '期限より前に提出できるなんてすっごい！私も負けてられないや！',
        'タブレットで企業研究ばっちり！今日もいい感じだねっ'
      ]
    },
    {
      id: 'lv3',
      index: 3,
      name: 'デビューアイドル',
      outfitName: 'ミント・ステージ衣装',
      rarity: 'SR',
      img: './icons/chara/lv3.png',
      faceImg: './icons/chara/lv3_face.png',
      desc: 'ウインク＆星マイクが輝くアイドルデビュー衣装☆',
      lines: [
        'じゃーん！アイドル衣装だよ☆ ちゃんと見てくれてる？',
        'ういんくっ☆ 今日も頑張るあなたにエールを送るよ〜！',
        'ESも締切も一歩ずつ進んでるね！このまま選考も突破しちゃおっ！'
      ]
    },
    {
      id: 'lv4',
      index: 4,
      name: 'シャイニーSSR',
      outfitName: '星空ライブドレス',
      rarity: 'SSR',
      img: './icons/chara/lv4.png',
      faceImg: './icons/chara/lv4_face.png',
      desc: 'エメラルド×ゴールドの星降るSSRライブステージドレス！',
      lines: [
        'わぁ…きらきらのSSR衣装だよ！ここまでコツコツ頑張ってくれたおかげだね！',
        'ダブルピースっ✌️✨ ここまで来たら第一志望だって狙えるよ！',
        '面談もインターンも自信もっていこう！私がついてるからねっ'
      ]
    },
    {
      id: 'lv5',
      index: 5,
      name: '内定クイーン',
      outfitName: '伝説のプリンセスドレス',
      rarity: 'UR',
      img: './icons/chara/lv5.png',
      faceImg: './icons/chara/lv5_face.png',
      desc: 'ティアラ＆スターワンドが輝く王道プリンセス衣装！',
      lines: [
        'ティアラとスターワンドで内定パワーをチャージっ👑✨',
        '毎日少しずつ積み重ねた努力は絶対うらぎらないよ！',
        '私とあなたなら、どの志望企業だって絶対だいじょうぶっ✨'
      ]
    },
    {
      id: 'lv6',
      index: 6,
      name: 'ほっこりバリスタ',
      outfitName: 'カフェエプロン衣装',
      rarity: 'R',
      img: './icons/chara/lv6.png',
      faceImg: './icons/chara/lv6_face.png',
      desc: 'ES執筆の合間に淹れたてラテで癒やしてくれるカフェスタイル☕',
      lines: [
        'はい、おつかれさまの特製ラテだよっ☕ ひと息ついてからES書こう？',
        'カフェで落ち着いて自己分析するの、意外とすごく捗るんだよ〜！',
        '無理しすぎちゃダメだよ？ちょっと休んだらまた一緒に進もうねっ'
      ]
    },
    {
      id: 'lv7',
      index: 7,
      name: 'サイバーテック',
      outfitName: 'ネオンエンジニア衣装',
      rarity: 'SR',
      img: './icons/chara/lv7.png',
      faceImg: './icons/chara/lv7_face.png',
      desc: 'ヘッドセット＆ノートPCでIT・開発インターンを攻略するテック衣装💻',
      lines: [
        'PC起動完了っ💻✨ あなたの強みデータ、ばっちり解析してみせるよ！',
        'Excel管理もES執筆もサクサク進めちゃおう！ピースっ✌️',
        'ロジカルに整理すれば、どんな難しい設問も怖くないんだからっ！'
      ]
    },
    {
      id: 'lv8',
      index: 8,
      name: '夏祭りアイドル',
      outfitName: '朝顔パステル浴衣',
      rarity: 'SR',
      img: './icons/chara/lv8.png',
      faceImg: './icons/chara/lv8_face.png',
      desc: '夏インターンシーズンを涼やかに応援する朝顔柄の浴衣スタイル🏮',
      lines: [
        '夏インターン本番だねっ！浴衣とうちわで涼しく応援するよ〜🎐',
        '熱い夏を乗り切ったら、秋も冬もずっと有利になるからねっ！',
        '説明会ぜんぶ終わったらいっしょにお祭り行こうよっ✨'
      ]
    },
    {
      id: 'lv9',
      index: 9,
      name: '冬の本選考ガール',
      outfitName: 'ふわふわダッフルコート',
      rarity: 'SR',
      img: './icons/chara/lv9.png',
      faceImg: './icons/chara/lv9_face.png',
      desc: '冬インターン＆本選考を温かく支えるクリームコート＆チェックマフラー🧣',
      lines: [
        'さむい季節もお疲れさまっ🧣 温かい格好して面接がんばろうね！',
        'ここまで一緒に歩いてきた記録があるから、自信もって話せるよっ！',
        'マフラーあったか〜い♪ 今日の予定もいっしょに確認しよ？'
      ]
    },
    {
      id: 'lv10',
      index: 10,
      name: 'シャイニーエンジェル',
      outfitName: '天界エンジェルウィング',
      rarity: 'LR',
      img: './icons/chara/lv10.png',
      faceImg: './icons/chara/lv10_face.png',
      desc: '純白の羽根と星の輪をまとった、永遠に進化し続ける天界フォーム👼✨',
      lines: [
        '光の羽根が生えちゃった…！ここから先は無限のステージだよっ👼✨',
        'どこまででも成長できるって証明しちゃおうね！えへへっ✨',
        'あなたの未来がキラキラ輝くように、ずっと空から応援してるよ！'
      ]
    }
  ];

  // 8 Subtle Stage & Aura Color Palettes for Infinite Random Variations
  const PALETTES = [
    { id: 'mint', name: 'シャイニーミント', bg: 'linear-gradient(180deg, #fce7f3 0%, #fffbeb 52%, #d1fae5 76%, #a7f3d0 100%)', imgFilter: 'none' },
    { id: 'sunset', name: 'サンセットローズ', bg: 'linear-gradient(180deg, #ffe4e6 0%, #ffedd5 54%, #fef3c7 78%, #fde68a 100%)', imgFilter: 'saturate(1.08) hue-rotate(-8deg)' },
    { id: 'sky', name: 'クリアスカイブルー', bg: 'linear-gradient(180deg, #dbeafe 0%, #f0f9ff 54%, #e0f2fe 78%, #bae6fd 100%)', imgFilter: 'saturate(1.06) brightness(1.02)' },
    { id: 'lavender', name: 'ドリームラベンダー', bg: 'linear-gradient(180deg, #f3e8ff 0%, #fdf4ff 54%, #e0e7ff 78%, #c7d2fe 100%)', imgFilter: 'saturate(1.06) hue-rotate(12deg)' },
    { id: 'honey', name: 'ハニーゴールド', bg: 'linear-gradient(180deg, #fef9c3 0%, #fffbeb 54%, #fef3c7 78%, #fde047 100%)', imgFilter: 'saturate(1.1) brightness(1.03)' },
    { id: 'sakura', name: 'チェリーブロッサム', bg: 'linear-gradient(180deg, #fbcfe8 0%, #fff1f2 54%, #fce7f3 78%, #f9a8d4 100%)', imgFilter: 'saturate(1.05) brightness(1.02)' },
    { id: 'aurora', name: 'オーロラエメラルド', bg: 'linear-gradient(180deg, #ccfbf1 0%, #ecfdf5 54%, #d1fae5 78%, #6ee7b7 100%)', imgFilter: 'saturate(1.12) contrast(1.03)' },
    { id: 'prism', name: 'プリズムスターライト', bg: 'linear-gradient(135deg, #fce7f3 0%, #e0f2fe 36%, #fef9c3 70%, #d1fae5 100%)', imgFilter: 'saturate(1.12) brightness(1.04)' }
  ];

  // 12 Stage Floating Aura Effects
  const ACCESSORIES = [
    { id: 'none', name: 'シンプル', emoji: '🌿', price: 0, desc: 'すっきり素のまま表示', icons: [] },
    { id: 'sparkle', name: 'シャイニー星屑', emoji: '✨', price: 15, desc: 'キラキラ輝く星のオーラ', icons: ['✨', '⭐', '✨', '🌟'] },
    { id: 'sakura', name: 'サクラふぶき', emoji: '🌸', price: 20, desc: '春風に舞う桜の花びら', icons: ['🌸', '🌷', '🌸', '✨'] },
    { id: 'music', name: 'ライブおんぷ', emoji: '🎵', price: 25, desc: 'アイドルステージの音符', icons: ['🎵', '🎶', '✨', '🎤'] },
    { id: 'heart', name: 'ラブリーハート', emoji: '💖', price: 30, desc: 'ぷにっと可愛いハート演出', icons: ['💖', '💕', '✨', '💗'] },
    { id: 'butterfly', name: 'エメラルド蝶', emoji: '🦋', price: 35, desc: '幻想的に舞う青い蝶々', icons: ['🦋', '✨', '🌿', '🦋'] },
    { id: 'snow', name: 'スノー結晶', emoji: '❄️', price: 40, desc: '冬選考を彩る雪の結晶', icons: ['❄️', '✨', '💎', '❄️'] },
    { id: 'firework', name: 'サマー花火', emoji: '🎆', price: 45, desc: '夏インターン応援花火', icons: ['🎆', '✨', '🎇', '⭐'] },
    { id: 'clover', name: '幸運クローバー', emoji: '🍀', price: 50, desc: '選考突破の四葉の幸運', icons: ['🍀', '✨', '🌱', '🍀'] },
    { id: 'rainbow', name: '虹プリズム', emoji: '🌈', price: 60, desc: '七色に輝くレインボー', icons: ['🌈', '✨', '⭐', '💫'] },
    { id: 'diamond', name: 'ダイヤの輝き', emoji: '💎', price: 75, desc: 'トップ候補の宝石オーラ', icons: ['💎', '✨', '🌟', '💎'] },
    { id: 'spotlight', name: '伝説スポットライト', emoji: '👑', price: 90, desc: '黄金の王冠＆ステージ光', icons: ['👑', '✨', '🌟', '💎'] }
  ];

  // 16 x 16 = 256+ Procedural Two-Part Idol Titles for Endless Growth!
  const TITLE_PREFIXES = [
    '星降る', '暁の', '疾風の', '不屈の', 'きらめく', '新緑の', '情熱の', 'ロジカルな',
    '微笑みの', '虹色の', '奇跡を呼ぶ', '限界突破の', '爽やかな', '誠実な', '未来を拓く', '伝説の'
  ];
  const TITLE_SUFFIXES = [
    '29卒ルーキー', 'ESマエストロ', '締切ガーディアン', '夏インターン星', '面接スマイル',
    'シャイニーセンター', 'トップ内定候補', 'アイデアの翼', '努力の歌姫', 'データ解析姫',
    'スピードランナー', '信頼のパートナー', 'プリズムスター', '夢見るチャレンジャー', '無限の星屑', 'エンジェルエース'
  ];

  function randPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function round2(n) {
    return Math.round(Number(n || 0) * 100) / 100;
  }

  function generateRandomTitle(level) {
    const p = randPick(TITLE_PREFIXES);
    const s = randPick(TITLE_SUFFIXES);
    return level >= 10 ? `★${p}${s}` : `${p}${s}`;
  }

  function createDefaultPet() {
    return {
      name: 'ななちゃん',
      v5SlowScaleMigrated: true,
      exp: 0.35, // 1/100 slow growth scale! (0.35 / 50.00 EXP)
      coins: 35,
      mood: 92,
      intellect: 20,
      punctuality: 25,
      streak: 2,
      onTimeCount: 2,
      esSubmitCount: 0,
      totalSwipesRight: 2,
      awakeningCount: 0, // Increments infinitely via random style rolls & level-ups
      currentTitle: '星降る29卒ルーキー',
      currentPaletteId: 'mint',
      equippedAccessory: 'sparkle',
      ownedAccessories: ['none', 'sparkle'],
      preferredOutfitId: 'lv1',
      unlockedStages: ['lv1'],
      endlessGallery: [
        {
          id: 'eg_init',
          outfitId: 'lv1',
          paletteId: 'mint',
          accId: 'sparkle',
          title: '星降る29卒ルーキー',
          level: 1,
          time: new Date().toISOString()
        }
      ],
      analysisHistory: [],
      lastStageId: 'lv1',
      lastActionText: 'はじめまして！1/100のじっくり育成モードで、これからずっと一緒に成長しようねっ✨',
      history: [
        {
          id: 'pet_init_1',
          icon: '🌟',
          text: '「ななちゃん（練習着パーカー）」が誕生！成長速度 1/100・上限なしの永遠成長モード！',
          exp: 0.35,
          coins: 35,
          time: new Date().toISOString()
        }
      ]
    };
  }

  function normalizePet(rawPet) {
    const def = createDefaultPet();
    const p = { ...def, ...(rawPet || {}) };
    if (!p.name || p.name === 'キャリっち') p.name = 'ななちゃん';

    // Migrate pre-v5 fast EXP to exact 1/100 slow scale once
    if (!p.v5SlowScaleMigrated) {
      p.exp = round2(Number(p.exp || 0) / 100);
      p.v5SlowScaleMigrated = true;
    } else {
      p.exp = round2(Number(p.exp || 0));
    }

    const validStageIds = STAGES.map((s) => s.id);
    if (!Array.isArray(p.unlockedStages)) p.unlockedStages = ['lv1'];
    p.unlockedStages = Array.from(new Set(['lv1', ...p.unlockedStages.filter((id) => validStageIds.includes(id))]));

    const validAccIds = ACCESSORIES.map((a) => a.id);
    if (!Array.isArray(p.ownedAccessories)) p.ownedAccessories = ['none', 'sparkle'];
    p.ownedAccessories = Array.from(new Set(['none', 'sparkle', ...p.ownedAccessories.filter((id) => validAccIds.includes(id))]));
    if (!validAccIds.includes(p.equippedAccessory)) p.equippedAccessory = 'sparkle';

    if (!PALETTES.some((x) => x.id === p.currentPaletteId)) p.currentPaletteId = 'mint';
    if (!p.currentTitle) p.currentTitle = generateRandomTitle(getLevelFromExp(p.exp));
    if (!p.preferredOutfitId || p.preferredOutfitId === 'auto' || !p.unlockedStages.includes(p.preferredOutfitId)) {
      p.preferredOutfitId = p.unlockedStages[p.unlockedStages.length - 1] || 'lv1';
    }
    if (!Array.isArray(p.endlessGallery) || !p.endlessGallery.length) p.endlessGallery = def.endlessGallery;
    if (!Array.isArray(p.analysisHistory)) p.analysisHistory = [];
    return p;
  }

  function getLevelFromExp(exp) {
    return Math.floor(Math.max(0, Number(exp || 0)) / EXP_PER_LEVEL) + 1;
  }

  function getDisplayedStage(pet) {
    const id = pet.preferredOutfitId || 'lv1';
    return STAGES.find((s) => s.id === id) || STAGES[0];
  }

  function getPalette(paletteId) {
    return PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
  }

  function getProgressInfo(pet) {
    const exp = round2(pet.exp || 0);
    const level = getLevelFromExp(exp);
    const levelBase = (level - 1) * EXP_PER_LEVEL;
    const inLevel = round2(exp - levelBase);
    const remain = round2(Math.max(0, EXP_PER_LEVEL - inLevel));
    const pct = Math.min(100, Math.max(0, round2((inLevel / EXP_PER_LEVEL) * 100)));
    const displayStage = getDisplayedStage(pet);
    const palette = getPalette(pet.currentPaletteId);
    const stars = Math.min(10, Math.floor((level - 1) / 3) + 1);
    return {
      level,
      exp,
      inLevel,
      perLevel: EXP_PER_LEVEL,
      remain,
      pct,
      stars,
      stage: displayStage,
      displayStage,
      palette,
      isMax: false // Endless infinite growth! Never caps!
    };
  }

  /**
   * Randomly evolves/generates a new variation (outfit + palette + aura + procedural title)
   * Works forever without any cap!
   */
  function rollRandomVariation(pet, opts) {
    const options = opts || {};
    const lockedOutfits = STAGES.filter((s) => !(pet.unlockedStages || []).includes(s.id));
    let chosenOutfit;
    let newlyUnlockedOutfit = false;

    if (options.unlockNew && lockedOutfits.length > 0) {
      chosenOutfit = randPick(lockedOutfits);
      pet.unlockedStages.push(chosenOutfit.id);
      newlyUnlockedOutfit = true;
    } else if (options.anyOutfit) {
      chosenOutfit = randPick(STAGES);
      if (!pet.unlockedStages.includes(chosenOutfit.id)) {
        pet.unlockedStages.push(chosenOutfit.id);
        newlyUnlockedOutfit = true;
      }
    } else {
      const pool = STAGES.filter((s) => (pet.unlockedStages || ['lv1']).includes(s.id));
      chosenOutfit = randPick(pool.length ? pool : [STAGES[0]]);
    }

    const chosenPalette = randPick(PALETTES);
    const lockedAcc = ACCESSORIES.filter((a) => a.id !== 'none' && !(pet.ownedAccessories || []).includes(a.id));
    let chosenAcc;
    if (options.unlockNew && lockedAcc.length > 0) {
      chosenAcc = randPick(lockedAcc);
      pet.ownedAccessories.push(chosenAcc.id);
    } else {
      const ownedPool = ACCESSORIES.filter((a) => (pet.ownedAccessories || ['sparkle']).includes(a.id) && a.id !== 'none');
      chosenAcc = randPick(ownedPool.length ? ownedPool : [ACCESSORIES[1]]);
    }

    const level = getLevelFromExp(pet.exp);
    const newTitle = generateRandomTitle(level);

    pet.preferredOutfitId = chosenOutfit.id;
    pet.currentPaletteId = chosenPalette.id;
    pet.equippedAccessory = chosenAcc.id;
    pet.currentTitle = newTitle;
    pet.awakeningCount = Number(pet.awakeningCount || 0) + 1;

    if (!Array.isArray(pet.endlessGallery)) pet.endlessGallery = [];
    const entry = {
      id: 'eg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      outfitId: chosenOutfit.id,
      paletteId: chosenPalette.id,
      accId: chosenAcc.id,
      title: newTitle,
      level,
      time: new Date().toISOString()
    };
    pet.endlessGallery.unshift(entry);
    pet.endlessGallery = pet.endlessGallery.slice(0, 30);

    return {
      outfit: chosenOutfit,
      palette: chosenPalette,
      acc: chosenAcc,
      title: newTitle,
      newlyUnlockedOutfit,
      entry
    };
  }

  function renderEffectOverlay(accId) {
    if (!accId || accId === 'none') return '';
    const found = ACCESSORIES.find((a) => a.id === accId);
    const icons = (found && found.icons && found.icons.length) ? found.icons : ['✨', '⭐', '✨', '🌟'];
    return `
      <div class="puni-fx-layer fx-${accId}" aria-hidden="true">
        <span class="puni-fx-dot d1">${icons[0]}</span>
        <span class="puni-fx-dot d2">${icons[1]}</span>
        <span class="puni-fx-dot d3">${icons[2]}</span>
        <span class="puni-fx-dot d4">${icons[3]}</span>
      </div>
    `;
  }

  function renderCreatureSvg(stageId, opts) {
    const options = opts || {};
    const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    const palette = getPalette(options.paletteId || 'mint');
    const mode = options.mode || 'full'; // 'full' | 'face' | 'dex'
    const isHappy = !!options.isHappy;
    const isPinch = !!options.isPinch;
    const acc = options.accessory || 'none';
    const filterStyle = palette.imgFilter && palette.imgFilter !== 'none' ? `style="filter:${palette.imgFilter} drop-shadow(0 8px 10px rgba(15,23,42,0.16));"` : '';

    if (mode === 'face') {
      return `<img src="${stage.faceImg}" alt="${stage.name}" class="puni-face-img" draggable="false" />`;
    }
    if (mode === 'dex') {
      return `<img src="${stage.img}" alt="${stage.name}" class="puni-dex-img" draggable="false" />`;
    }
    const pinchTag = isPinch ? `<span class="puni-pinch-sweat" aria-hidden="true">💦</span>` : '';
    return `
      <div class="puni-sprite-wrap ${isHappy ? 'is-happy' : ''}">
        ${renderEffectOverlay(acc)}
        <img src="${stage.img}" alt="${stage.name}" class="puni-body-img ${isHappy ? 'is-happy' : ''}" ${filterStyle} draggable="false" />
        ${pinchTag}
      </div>
    `;
  }

  /**
   * 1/100 slow growth reward engine with endless random level-up variations!
   * Caller passes base points (e.g. 65 for swipe, 50 for ES), automatically scaled by 1/100 (+0.65 / +0.50).
   */
  function grantReward(pet, opts) {
    const beforeLevel = getLevelFromExp(pet.exp);
    const beforeStage = getDisplayedStage(pet);

    // Exact 1/100 growth speed scaling (unless caller explicitly sets rawExp)
    const expGain = opts.rawExp != null
      ? round2(opts.rawExp)
      : round2(Number(opts.exp || 0) / 100);
    const coinGain = Number(opts.coins || 0);
    const moodGain = Number(opts.mood || 6);

    pet.exp = round2(Math.max(0, Number(pet.exp || 0) + expGain));
    pet.coins = Math.max(0, Number(pet.coins || 0) + coinGain);
    pet.mood = Math.min(100, Math.max(15, Number(pet.mood || 85) + moodGain));

    if (opts.intellect) pet.intellect = Number(pet.intellect || 0) + opts.intellect;
    if (opts.punctuality) pet.punctuality = Number(pet.punctuality || 0) + opts.punctuality;
    if (opts.onTime) {
      pet.onTimeCount = Number(pet.onTimeCount || 0) + 1;
      pet.streak = Number(pet.streak || 0) + 1;
    }
    if (opts.esSubmit) pet.esSubmitCount = Number(pet.esSubmitCount || 0) + 1;
    if (opts.swipeRight) pet.totalSwipesRight = Number(pet.totalSwipesRight || 0) + 1;

    const afterLevel = getLevelFromExp(pet.exp);
    const evolved = afterLevel > beforeLevel;
    let rolled = null;
    if (evolved) {
      rolled = rollRandomVariation(pet, { unlockNew: true });
    }
    const afterStage = getDisplayedStage(pet);

    pet.lastStageId = afterStage.id;
    pet.lastActionText = opts.speech || (evolved
      ? `やったぁ！！Lv.${afterLevel}「${pet.currentTitle}」×「${afterStage.outfitName}」に進化したよっ✨`
      : `すごいっ！+${expGain.toFixed(2)} EXP コツコツ成長中だよ♪`);

    if (!Array.isArray(pet.history)) pet.history = [];
    pet.history.unshift({
      id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      icon: opts.icon || '✨',
      text: opts.label || '就活アクション達成！',
      exp: expGain,
      coins: coinGain,
      time: new Date().toISOString()
    });
    pet.history = pet.history.slice(0, 16);

    return {
      evolved,
      beforeLevel,
      afterLevel,
      beforeStage,
      afterStage,
      rolled,
      expGain,
      coinGain
    };
  }

  // =========================================================
  // キャラクター自己分析＆ES文章ランダム生成エンジン
  // =========================================================
  function generateSelfAnalysis(appState, category) {
    const mode = category || 'pr'; // 'pr' | 'axis' | 'strength' | 'gakuchika'
    const companies = appState.companies || [];
    const events = appState.events || [];
    const esList = appState.esList || [];
    const pet = appState.pet || createDefaultPet();

    // 1. Analyze industries & top target companies
    const indCounts = {};
    companies.forEach((c) => {
      const k = (c.industry || '志望業界').trim();
      indCounts[k] = (indCounts[k] || 0) + (c.priority === 'S' ? 2 : 1);
    });
    const topIndustries = Object.entries(indCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k)
      .slice(0, 2);
    const industryText = topIndustries.length ? topIndustries.join('・') : 'IT・ビジネス';
    const topCompanies = companies.filter((c) => c.priority === 'S').map((c) => c.name);
    const companyHighlight = topCompanies.length ? topCompanies.slice(0, 2).join('や') : (companies[0] ? companies[0].name : '志望企業');

    // 2. Analyze deadline punctuality & ES text corpus
    const doneEvents = events.filter((e) => e.done).length;
    const totalEvents = events.length || 1;
    const doneRate = Math.round((doneEvents / totalEvents) * 100);
    const streak = Number(pet.streak || 0);

    const allEsText = esList.map((es) =>
      (es.questions || []).map((q) => q.answer || '').join('\n') + '\n' + (es.memo || '')
    ).join('\n');

    // Extract concrete numbers/metrics from user's own ES text if present
    const metricMatch = allEsText.match(/[0-9０-９]+[%％倍名件人回万]+(?:→[0-9０-９]+[%％倍名件人回万]+)?/);
    const extractedMetric = metricMatch ? metricMatch[0] : '';

    // Detect strength themes from user's actual ES & actions
    const themes = [];
    if (/開発|アプリ|システム|設計|技術|AI|コード|研究/.test(allEsText)) {
      themes.push({ key: 'tech', label: '課題から逆算して仕組みを形にする実行力', keyword: '仕組み化・技術的な課題解決' });
    }
    if (/改善|継続|習慣|向上|効率|数値|%/.test(allEsText)) {
      themes.push({ key: 'improve', label: 'データや現状を分析して粘り強く改善し続ける力', keyword: '定量的な改善サイクル' });
    }
    if (/仲間|チーム|ゼミ|周囲|協力|リーダー|メンバー/.test(allEsText)) {
      themes.push({ key: 'team', label: '周囲の視点を取り入れながら成果へ導く巻き込み力', keyword: 'チーム協働・傾聴力' });
    }
    if (streak >= 2 || doneRate >= 30) {
      themes.push({ key: 'plan', label: '締切から逆算して着実にやり抜く計画遂行力', keyword: '期限厳守と段取り力' });
    }
    if (!themes.length) {
      themes.push({ key: 'base', label: '目標に向けて主体的に学び、行動へ移す推進力', keyword: '主体性と吸収力' });
    }
    const mainTheme = randPick(themes);

    // 3. Determine personality archetype
    const archetypes = [
      { type: '計画突破・ロジカル実行タイプ', badge: '📊 計画×実行' },
      { type: '課題発見・仕組み化クリエイタータイプ', badge: '💡 仕組み化×挑戦' },
      { type: '粘り強い改善・信頼獲得タイプ', badge: '🔥 継続×信頼' },
      { type: 'スピード適応・成長ドリブンタイプ', badge: '⚡ 吸収×行動' }
    ];
    const arch = streak >= 3 && mainTheme.key === 'plan'
      ? archetypes[0]
      : mainTheme.key === 'tech'
        ? archetypes[1]
        : randPick(archetypes);

    // 4. Nichika-vibe cute partner commentary
    const partnerVoices = [
      `あなたのデータぜんぶ見たよっ！${industryText}を中心にチェックしてて、連続${streak}回も締切を守れてるの普通にすごいんだから！その強み、文章にまとめたよ✨`,
      `えへへ、${pet.name}流にあなたを徹底分析してみたよっ！ESや行動ログから見ると「${mainTheme.keyword}」がすごく光ってるよ。そのままアレンジして使ってみてね♪`,
      `ちょっとちょっと、自分じゃ気づいてないかもだけど、あなたって「${arch.type}」の素質ばっちりだよ！？自信もって出せる文章を作ってみたよっ！`
    ];
    const partnerComment = randPick(partnerVoices);

    let title = '';
    let text = '';

    if (mode === 'pr') {
      const openings = [
        `私の強みは、「${mainTheme.label}」です。`,
        `私には、目標に対して「${mainTheme.label}」があります。`,
        `周囲から最も評価される私の強みは、「${mainTheme.label}」です。`
      ];
      const middles = extractedMetric
        ? [
            `これまでの取り組みでも、現状のボトルネックを言語化したうえで打ち手を試し、${extractedMetric}といった目に見える成果につなげてきました。`,
            `実際に課題へ直面した際も、原因を構造的に分解して小さな改善を積み重ね、${extractedMetric}という定量的な変化を生み出しました。`
          ]
        : [
            `日頃から複数のタスクや締切を可視化し、優先順位をつけて前倒しで着手することで、質の高いアウトプットを安定して出し続けてきました。`,
            `未知のテーマであってもまず情報を網羅的に調べ、仮説を立てて素早く検証する姿勢を徹底しています。`
          ];
      const closings = [
        `この「${mainTheme.keyword}」を活かし、${industryText}の領域で変化の速い課題にも主体的に挑戦し、チーム全体の成果に貢献します。`,
        `貴社のインターンや実務の場でも、この強みを再現性ある行動へと落とし込み、期待を超える価値を届けたいと考えています。`
      ];
      title = `自己PR案（${mainTheme.keyword}）`;
      text = `${randPick(openings)}\n${randPick(middles)}\n${randPick(closings)}`;
    } else if (mode === 'axis') {
      const hooks = [
        `私の就活の軸は、「自分の工夫や専門性で、多くの人の課題を本質的に解決できる環境であること」です。`,
        `私は、「変化を楽しみながら成長し続けられ、チームで社会に確かな価値を届けられること」を軸に企業を見ています。`,
        `私の企業選びの軸は、「挑戦を後押しする文化の中で、${mainTheme.keyword}を活かして価値創造に携われること」です。`
      ];
      const bodies = [
        `現在、${companyHighlight}をはじめとした${industryText}分野を中心に研究を進めています。共通して惹かれるのは、現状に満足せず仕組みやサービスを磨き続ける姿勢です。`,
        `${industryText}領域は変化のスピードが速く、まさに自らの手で仮説検証を回しながら成長できるフィールドだと感じており、${companyHighlight}などのインターンを通じて実務の解像度を高めたいと考えています。`
      ];
      const ends = [
        `まずは夏のインターン・説明会を通じて現場の社員の方々の価値観に触れ、自分が最も貢献できる役割を見極めていきたいです。`,
        `単なる憧れにとどめず、企業ごとの課題意識と自分の強みの接点を深掘りしながら、納得感のあるキャリア選択につなげます。`
      ];
      title = `就活の軸・志望方向性（${industryText}）`;
      text = `${randPick(hooks)}\n${randPick(bodies)}\n${randPick(ends)}`;
    } else if (mode === 'strength') {
      const weaknessPairs = [
        { w: '準備を丁寧にしすぎて最初の一歩に時間をかけがちな点', fix: '「まず60%の完成度で早めに共有・フィードバックをもらう」ルールを意識してスピード感を高めています' },
        { w: '複数のタスクを一人で抱え込みやすい点', fix: '締切と進捗を早めに可視化し、周囲へ相談するタイミングをあらかじめ決めることで改善しています' },
        { w: '納得するまで細部にこだわりすぎてしまう点', fix: '全体の締切から逆算して時間配分を決め、重要度の高い本質部分から仕上げるように心がけています' }
      ];
      const pair = randPick(weaknessPairs);
      title = `強み・弱み 面接トーク台本`;
      text = `【強み】\n${mainTheme.label}です。実際に日頃の行動でも${streak > 0 ? `期限前の計画的な実行（連続${streak}回達成）` : '目標からの逆算行動'}を徹底しており、周囲から安心感があると評価されます。\n\n【弱みと対策】\n一方で、${pair.w}が課題だと認識しています。そのため最近は、${pair.fix}。`;
    } else {
      const snippet = allEsText.replace(/\s+/g, ' ').trim().slice(0, 75);
      title = `ガクチカ STAR法ブラッシュアップ案`;
      text = `【S・結論】私は学生時代の取り組みを通じて、「${mainTheme.label}」を発揮しました。\n` +
        `【T・課題】当初は目標とのギャップがあり、やり方そのものを見直す必要がありました${snippet ? `（メモ参照：「${snippet}…」）` : ''}。\n` +
        `【A・行動】そこで原因を分解し、誰でも続けやすい仕組みづくりと日々の小さな改善を粘り強く実行しました。\n` +
        `【R・成果と学び】結果として${extractedMetric ? `${extractedMetric}の成果` : '確かな改善と周囲からの信頼'}を得ることができ、「${mainTheme.keyword}」の重要性を学びました。`;
    }

    const report = {
      id: 'an_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      category: mode,
      categoryLabel: mode === 'pr' ? '自己PR' : mode === 'axis' ? '就活の軸' : mode === 'strength' ? '強み・弱み' : 'ガクチカ',
      archetype: arch.type,
      archetypeBadge: arch.badge,
      partnerComment,
      title,
      text,
      charCount: text.replace(/\n/g, '').length,
      time: new Date().toISOString()
    };

    if (!Array.isArray(pet.analysisHistory)) pet.analysisHistory = [];
    pet.analysisHistory.unshift(report);
    pet.analysisHistory = pet.analysisHistory.slice(0, 15);
    return report;
  }

  global.CareerPet = {
    EXP_PER_LEVEL,
    STAGES,
    PALETTES,
    ACCESSORIES,
    createDefaultPet,
    normalizePet,
    getLevelFromExp,
    getDisplayedStage,
    getPalette,
    getProgressInfo,
    rollRandomVariation,
    renderCreatureSvg,
    grantReward,
    generateSelfAnalysis
  };
})(window);
