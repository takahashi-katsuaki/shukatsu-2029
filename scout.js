/**
 * キャリパス29 — 企業自動検索 ＆ URLライブ締切・マイページ・ES自動解析エンジン
 * - 50社以上の29卒主要企業データベース（公式採用・マイページ・インターン/説明会URL＋頻出ES設問）
 * - カタログ外企業も日本語Wikipedia API + ライブWebリーダーで公式URLを自動探索
 * - 任意のURL（公式採用・説明会・裏ルートURL等）をライブ解析し、締切日時・残り期間・関連URL・ES設問を自動抽出
 */
(() => {
  'use strict';

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toHiragana(str) {
    return String(str || '').replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
  }

  function normalizeQuery(str) {
    return toHiragana(
      String(str || '')
        .trim()
        .toLowerCase()
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
        .replace(/株式会社|\(株\)|（株）|合同会社|\s+|・|＆|&/g, '')
    );
  }

  function normalizeUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
    return '';
  }

  function futureOffsetISO(daysFromNow, hour = 23, min = 59) {
    const d = new Date(Date.now() + daysFromNow * 86400 * 1000);
    d.setHours(hour, min, 0, 0);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  // Industry-specific ES question templates (used when creating a company folder so ES is NEVER empty)
  const INDUSTRY_ES_TEMPLATES = {
    'IT・Web': [
      { prompt: '学生時代に力を入れた取り組み（開発・研究・企画など）と工夫した点を教えてください。', limit: 400 },
      { prompt: '当社で挑戦したいこと・つくりたい価値を教えてください。', limit: 400 }
    ],
    '外資コンサル': [
      { prompt: 'これまでで最も困難だった課題と、どのように構造化して解決したか教えてください。', limit: 400 },
      { prompt: 'コンサルティング業界および当社を志望する理由を教えてください。', limit: 400 }
    ],
    'SIer・コンサル': [
      { prompt: '周囲と協力して目標を達成した経験（課題・行動・結果）を教えてください。', limit: 400 },
      { prompt: 'ITやコンサルティングを通じて社会で実現したいことを教えてください。', limit: 400 }
    ],
    '総合商社': [
      { prompt: '学生時代に最も力を入れて取り組んだこと（チームでの役割・成果）を教えてください。', limit: 400 },
      { prompt: '当社のビジネスフィールドであなたが挑戦したいことを教えてください。', limit: 400 },
      { prompt: 'あなたらしさが表れているエピソードを自由に表現してください。', limit: 300 }
    ],
    '金融・銀行': [
      { prompt: '学生時代に主体的に行動し、周囲に良い影響を与えた経験を教えてください。', limit: 400 },
      { prompt: '金融業界の中で当社を志望する理由と実現したいキャリアを教えてください。', limit: 400 }
    ],
    '証券・保険': [
      { prompt: '高い目標を掲げて粘り強く挑戦した経験を教えてください。', limit: 400 },
      { prompt: '当社のインターン・選考に参加したい理由を教えてください。', limit: 400 }
    ],
    'メーカー・自動車': [
      { prompt: '現在取り組んでいる研究・学業テーマ、またはものづくりへのこだわりを教えてください。', limit: 400 },
      { prompt: 'モビリティ・製造業の未来に対して当社で挑戦したいことを教えてください。', limit: 400 }
    ],
    'メーカー・電機': [
      { prompt: '大学での専攻・研究内容（または力を入れたプロジェクト）をわかりやすく説明してください。', limit: 400 },
      { prompt: '当社の技術・事業を活かして解決したい社会課題を教えてください。', limit: 400 }
    ],
    '半導体・精密': [
      { prompt: '専門分野・研究で直面した技術的課題とアプローチ方法を教えてください。', limit: 400 },
      { prompt: 'グローバル市場で当社がさらに成長するために貢献したいことを教えてください。', limit: 400 }
    ],
    'ゲーム・エンタメ': [
      { prompt: 'あなたがこれまでに最も夢中になったエンタメ体験と、その魅力の分析を教えてください。', limit: 400 },
      { prompt: '当社でつくりたい体験・企画、または活かしたい強みを教えてください。', limit: 400 }
    ],
    '通信・インフラ': [
      { prompt: 'チームで異なる意見を調整しながら成果を出した経験を教えてください。', limit: 400 },
      { prompt: '社会インフラを支える当社で今後挑戦したいテーマを教えてください。', limit: 400 }
    ],
    '広告・メディア': [
      { prompt: 'あなたならではの視点やアイデアで周囲を動かした経験を教えてください。', limit: 400 },
      { prompt: '最近心を動かされた広告・コンテンツとその理由を教えてください。', limit: 300 }
    ],
    '食品・消費財': [
      { prompt: '生活者の視点に立って工夫・改善した経験を教えてください。', limit: 400 },
      { prompt: '当社の商品・ブランドを通じて届けたい価値を教えてください。', limit: 400 }
    ],
    '不動産・デベロッパー': [
      { prompt: '多くの関係者を巻き込み、長期的な目標をやり遂げた経験を教えてください。', limit: 400 },
      { prompt: 'まちづくり・空間創造を通じてあなたが実現したい未来を教えてください。', limit: 400 }
    ],
    '航空・鉄道': [
      { prompt: '安全や信頼を守るために責任感を持って取り組んだ経験を教えてください。', limit: 400 },
      { prompt: '当社を志望する理由と、お客様へ届けたい価値を教えてください。', limit: 400 }
    ],
    '志望業界': [
      { prompt: '学生時代に最も力を入れたこと（ガクチカ）を教えてください。', limit: 400 },
      { prompt: '当社を志望する理由・インターンで学びたいことを教えてください。', limit: 400 }
    ]
  };

  // Verified major 29卒 companies catalog (official recruiting, MyPage/entry & internship/event URLs)
  const COMPANY_CATALOG = [
    // --- IT・Web ---
    {
      name: '株式会社メルカリ',
      aliases: ['メルカリ', 'mercari', 'めるかり'],
      industry: 'IT・Web',
      url: 'https://careers.mercari.com/students/',
      mypageUrl: 'https://careers.mercari.com/students/',
      eventUrl: 'https://careers.mercari.com/students/',
      memo: 'エンジニア・PM・ビジネス職でサマーインターン＆就業型プログラムを実施。GitHub/ポートフォリオ提出枠あり。'
    },
    {
      name: '株式会社サイバーエージェント',
      aliases: ['サイバーエージェント', 'サイバー', 'CA', 'cyberagent', 'さいばー'],
      industry: 'IT・Web',
      url: 'https://www.cyberagent.co.jp/careers/',
      mypageUrl: 'https://www.cyberagent.co.jp/careers/students/',
      eventUrl: 'https://www.cyberagent.co.jp/careers/students/tech/',
      memo: 'ビジネス・技術・クリエイターの3コース。プロトスプリントやドラフト型インターンが人気。'
    },
    {
      name: 'LINEヤフー株式会社',
      aliases: ['LINEヤフー', 'ラインヤフー', 'ヤフー', 'LINE', 'yahoo', 'lycorp', 'らいん'],
      industry: 'IT・Web',
      url: 'https://www.lycorp.co.jp/ja/recruit/newgrads/',
      mypageUrl: 'https://www.lycorp.co.jp/ja/recruit/newgrads/',
      eventUrl: 'https://www.lycorp.co.jp/ja/recruit/newgrads/',
      memo: 'エンジニア・ビジネス・デザイナー職で就業型インターンを実施。早期からマイページ登録が必須。'
    },
    {
      name: '楽天グループ株式会社',
      aliases: ['楽天', '楽天グループ', 'rakuten', 'らくてん'],
      industry: 'IT・Web',
      url: 'https://corp.rakuten.co.jp/careers/graduates/',
      mypageUrl: 'https://corp.rakuten.co.jp/careers/graduates/',
      eventUrl: 'https://corp.rakuten.co.jp/careers/graduates/',
      memo: 'ビジネス職・エンジニア職の募集。TOEICスコア（800点目安）の準備も並行して進める。'
    },
    {
      name: '株式会社リクルート',
      aliases: ['リクルート', 'recruit', 'りくるーと'],
      industry: 'IT・Web',
      url: 'https://www.recruit.co.jp/employment/students/',
      mypageUrl: 'https://www.recruit.co.jp/employment/students/',
      eventUrl: 'https://www.recruit.co.jp/employment/students/internship/',
      memo: 'KIKAI・THE STORMING・就業型エンジニア/データインターンなど有給・選考直結プログラム多数。'
    },
    {
      name: '株式会社ディー・エヌ・エー（DeNA）',
      aliases: ['DeNA', 'ディーエヌエー', 'でぃーえぬえー'],
      industry: 'IT・Web',
      url: 'https://student.dena.com/',
      mypageUrl: 'https://student.dena.com/',
      eventUrl: 'https://student.dena.com/',
      memo: 'サマーインターン（ビジネス・エンジニア・ゲーム企画）は夏前締切が多いので早めの確認がカギ。'
    },
    {
      name: 'サイボウズ株式会社',
      aliases: ['サイボウズ', 'cybozu', 'さいぼうず'],
      industry: 'IT・Web',
      url: 'https://cybozu.co.jp/recruit/entry/newgrad/',
      mypageUrl: 'https://cybozu.co.jp/recruit/entry/newgrad/',
      eventUrl: 'https://cybozu.co.jp/recruit/',
      memo: 'チームワークあふれる社会が理念。ポテンシャル採用やエンジニア実践型インターンあり。'
    },
    {
      name: '株式会社マネーフォワード',
      aliases: ['マネーフォワード', 'マネフォ', 'moneyforward', 'MF'],
      industry: 'IT・Web',
      url: 'https://recruit.moneyforward.com/students',
      mypageUrl: 'https://moneyforward-recruit.snar.jp/index.aspx',
      eventUrl: 'https://recruit.moneyforward.com/students',
      memo: 'SaaS・Fintech領域。ビジネス職・エンジニア職ともにマイページからイベント予約。'
    },
    {
      name: 'Sansan株式会社',
      aliases: ['Sansan', 'サンサン', 'さんさん'],
      industry: 'IT・Web',
      url: 'https://jp.corp-sansan.com/recruit/newgrads/',
      mypageUrl: 'https://jp.corp-sansan.com/recruit/newgrads/',
      eventUrl: 'https://jp.corp-sansan.com/recruit/newgrads/',
      memo: 'ビジネス職・エンジニア職・研究開発職。短期集中サマーインターンから早期選考ルートあり。'
    },
    {
      name: '株式会社MIXI',
      aliases: ['MIXI', 'ミクシィ', 'みくしぃ'],
      industry: 'IT・Web',
      url: 'https://mixigroup-recruit.mixi.co.jp/',
      mypageUrl: 'https://mixigroup-recruit.mixi.co.jp/',
      eventUrl: 'https://mixigroup-recruit.mixi.co.jp/',
      memo: 'デジタルエンタメ・スポーツ・ライフスタイル事業。職種別エントリー＆実践型インターン。'
    },
    {
      name: 'Google（グーグル合同会社）',
      aliases: ['Google', 'グーグル', 'ぐーぐる'],
      industry: 'IT・Web',
      url: 'https://careers.google.com/stories/google-internship-faqs/',
      mypageUrl: 'https://www.google.com/about/careers/applications/',
      eventUrl: 'https://careers.google.com/stories/google-internship-faqs/',
      memo: 'STEP / SWE / Businessインターンは英文レジュメ＆コーディング面接対策が必要。募集開始が非常に早い。'
    },
    {
      name: 'Amazonジャパン（アマゾンジャパン）',
      aliases: ['Amazon', 'アマゾン', 'AWS', 'あまぞん'],
      industry: 'IT・Web',
      url: 'https://www.amazon.jobs/teams/internships-for-students',
      mypageUrl: 'https://www.amazon.jobs/jp',
      eventUrl: 'https://www.amazon.jobs/teams/internships-for-students',
      memo: 'Leadership Principles（OLP）に沿ったエピソード整理が必須。AWS・総合職・SDEコースあり。'
    },
    {
      name: '日本マイクロソフト株式会社',
      aliases: ['Microsoft', 'マイクロソフト', 'MS', 'まいくろそふと'],
      industry: 'IT・Web',
      url: 'https://careers.microsoft.com/v2/global/en/exploremicrosoft',
      mypageUrl: 'https://careers.microsoft.com/students/us/en',
      eventUrl: 'https://careers.microsoft.com/v2/global/en/exploremicrosoft',
      memo: '外資ITの中でも早期募集。技術営業・SE・コンサルタント・エンジニア職の募集をチェック。'
    },

    // --- コンサル・SIer ---
    {
      name: '野村総合研究所（NRI）',
      aliases: ['NRI', '野村総合研究所', '野村総研', 'のむらそうけん'],
      industry: 'SIer・コンサル',
      url: 'https://www.nri.com/jp/career/',
      mypageUrl: 'https://www.nri.com/jp/career/',
      eventUrl: 'https://www.nri.com/jp/career/',
      memo: '5daysインターン（経営コンサル・ITソリューション）は本選考直結の重要ステップ。'
    },
    {
      name: 'アクセンチュア株式会社',
      aliases: ['アクセンチュア', 'accenture', 'あくせんちゅあ'],
      industry: '外資コンサル',
      url: 'https://www.accenture.com/jp-ja/careers',
      mypageUrl: 'https://www.accenture.com/jp-ja/careers/local/students',
      eventUrl: 'https://www.accenture.com/jp-ja/careers/local/students',
      memo: 'ビジネスコンサル・デジタル・エンジニア・戦略の複数コース。玉手箱とケース対策が重要。'
    },
    {
      name: 'デロイト トーマツ コンサルティング',
      aliases: ['デロイト', 'DTC', 'deloitte', 'でろいと'],
      industry: '外資コンサル',
      url: 'https://www.deloitte.com/jp/ja/careers/deloitte-tohmatsu-consulting-students.html',
      mypageUrl: 'https://www.deloitte.com/jp/ja/careers/deloitte-tohmatsu-consulting-students.html',
      eventUrl: 'https://www.deloitte.com/jp/ja/careers/deloitte-tohmatsu-group-students.html',
      memo: 'Big4最大規模。サマー・秋冬インターンから早期選考あり。Webテスト＋GD/ケース面接。'
    },
    {
      name: 'PwCコンサルティング合同会社',
      aliases: ['PwC', 'ピーダブリューシー', 'Strategy&', 'ぴーだぶりゅーしー'],
      industry: '外資コンサル',
      url: 'https://www.pwc.com/jp/ja/careers/consulting/campus.html',
      mypageUrl: 'https://www.pwc.com/jp/ja/careers/consulting/campus.html',
      eventUrl: 'https://www.pwc.com/jp/ja/careers/business-transformation/campus/guideline.html',
      memo: 'ビジネスコンサル・デジタルコンサル・Strategy&の枠。夏〜秋のインターン参加が王道。'
    },
    {
      name: 'アビームコンサルティング株式会社',
      aliases: ['アビーム', 'ABeam', 'あびーむ'],
      industry: 'SIer・コンサル',
      url: 'https://www.abeam.com/jp/ja/recruit/newgrad/',
      mypageUrl: 'https://www.abeam.com/jp/ja/recruit/newgrad/',
      eventUrl: 'https://www.abeam.com/jp/ja/recruit/',
      memo: '日本発グローバルコンサル。戦略・IT・デジタルのコース別インターンと説明会を定期開催。'
    },
    {
      name: '株式会社ベイカレント',
      aliases: ['ベイカレント', 'baycurrent', 'べいかれんと'],
      industry: '外資コンサル',
      url: 'https://www.baycurrent.co.jp/careers/newgraduate/',
      mypageUrl: 'https://www.baycurrent.co.jp/careers/newgraduate/',
      eventUrl: 'https://www.baycurrent.co.jp/careers/',
      memo: '総合コンサル急成長企業。論理的思考力を問うケース・面接対策がポイント。'
    },
    {
      name: 'マッキンゼー・アンド・カンパニー',
      aliases: ['マッキンゼー', 'McKinsey', 'まっきんぜー'],
      industry: '外資コンサル',
      url: 'https://www.mckinsey.com/jp/careers/application-method',
      mypageUrl: 'https://www.mckinsey.com/jp/careers/application-method',
      eventUrl: 'https://www.mckinsey.com/careers/students/undergraduate-degree',
      memo: '戦略コンサル最高峰。Solve（問題解決ゲーム）＋ケース面接対策が必須。春〜夏が超早期。'
    },
    {
      name: 'ボストン コンサルティング グループ（BCG）',
      aliases: ['BCG', 'ボストンコンサルティング', 'ぼすとん'],
      industry: '外資コンサル',
      url: 'https://careers.bcg.com/global/en/internship-opportunities',
      mypageUrl: 'https://careers.bcg.com/global/en/early-careers',
      eventUrl: 'https://careers.bcg.com/global/en/internship-opportunities',
      memo: '戦略コンサル。サマー・ウィンタージョブ経由での内定比率が高い。'
    },
    {
      name: '株式会社NTTデータ',
      aliases: ['NTTデータ', 'NTTDATA', 'エヌティティデータ', 'でーた'],
      industry: 'SIer・コンサル',
      url: 'https://nttdata-recruit.com/',
      mypageUrl: 'https://www.nttdata.com/global/ja/recruit/',
      eventUrl: 'https://nttdata-recruit.com/',
      memo: '国内SIer最大手。夏・冬の5daysワークショップ参加で優遇・早期選考ルートあり。'
    },
    {
      name: '日本IBM株式会社',
      aliases: ['IBM', '日本IBM', 'あいびーえむ'],
      industry: 'SIer・コンサル',
      url: 'https://www.ibm.com/jp-ja/careers/career-opportunities',
      mypageUrl: 'https://www.ibm.com/jp-ja/careers/career-opportunities',
      eventUrl: 'https://www.ibm.com/jp-ja/careers/career-opportunities',
      memo: 'コンサル・ITスペシャリスト・データサイエンティスト・営業など職種別採用＆インターン。'
    },
    {
      name: '日本電気株式会社（NEC）',
      aliases: ['NEC', '日本電気', 'えぬいーしー'],
      industry: 'SIer・コンサル',
      url: 'https://group.nec/global/ja/recruit/nec-newgraduate/recruitinfo',
      mypageUrl: 'https://group.nec/global/ja/recruit/nec-newgraduate/recruitinfo',
      eventUrl: 'https://group.nec/global/ja/recruit/nec-newgraduate/recruitinfo',
      memo: 'ジョブマッチング型インターンが豊富。研究開発・SE・ビジネスコースあり。'
    },
    {
      name: '富士通株式会社',
      aliases: ['富士通', 'Fujitsu', 'ふじつう'],
      industry: 'SIer・コンサル',
      url: 'https://fujitsu.recruiting.jp.fujitsu.com/recruit/',
      mypageUrl: 'https://fujitsu.recruiting.jp.fujitsu.com/recruit/',
      eventUrl: 'https://fujitsu.recruiting.jp.fujitsu.com/recruit/',
      memo: 'コース別採用（ビジネスプロデューサー・SE・研究開発など）。夏〜冬のインターンが充実。'
    },

    // --- 総合商社 ---
    {
      name: '三菱商事株式会社',
      aliases: ['三菱商事', 'MC', 'みつびししょうじ'],
      industry: '総合商社',
      url: 'https://www.career-mc.com/newgraduate/',
      mypageUrl: 'https://www.career-mc.com/',
      eventUrl: 'https://www.career-mc.com/newgraduate/',
      memo: '五大商社筆頭。夏・冬インターン＋マイページ限定セミナーは倍率が高いため締切厳守！'
    },
    {
      name: '三井物産株式会社',
      aliases: ['三井物産', '物産', 'mitsui', 'みついぶっさん'],
      industry: '総合商社',
      url: 'https://career.mitsui.com/',
      mypageUrl: 'https://career.mitsui.com/',
      eventUrl: 'https://career.mitsui.com/internship/',
      memo: '「挑戦と創造」。夏・冬インターンおよび本選考ESは個性の深掘りが重視される。'
    },
    {
      name: '伊藤忠商事株式会社',
      aliases: ['伊藤忠', '伊藤忠商事', 'itochu', 'いとうちゅう'],
      industry: '総合商社',
      url: 'https://career.itochu.co.jp/student/',
      mypageUrl: 'https://career.itochu.co.jp/student/',
      eventUrl: 'https://career.itochu.co.jp/student/',
      memo: '非資源分野に圧倒的強み。インターン・キャリアイベントはマイページ登録者へ先行案内。'
    },
    {
      name: '住友商事株式会社',
      aliases: ['住友商事', '住商', 'sumitomo', 'すみともしょうじ'],
      industry: '総合商社',
      url: 'https://sumitomocorp-recruiting.com/',
      mypageUrl: 'https://www.sumitomocorp.com/ja/jp/employ/01',
      eventUrl: 'https://sumitomocorp-recruiting.com/',
      memo: '総合職・基幹職。マイページオープン後すぐにイベント予約枠が埋まりやすい。'
    },
    {
      name: '丸紅株式会社',
      aliases: ['丸紅', 'marubeni', 'まるべに'],
      industry: '総合商社',
      url: 'https://www.marubeni.com/jp/recruit/',
      mypageUrl: 'https://www.marubeni.com/jp/recruit/',
      eventUrl: 'https://www.marubeni.com/jp/recruit/',
      memo: '「とがった個」を重視。インターンシップ＆社員座談会の案内をマイページで管理。'
    },

    // --- 金融・銀行・証券・損保 ---
    {
      name: '株式会社三菱UFJ銀行',
      aliases: ['三菱UFJ銀行', 'MUFG', 'UFJ', 'みつびしゆーえふじぇい'],
      industry: '金融・銀行',
      url: 'https://www.saiyo.bk.mufg.jp/',
      mypageUrl: 'https://www.bk.mufg.jp/saiyo/index.html',
      eventUrl: 'https://www.saiyo.bk.mufg.jp/',
      memo: 'メガバンク筆頭。夏・冬の5daysインターン参加で早期選考・リクルーター面談につながる。'
    },
    {
      name: '株式会社三井住友銀行（SMBC）',
      aliases: ['三井住友銀行', 'SMBC', 'みついすみともぎんこう'],
      industry: '金融・銀行',
      url: 'https://www.smbc.co.jp/recruit/',
      mypageUrl: 'https://www.smbc.co.jp/recruit/',
      eventUrl: 'https://www.smbc.co.jp/recruit/',
      memo: '挑戦的な社風。部門別インターン・オープンカンパニーの締切を早めにチェック。'
    },
    {
      name: 'みずほフィナンシャルグループ',
      aliases: ['みずほ', 'みずほ銀行', 'mizuho'],
      industry: '金融・銀行',
      url: 'https://www.mizuho-fg.co.jp/saiyou/group/recruit/index.html',
      mypageUrl: 'https://www.mizuho-fg.co.jp/saiyou/group/recruit/index.html',
      eventUrl: 'https://www.mizuho-fg.co.jp/saiyou/group/recruit/index.html',
      memo: '銀行・信託・証券一体型のOne MIZUHO。コース別インターン多数。'
    },
    {
      name: '野村證券株式会社',
      aliases: ['野村證券', '野村証券', 'nomura', 'のむらしょうけん'],
      industry: '証券・保険',
      url: 'https://www.nomura-recruit.jp/newgraduate/',
      mypageUrl: 'https://www.nomura-recruit.jp/',
      eventUrl: 'https://www.nomura-recruit.jp/newgraduate/',
      memo: 'IB（投資銀行）・GM・ウェルス・リサーチの部門別インターンが超人気＆締切早め。'
    },
    {
      name: '東京海上日動火災保険株式会社',
      aliases: ['東京海上日動', '東京海上', 'トキオ', 'tokiomarine', 'とうきょうかいじょう'],
      industry: '証券・保険',
      url: 'https://www.saiyou.tokiomarine-nichido.co.jp/',
      mypageUrl: 'https://www.saiyou.tokiomarine-nichido.co.jp/',
      eventUrl: 'https://www.saiyou.tokiomarine-nichido.co.jp/',
      memo: '損保トップ。夏・冬インターンは5days実践型で、参加者の優遇ルートが非常に強力。'
    },

    // --- メーカー・自動車・電機・半導体 ---
    {
      name: 'トヨタ自動車株式会社',
      aliases: ['トヨタ', 'トヨタ自動車', 'toyota', 'とよた'],
      industry: 'メーカー・自動車',
      url: 'https://recruit.toyota/',
      mypageUrl: 'https://global.toyota/jp/careers/',
      eventUrl: 'https://recruit.toyota/',
      memo: '技術職・事務職・ソフトウェア職。夏インターンは職場受入型・ワークショップ型があり締切に注意。'
    },
    {
      name: 'ソニーグループ株式会社',
      aliases: ['ソニー', 'ソニーグループ', 'sony', 'そにー'],
      industry: 'メーカー・電機',
      url: 'https://www.sony.com/ja/SonyInfo/Jobs/',
      mypageUrl: 'https://www.sony.com/ja/SonyInfo/Jobs/',
      eventUrl: 'https://www.sony.com/ja/SonyInfo/Jobs/',
      memo: '職場密着インターン（AI・クラウド・ハード・ビジネス）は正午締切が多いので要注意！'
    },
    {
      name: '株式会社キーエンス',
      aliases: ['キーエンス', 'keyence', 'きーえんす'],
      industry: 'メーカー・電機',
      url: 'https://www.keyence-jobs.jp/',
      mypageUrl: 'https://www.keyence-jobs.jp/',
      eventUrl: 'https://www.keyence-jobs.jp/',
      memo: '高収益センサー・FA大手。夏・秋インターン、説得面接・事実ベース深掘り対策がカギ。'
    },
    {
      name: '株式会社日立製作所',
      aliases: ['日立', '日立製作所', 'hitachi', 'ひたち'],
      industry: 'メーカー・電機',
      url: 'https://www.hitachi.com/ja-jp/recruit/opportunities/newgraduate/',
      mypageUrl: 'https://www.hitachi.com/ja-jp/recruit/',
      eventUrl: 'https://www.hitachi.com/ja-jp/recruit/',
      memo: 'ジョブ型インターン（Lumada/デジタル・研究開発・ビジネス）の募集テーマが豊富。'
    },
    {
      name: 'パナソニックグループ',
      aliases: ['パナソニック', 'panasonic', 'ぱなそにっく'],
      industry: 'メーカー・電機',
      url: 'https://recruit.jpn.panasonic.com/newgrads/',
      mypageUrl: 'https://recruit.jpn.panasonic.com/',
      eventUrl: 'https://recruit.jpn.panasonic.com/newgrads/',
      memo: '事業会社別・職種別の選考コース。技術・事務ともに職場体験インターンあり。'
    },
    {
      name: '本田技研工業株式会社（Honda）',
      aliases: ['ホンダ', 'Honda', '本田技研工業', 'ほんだ'],
      industry: 'メーカー・自動車',
      url: 'https://www.honda.co.jp/jobs/',
      mypageUrl: 'https://www.honda.co.jp/jobs/',
      eventUrl: 'https://www.honda.co.jp/jobs/',
      memo: 'モビリティ・電動化・ロボティクス。技術系・事務系ともに現場密着インターンを開催。'
    },
    {
      name: '株式会社デンソー',
      aliases: ['デンソー', 'denso', 'でんそー'],
      industry: 'メーカー・自動車',
      url: 'https://careers.denso.com/graduate/',
      mypageUrl: 'https://careers.denso.com/',
      eventUrl: 'https://careers.denso.com/graduate/',
      memo: '世界トップ級の自動車部品・ソフト開発。夏・冬の仕事体験ワークショップを随時開催。'
    },
    {
      name: '三菱電機株式会社',
      aliases: ['三菱電機', 'MELCO', 'みつびしでんき'],
      industry: 'メーカー・電機',
      url: 'https://www.mitsubishielectric.co.jp/saiyo/graduates/index.html',
      mypageUrl: 'https://www.mitsubishielectric.co.jp/saiyo/graduates/index.html',
      eventUrl: 'https://www.mitsubishielectric.co.jp/saiyo/graduates/index.html',
      memo: '重電・宇宙・FA・半導体など12事業分野。技術系・事務系インターン多数。'
    },
    {
      name: '三菱重工業株式会社',
      aliases: ['三菱重工', '三菱重工業', 'MHI', 'みつびしじゅうこう'],
      industry: 'メーカー・電機',
      url: 'https://www.mhi.com/jp/recruit/shinsotsu',
      mypageUrl: 'https://www.mhi.com/jp/recruit/shinsotsu/entry/mypage',
      eventUrl: 'https://www.mhi.com/jp/recruit/shinsotsu',
      memo: 'エナジー・航空宇宙・防衛・プラント。専用マイページからインターン・見学会に応募。'
    },
    {
      name: 'キヤノン株式会社',
      aliases: ['キヤノン', 'キャノン', 'canon', 'きゃのん'],
      industry: 'メーカー・電機',
      url: 'https://global.canon/ja/employ/new/',
      mypageUrl: 'https://global.canon/ja/employ/new/',
      eventUrl: 'https://global.canon/ja/employ/new/',
      memo: '光学・メディカル・産業機器・ソフトウェア。技術職・事務職のインターンを開催。'
    },
    {
      name: '株式会社村田製作所',
      aliases: ['村田製作所', 'ムラタ', 'murata', 'むらた'],
      industry: '半導体・精密',
      url: 'https://recruit.murata.com/ja-jp/',
      mypageUrl: 'https://recruit.murata.com/ja-jp/freshers/managerial/outline/',
      eventUrl: 'https://recruit.murata.com/ja-jp/',
      memo: '世界トップシェア電子部品メーカー。京都・東京拠点でのインターンシップ＆技術座談会あり。'
    },
    {
      name: '東京エレクトロン株式会社（TEL）',
      aliases: ['東京エレクトロン', 'TEL', 'とうきょうえれくとろん'],
      industry: '半導体・精密',
      url: 'https://tel-special.com/',
      mypageUrl: 'https://tel-special.com/',
      eventUrl: 'https://tel-special.com/',
      memo: '世界有数の半導体製造装置メーカー。職種別・現場体感型インターン＆Webセミナー開催中。'
    },

    // --- ゲーム・エンタメ ---
    {
      name: '任天堂株式会社',
      aliases: ['任天堂', 'ニンテンドー', 'nintendo', 'にんてんどう'],
      industry: 'ゲーム・エンタメ',
      url: 'https://www.nintendo.co.jp/jobs/recruit/event/index.html',
      mypageUrl: 'https://www.nintendo.co.jp/jobs/',
      eventUrl: 'https://www.nintendo.co.jp/jobs/recruit/event/index.html',
      memo: '理工系・デザイン系・サウンド系・制作企画系・事務系。インターン＆説明会情報は公式採用で随時公開。'
    },
    {
      name: '株式会社バンダイナムコエンターテインメント',
      aliases: ['バンダイナムコ', 'バンナム', 'BNE', 'ばんなむ'],
      industry: 'ゲーム・エンタメ',
      url: 'https://www.bandainamcoent.co.jp/job/grad/',
      mypageUrl: 'https://www.bandainamcoent.co.jp/job/grad/recruit/information/',
      eventUrl: 'https://www.bandainamcoent.co.jp/job/grad/news/',
      memo: 'お仕事ミライ研究所（夏オープンカンパニー）＆ES・動画提出あり。締切は正午12:00が多い。'
    },
    {
      name: '株式会社カプコン',
      aliases: ['カプコン', 'capcom', 'かぷこん'],
      industry: 'ゲーム・エンタメ',
      url: 'https://www.capcom.co.jp/recruit/guidelines/graduate/',
      mypageUrl: 'https://www.capcom.co.jp/recruit/',
      eventUrl: 'https://www.capcom.co.jp/recruit/guidelines/graduate/',
      memo: 'ゲーム開発職（企画・プログラマー・アーティスト）＆総合職。作品提出や会社説明会をチェック。'
    },

    // --- 通信・広告・消費財・インフラ ---
    {
      name: 'KDDI株式会社',
      aliases: ['KDDI', 'au', 'けーでぃーでぃーあい'],
      industry: '通信・インフラ',
      url: 'https://career.kddi.com/',
      mypageUrl: 'https://career.kddi.com/',
      eventUrl: 'https://career.kddi.com/',
      memo: 'OPENコース・WILLコース（職種別）。5daysインターン参加で早期選考案内あり。'
    },
    {
      name: 'ソフトバンク株式会社',
      aliases: ['ソフトバンク', 'SoftBank', 'SB', 'そふとばんく'],
      industry: '通信・インフラ',
      url: 'https://www.softbank.jp/recruit/graduate/',
      mypageUrl: 'https://www.softbank.jp/recruit/graduate/recruit/flow/',
      eventUrl: 'https://www.softbank.jp/recruit/graduate/',
      memo: '総合職・エンジニア・データサイエンティスト。インターン「SBインターン」は複数テーマで開催。'
    },
    {
      name: '株式会社NTTドコモ',
      aliases: ['NTTドコモ', 'ドコモ', 'docomo', 'どこも'],
      industry: '通信・インフラ',
      url: 'https://information.nttdocomo-fresh.jp/fresh/',
      mypageUrl: 'https://information.nttdocomo-fresh.jp/fresh/',
      eventUrl: 'https://information.nttdocomo-fresh.jp/fresh/',
      memo: 'ビジネス・エンジニア・研究開発。夏〜冬の5daysインターンが本選考に直結しやすい。'
    },
    {
      name: '株式会社電通',
      aliases: ['電通', 'dentsu', 'でんつう'],
      industry: '広告・メディア',
      url: 'https://www.dentsu.co.jp/careers/',
      mypageUrl: 'https://www.dentsu.co.jp/careers/',
      eventUrl: 'https://www.dentsu.co.jp/careers/',
      memo: 'アイデアとテクノロジーのインターン（Dentsu Lab等）や本選考ESは独自性が問われる。'
    },
    {
      name: '株式会社博報堂',
      aliases: ['博報堂', 'hakuhodo', 'はくほうどう'],
      industry: '広告・メディア',
      url: 'https://hakusuku.jp/recruit/',
      mypageUrl: 'https://hakusuku.jp/recruit/information/entry/',
      eventUrl: 'https://hakusuku.jp/recruit/',
      memo: '「粒ぞろいより粒ちがい」。Personal Core Sheet（ES）＋AI面談・インターン選考あり。'
    },
    {
      name: 'サントリーホールディングス株式会社',
      aliases: ['サントリー', 'suntory', 'さんとりー'],
      industry: '食品・消費財',
      url: 'https://www.suntory.co.jp/recruit/fresh/',
      mypageUrl: 'https://www.suntory.co.jp/recruit/',
      eventUrl: 'https://www.suntory.co.jp/recruit/fresh/',
      memo: '「やってみなはれ」精神。マーケティング・営業・研究・生産の各部門インターンが超人気。'
    },
    {
      name: '株式会社資生堂',
      aliases: ['資生堂', 'shiseido', 'しせいどう'],
      industry: '食品・消費財',
      url: 'https://recruit.shiseido.com/',
      mypageUrl: 'https://corp.shiseido.com/jp/careers/japan/',
      eventUrl: 'https://recruit.shiseido.com/',
      memo: 'グローバルビューティー企業。マーケティング・研究開発・デジタル領域のインターンをチェック。'
    },
    {
      name: '味の素株式会社',
      aliases: ['味の素', 'ajinomoto', 'あじのもと'],
      industry: '食品・消費財',
      url: 'https://www.ajinomoto.co.jp/company/jp/recruit/fresh/',
      mypageUrl: 'https://www.ajinomoto.co.jp/company/jp/recruit/fresh/',
      eventUrl: 'https://www.ajinomoto.co.jp/company/jp/recruit/fresh/',
      memo: '食品×アミノサイエンス。事務系・R&D・生産技術それぞれの夏インターン締切に注意。'
    },
    {
      name: '花王株式会社',
      aliases: ['花王', 'kao', 'かおう'],
      industry: '食品・消費財',
      url: 'https://www.kao-recruit.jp/',
      mypageUrl: 'https://www.kao-recruit.jp/',
      eventUrl: 'https://www.kao-recruit.jp/',
      memo: '日用品・化粧品・ケミカル大手。職種別インターンシップ＆研究職座談会を開催。'
    },
    {
      name: '三井不動産株式会社',
      aliases: ['三井不動産', 'みついふどうさん', 'mitsuifudosan'],
      industry: '不動産・デベロッパー',
      url: 'https://www.mitsuifudosan.co.jp/corporate/recruit/',
      mypageUrl: 'https://www.mitsuifudosan.co.jp/corporate/recruit/',
      eventUrl: 'https://www.mitsuifudosan.co.jp/corporate/recruit/',
      memo: '総合デベロッパー首位。サマー・ウィンターインターン参加者が本選考で非常に強い。'
    },
    {
      name: '三菱地所株式会社',
      aliases: ['三菱地所', '地所', 'MEC', 'みつびしじしょ'],
      industry: '不動産・デベロッパー',
      url: 'https://fresh.mec.co.jp/',
      mypageUrl: 'https://fresh.mec.co.jp/',
      eventUrl: 'https://fresh.mec.co.jp/',
      memo: '丸の内開発を牽引。少数精鋭採用のためインターン・社員訪問での志望度醸成がカギ。'
    },
    {
      name: '東海旅客鉄道株式会社（JR東海）',
      aliases: ['JR東海', 'ジェイアール東海', '東海旅客鉄道', 'じぇいあーるとうかい'],
      industry: '航空・鉄道',
      url: 'https://saiyo.jr-central.co.jp/',
      mypageUrl: 'https://saiyo.jr-central.co.jp/',
      eventUrl: 'https://saiyo.jr-central.co.jp/',
      memo: '東海道新幹線・リニア中央新幹線。総合職インターンシップ（事務・技術）が人気。'
    },
    {
      name: '東日本旅客鉄道株式会社（JR東日本）',
      aliases: ['JR東日本', 'ジェイアール東日本', '東日本旅客鉄道', 'じぇいあーるひがしにほん'],
      industry: '航空・鉄道',
      url: 'https://recruit.jreast.co.jp/',
      mypageUrl: 'https://recruit.jreast.co.jp/',
      eventUrl: 'https://recruit.jreast.co.jp/',
      memo: '鉄道×Suica×まちづくり。ジョブ型・総合職インターンが夏〜冬に複数開催。'
    },
    {
      name: '全日本空輸株式会社（ANA）',
      aliases: ['ANA', '全日空', '全日本空輸', 'えーえぬえー'],
      industry: '航空・鉄道',
      url: 'https://www.ana.co.jp/group/recruit/ana-recruit/',
      mypageUrl: 'https://www.ana.co.jp/group/recruit/ana-recruit/occupation/entry/',
      eventUrl: 'https://www.ana.co.jp/group/recruit/ana-recruit/',
      memo: 'グローバルスタッフ職（事務・技術）・客室乗務職。マイページ登録でインターン案内が届く。'
    },
    {
      name: '日本航空株式会社（JAL）',
      aliases: ['JAL', '日本航空', 'じゃる'],
      industry: '航空・鉄道',
      url: 'https://www.job-jal.com/',
      mypageUrl: 'https://www.job-jal.com/entry/',
      eventUrl: 'https://www.job-jal.com/internship/',
      memo: '業務企画職・技術・運航・客室。インターンシップはコース別にエントリー締切が設定される。'
    }
  ];

  function searchCatalog(query, limit = 8) {
    const raw = String(query || '').trim();
    if (!raw) return COMPANY_CATALOG.slice(0, limit);
    const nq = normalizeQuery(raw);
    if (!nq) return COMPANY_CATALOG.slice(0, limit);

    const scored = [];
    for (const item of COMPANY_CATALOG) {
      const nName = normalizeQuery(item.name);
      const nInd = normalizeQuery(item.industry);
      const nAliases = (item.aliases || []).map(normalizeQuery);
      let score = 0;

      if (nName === nq || nAliases.includes(nq)) score = 100;
      else if (nName.startsWith(nq) || nAliases.some((a) => a.startsWith(nq))) score = 85;
      else if (nName.includes(nq) || nAliases.some((a) => a.includes(nq))) score = 70;
      else if (nq.includes(nName) || nAliases.some((a) => a.length >= 2 && nq.includes(a))) score = 60;
      else if (nInd.includes(nq)) score = 40;

      if (score > 0) scored.push({ item, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((x) => x.item);
  }

  function findBestCatalogMatch(companyName) {
    const hits = searchCatalog(companyName, 1);
    if (!hits.length) return null;
    const nq = normalizeQuery(companyName);
    const hit = hits[0];
    const nName = normalizeQuery(hit.name);
    const nAliases = (hit.aliases || []).map(normalizeQuery);
    if (
      nName === nq ||
      nAliases.includes(nq) ||
      (nq.length >= 2 && (nName.includes(nq) || nAliases.some((a) => a.includes(nq) || (a.length >= 2 && nq.includes(a)))))
    ) {
      return hit;
    }
    return null;
  }

  function getEsTemplatesForCompany(industry) {
    return (INDUSTRY_ES_TEMPLATES[industry] || INDUSTRY_ES_TEMPLATES['志望業界']).map((q) => ({ ...q }));
  }

  // ---------- HTML -> Clean Readable Markdown Converter (for CORS HTML proxies) ----------
  function htmlToReadableMarkdown(rawText, baseUrl) {
    const src = String(rawText || '');
    if (!/<html|<body|<head|<div|<p|<a\s/i.test(src.slice(0, 4000))) {
      return src;
    }

    let origin = '';
    try {
      if (baseUrl) origin = new URL(baseUrl).origin;
    } catch {}

    // Use browser DOMParser when available for rock-solid Japanese text & link extraction
    if (typeof DOMParser !== 'undefined') {
      try {
        const doc = new DOMParser().parseFromString(src, 'text/html');
        const title = (doc.title || '').trim();
        doc.querySelectorAll('script, style, noscript, svg, iframe, template').forEach((el) => el.remove());

        const lines = [];
        if (title) lines.push(`Title: ${title}`);

        // Convert links to Markdown [text](absUrl) so analyzePageContent captures all MyPage & Event URLs
        doc.querySelectorAll('a[href]').forEach((a) => {
          const hrefRaw = (a.getAttribute('href') || '').trim();
          if (!hrefRaw || hrefRaw.startsWith('#') || hrefRaw.startsWith('javascript:') || hrefRaw.startsWith('mailto:')) return;
          let abs = hrefRaw;
          try {
            abs = new URL(hrefRaw, baseUrl || origin || 'https://example.com').href;
          } catch {}
          const label = (a.textContent || '').replace(/\s+/g, ' ').trim();
          if (label && /^https?:\/\//i.test(abs)) {
            a.textContent = `[${label}](${abs})`;
          }
        });

        const blocks = doc.body ? doc.body.querySelectorAll('h1,h2,h3,h4,p,li,tr,dt,dd,article,section') : [];
        const seen = new Set();
        blocks.forEach((el) => {
          if (el.tagName === 'SECTION' || el.tagName === 'ARTICLE') return;
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt || txt.length < 2 || seen.has(txt)) return;
          seen.add(txt);
          if (/^H[1-4]$/.test(el.tagName)) lines.push(`## ${txt}`);
          else lines.push(txt);
        });
        if (lines.length < 5 && doc.body) {
          const rawBody = (doc.body.innerText || doc.body.textContent || '').replace(/\r/g, '');
          lines.push(rawBody);
        }
        return lines.join('\n');
      } catch {}
    }

    // Regex fallback (Node / non-DOM environments)
    const titleMatch = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let body = src
      .replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
        const cleanLabel = inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        let abs = href.trim();
        if (abs.startsWith('/') && origin) abs = origin + abs;
        return cleanLabel && /^https?:\/\//i.test(abs) ? ` [${cleanLabel}](${abs}) ` : ` ${cleanLabel} `;
      })
      .replace(/<\/(h[1-6]|p|li|tr|div|br|dt|dd)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s*\n+/g, '\n');

    return (titleMatch ? `Title: ${titleMatch[1].trim()}\n` : '') + body.trim();
  }

  // ---------- Live Page Reader (Multi-Provider CORS Fallback Chain) ----------
  async function fetchWithTimeout(url, opts, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, { ...opts, signal: controller ? controller.signal : undefined });
      if (timer) clearTimeout(timer);
      return res;
    } catch (err) {
      if (timer) clearTimeout(timer);
      throw err;
    }
  }

  async function fetchReadablePage(targetUrl, timeoutMs = 11000) {
    const clean = normalizeUrl(targetUrl);
    if (!clean) return { ok: false, error: '有効なURLではありません', text: '' };

    const providers = [
      {
        name: 'allorigins',
        url: `https://api.allorigins.win/raw?url=${encodeURIComponent(clean)}`,
        headers: { Accept: 'text/html, text/plain, */*' },
        parse: (t) => htmlToReadableMarkdown(t, clean)
      },
      {
        name: 'codetabs',
        url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(clean)}`,
        headers: { Accept: 'text/html, text/plain, */*' },
        parse: (t) => htmlToReadableMarkdown(t, clean)
      },
      {
        name: 'jina',
        url: `https://r.jina.ai/${clean}`,
        headers: { Accept: 'text/plain' },
        parse: (t) => t
      },
      {
        name: 'direct',
        url: clean,
        headers: { Accept: 'text/html, text/plain, */*' },
        parse: (t) => htmlToReadableMarkdown(t, clean)
      }
    ];

    let lastErr = 'サイト側の保護またはCORS制限により直接取得できませんでした';
    const perProviderTimeout = Math.max(4500, Math.floor(timeoutMs / 2));

    for (const prov of providers) {
      try {
        const res = await fetchWithTimeout(prov.url, { method: 'GET', headers: prov.headers }, perProviderTimeout);
        if (!res || !res.ok) {
          lastErr = `HTTP ${res ? res.status : 'エラー'}`;
          continue;
        }
        const raw = await res.text();
        if (!raw || raw.trim().length < 60) continue;
        // Skip generic proxy error pages
        if (/AuthenticationRequiredError|API key required|401 Unauthorized|Access Denied/i.test(raw.slice(0, 400))) {
          lastErr = 'リーダー側で認証制限が発生しました';
          continue;
        }
        const readable = prov.parse(raw);
        if (readable && readable.trim().length >= 40) {
          return { ok: true, text: readable, url: clean, provider: prov.name };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') lastErr = 'ページの読み込みがタイムアウトしました';
      }
    }

    return { ok: false, error: lastErr, text: '', url: clean };
  }

  // ---------- Extract Links, Deadlines & ES Questions from Page Text/Markdown ----------
  function parseJapaneseDatesInSegment(segment, nowDate) {
    const norm = String(segment || '').replace(/[０-９：／－．〜～]/g, (ch) => {
      if (ch === '：') return ':';
      if (ch === '／') return '/';
      if (ch === '－') return '-';
      if (ch === '．') return '.';
      if (ch === '〜' || ch === '～') return '~';
      return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);
    });

    const matches = [];
    // Matches: 2027年6月15日(火) 12:00 / 2026/12/25 23:59 / 7月24日（金）正午 / 6/20 17時30分
    const re = /(?:(20\d{2})\s*[\/\-年.]\s*)?(\d{1,2})\s*[\/月\-.]\s*(\d{1,2})\s*日?(?:\s*[（(][月火水木金土日祝][）)])?(?:\s*(?:正午\s*12\s*時?|正午|(\d{1,2})\s*[:時]\s*(\d{1,2})?\s*分?))?/g;
    let m;
    while ((m = re.exec(norm)) !== null) {
      const fullMatch = m[0];
      const yRaw = m[1] ? Number(m[1]) : null;
      const mo = Number(m[2]);
      const da = Number(m[3]);
      if (mo < 1 || mo > 12 || da < 1 || da > 31) continue;
      // Avoid matching decimal numbers like "1.5" or version strings like "2.0" unless year or 月/日 present
      if (!yRaw && !/[月日\/]/.test(fullMatch)) continue;

      let y = yRaw || nowDate.getFullYear();
      let hh = 23;
      let mm = 59;
      if (/正午/.test(fullMatch)) {
        hh = 12;
        mm = 0;
      } else if (m[4] != null) {
        hh = Math.min(23, Number(m[4]));
        mm = m[5] != null ? Math.min(59, Number(m[5])) : 0;
      }

      if (!yRaw) {
        const cand = new Date(y, mo - 1, da, hh, mm);
        if (cand.getTime() < nowDate.getTime() - 45 * 86400000) {
          y += 1;
        }
      }

      const dtObj = new Date(y, mo - 1, da, hh, mm);
      if (Number.isNaN(dtObj.getTime())) continue;
      // Ignore ancient dates (> 120 days ago) or absurd far-future (> 3 years)
      const diffDays = (dtObj.getTime() - nowDate.getTime()) / 86400000;
      if (diffDays < -120 || diffDays > 1100) continue;

      matches.push({
        iso: `${y}-${pad2(mo)}-${pad2(da)}T${pad2(hh)}:${pad2(mm)}`,
        index: m.index,
        raw: fullMatch.trim(),
        diffDays
      });
    }
    return matches;
  }

  function classifyEventType(text) {
    if (/裏ルート|非公開|招待|シークレット/i.test(text)) return '🕵️ 裏ルートインターン';
    if (/ES|エントリーシート|書類提出|履歴書|設問/i.test(text)) return '夏インターンES';
    if (/Webテスト|WEBテスト|適性検査|玉手箱|SPI|テストセンター|AI面談/i.test(text)) return 'Webテスト締切';
    if (/説明会|セミナー|座談会|オープンカンパニー|opencompany|Meetup/i.test(text)) return '説明会締切';
    if (/インターン|intern|ワークショップ|ジョブ|就業体験/i.test(text)) return '夏インターン締切';
    if (/面談|面接|選考/i.test(text)) return '説明会締切';
    return '夏インターン締切';
  }

  function cleanTitleText(raw, fallbackType, companyName) {
    let s = String(raw || '')
      .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/^[\s#*\-・•|>]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    // Trim overly long prose to a concise readable headline
    if (s.length > 64) s = s.slice(0, 62) + '…';
    if (s.length < 4) {
      return `${companyName ? companyName + ' ' : ''}${fallbackType}`;
    }
    return s;
  }

  function analyzePageContent(text, sourceUrl = '', companyName = '') {
    const raw = String(text || '');
    const now = new Date();
    const baseUrl = normalizeUrl(sourceUrl);

    // 1. Extract page title (Jina Reader puts "Title: ..." at top)
    let pageTitle = '';
    const jinaTitle = raw.match(/^Title:\s*(.+)$/m);
    if (jinaTitle) pageTitle = jinaTitle[1].trim();
    else {
      const h1 = raw.match(/^#\s+(.+)$/m);
      if (h1) pageTitle = h1[1].trim();
    }

    // 2. Extract and classify links (Markdown [text](url) + bare URLs)
    const links = [];
    const seenUrls = new Set();
    let baseOrigin = '';
    try {
      if (baseUrl) baseOrigin = new URL(baseUrl).origin;
    } catch {}

    const mdLinkRe = /\[([^\]]{1,90})\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g;
    let lm;
    while ((lm = mdLinkRe.exec(raw)) !== null) {
      let href = lm[2].trim();
      if (href.startsWith('/') && baseOrigin) href = baseOrigin + href;
      if (!/^https?:\/\//i.test(href)) continue;
      if (/\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|pdf)(\?|$)/i.test(href)) continue;
      if (seenUrls.has(href)) continue;
      seenUrls.add(href);
      links.push({ label: lm[1].trim(), url: href });
    }

    const bareUrlRe = /https?:\/\/[^\s<>「」『』【】()（）"'、。]+/gi;
    let bm;
    while ((bm = bareUrlRe.exec(raw)) !== null) {
      const href = bm[0].replace(/[.,;:!?)\]】」』]+$/, '');
      if (/\.(png|jpg|jpeg|gif|svg|webp|ico|css|js)(\?|$)/i.test(href)) continue;
      if (seenUrls.has(href)) continue;
      seenUrls.add(href);
      links.push({ label: '', url: href });
    }

    let mypageUrl = '';
    let eventUrl = '';
    let recruitUrl = baseUrl;

    for (const lk of links) {
      const hay = `${lk.label} ${lk.url}`.toLowerCase();
      if (!mypageUrl && /mypage|マイページ|axol\.jp|i-webs\.jp|snar\.jp|hrmos\.co|\/entry|エントリー|プレエントリー/i.test(hay)) {
        mypageUrl = lk.url;
      }
      if (!eventUrl && /intern|インターン|event|イベント|seminar|説明会|opencompany|座談会|workshop/i.test(hay)) {
        eventUrl = lk.url;
      }
      if ((!recruitUrl || recruitUrl === baseUrl) && /新卒|newgrad|graduate|student|recruit|saiyo|careers/i.test(hay)) {
        recruitUrl = lk.url;
      }
    }

    // 3. Extract deadline / schedule events from lines
    const lines = raw.split(/\r?\n/);
    const extractedEvents = [];
    const seenEventKeys = new Set();
    let currentHeading = pageTitle;

    const DEADLINE_KW = /締切|締め切り|〆切|応募期間|エントリー|提出|受付|申込|申し込み|予約|開催|実施|説明会|セミナー|インターン|ES|エントリーシート|Webテスト|WEBテスト|適性検査|選考|面談|面接|募集/i;
    const NOISE_KW = /プライバシー|copyright|©|IR|決算|ニュースリリース|プレスリリース|株主|有価証券|cookie/i;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Track markdown headings as context for bullet lists beneath them
      if (/^#{1,4}\s+/.test(line)) {
        const h = line.replace(/^#{1,4}\s+/, '').trim();
        if (h.length >= 2 && h.length <= 80) currentHeading = h;
      }
      if (NOISE_KW.test(line)) continue;

      const prevLine = i > 0 ? lines[i - 1].trim() : '';
      const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
      const context = `${currentHeading} ${prevLine} ${line} ${nextLine}`;

      if (!DEADLINE_KW.test(context)) continue;

      const dates = parseJapaneseDatesInSegment(line, now);
      if (!dates.length) continue;

      // If a date range appears on a deadline/application line (e.g. "2/10〜3/9 12:00"), pick the END date!
      const isRange = /[~〜～\-－–—から]/.test(line) && dates.length >= 2;
      const isDeadlineLine = /締切|締め切り|〆切|まで|応募期間|エントリー期間|受検期間|提出期間|募集期間|受付|提出/i.test(line);
      const chosen = (isRange && isDeadlineLine) ? dates[dates.length - 1] : dates[0];

      // Only prioritize upcoming dates (or very recent within 14 days so user sees if they missed it)
      if (chosen.diffDays < -14) continue;

      // Look for a direct URL on this line or adjacent line
      const lineUrlMatch = (`${line} ${nextLine}`).match(/https?:\/\/[^\s<>「」『』【】()（）"'、。]+/i);
      const evUrl = lineUrlMatch ? lineUrlMatch[0].replace(/[.,;:!?)\]】」』]+$/, '') : (eventUrl || mypageUrl || baseUrl);

      const evType = classifyEventType(`${currentHeading} ${line}`);
      const titleSource = line.length >= 8 && !/^(応募締切|締切|期間|日時)[:：]?\s*\d/.test(line)
        ? line
        : `${currentHeading}（${line}）`;
      const title = cleanTitleText(titleSource, evType, companyName);

      const dedupeKey = `${chosen.iso.slice(0, 10)}|${evType}|${title.slice(0, 18)}`;
      if (seenEventKeys.has(dedupeKey)) continue;
      seenEventKeys.add(dedupeKey);

      extractedEvents.push({
        type: evType,
        title,
        dateTime: chosen.iso,
        url: evUrl,
        location: /Zoom|Meet|オンライン|WEB|Web/i.test(context) ? 'オンライン / マイページ' : '公式採用ページ・マイページ',
        note: `URL解析で自動取得（元表記：${chosen.raw}）`,
        snippet: line.slice(0, 90),
        sourceKind: 'url_live'
      });

      if (extractedEvents.length >= 12) break;
    }

    extractedEvents.sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

    // 4. Extract ES questions if explicitly written on the page
    const extractedEs = [];
    const seenPrompts = new Set();
    for (const line of lines) {
      const s = line.replace(/^[\s#*\-・•0-9①-⑩.．)）]+/, '').trim();
      if (s.length < 10 || s.length > 120) continue;
      if (/(教えてください|述べてください|記入してください|について|ガクチカ|学生時代に力を入れ|志望動機|自己PR|挑戦したいこと)/.test(s) &&
          /(設問|ES|エントリーシート|字以内|文字|教えてください|志望動機|力を入れ)/.test(s)) {
        const limMatch = s.match(/(\d{2,4})\s*(?:文字|字)/);
        const limit = limMatch ? Math.min(2000, Math.max(100, Number(limMatch[1]))) : 400;
        const cleanPrompt = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
        if (!seenPrompts.has(cleanPrompt)) {
          seenPrompts.add(cleanPrompt);
          extractedEs.push({ prompt: cleanPrompt, limit });
        }
        if (extractedEs.length >= 5) break;
      }
    }

    // 5. Detect login wall (MyPage that requires user credentials)
    const loginWall = extractedEvents.length === 0 &&
      /ログイン|ID.*パスワード|会員ID|マイページログイン|Sign in|Log in/i.test(raw.slice(0, 2500));

    return {
      pageTitle,
      recruitUrl: recruitUrl || baseUrl,
      mypageUrl,
      eventUrl,
      links: links.slice(0, 10),
      events: extractedEvents,
      esQuestions: extractedEs,
      loginWall
    };
  }

  // ---------- Live Web Auto-Discovery for Companies NOT in the Catalog ----------
  async function discoverCompanyFromWeb(companyName) {
    const cleanName = String(companyName || '').trim();
    const result = {
      name: cleanName,
      industry: '志望業界',
      url: '',
      mypageUrl: '',
      eventUrl: '',
      memo: '',
      events: [],
      esQuestions: [],
      source: 'web',
      loginWall: false,
      statusMessage: ''
    };

    // 1. Check built-in catalog first
    const catalogHit = findBestCatalogMatch(cleanName);
    if (catalogHit) {
      result.name = catalogHit.name;
      result.industry = catalogHit.industry;
      result.url = catalogHit.url;
      result.mypageUrl = catalogHit.mypageUrl || catalogHit.url;
      result.eventUrl = catalogHit.eventUrl || catalogHit.url;
      result.memo = catalogHit.memo || '';
      result.source = 'catalog';

      // Try live URL scan on eventUrl / url to pick up any real published deadlines
      const scanTarget = catalogHit.eventUrl || catalogHit.url;
      if (scanTarget) {
        const fetched = await fetchReadablePage(scanTarget, 10000);
        if (fetched.ok) {
          const parsed = analyzePageContent(fetched.text, scanTarget, catalogHit.name);
          if (parsed.mypageUrl) result.mypageUrl = parsed.mypageUrl;
          if (parsed.eventUrl) result.eventUrl = parsed.eventUrl;
          result.events = parsed.events;
          result.esQuestions = parsed.esQuestions;
          result.loginWall = parsed.loginWall;
        }
      }
      result.statusMessage = result.events.length
        ? `公式採用ページから ${result.events.length}件の最新締切・URLを自動取得しました！`
        : '公式採用・マイページURLと29卒スケジュール＆ES雛形を自動セットしました！';
      return result;
    }

    // 2. Unknown company -> query Japanese Wikipedia API (CORS origin=*) for official homepage & industry
    let officialSite = '';
    try {
      const searchUrl = `https://ja.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(cleanName)}&limit=3&format=json&origin=*`;
      const sRes = await fetch(searchUrl);
      if (sRes.ok) {
        const sData = await sRes.json();
        const bestTitle = Array.isArray(sData[1]) && sData[1][0] ? sData[1][0] : '';
        if (bestTitle) {
          const infoUrl = `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(bestTitle)}&prop=extracts|extlinks&exintro=1&explaintext=1&ellimit=20&format=json&origin=*`;
          const iRes = await fetch(infoUrl);
          if (iRes.ok) {
            const iData = await iRes.json();
            const pages = iData.query && iData.query.pages ? Object.values(iData.query.pages) : [];
            const page = pages[0];
            if (page) {
              const extract = String(page.extract || '');
              if (extract) {
                result.memo = extract.slice(0, 140) + (extract.length > 140 ? '…' : '');
                if (/IT|ソフトウェア|インターネット|ウェブ|SaaS|アプリ/i.test(extract)) result.industry = 'IT・Web';
                else if (/コンサルティング/i.test(extract)) result.industry = 'SIer・コンサル';
                else if (/総合商社|商社/i.test(extract)) result.industry = '総合商社';
                else if (/銀行|金融/i.test(extract)) result.industry = '金融・銀行';
                else if (/証券|保険/i.test(extract)) result.industry = '証券・保険';
                else if (/自動車|モビリティ/i.test(extract)) result.industry = 'メーカー・自動車';
                else if (/半導体|電子部品/i.test(extract)) result.industry = '半導体・精密';
                else if (/電機|メーカー|製造/i.test(extract)) result.industry = 'メーカー・電機';
                else if (/ゲーム|エンタテインメント/i.test(extract)) result.industry = 'ゲーム・エンタメ';
                else if (/広告|メディア|放送/i.test(extract)) result.industry = '広告・メディア';
                else if (/食品|飲料|化粧品/i.test(extract)) result.industry = '食品・消費財';
                else if (/不動産/i.test(extract)) result.industry = '不動産・デベロッパー';
                else if (/鉄道|航空|旅客/i.test(extract)) result.industry = '航空・鉄道';
              }
              const extLinks = Array.isArray(page.extlinks) ? page.extlinks : [];
              for (const el of extLinks) {
                const u = el['*'] || el.url || '';
                if (/^https?:\/\//i.test(u) && !/wikipedia|wikidata|wikimedia|twitter|x\.com|facebook|instagram|youtube|nikkei|bloomberg|ndl\.go\.jp|edinet/i.test(u)) {
                  officialSite = u;
                  break;
                }
              }
            }
          }
        }
      }
    } catch {}

    // 3. If official site found, live-scan it for recruiting/mypage/event links & deadlines
    if (officialSite) {
      result.url = officialSite;
      const fetched = await fetchReadablePage(officialSite, 10000);
      if (fetched.ok) {
        const parsed = analyzePageContent(fetched.text, officialSite, cleanName);
        if (parsed.recruitUrl) result.url = parsed.recruitUrl;
        if (parsed.mypageUrl) result.mypageUrl = parsed.mypageUrl;
        if (parsed.eventUrl) result.eventUrl = parsed.eventUrl;
        result.events = parsed.events;
        result.esQuestions = parsed.esQuestions;

        // If we found a dedicated recruiting sub-page, scan that too for real deadlines!
        const nextScan = parsed.eventUrl || (parsed.recruitUrl !== officialSite ? parsed.recruitUrl : '');
        if (nextScan && result.events.length === 0) {
          const subFetched = await fetchReadablePage(nextScan, 9000);
          if (subFetched.ok) {
            const subParsed = analyzePageContent(subFetched.text, nextScan, cleanName);
            if (subParsed.mypageUrl && !result.mypageUrl) result.mypageUrl = subParsed.mypageUrl;
            if (subParsed.eventUrl && !result.eventUrl) result.eventUrl = subParsed.eventUrl;
            result.events = subParsed.events;
            if (subParsed.esQuestions.length) result.esQuestions = subParsed.esQuestions;
            result.loginWall = subParsed.loginWall;
          }
        }
      }
    }

    if (result.url) {
      result.statusMessage = result.events.length
        ? `Webから公式サイトと ${result.events.length}件の締切・イベントを自動取得しました！`
        : 'Webから公式・採用ページURLを自動取得し、29卒チェック項目＆ES雛形をセットしました！';
    } else {
      result.source = 'fallback';
      result.statusMessage = 'フォルダと29卒ES・説明会チェック項目を作成しました。採用ページのURLを貼ると締切を自動解析できます！';
    }

    return result;
  }

  /**
   * Builds starter events (when live URL scan didn't find explicit future dates yet)
   * so newly added companies immediately have actionable 29卒 milestones & ES drafts.
   */
  function buildStarterEvents(companyId, info) {
    const recUrl = info.eventUrl || info.mypageUrl || info.url || '';
    const mpUrl = info.mypageUrl || info.url || '';
    return [
      {
        companyId,
        type: '説明会締切',
        title: `${info.name} 29卒マイページ登録 ＆ 説明会・インターン枠チェック`,
        dateTime: futureOffsetISO(5, 23, 59),
        location: '公式マイページ / 採用サイト',
        url: mpUrl,
        note: '【自動作成】まずマイページを開いて29卒プレエントリー＆説明会日程を確認！URL解析で確定締切に更新できます。',
        isEstimate: true
      },
      {
        companyId,
        type: '夏インターンES',
        title: `${info.name} 29卒 インターンシップ ES提出（目安）`,
        dateTime: futureOffsetISO(21, 23, 59),
        location: '採用マイページ提出',
        url: recUrl,
        note: '【自動作成】公式ページで正確な締切が公開されたら「URL解析」または「✏️ 編集」で確定日時に更新してください。',
        isEstimate: true
      }
    ];
  }

  /* ===== SakuGlass v2.0: ブランドビジュアル (ロゴ透かし用) ===== */
  const COMPANY_BRAND_META = {
    'トヨタ': { domain: 'toyota.jp', color: '#EB0A1E', mono: 'T' },
    'ソニー': { domain: 'sony.com', color: '#111111', mono: 'S' },
    'ホンダ': { domain: 'honda.co.jp', color: '#CC0000', mono: 'H' },
    '日産': { domain: 'nissan-global.com', color: '#C3002F', mono: 'N' },
    'デンソー': { domain: 'denso.com', color: '#DC0032', mono: 'D' },
    'パナソニック': { domain: 'panasonic.com', color: '#0041C0', mono: 'P' },
    '日立': { domain: 'hitachi.co.jp', color: '#E60012', mono: 'H' },
    '三菱電機': { domain: 'mitsubishielectric.co.jp', color: '#E60012', mono: 'M' },
    '三菱重工': { domain: 'mhi.com', color: '#C8102E', mono: 'M' },
    '川崎重工': { domain: 'khi.co.jp', color: '#C8102E', mono: 'K' },
    'IHI': { domain: 'ihi.co.jp', color: '#0B3C8C', mono: 'I' },
    'スバル': { domain: 'subaru.co.jp', color: '#0033A0', mono: 'S' },
    'マツダ': { domain: 'mazda.com', color: '#101010', mono: 'M' },
    'スズキ': { domain: 'suzuki.co.jp', color: '#E60012', mono: 'S' },
    'ヤマハ発動機': { domain: 'global.yamaha-motor.com', color: '#C8102E', mono: 'Y' },
    'アイシン': { domain: 'aisin.com', color: '#0072BC', mono: 'A' },
    'ダイキン': { domain: 'daikin.co.jp', color: '#00A0E9', mono: 'D' },
    'キヤノン': { domain: 'canon.jp', color: '#CC0000', mono: 'C' },
    'リコー': { domain: 'jp.ricoh.com', color: '#E60012', mono: 'R' },
    '富士通': { domain: 'fujitsu.com', color: '#E60012', mono: 'F' },
    'NTTデータ': { domain: 'nttdata.com', color: '#0072BC', mono: 'N' },
    'NEC': { domain: 'nec.com', color: '#1E50A2', mono: 'N' },
    'トヨタ自動車': { domain: 'toyota.jp', color: '#EB0A1E', mono: 'T' },
    'メルカリ': { domain: 'mercari.com', color: '#4DC9FF', mono: 'M' },
    '野村総合研究所': { domain: 'nri.com', color: '#004098', mono: 'NRI' },
    'NRI': { domain: 'nri.com', color: '#004098', mono: 'NRI' },
    '任天堂': { domain: 'nintendo.co.jp', color: '#E60012', mono: 'N' },
    'キーエンス': { domain: 'keyence.co.jp', color: '#CC0000', mono: 'K' },
    '三菱商事': { domain: 'mitsubishicorp.com', color: '#C8102E', mono: 'M' },
    'サントリー': { domain: 'suntory.co.jp', color: '#008ED6', mono: 'S' },
    '三菱UFJ': { domain: 'bk.mufg.jp', color: '#E60012', mono: 'M' },
    'Google': { domain: 'google.com', color: '#4285F4', mono: 'G' },
    'Apple': { domain: 'apple.com', color: '#111111', mono: 'A' },
    'Amazon': { domain: 'amazon.co.jp', color: '#FF9900', mono: 'A' },
    'Microsoft': { domain: 'microsoft.com', color: '#0078D4', mono: 'M' },
    'リクルート': { domain: 'recruit.co.jp', color: '#0B3FA8', mono: 'R' },
    'サイバーエージェント': { domain: 'cyberagent.co.jp', color: '#1A1A1A', mono: 'C' },
    'ソフトバンク': { domain: 'softbank.jp', color: '#6E7B83', mono: 'S' },
    'デロイト': { domain: 'deloitte.com', color: '#86BC25', mono: 'D' },
    'アクセンチュア': { domain: 'accenture.com', color: '#A100FF', mono: 'A' }
  };

  function extractBrandDomain(rawUrl) {
    if (!rawUrl) return '';
    try {
      let u = String(rawUrl).trim();
      if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
      let host = new URL(u).hostname.toLowerCase();
      host = host.replace(/^www\./, '');
      const strip = /^(careers?|recruit|student|students|corp|jobs?|jp|entry|saiyo|shukatsu|mypage|my|www\d?)\./;
      let guard = 0;
      while (strip.test(host) && host.split('.').length > 2 && guard++ < 3) host = host.replace(strip, '');
      return host;
    } catch (e) { return ''; }
  }

  function getCompanyBrandVisual(name, url) {
    const nm = String(name || '').trim();
    let meta = COMPANY_BRAND_META[nm];
    if (!meta) {
      const key = Object.keys(COMPANY_BRAND_META).find(k => nm && (nm.includes(k) || k.includes(nm)) && nm.length >= 2);
      if (key) meta = COMPANY_BRAND_META[key];
    }
    const host = (meta && meta.domain) || extractBrandDomain(url) || '';
    let hash = 0;
    for (let i = 0; i < nm.length; i++) hash = (hash * 31 + nm.charCodeAt(i)) >>> 0;
    const palette = ['#5B5BD6', '#0A84FF', '#30B0C7', '#34C759', '#FF9F0A', '#FF375F', '#AF52DE', '#8E8E93'];
    return {
      host,
      faviconUrl: host ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=128' : '',
      monogram: (meta && meta.mono) || (nm ? Array.from(nm)[0] : '?'),
      color: (meta && meta.color) || palette[hash % palette.length]
    };
  }

  window.CareerScout = {
    COMPANY_CATALOG,
    searchCatalog,
    findBestCatalogMatch,
    getEsTemplatesForCompany,
    fetchReadablePage,
    analyzePageContent,
    discoverCompanyFromWeb,
    buildStarterEvents,
    COMPANY_BRAND_META,
    extractBrandDomain,
    getCompanyBrandVisual
  };
})();
