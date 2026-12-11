/* =========================================================
   キャリパス29 — 中央タブ 2Dぷにキャラ美少女アイドル育成エンジン「ななちゃん」
   ES提出・締切厳守・面談決定にリアルタイム連動して衣装＆アイドルランクが進化！
   ========================================================= */
(function (global) {
  'use strict';

  const STAGES = [
    {
      id: 'lv1',
      level: 1,
      minExp: 0,
      nextExp: 50,
      name: 'レッスン生',
      outfitName: '練習着パーカー',
      title: '見習い就活アイドル候補生',
      hint: '初期衣装（あと少しでランクアップ！）',
      img: './icons/chara/lv1.png',
      faceImg: './icons/chara/lv1_face.png',
      desc: '締切を1つ提出するかESを提出済にすると、就活ブレザー衣装にランクアップするよ！',
      lines: [
        'えへへ、就活生さんといっしょに私もがんばるんだからっ！',
        '締切を1つ提出してくれたら、私もっと可愛く変身できるよ！',
        'ノートにメモばっちり！次は何から片付けよっか？'
      ]
    },
    {
      id: 'lv2',
      level: 2,
      minExp: 50,
      nextExp: 140,
      name: 'フレッシュ候補生',
      outfitName: '就活ブレザー制服',
      title: 'やる気満々のインターン挑戦者',
      hint: 'EXP 50 で解放',
      img: './icons/chara/lv2.png',
      faceImg: './icons/chara/lv2_face.png',
      desc: 'びしっとブレザーに着替えたよ！夏インターンも説明会も全部クリアしちゃおう！',
      lines: [
        'どうどう？このブレザーとミントリボン、似合ってるかなっ！？',
        '締切より前に提出できるなんてすっごい！私も負けてられないや！',
        'タブレットでスケジュール確認OK！今日もいい感じだねっ'
      ]
    },
    {
      id: 'lv3',
      level: 3,
      minExp: 140,
      nextExp: 260,
      name: 'デビューアイドル',
      outfitName: 'ミント・ステージ衣装',
      title: 'きらめくデビューアイドル',
      hint: 'EXP 140 で解放',
      img: './icons/chara/lv3.png',
      faceImg: './icons/chara/lv3_face.png',
      desc: '念願のステージ衣装デビュー☆ ESも締切もこなすあなたを歌と笑顔で全力応援！',
      lines: [
        'じゃーん！アイドル衣装デビューだよ☆ ちゃんと見てくれてる？',
        'ESも締切も着実に進んでるね！このまま選考も突破しちゃおっ！',
        'ういんくっ☆ 今日も頑張るあなたにエールを送るよ〜！'
      ]
    },
    {
      id: 'lv4',
      level: 4,
      minExp: 260,
      nextExp: 420,
      name: 'シャイニーSSR',
      outfitName: '星空ライブドレス',
      title: '注目のトップアイドル候補',
      hint: 'EXP 260 で解放',
      img: './icons/chara/lv4.png',
      faceImg: './icons/chara/lv4_face.png',
      desc: '星降るエメラルド×ゴールドのSSRドレス！ここまでの努力がキラキラ輝いてるよ！',
      lines: [
        'わぁ…きらきらのSSR衣装になっちゃった！全部あなたのおかげだよ！',
        'ダブルピースっ✌️✨ ここまで来たら第一志望だって夢じゃないよね！',
        '面談もインターンも自信もっていこう！私がついてるからねっ'
      ]
    },
    {
      id: 'lv5',
      level: 5,
      minExp: 420,
      nextExp: null,
      name: '内定クイーン',
      outfitName: '伝説のプリンセスドレス',
      title: '最高ランク・伝説のセンター',
      hint: 'EXP 420 で最終解放',
      img: './icons/chara/lv5.png',
      faceImg: './icons/chara/lv5_face.png',
      desc: 'ティアラ＆スターワンドを携えた最高峰のステージ衣装！29卒就活の栄冠をつかもう！',
      lines: [
        '最高ランク「内定クイーン」達成！！えへへ、夢みたいだねっ✨',
        'ここまで毎日コツコツ頑張ったあなたなら、絶対どこでも輝けるよ！',
        '黄金のスターワンドで内定パワーをチャージっ👑✨'
      ]
    }
  ];

  // Stage Effects Shop (float smoothly around the 2D puni-chara!)
  const ACCESSORIES = [
    { id: 'none', name: 'シンプル', emoji: '🌿', price: 0, desc: 'すっきり素のまま表示' },
    { id: 'sparkle', name: 'シャイニー星屑', emoji: '✨', price: 20, desc: 'キラキラ輝く星のオーラ' },
    { id: 'sakura', name: 'サクラふぶき', emoji: '🌸', price: 30, desc: '春風に舞う桜の花びら' },
    { id: 'music', name: 'ライブおんぷ', emoji: '🎵', price: 45, desc: 'アイドルステージの音符' },
    { id: 'heart', name: 'ラブリーハート', emoji: '💖', price: 60, desc: 'ぷにっと可愛いハート演出' },
    { id: 'spotlight', name: '伝説スポットライト', emoji: '👑', price: 100, desc: '黄金の王冠＆ステージ光' }
  ];

  function createDefaultPet() {
    return {
      name: 'ななちゃん',
      exp: 35, // 1回の締切提出 or ES提出ですぐLv.2衣装へランクアップ体験！
      coins: 30,
      mood: 90,
      intellect: 20,
      punctuality: 25,
      streak: 2,
      onTimeCount: 2,
      esSubmitCount: 0,
      totalSwipesRight: 2,
      equippedAccessory: 'sparkle',
      ownedAccessories: ['none', 'sparkle'],
      preferredOutfitId: 'auto', // 'auto' or 'lv1'..'lv5'
      unlockedStages: ['lv1'],
      lastStageId: 'lv1',
      lastActionText: 'はじめまして！締切をスワイプ提出したりESを仕上げると、私が衣装チェンジして成長するよっ！',
      history: [
        {
          id: 'pet_init_1',
          icon: '🌟',
          text: '就活パートナー「ななちゃん（レッスン生）」が仲間入り！あと15 EXPでランクアップ！',
          exp: 35,
          coins: 30,
          time: new Date().toISOString()
        }
      ]
    };
  }

  // Seamlessly migrate legacy Tamagotchi pet data -> 2D Puni-Chara Idol data
  function normalizePet(rawPet) {
    const def = createDefaultPet();
    const p = { ...def, ...(rawPet || {}) };
    if (!p.name || p.name === 'キャリっち') p.name = 'ななちゃん';

    const exp = Number(p.exp || 0);
    const unlocked = ['lv1'];
    if (exp >= 50) unlocked.push('lv2');
    if (exp >= 140) unlocked.push('lv3');
    if (exp >= 260) unlocked.push('lv4');
    if (exp >= 420) unlocked.push('lv5');
    p.unlockedStages = unlocked;

    const validAccIds = ACCESSORIES.map((a) => a.id);
    if (!Array.isArray(p.ownedAccessories)) p.ownedAccessories = ['none', 'sparkle'];
    p.ownedAccessories = Array.from(new Set(['none', 'sparkle', ...p.ownedAccessories.filter((id) => validAccIds.includes(id))]));
    if (!validAccIds.includes(p.equippedAccessory)) p.equippedAccessory = 'sparkle';

    if (!p.preferredOutfitId || (p.preferredOutfitId !== 'auto' && !unlocked.includes(p.preferredOutfitId))) {
      p.preferredOutfitId = 'auto';
    }
    return p;
  }

  function resolveStage(pet) {
    const exp = Number(pet.exp || 0);
    if (exp < 50) return STAGES[0];
    if (exp < 140) return STAGES[1];
    if (exp < 260) return STAGES[2];
    if (exp < 420) return STAGES[3];
    return STAGES[4];
  }

  function getDisplayedStage(pet) {
    const actual = resolveStage(pet);
    if (pet.preferredOutfitId && pet.preferredOutfitId !== 'auto') {
      const found = STAGES.find((s) => s.id === pet.preferredOutfitId);
      if (found && (pet.unlockedStages || []).includes(found.id)) return found;
    }
    return actual;
  }

  function getProgressInfo(pet) {
    const stage = resolveStage(pet);
    const displayStage = getDisplayedStage(pet);
    const exp = Number(pet.exp || 0);
    if (stage.nextExp === null) {
      return { stage, displayStage, exp, pct: 100, remain: 0, isMax: true };
    }
    const span = Math.max(1, stage.nextExp - stage.minExp);
    const pct = Math.min(100, Math.max(0, Math.round(((exp - stage.minExp) / span) * 100)));
    const remain = Math.max(0, stage.nextExp - exp);
    return { stage, displayStage, exp, pct, remain, isMax: false };
  }

  function renderEffectOverlay(accId) {
    if (!accId || accId === 'none') return '';
    const map = {
      sparkle: ['✨', '⭐', '✨', '🌟'],
      sakura: ['🌸', '🌷', '🌸', '✨'],
      music: ['🎵', '🎶', '✨', '🎤'],
      heart: ['💖', '💕', '✨', '💗'],
      spotlight: ['👑', '✨', '🌟', '💎']
    };
    const icons = map[accId] || map.sparkle;
    return `
      <div class="puni-fx-layer fx-${accId}" aria-hidden="true">
        <span class="puni-fx-dot d1">${icons[0]}</span>
        <span class="puni-fx-dot d2">${icons[1]}</span>
        <span class="puni-fx-dot d3">${icons[2]}</span>
        <span class="puni-fx-dot d4">${icons[3]}</span>
      </div>
    `;
  }

  /**
   * Renders the 2D anime puni-chara sprite (full body for stage/dex/evo, face portrait for center tab orb!)
   */
  function renderCreatureSvg(stageId, opts) {
    const options = opts || {};
    const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    const mode = options.mode || 'full'; // 'full' | 'face' | 'dex'
    const isHappy = !!options.isHappy;
    const isPinch = !!options.isPinch;
    const acc = options.accessory || 'none';

    if (mode === 'face') {
      return `<img src="${stage.faceImg}" alt="${stage.name}" class="puni-face-img" draggable="false" />`;
    }

    if (mode === 'dex') {
      return `<img src="${stage.img}" alt="${stage.name}" class="puni-dex-img" draggable="false" />`;
    }

    const pinchTag = isPinch
      ? `<span class="puni-pinch-sweat" aria-hidden="true">💦</span>`
      : '';

    return `
      <div class="puni-sprite-wrap ${isHappy ? 'is-happy' : ''}">
        ${renderEffectOverlay(acc)}
        <img src="${stage.img}" alt="${stage.name}" class="puni-body-img ${isHappy ? 'is-happy' : ''}" draggable="false" />
        ${pinchTag}
      </div>
    `;
  }

  function grantReward(pet, opts) {
    const beforeStage = resolveStage(pet);
    const expGain = Number(opts.exp || 0);
    const coinGain = Number(opts.coins || 0);
    const moodGain = Number(opts.mood || 8);

    pet.exp = Math.max(0, Number(pet.exp || 0) + expGain);
    pet.coins = Math.max(0, Number(pet.coins || 0) + coinGain);
    pet.mood = Math.min(100, Math.max(15, Number(pet.mood || 85) + moodGain));

    if (opts.intellect) pet.intellect = Number(pet.intellect || 0) + opts.intellect;
    if (opts.punctuality) pet.punctuality = Number(pet.punctuality || 0) + opts.punctuality;
    if (opts.onTime) {
      pet.onTimeCount = Number(pet.onTimeCount || 0) + 1;
      pet.streak = Number(pet.streak || 0) + 1;
    }
    if (opts.esSubmit) {
      pet.esSubmitCount = Number(pet.esSubmitCount || 0) + 1;
    }
    if (opts.swipeRight) {
      pet.totalSwipesRight = Number(pet.totalSwipesRight || 0) + 1;
    }

    const afterStage = resolveStage(pet);
    if (!Array.isArray(pet.unlockedStages)) pet.unlockedStages = ['lv1'];
    STAGES.forEach((s) => {
      if (pet.exp >= s.minExp && !pet.unlockedStages.includes(s.id)) {
        pet.unlockedStages.push(s.id);
      }
    });

    const evolved = beforeStage.id !== afterStage.id;
    pet.lastStageId = afterStage.id;
    if (evolved) {
      // Automatically switch to the brand-new unlocked idol outfit!
      pet.preferredOutfitId = 'auto';
    }
    pet.lastActionText = opts.speech || (evolved
      ? `やったぁ！！「${afterStage.outfitName}」にランクアップしたよっ✨`
      : `すごいすごい！+${expGain} EXP もらっちゃった♪`);

    if (!Array.isArray(pet.history)) pet.history = [];
    pet.history.unshift({
      id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      icon: opts.icon || '✨',
      text: opts.label || '就活アクション達成！',
      exp: expGain,
      coins: coinGain,
      time: new Date().toISOString()
    });
    pet.history = pet.history.slice(0, 12);

    return {
      evolved,
      beforeStage,
      afterStage,
      expGain,
      coinGain
    };
  }

  global.CareerPet = {
    STAGES,
    ACCESSORIES,
    createDefaultPet,
    normalizePet,
    resolveStage,
    getDisplayedStage,
    getProgressInfo,
    renderCreatureSvg,
    grantReward
  };
})(window);
