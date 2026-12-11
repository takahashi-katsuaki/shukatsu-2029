/* =========================================================
   キャリパス29 — 中央タブ就活たまごっち育成エンジン「キャリっち」
   ES提出・締切厳守・面談決定にリアルタイム連動して進化・成長！
   ========================================================= */
(function (global) {
  'use strict';

  const STAGES = [
    {
      id: 'egg',
      level: 1,
      minExp: 0,
      nextExp: 50,
      name: 'ぴよたまご',
      title: '就活スタートのタマゴ',
      hint: '初期形態（あと少しでふ化！）',
      desc: '締切を1つ提出するかESを保存すると、殻を破って生まれるよ！'
    },
    {
      id: 'chick',
      level: 2,
      minExp: 50,
      nextExp: 140,
      name: 'ベビキャリ',
      title: 'ふ化したての見習いひよこ',
      hint: 'EXP 50 でふ化',
      desc: '元気いっぱい！ES重視か締切厳守かで、次の進化先が変わるよ。'
    },
    {
      id: 'owl',
      level: 3,
      minExp: 140,
      nextExp: 260,
      branch: 'es',
      name: 'ロジカルふくろう',
      title: 'ESマスター分岐進化',
      hint: 'EXP 140 ＆ ESちせいが高め',
      desc: 'たくさんのESを磨き上げた知性派！文章構成がどんどん鋭くなる。'
    },
    {
      id: 'shiba',
      level: 3,
      minExp: 140,
      nextExp: 260,
      branch: 'deadline',
      name: 'スピードしば犬',
      title: '締切厳守マスター分岐進化',
      hint: 'EXP 140 ＆ 締切ガードが高め',
      desc: '期限より前にビシッと提出する鉄壁の守り手！遅刻・提出漏れゼロ！'
    },
    {
      id: 'fox',
      level: 3,
      minExp: 140,
      nextExp: 260,
      branch: 'balance',
      name: 'スマートきつね',
      title: 'バランス型分岐進化',
      hint: 'EXP 140 ＆ バランスよく成長',
      desc: '企業研究もESも締切管理も器用にこなす、スマートな就活パートナー！'
    },
    {
      id: 'lion',
      level: 4,
      minExp: 260,
      nextExp: 420,
      name: 'エースライオン',
      title: '選考突破の頼れるエース',
      hint: 'EXP 260 で進化',
      desc: '夏インターンやWeb面談を突破する自信と実力がついた頼もしい姿！'
    },
    {
      id: 'phoenix',
      level: 5,
      minExp: 420,
      nextExp: null,
      name: '内定フェニックス',
      title: '伝説の29卒マスター',
      hint: 'EXP 420 で最終進化',
      desc: '努力の結晶！黄金の翼で志望企業の内定へ羽ばたく最終形態！！'
    }
  ];

  const ACCESSORIES = [
    { id: 'none', name: 'なし', emoji: '✨', price: 0, desc: 'そのままの自然な姿' },
    { id: 'glasses', name: 'インテリ眼鏡', emoji: '👓', price: 20, desc: 'ESの説得力が上がりそう' },
    { id: 'tie', name: '勝負ネクタイ', emoji: '👔', price: 30, desc: 'Web面談で好印象！' },
    { id: 'hat', name: '合格キャップ', emoji: '🎓', price: 45, desc: '29卒の誇りキャップ' },
    { id: 'laptop', name: '相棒ノートPC', emoji: '💻', price: 60, desc: 'ES執筆がサクサク進む' },
    { id: 'crown', name: '内定クラウン', emoji: '👑', price: 100, desc: '努力の証・黄金の王冠' }
  ];

  function createDefaultPet() {
    return {
      name: 'キャリっち',
      exp: 35, // 1回の締切提出 or ES保存ですぐ孵化体験できる設計！
      coins: 30,
      mood: 88,
      intellect: 20,
      punctuality: 25,
      streak: 2,
      onTimeCount: 2,
      esSubmitCount: 0,
      totalSwipesRight: 2,
      equippedAccessory: 'none',
      ownedAccessories: ['none'],
      unlockedStages: ['egg'],
      lastStageId: 'egg',
      lastActionText: 'はじめまして！締切をスワイプ提出したりESを書くと、ぼくが成長・進化するよ！',
      history: [
        {
          id: 'pet_init_1',
          icon: '🥚',
          text: '就活タマゴ「ぴよたまご」が誕生！あと15 EXPでふ化するよ',
          exp: 35,
          coins: 30,
          time: new Date().toISOString()
        }
      ]
    };
  }

  function resolveStage(pet) {
    const exp = Number(pet.exp || 0);
    if (exp < 50) return STAGES[0]; // egg
    if (exp < 140) return STAGES[1]; // chick
    if (exp < 260) {
      const intel = Number(pet.intellect || 0);
      const punct = Number(pet.punctuality || 0);
      if (intel >= punct + 15) return STAGES[2]; // owl
      if (punct >= intel + 15) return STAGES[3]; // shiba
      return STAGES[4]; // fox
    }
    if (exp < 420) return STAGES[5]; // lion
    return STAGES[6]; // phoenix
  }

  function getProgressInfo(pet) {
    const stage = resolveStage(pet);
    const exp = Number(pet.exp || 0);
    if (stage.nextExp === null) {
      return { stage, exp, pct: 100, remain: 0, isMax: true };
    }
    const span = Math.max(1, stage.nextExp - stage.minExp);
    const pct = Math.min(100, Math.max(0, Math.round(((exp - stage.minExp) / span) * 100)));
    const remain = Math.max(0, stage.nextExp - exp);
    return { stage, exp, pct, remain, isMax: false };
  }

  function renderAccessoryLayer(accId, stageId) {
    if (!accId || accId === 'none') return '';
    const isEgg = stageId === 'egg';
    const yOff = isEgg ? 8 : 0;
    if (accId === 'glasses') {
      return `
        <g transform="translate(0,${yOff})">
          <rect x="44" y="64" width="22" height="14" rx="5" fill="rgba(255,255,255,0.45)" stroke="#0f172a" stroke-width="3.5"/>
          <rect x="74" y="64" width="22" height="14" rx="5" fill="rgba(255,255,255,0.45)" stroke="#0f172a" stroke-width="3.5"/>
          <line x1="66" y1="71" x2="74" y2="71" stroke="#0f172a" stroke-width="3.5"/>
        </g>`;
    }
    if (accId === 'tie') {
      return `
        <g transform="translate(0,${isEgg ? 4 : 0})">
          <polygon points="70,95 63,103 70,122 77,103" fill="#e11d48" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="70" cy="96" r="5" fill="#be123c" stroke="#0f172a" stroke-width="2.5"/>
        </g>`;
    }
    if (accId === 'hat') {
      return `
        <g transform="translate(0,${isEgg ? 6 : -4})">
          <polygon points="70,14 106,27 70,39 34,27" fill="#1e293b" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
          <rect x="52" y="33" width="36" height="11" rx="3" fill="#334155" stroke="#0f172a" stroke-width="3"/>
          <line x1="98" y1="29" x2="103" y2="47" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="103" cy="49" r="4" fill="#f59e0b"/>
        </g>`;
    }
    if (accId === 'laptop') {
      return `
        <g transform="translate(88,88)">
          <rect x="0" y="0" width="34" height="23" rx="4" fill="#38bdf8" stroke="#0f172a" stroke-width="3"/>
          <rect x="5" y="5" width="24" height="13" rx="2" fill="#e0f2fe"/>
          <path d="M-5,24 L39,24 L35,31 L-1,31 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
        </g>`;
    }
    if (accId === 'crown') {
      return `
        <g transform="translate(0,${isEgg ? 4 : -6})">
          <polygon points="44,38 50,16 63,28 70,11 77,28 90,16 96,38" fill="#facc15" stroke="#0f172a" stroke-width="3.2" stroke-linejoin="round"/>
          <circle cx="70" cy="30" r="4" fill="#e11d48"/>
          <circle cx="55" cy="31" r="3" fill="#1565d8"/>
          <circle cx="85" cy="31" r="3" fill="#059669"/>
        </g>`;
    }
    return '';
  }

  function renderCreatureSvg(stageId, opts) {
    const options = opts || {};
    const size = options.size || 140;
    const acc = options.accessory || 'none';
    const isPinch = !!options.isPinch;
    const isHappy = !!options.isHappy;
    const extraCls = options.className || '';

    let bodySvg = '';
    if (stageId === 'egg') {
      bodySvg = `
        <ellipse cx="70" cy="124" rx="34" ry="8" fill="rgba(15,23,42,0.12)"/>
        <path d="M70,28 C44,28 30,62 32,90 C34,112 50,122 70,122 C90,122 106,112 108,90 C110,62 96,28 70,28 Z" fill="#fffbeb" stroke="#0f172a" stroke-width="4.5"/>
        <path d="M35,76 L50,67 L60,79 L73,65 L86,78 L105,69" fill="none" stroke="#ea580c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="55" cy="84" r="5" fill="#0f172a"/>
        <circle cx="85" cy="84" r="5" fill="#0f172a"/>
        <circle cx="53" cy="82" r="2" fill="#fff"/>
        <circle cx="83" cy="82" r="2" fill="#fff"/>
        <ellipse cx="45" cy="91" rx="6" ry="3.5" fill="#fda4af"/>
        <ellipse cx="95" cy="91" rx="6" ry="3.5" fill="#fda4af"/>
        <path d="M64,92 Q70,98 76,92" fill="none" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round"/>
      `;
    } else if (stageId === 'chick') {
      bodySvg = `
        <ellipse cx="70" cy="126" rx="36" ry="8" fill="rgba(15,23,42,0.12)"/>
        <path d="M70,32 C64,17 50,19 56,31 C60,36 66,35 70,35 C74,35 80,36 84,31 C90,19 76,17 70,32 Z" fill="#22c55e" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>
        <ellipse cx="32" cy="84" rx="14" ry="9" transform="rotate(-18 32 84)" fill="#fde047" stroke="#0f172a" stroke-width="4"/>
        <ellipse cx="108" cy="84" rx="14" ry="9" transform="rotate(18 108 84)" fill="#fde047" stroke="#0f172a" stroke-width="4"/>
        <circle cx="70" cy="78" r="41" fill="#fde047" stroke="#0f172a" stroke-width="4.5"/>
        <circle cx="55" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="85" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="53" cy="70" r="2.2" fill="#fff"/>
        <circle cx="83" cy="70" r="2.2" fill="#fff"/>
        <ellipse cx="44" cy="82" rx="7" ry="4" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="96" cy="82" rx="7" ry="4" fill="#fb7185" opacity="0.65"/>
        <polygon points="70,79 62,87 70,92 78,87" fill="#f97316" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
        <line x1="58" y1="118" x2="55" y2="126" stroke="#ea580c" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="82" y1="118" x2="85" y2="126" stroke="#ea580c" stroke-width="4.5" stroke-linecap="round"/>
      `;
    } else if (stageId === 'owl') {
      bodySvg = `
        <ellipse cx="70" cy="126" rx="38" ry="8" fill="rgba(15,23,42,0.12)"/>
        <polygon points="36,52 44,24 60,42" fill="#0d9488" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="104,52 96,24 80,42" fill="#0d9488" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="70" cy="80" rx="42" ry="43" fill="#14b8a6" stroke="#0f172a" stroke-width="4.5"/>
        <ellipse cx="70" cy="94" rx="28" ry="24" fill="#f0fdfa" stroke="#0f172a" stroke-width="3"/>
        <circle cx="54" cy="68" r="14" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>
        <circle cx="86" cy="68" r="14" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>
        <circle cx="55" cy="68" r="6" fill="#0f172a"/>
        <circle cx="85" cy="68" r="6" fill="#0f172a"/>
        <circle cx="53" cy="66" r="2.2" fill="#fff"/>
        <circle cx="83" cy="66" r="2.2" fill="#fff"/>
        <polygon points="70,74 64,83 76,83" fill="#f59e0b" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
      `;
    } else if (stageId === 'shiba') {
      bodySvg = `
        <ellipse cx="70" cy="126" rx="38" ry="8" fill="rgba(15,23,42,0.12)"/>
        <polygon points="34,58 40,22 62,44" fill="#f59e0b" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="106,58 100,22 78,44" fill="#f59e0b" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="70" cy="80" rx="43" ry="40" fill="#fb923c" stroke="#0f172a" stroke-width="4.5"/>
        <path d="M36,84 C36,68 54,68 70,74 C86,68 104,68 104,84 C104,108 88,118 70,118 C52,118 36,108 36,84 Z" fill="#fffbeb"/>
        <rect x="33" y="47" width="74" height="11" rx="5" fill="#e11d48" stroke="#0f172a" stroke-width="3"/>
        <circle cx="54" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="86" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="52" cy="70" r="2" fill="#fff"/>
        <circle cx="84" cy="70" r="2" fill="#fff"/>
        <ellipse cx="70" cy="82" rx="6" ry="4.5" fill="#0f172a"/>
        <path d="M60,91 Q70,100 80,91" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
      `;
    } else if (stageId === 'fox') {
      bodySvg = `
        <ellipse cx="70" cy="126" rx="38" ry="8" fill="rgba(15,23,42,0.12)"/>
        <path d="M100,98 C126,90 128,60 110,64 C102,66 96,76 96,92 Z" fill="#ea580c" stroke="#0f172a" stroke-width="4"/>
        <polygon points="34,58 36,20 62,42" fill="#ea580c" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="106,58 104,20 78,42" fill="#ea580c" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="70" cy="80" rx="42" ry="39" fill="#f97316" stroke="#0f172a" stroke-width="4.5"/>
        <path d="M32,80 Q70,118 108,80 C105,108 88,119 70,119 C52,119 35,108 32,80 Z" fill="#ffffff"/>
        <circle cx="54" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="86" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="52" cy="70" r="2.2" fill="#fff"/>
        <circle cx="84" cy="70" r="2.2" fill="#fff"/>
        <ellipse cx="70" cy="83" rx="5.5" ry="4" fill="#0f172a"/>
        <path d="M62,92 Q70,99 78,92" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
      `;
    } else if (stageId === 'lion') {
      bodySvg = `
        <ellipse cx="70" cy="127" rx="40" ry="8" fill="rgba(15,23,42,0.14)"/>
        <circle cx="70" cy="76" r="49" fill="#ea580c" stroke="#0f172a" stroke-width="4.5" stroke-dasharray="18 5"/>
        <circle cx="70" cy="76" r="46" fill="#ea580c" stroke="#0f172a" stroke-width="4"/>
        <circle cx="42" cy="44" r="11" fill="#fbbf24" stroke="#0f172a" stroke-width="3.5"/>
        <circle cx="98" cy="44" r="11" fill="#fbbf24" stroke="#0f172a" stroke-width="3.5"/>
        <circle cx="70" cy="77" r="35" fill="#fde68a" stroke="#0f172a" stroke-width="4"/>
        <circle cx="56" cy="71" r="5.5" fill="#0f172a"/>
        <circle cx="84" cy="71" r="5.5" fill="#0f172a"/>
        <circle cx="54" cy="69" r="2.2" fill="#fff"/>
        <circle cx="82" cy="69" r="2.2" fill="#fff"/>
        <polygon points="70,78 63,85 77,85" fill="#b45309" stroke="#0f172a" stroke-width="2.5"/>
        <path d="M60,92 Q70,101 80,92" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M44,108 Q70,118 96,108 L92,122 Q70,129 48,122 Z" fill="#1565d8" stroke="#0f172a" stroke-width="3.5"/>
      `;
    } else {
      // phoenix
      bodySvg = `
        <ellipse cx="70" cy="128" rx="42" ry="8" fill="rgba(245,158,11,0.28)"/>
        <path d="M18,74 C10,44 38,38 50,62 L44,96 C26,98 20,86 18,74 Z" fill="#f59e0b" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <path d="M122,74 C130,44 102,38 90,62 L96,96 C114,98 120,86 122,74 Z" fill="#f59e0b" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="70,16 61,40 70,35 79,40" fill="#ef4444" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="70" cy="78" r="39" fill="url(#phoenixGrad)" stroke="#0f172a" stroke-width="4.5"/>
        <circle cx="56" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="84" cy="72" r="5.5" fill="#0f172a"/>
        <circle cx="54" cy="70" r="2.4" fill="#fff"/>
        <circle cx="82" cy="70" r="2.4" fill="#fff"/>
        <polygon points="70,78 62,88 70,94 78,88" fill="#facc15" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
        <path d="M26,34 L30,42 L38,44 L30,48 L26,56 L22,48 L14,44 L22,42 Z" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
        <path d="M114,34 L118,42 L126,44 L118,48 L114,56 L110,48 L102,44 L110,42 Z" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
      `;
    }

    const pinchOverlay = isPinch
      ? `<path d="M108,42 C108,42 117,56 117,63 C117,68 113,72 108,72 C103,72 99,68 99,63 C99,56 108,42 108,42 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="3"/>`
      : '';

    const accLayer = renderAccessoryLayer(acc, stageId);
    const cls = `pet-creature-svg stage-${stageId} ${isHappy ? 'is-happy' : ''} ${extraCls}`.trim();

    return `
      <svg viewBox="0 0 140 140" width="${size}" height="${size}" class="${cls}" aria-hidden="true">
        <defs>
          <linearGradient id="phoenixGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="55%" stop-color="#fb923c"/>
            <stop offset="100%" stop-color="#e11d48"/>
          </linearGradient>
        </defs>
        ${bodySvg}
        ${accLayer}
        ${pinchOverlay}
      </svg>
    `;
  }

  /**
   * Award real job-hunting progress to the Tamagotchi pet and return evolution result!
   */
  function grantReward(pet, opts) {
    const beforeStage = resolveStage(pet);
    const expGain = Number(opts.exp || 0);
    const coinGain = Number(opts.coins || 0);
    const moodGain = Number(opts.mood || 8);

    pet.exp = Math.max(0, Number(pet.exp || 0) + expGain);
    pet.coins = Math.max(0, Number(pet.coins || 0) + coinGain);
    pet.mood = Math.min(100, Math.max(15, Number(pet.mood || 80) + moodGain));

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
    if (!Array.isArray(pet.unlockedStages)) pet.unlockedStages = ['egg'];
    if (!pet.unlockedStages.includes(afterStage.id)) {
      pet.unlockedStages.push(afterStage.id);
    }

    const evolved = beforeStage.id !== afterStage.id;
    pet.lastStageId = afterStage.id;
    pet.lastActionText = opts.speech || (evolved
      ? `やったー！「${afterStage.name}」に進化したよ！！`
      : `すごい！+${expGain} EXP もらったよ！`);

    if (!Array.isArray(pet.history)) pet.history = [];
    pet.history.unshift({
      id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      icon: opts.icon || '⭐',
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
    resolveStage,
    getProgressInfo,
    renderCreatureSvg,
    grantReward
  };
})(window);
