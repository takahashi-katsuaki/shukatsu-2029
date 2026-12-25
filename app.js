(() => {
  'use strict';

  const STORAGE_KEY = 'careerpath29_sakurai_v4';
  const LEGACY_KEY = 'careerpath29_white_swipe_v3';
  const VERSION_KEY = 'careerpath29_installed_version';

  let audioCtx = null;
  let swReg = null;
  let currentBuildInfo = null;
  let pendingUpdateInfo = null;
  let activeDragCleanups = [];
  let petJustHappy = false;
  let petPopText = '';
  let scoutBusy = false;
  const folderScanReports = {};

  const TABS = [
    {
      id: 'pet',
      label: 'ななちゃん',
      pcLabel: 'ななちゃん育成',
      icon: '✨',
      color: '#db2777',
      isCenter: true,
      help: 'ES提出や締切を守るたびに新衣装へランクアップする2Dぷにキャラのお部屋です'
    },
    {
      id: 'folders',
      label: 'フォルダ',
      pcLabel: '企業フォルダ',
      icon: '📂',
      color: '#1565d8',
      help: '志望する会社ごとの箱を開いて、夏インターンや説明会の締切をまとめて見ます'
    },
    {
      id: 'swipe',
      label: 'スワイプ',
      pcLabel: '締切＆スワイプ',
      icon: '🔥',
      color: '#e11d48',
      help: '全企業の近い締切を上から見たり、カードを右に動かして提出済にできます'
    },
    {
      id: 'settings',
      label: '設定',
      pcLabel: '設定',
      icon: '⚙️',
      color: '#4f46e5',
      help: 'チュートリアル・同期・カレンダー・表示・データ管理がここに集まっています'
    }
  ];

  // ---------- Date Helpers ----------
  function offsetISO(hoursFromNow, fixedHour = null, fixedMin = 0) {
    const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
    if (fixedHour !== null) d.setHours(fixedHour, fixedMin, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function addHoursISO(iso, hours = 1) {
    const d = new Date(iso);
    d.setTime(d.getTime() + hours * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // ---------- Seed State ----------
  function createSeedState() {
    const t1 = offsetISO(19);
    const t2 = offsetISO(44, 17, 0);
    const t3 = offsetISO(68, 23, 59);
    const t4 = offsetISO(96, 14, 0);
    const t5 = offsetISO(140, 12, 0);
    const t6 = offsetISO(210, 17, 0);

    return {
      auth: {
        loggedIn: false,
        email: '',
        name: '29卒 ユーザー',
        picture: '',
        lastCloudSyncAt: null
      },
      sync: {
        updatedAt: new Date().toISOString()
      },
      gcal: {
        autoSync: true,
        syncedCount: 2,
        lastSyncAt: null
      },
      profile: {
        fullName: '',
        university: '',
        faculty: '',
        gradYear: '2029年卒',
        targetIndustries: 'IT・Web / コンサル / メーカー'
      },
      reminderSettings: {
        before24h: true,
        before3h: true,
        seEnabled: true,
        fontLarge: false
      },
      companies: [
        {
          id: 'cmp_mercari',
          name: '株式会社メルカリ',
          industry: 'IT・Web',
          priority: 'S',
          stage: '夏インターン応募中',
          mypageId: 'MC29-88412',
          url: 'https://careers.mercari.com/students/',
          memo: 'Software Engineerコース：ES（400字×2）＋GitHub提出。カジュアル面談あり。'
        },
        {
          id: 'cmp_nri',
          name: '野村総合研究所（NRI）',
          industry: 'SIer・コンサル',
          priority: 'S',
          stage: '説明会予約済',
          mypageId: 'NRI29-40291',
          url: 'https://www.nri.com/jp/career/',
          memo: '5days夏インターンは参加が本選考直結ルート。説明会での質問をメモする。'
        },
        {
          id: 'cmp_sony',
          name: 'ソニーグループ株式会社',
          industry: 'メーカー・AI',
          priority: 'A',
          stage: '企業研究・ES準備',
          mypageId: 'SN29-11904',
          url: 'https://www.sony.com/ja/SonyInfo/Jobs/',
          memo: '職場密着インターン（AI・クラウド）は正午12:00締切なので前日提出！'
        },
        {
          id: 'cmp_accenture',
          name: 'アクセンチュア株式会社',
          industry: '外資コンサル',
          priority: 'A',
          stage: '夏インターン選考中',
          mypageId: 'AC29-73155',
          url: 'https://www.accenture.com/jp-ja/careers',
          memo: '玉手箱の計数対策を毎日20分。Webテスト締切を最優先で突破する。'
        }
      ],
      events: [
        {
          id: 'evt_1',
          companyId: 'cmp_mercari',
          type: '夏インターンES',
          title: '29卒 夏インターン（Software Engineer）ES提出締切',
          dateTime: t1,
          endDateTime: addHoursISO(t1, 1),
          location: 'メルカリ採用マイページ',
          url: 'https://careers.mercari.com/students/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: 'es_mercari_summer',
          gcalSynced: true,
          note: '400字×2設問。最終チェック後に提出する'
        },
        {
          id: 'evt_2',
          companyId: 'cmp_nri',
          type: '説明会締切',
          title: '29卒 仕事理解・夏インターン解説セミナー 予約締切',
          dateTime: t2,
          endDateTime: addHoursISO(t2, 1),
          location: 'Zoomウェビナー',
          url: 'https://www.nri.com/jp/career/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: '',
          gcalSynced: true,
          note: '質疑応答で実務の進め方を聞く'
        },
        {
          id: 'evt_3',
          companyId: 'cmp_accenture',
          type: 'Webテスト締切',
          title: 'デジタルコンサル 夏インターン 玉手箱テスト締切',
          dateTime: t3,
          endDateTime: addHoursISO(t3, 1),
          location: 'オンライン受検（約60分）',
          url: 'https://www.accenture.com/jp-ja/careers',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: '',
          gcalSynced: true,
          note: '電卓・メモ用紙を準備して受検'
        },
        {
          id: 'evt_4',
          companyId: 'cmp_mercari',
          type: 'Web面談（決定）',
          title: '【決定】現場エンジニア カジュアルWeb面談',
          dateTime: t4,
          endDateTime: addHoursISO(t4, 1),
          location: 'Google Meet（マイページ記載）',
          url: 'https://careers.mercari.com/students/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: true,
          esId: '',
          gcalSynced: true,
          note: '逆質問3つをメモ済み'
        },
        {
          id: 'evt_5',
          companyId: 'cmp_sony',
          type: '夏インターン締切',
          title: '職場密着インターン（AI領域）一次エントリー締切',
          dateTime: t5,
          endDateTime: addHoursISO(t5, 1),
          location: 'ソニー採用マイページ（正午締切）',
          url: 'https://www.sony.com/ja/SonyInfo/Jobs/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: 'es_sony_intern',
          gcalSynced: true,
          note: '昼12:00締切なので前日夜に提出！'
        },
        {
          id: 'evt_6',
          companyId: 'cmp_nri',
          type: '夏インターンES',
          title: 'ITソリューション 5days夏インターン 本応募ES締切',
          dateTime: t6,
          endDateTime: addHoursISO(t6, 1),
          location: 'NRIマイページ',
          url: 'https://www.nri.com/jp/career/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: '',
          gcalSynced: true,
          note: '説明会メモを志望動機に活かす'
        },
        {
          id: 'evt_done_1',
          companyId: 'cmp_mercari',
          type: '説明会締切',
          title: '29卒 エンジニア向け会社説明会 参加申込',
          dateTime: offsetISO(-48, 18, 0),
          endDateTime: offsetISO(-47, 19, 0),
          location: 'オンライン',
          url: '',
          done: true,
          submittedAt: offsetISO(-52),
          submittedVia: 'swipe',
          confirmed: false,
          gcalSynced: true,
          note: '参加完了'
        },
        {
          id: 'evt_done_2',
          companyId: 'cmp_accenture',
          type: '夏インターンES',
          title: 'デジタルコンサル 夏インターン プレエントリー',
          dateTime: offsetISO(-24, 23, 59),
          endDateTime: offsetISO(-23, 0, 59),
          location: 'アクセンチュアマイページ',
          url: '',
          done: true,
          submittedAt: offsetISO(-26),
          submittedVia: 'swipe',
          confirmed: false,
          gcalSynced: true,
          note: '提出済み'
        }
      ],
      esList: [
        {
          id: 'es_mercari_summer',
          companyId: 'cmp_mercari',
          title: '29卒 夏インターン（Software Engineer）ES',
          status: '下書き',
          rewardedSubmit: false,
          deadline: t1,
          memo: '結論ファーストで定量成果（継続率30%→78%）を書く。',
          questions: [
            {
              id: 'q1',
              prompt: '学生時代に力を入れた技術的な取り組みを教えてください。',
              limit: 400,
              answer: '大学のゼミで学習計画アプリを個人開発し、仲間30名の継続率を30%から78%へ改善しました。当初は入力の手間が原因で3日坊主になる課題があったため、1タップで完了報告できるスワイプUIと締切リマインドを実装し、毎日の利用習慣を定着させました。'
            },
            {
              id: 'q2',
              prompt: 'メルカリの夏インターンで挑戦したいことを教えてください。',
              limit: 400,
              answer: '大規模トラフィックを支えるマイクロサービスの設計と改善サイクルを現場エンジニアの方々と実践したいです。'
            }
          ]
        },
        {
          id: 'es_sony_intern',
          companyId: 'cmp_sony',
          title: '職場密着インターン（AI領域）ES',
          status: '編集中',
          rewardedSubmit: false,
          deadline: t5,
          memo: '研究テーマと実プロダクトの接点を具体化する。',
          questions: [
            {
              id: 'q3',
              prompt: '現在取り組んでいる研究や開発テーマについて教えてください。',
              limit: 400,
              answer: '人間の行動データから最適な通知タイミングを推定し、タスクのやり忘れを防ぐインタラクション設計を研究しています。'
            }
          ]
        }
      ],
      pet: window.CareerPet.createDefaultPet(),
      swipeSession: {
        skippedIds: [],
        history: [],
        recentReflected: []
      },
      ui: {
        deviceMode: window.innerWidth <= 768 ? 'mobile' : 'pc',
        activeTab: 'pet',
        swipeSubMode: 'swipe', // 'swipe' | 'list'
        petSubTab: 'analysis', // 'analysis' | 'missions' | 'shop' | 'dex' | 'log'
        analysisCategory: 'pr', // 'pr' | 'axis' | 'strength' | 'gakuchika'
        openFolderId: null,
        folderSearch: '',
        folderOnlySecret: false,
        deadlineFilter: 'ALL',
        selectedEsId: 'es_mercari_summer',
        calYear: new Date().getFullYear(),
        calMonth: new Date().getMonth()
      }
    };
  }

  function loadState() {
    const seed = createSeedState();
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return seed;
      const parsed = JSON.parse(raw);
      const merged = {
        ...seed,
        ...parsed,
        auth: { ...seed.auth, ...(parsed.auth || {}) },
        sync: { ...seed.sync, ...(parsed.sync || {}) },
        gcal: { ...seed.gcal, ...(parsed.gcal || {}) },
        profile: { ...seed.profile, ...(parsed.profile || {}) },
        reminderSettings: { ...seed.reminderSettings, ...(parsed.reminderSettings || {}) },
        pet: window.CareerPet.normalizePet(parsed.pet),
        swipeSession: { ...seed.swipeSession, ...(parsed.swipeSession || {}) },
        ui: { ...seed.ui, ...(parsed.ui || {}) }
      };
      // Map legacy tab names cleanly
      const validTabs = ['folders', 'swipe', 'pet', 'es', 'settings'];
      if (merged.ui.activeTab === 'deadlines') {
        merged.ui.activeTab = 'swipe';
        merged.ui.swipeSubMode = 'list';
      } else if (merged.ui.activeTab === 'calendar' || merged.ui.activeTab === 'sync') {
        merged.ui.activeTab = 'settings';
      } else if (!validTabs.includes(merged.ui.activeTab)) {
        merged.ui.activeTab = 'pet';
      }
      // Always honor actual phone screen width on boot
      if (window.innerWidth <= 768) {
        merged.ui.deviceMode = 'mobile';
      }
      return merged;
    } catch {
      return seed;
    }
  }

  let state = loadState();

  function saveState(opts) {
    const options = opts || {};
    if (!options.keepTimestamp) {
      state.sync = state.sync || {};
      state.sync.updatedAt = new Date().toISOString();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    if (!options.skipCloudPush && window.CareerSync && window.CareerSync.isTokenValid()) {
      window.CareerSync.scheduleAutoPush(() => state, {
        onStatusChange: () => updateSyncHud()
      });
    }
  }

  function applyRemotePayload(remote) {
    if (!remote || !Array.isArray(remote.companies)) return;
    state.companies = remote.companies;
    state.events = Array.isArray(remote.events) ? remote.events : state.events;
    state.esList = Array.isArray(remote.esList) ? remote.esList : state.esList;
    if (remote.profile) state.profile = { ...state.profile, ...remote.profile };
    if (remote.reminderSettings) state.reminderSettings = { ...state.reminderSettings, ...remote.reminderSettings };
    if (remote.gcal) state.gcal = { ...state.gcal, ...remote.gcal };
    if (remote.pet) state.pet = window.CareerPet.normalizePet(remote.pet);
    state.sync.updatedAt = remote.updatedAt || new Date().toISOString();
    state.auth.lastCloudSyncAt = new Date().toISOString();
    saveState({ skipCloudPush: true, keepTimestamp: true });
    render();
  }

  // ---------- Crisp Nintendo / Sakurai UI Audio Feedback ----------
  function playUiSound(kind = 'select') {
    if (!state.reminderSettings.seEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const beep = (freq, start, dur, type = 'triangle', vol = 0.055) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(vol, now + start);
        g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.01);
      };

      if (kind === 'evo') {
        beep(523.25, 0.00, 0.12, 'triangle', 0.07);
        beep(659.25, 0.11, 0.12, 'triangle', 0.07);
        beep(783.99, 0.22, 0.12, 'triangle', 0.07);
        beep(1046.5, 0.34, 0.35, 'triangle', 0.09);
      } else if (kind === 'yes') {
        beep(659.25, 0.00, 0.08, 'triangle', 0.065);
        beep(987.77, 0.07, 0.14, 'triangle', 0.07);
      } else if (kind === 'no') {
        beep(320, 0.00, 0.08, 'sine', 0.05);
        beep(220, 0.06, 0.10, 'sine', 0.05);
      } else if (kind === 'pet') {
        beep(740, 0.00, 0.06, 'sine', 0.055);
        beep(988, 0.06, 0.09, 'sine', 0.06);
      } else {
        beep(680, 0.00, 0.045, 'triangle', 0.04);
      }
    } catch {}
  }

  // ---------- Utilities ----------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function getCompany(id) {
    return state.companies.find((c) => c.id === id) || null;
  }

  function normalizeExternalUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return `https://${s}`;
  }

  function getCompanyRecruitUrl(cmp) {
    if (!cmp) return '';
    const direct = normalizeExternalUrl(cmp.url);
    if (direct) return { url: direct, isDirect: true, label: '🌐 採用ページ ↗' };
    const q = encodeURIComponent(`${cmp.name} 新卒採用 2029 マイページ`);
    return { url: `https://www.google.com/search?q=${q}`, isDirect: false, label: '🌐 採用ページ検索 ↗' };
  }

  function getEventActionUrl(ev, cmp) {
    if (!ev) return null;
    const direct = normalizeExternalUrl(ev.url);
    if (direct) {
      return {
        url: direct,
        isDirect: true,
        isSecret: Boolean(ev.isSecretRoute),
        label: ev.isSecretRoute ? '🕵️ 裏ルートURLを開く ↗' : '🔗 説明会・応募ページ ↗'
      };
    }
    if (cmp && normalizeExternalUrl(cmp.url)) {
      return { url: normalizeExternalUrl(cmp.url), isDirect: true, isSecret: false, label: '🔗 採用・応募ページ ↗' };
    }
    const q = encodeURIComponent(`${cmp ? cmp.name + ' ' : ''}${ev.title || ev.type} 29卒`);
    return { url: `https://www.google.com/search?q=${q}`, isDirect: false, isSecret: false, label: '🔍 イベントページ検索 ↗' };
  }

  function detectPlatformFromUrl(urlStr) {
    try {
      const u = new URL(urlStr);
      const h = u.hostname.toLowerCase();
      if (h.includes('forms.gle') || (h.includes('docs.google.com') && u.pathname.includes('/forms'))) return { location: 'Googleフォーム', defaultTitle: 'Googleフォーム応募イベント' };
      if (h.includes('zoom.us')) return { location: 'Zoomオンライン', defaultTitle: 'Zoom限定説明会・面談' };
      if (h.includes('meet.google.com')) return { location: 'Google Meet', defaultTitle: 'Google Meet限定面談・イベント' };
      if (h.includes('teams.microsoft.com')) return { location: 'Microsoft Teams', defaultTitle: 'Teams限定イベント' };
      if (h.includes('connpass.com')) return { location: 'connpassイベント', defaultTitle: 'connpass限定イベント・勉強会' };
      if (h.includes('peatix.com')) return { location: 'Peatixイベント', defaultTitle: 'Peatix限定イベント' };
      if (h.includes('lu.ma') || h.includes('luma.com')) return { location: 'Luma限定イベント', defaultTitle: 'Luma招待制イベント' };
      if (h.includes('wantedly.com')) return { location: 'Wantedly', defaultTitle: 'Wantedly限定インターン・面談' };
      if (h.includes('supporterz.jp')) return { location: 'サポーターズ', defaultTitle: 'サポーターズ限定イベント' };
      if (h.includes('axol.jp') || h.includes('i-webs.jp') || h.includes('snar.jp') || h.includes('mypage')) return { location: '専用マイページ', defaultTitle: 'マイページ限定インターン・選考' };
      if (h.includes('notion.site') || h.includes('notion.so')) return { location: 'Notion特設ページ', defaultTitle: 'Notion非公開インターン募集' };
      if (h.includes('youtube.com') || h.includes('youtu.be')) return { location: 'YouTube限定配信', defaultTitle: 'YouTube限定説明会' };
      if (h.includes('line.me')) return { location: 'LINE限定案内', defaultTitle: 'LINE限定ルート・説明会' };
      if (h.includes('x.com') || h.includes('twitter.com')) return { location: 'X（旧Twitter）限定募集', defaultTitle: 'X限定ルート・インターン募集' };
      const cleanHost = h.replace(/^www\./, '');
      return { location: cleanHost, defaultTitle: `${cleanHost} 限定イベント` };
    } catch {
      return { location: 'オンライン', defaultTitle: '' };
    }
  }

  function parseEventPasteInput(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) return { found: [] };
    // Normalize full-width digits/colons/slashes for easier Japanese date parsing
    const norm = raw.replace(/[０-９：／－]/g, (ch) => {
      if (ch === '：') return ':';
      if (ch === '／') return '/';
      if (ch === '－') return '-';
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });

    const res = {
      url: '',
      title: '',
      dateTime: '',
      location: '',
      isSecretRoute: false,
      routeSource: '',
      type: '',
      note: '',
      matchedCompanyId: '',
      found: []
    };

    // 1. Extract first URL
    const urlMatch = norm.match(/https?:\/\/[^\s<>「」『』【】()（）"'、。]+/i);
    if (urlMatch) {
      res.url = urlMatch[0].replace(/[.,;:!?)\]】」』]+$/, '');
      res.found.push('URL');
      const plat = detectPlatformFromUrl(res.url);
      if (plat.location) {
        res.location = plat.location;
        res.found.push(`場所(${plat.location})`);
      }
      if (plat.defaultTitle) res._fallbackTitle = plat.defaultTitle;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(norm)) {
      res.url = `https://${norm}`;
      res.found.push('URL');
      const plat = detectPlatformFromUrl(res.url);
      if (plat.location) {
        res.location = plat.location;
        res.found.push(`場所(${plat.location})`);
      }
      if (plat.defaultTitle) res._fallbackTitle = plat.defaultTitle;
    }

    // 2. Extract Japanese date/time (e.g. 2026/6/20 23:59, 6月20日 18時30分, 6/20(土) 17:00)
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const dtMatch = norm.match(/(?:(\d{4})[\/\-年])?\s*(\d{1,2})\s*[\/月\-]\s*(\d{1,2})\s*日?(?:\s*[（(][月火水木金土日][）)])?(?:\s*(\d{1,2})\s*[:時]\s*(\d{1,2})?\s*分?)?/);
    if (dtMatch) {
      const m = Number(dtMatch[2]);
      const d = Number(dtMatch[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        let y = dtMatch[1] ? Number(dtMatch[1]) : now.getFullYear();
        const hh = dtMatch[4] != null ? Math.min(23, Number(dtMatch[4])) : 23;
        const mm = dtMatch[5] != null ? Math.min(59, Number(dtMatch[5])) : (dtMatch[4] != null ? 0 : 59);
        if (!dtMatch[1]) {
          const cand = new Date(y, m - 1, d, hh, mm);
          if (cand.getTime() < now.getTime() - 7 * 86400000) y += 1;
        }
        res.dateTime = `${y}-${pad(m)}-${pad(d)}T${pad(hh)}:${pad(mm)}`;
        res.found.push('日時');
      }
    }

    // 3. Detect secret route / hidden internship keywords & route source
    if (/裏ルート|非公開|シークレット|招待|限定|リファラル|紹介|スカウト|早期|推薦|OB|OG|パスコード|合言葉|特別選考/i.test(norm)) {
      res.isSecretRoute = true;
      res.found.push('裏ルート判定');
    }
    if (/OB|OG|先輩|リファラル|紹介/i.test(norm)) {
      res.routeSource = 'OB/OG・先輩紹介';
      res.type = '🤝 紹介・リファラル選考';
    } else if (/スカウト|オファー|DM|ダイレクトリクルート/i.test(norm)) {
      res.routeSource = 'スカウト・DM';
      res.type = '📩 スカウト・早期選考';
    } else if (/研究室|大学|教授|推薦|学内/i.test(norm)) {
      res.routeSource = '大学・研究室推薦';
      res.type = '🕵️ 裏ルートインターン';
    } else if (/X|Twitter|LINE|オプチャ|オープンチャット|SNS|Discord/i.test(norm)) {
      res.routeSource = 'X・SNS・オプチャ';
      res.type = '🕵️ 裏ルートインターン';
    } else if (/招待|シークレット|非公開|限定|裏ルート/i.test(norm)) {
      res.routeSource = 'イベント参加者限定';
      res.type = /インターン/i.test(norm) ? '🕵️ 裏ルートインターン' : '🎟️ 招待制・非公開イベント';
    }

    // 4. Extract passcode / referral code / special perks lines into note
    const noteHits = [];
    norm.split(/\r?\n/).forEach((line) => {
      const s = line.trim();
      if (!s) return;
      if (/パスコード|パスワード|合言葉|紹介コード|招待コード|紹介者|免除|優遇|特典|ID[:：]/i.test(s)) {
        noteHits.push(s.replace(/https?:\/\/\S+/g, '').trim());
      }
    });
    if (noteHits.length) {
      res.note = noteHits.filter(Boolean).join(' / ').slice(0, 240);
      res.found.push('合言葉・メモ');
    }

    // 5. Try to match an existing company folder
    const lowerNorm = norm.toLowerCase();
    for (const c of state.companies) {
      const full = (c.name || '').toLowerCase();
      const short = full.replace(/株式会社|（.*?）|\(.*?\)|グループ/g, '').trim();
      let hostHint = '';
      try {
        if (c.url) hostHint = new URL(normalizeExternalUrl(c.url)).hostname.replace(/^www\./, '').split('.')[0];
      } catch {}
      if ((short && short.length >= 2 && lowerNorm.includes(short)) || (hostHint && hostHint.length >= 3 && lowerNorm.includes(hostHint))) {
        res.matchedCompanyId = c.id;
        res.found.push(`企業(${c.name})`);
        break;
      }
    }

    // 6. Extract clean title from text (removing URL and bare date prefixes)
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.replace(/https?:\/\/\S+/gi, '').trim())
      .filter((l) => l && !/^(パスコード|パスワード|合言葉|紹介コード|招待コード|URL|リンク)[:：]/i.test(l));
    if (lines.length) {
      const first = lines[0].replace(/^(締切|日時|開催)[:：]?\s*/i, '').trim();
      if (first.length >= 2) {
        res.title = first.slice(0, 80);
        res.found.push('タイトル');
      }
    }
    if (!res.title && res._fallbackTitle) {
      res.title = res._fallbackTitle;
    }

    return res;
  }

  // =========================================================
  // SMART COMPANY AUTO-SEARCH & LIVE URL DEADLINE REFLECTION
  // =========================================================
  function findExistingCompanyByName(rawName) {
    const clean = String(rawName || '').trim().toLowerCase().replace(/株式会社|\(株\)|（株）|\s+/g, '');
    if (!clean) return null;
    return state.companies.find((c) => {
      const n = String(c.name || '').trim().toLowerCase().replace(/株式会社|\(株\)|（株）|\s+/g, '');
      return n === clean;
    }) || null;
  }

  function ensureCompanyStarterKit(cmp, extraEsQuestions = []) {
    // 1. Ensure company has at least one ES sheet ready in ES tab & PC Excel
    let compEs = state.esList.find((e) => e.companyId === cmp.id);
    if (!compEs) {
      const baseQs = (window.CareerScout ? window.CareerScout.getEsTemplatesForCompany(cmp.industry) : [
        { prompt: '学生時代に最も力を入れたこと（ガクチカ）を教えてください。', limit: 400 },
        { prompt: '当社を志望する理由を教えてください。', limit: 400 }
      ]);
      const mergedQs = [...extraEsQuestions, ...baseQs].slice(0, 4).map((q) => ({
        id: uid('q'),
        prompt: q.prompt,
        limit: q.limit || 400,
        answer: ''
      }));
      compEs = {
        id: uid('es'),
        companyId: cmp.id,
        title: `${cmp.name} 29卒 インターン・本選考ES`,
        status: '下書き',
        rewardedSubmit: false,
        deadline: offsetISO(21 * 24, 23, 59),
        memo: cmp.memo || '企業検索から自動生成されたESシートです。設問は自由に編集できます。',
        questions: mergedQs
      };
      state.esList.unshift(compEs);
    } else if (extraEsQuestions.length) {
      const existingPrompts = new Set((compEs.questions || []).map((q) => q.prompt));
      extraEsQuestions.forEach((q) => {
        if (!existingPrompts.has(q.prompt)) {
          compEs.questions.push({ id: uid('q'), prompt: q.prompt, limit: q.limit || 400, answer: '' });
          existingPrompts.add(q.prompt);
        }
      });
    }

    // 2. Ensure company has starter 29卒 events if zero events exist yet
    const existingEvs = state.events.filter((e) => e.companyId === cmp.id);
    if (existingEvs.length === 0 && window.CareerScout) {
      const starters = window.CareerScout.buildStarterEvents(cmp.id, cmp);
      starters.forEach((st) => {
        state.events.push({
          id: uid('evt'),
          companyId: cmp.id,
          type: st.type,
          title: st.title,
          dateTime: st.dateTime,
          endDateTime: addHoursISO(st.dateTime, 1),
          location: st.location,
          url: st.url,
          isSecretRoute: false,
          routeSource: '',
          isEstimate: true,
          sourceKind: 'estimate',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: st.type.includes('ES') ? compEs.id : '',
          gcalSynced: false,
          note: st.note
        });
      });
    }
    return compEs;
  }

  function applyAnalyzedResultToCompany(cmp, parsed, sourceUrl, originLabel = 'URL自動解析') {
    if (!cmp || !parsed) return { addedEvents: 0, addedEs: 0, linksUpdated: 0 };
    let linksUpdated = 0;

    if (parsed.recruitUrl && !cmp.url) {
      cmp.url = parsed.recruitUrl;
      linksUpdated++;
    }
    if (parsed.mypageUrl && parsed.mypageUrl !== cmp.mypageUrl) {
      cmp.mypageUrl = parsed.mypageUrl;
      linksUpdated++;
    }
    if (parsed.eventUrl && parsed.eventUrl !== cmp.eventUrl) {
      cmp.eventUrl = parsed.eventUrl;
      linksUpdated++;
    }

    let addedEvents = 0;
    const incomingEvents = Array.isArray(parsed.events) ? parsed.events : [];
    if (incomingEvents.length > 0) {
      // Remove untouched estimate placeholders when real deadlines are extracted!
      state.events = state.events.filter((e) => !(e.companyId === cmp.id && e.isEstimate && !e.done));

      const existingKeys = new Set(
        state.events
          .filter((e) => e.companyId === cmp.id)
          .map((e) => `${String(e.dateTime || '').slice(0, 10)}|${String(e.title || '').slice(0, 16)}`)
      );

      incomingEvents.forEach((evIn) => {
        const key = `${String(evIn.dateTime || '').slice(0, 10)}|${String(evIn.title || '').slice(0, 16)}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);

        const newEv = {
          id: uid('evt'),
          companyId: cmp.id,
          type: evIn.type || '説明会締切',
          title: evIn.title,
          dateTime: evIn.dateTime,
          endDateTime: addHoursISO(evIn.dateTime, 1),
          location: evIn.location || '公式採用ページ・マイページ',
          url: evIn.url || sourceUrl || cmp.eventUrl || cmp.url || '',
          isSecretRoute: Boolean(evIn.type && evIn.type.includes('裏ルート')),
          routeSource: originLabel,
          isEstimate: false,
          sourceKind: 'url_live',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: '',
          gcalSynced: false,
          note: evIn.note || `${originLabel}で自動取得`
        };
        state.events.push(newEv);
        if (state.gcal.autoSync) syncEventToGoogleCalendar(newEv, false);
        addedEvents++;
      });
    }

    let addedEs = 0;
    const incomingEs = Array.isArray(parsed.esQuestions) ? parsed.esQuestions : [];
    if (incomingEs.length > 0) {
      const compEs = ensureCompanyStarterKit(cmp, []);
      const existingPrompts = new Set((compEs.questions || []).map((q) => q.prompt));
      incomingEs.forEach((q) => {
        if (!existingPrompts.has(q.prompt)) {
          compEs.questions.unshift({ id: uid('q'), prompt: q.prompt, limit: q.limit || 400, answer: '' });
          existingPrompts.add(q.prompt);
          addedEs++;
        }
      });
    }

    return { addedEvents, addedEs, linksUpdated };
  }

  async function runCompanyUrlScan(companyId, rawUrl, opts = {}) {
    const cmp = getCompany(companyId);
    if (!cmp || !window.CareerScout) return;
    const targetUrl = normalizeExternalUrl(rawUrl || cmp.eventUrl || cmp.url || cmp.mypageUrl);
    if (!targetUrl) {
      folderScanReports[companyId] = {
        loading: false,
        warn: true,
        showPasteFallback: true,
        message: '解析するURLが未入力です。採用ページや説明会ページのURLを入力して「解析」を押すか、下の本文貼付から抽出してください。'
      };
      render();
      return;
    }

    folderScanReports[companyId] = {
      loading: true,
      warn: false,
      showPasteFallback: false,
      message: `🔍 ${targetUrl} の中身を読み込んで、マイページURL・説明会・ES締切を自動判定しています…`
    };
    render();

    const fetched = await window.CareerScout.fetchReadablePage(targetUrl, 12000);
    if (!fetched.ok) {
      folderScanReports[companyId] = opts.silent
        ? {
            loading: false,
            warn: false,
            showPasteFallback: false,
            message: '✨ 公式採用・マイページURL、ES設問、29卒目安スケジュールを自動セットしました！具体的な募集ページのURLを入れて「🔍 このURLから締切を自動取得」を押すか、マイページの本文をコピペして確定締切に更新できます。'
          }
        : {
            loading: false,
            warn: true,
            showPasteFallback: true,
            message: `ℹ️ 自動アクセスがサイト側の保護・ログイン制限等でブロックされました（${fetched.error}）。ページを開いて本文をコピーし、下の「📋 ページ本文から一括抽出」に貼ると即座に締切・残り日数を自動登録できます！`
          };
      render();
      return;
    }

    const parsed = window.CareerScout.analyzePageContent(fetched.text, targetUrl, cmp.name);
    const applied = applyAnalyzedResultToCompany(cmp, parsed, targetUrl, 'URL自動解析');

    if (applied.addedEvents > 0 || applied.addedEs > 0 || applied.linksUpdated > 0) {
      if (applied.addedEvents > 0) {
        rewardPet({
          exp: 15,
          coins: 10,
          mood: 6,
          icon: '🌐',
          label: `URLから締切を自動取得「${cmp.name}」`,
          speech: `${cmp.name}のURLから最新締切を${applied.addedEvents}件見つけたよ！忘れないように管理しようね✨`
        });
      }
      saveState();
      const parts = [];
      if (applied.addedEvents > 0) parts.push(`締切・説明会 ${applied.addedEvents}件を自動登録（残り日数を計算済）`);
      if (applied.addedEs > 0) parts.push(`ES設問 ${applied.addedEs}件を抽出`);
      if (applied.linksUpdated > 0) parts.push(`マイページ/説明会URLを自動更新`);
      folderScanReports[companyId] = {
        loading: false,
        warn: false,
        showPasteFallback: applied.addedEvents === 0,
        message: `✅ URL解析完了！${parts.join(' ／ ')}`
      };
      if (!opts.silent) {
        playUiSound('yes');
        showToast('🌐 URLから自動取得しました！', parts.join('・'), 'ok');
      }
    } else if (parsed.loginWall) {
      folderScanReports[companyId] = {
        loading: false,
        warn: true,
        showPasteFallback: true,
        message: '🔒 このURLはマイページのログイン画面でした。マイページにログイン後、締切一覧の文章をコピーして下の「📋 ページ本文から一括抽出」に貼ると一瞬で全締切＆残り日数を登録できます！'
      };
    } else {
      folderScanReports[companyId] = {
        loading: false,
        warn: true,
        showPasteFallback: true,
        message: 'ℹ️ ページを読み込みましたが、具体的な締切日時（○月○日など）の表記が見つかりませんでした。具体的なインターン募集ページのURLを貼るか、下の「📋 本文から一括抽出」をご利用ください。'
      };
    }
    render();
  }

  function runCompanyPastedTextScan(companyId, rawText, sourceUrl) {
    const cmp = getCompany(companyId);
    if (!cmp || !window.CareerScout) return;
    const text = String(rawText || '').trim();
    if (!text) {
      showToast('テキストを入力してください', 'マイページや募集ページの本文をコピーして貼り付けます', 'info');
      return;
    }
    const parsed = window.CareerScout.analyzePageContent(text, sourceUrl || cmp.eventUrl || cmp.url || '', cmp.name);
    const applied = applyAnalyzedResultToCompany(cmp, parsed, sourceUrl || cmp.eventUrl || cmp.url || '', 'ページ本文抽出');
    if (applied.addedEvents > 0 || applied.addedEs > 0 || applied.linksUpdated > 0) {
      rewardPet({
        exp: 15,
        coins: 10,
        mood: 6,
        icon: '📋',
        label: `ページ本文から締切抽出「${cmp.name}」`
      });
      saveState();
      playUiSound('yes');
      const parts = [];
      if (applied.addedEvents > 0) parts.push(`締切・イベント ${applied.addedEvents}件`);
      if (applied.addedEs > 0) parts.push(`ES設問 ${applied.addedEs}件`);
      if (applied.linksUpdated > 0) parts.push(`関連URL ${applied.linksUpdated}件`);
      folderScanReports[companyId] = {
        loading: false,
        warn: false,
        showPasteFallback: false,
        message: `✅ 貼り付けた本文から自動抽出しました：${parts.join(' ／ ')}（残り日数を自動計算済）`
      };
      showToast('✅ 本文から締切・ESを自動反映しました！', parts.join('・'), 'ok');
    } else {
      folderScanReports[companyId] = {
        loading: false,
        warn: true,
        showPasteFallback: true,
        message: '⚠️ 日付（例：6月20日 23:59 や 2027/02/10）を含む行が見つかりませんでした。締切日時が含まれる箇所を含めてコピーしてください。'
      };
    }
    render();
  }

  async function addCompanyAndAutoPopulate(opts = {}) {
    const rawName = String(opts.name || '').trim();
    if (!rawName) return;

    const existing = findExistingCompanyByName(rawName);
    if (existing) {
      state.ui.activeTab = 'folders';
      state.ui.openFolderId = existing.id;
      state.ui.folderSearch = '';
      render();
      showToast('すでに登録済みの企業です', `「${existing.name}」のフォルダを開きました`, 'info');
      return;
    }

    const catalogMatch = window.CareerScout ? window.CareerScout.findBestCatalogMatch(rawName) : null;
    const cmp = {
      id: uid('cmp'),
      name: catalogMatch && !opts.keepExactName ? catalogMatch.name : rawName,
      industry: String(opts.industry || (catalogMatch && catalogMatch.industry) || '志望業界').trim(),
      priority: String(opts.priority || 'A'),
      stage: 'マイページ登録・情報収集',
      mypageId: '',
      url: String(opts.url || (catalogMatch && catalogMatch.url) || '').trim(),
      mypageUrl: String(opts.mypageUrl || (catalogMatch && catalogMatch.mypageUrl) || '').trim(),
      eventUrl: String(opts.eventUrl || (catalogMatch && catalogMatch.eventUrl) || '').trim(),
      memo: String(opts.memo || (catalogMatch && catalogMatch.memo) || '').trim()
    };

    state.companies.unshift(cmp);
    ensureCompanyStarterKit(cmp);

    state.ui.activeTab = 'folders';
    state.ui.openFolderId = cmp.id;
    state.ui.folderSearch = '';

    const reward = rewardPet({
      exp: 20,
      coins: 10,
      mood: 6,
      icon: '📂',
      label: `企業フォルダ「${cmp.name}」を自動取得＆作成`,
      speech: `${cmp.name}のフォルダに採用URL・説明会・ESを自動セットしたよっ✨ +0.20 EXP！`
    });
    saveState();
    closeModal();
    playUiSound('yes');

    if (catalogMatch || cmp.url) {
      folderScanReports[cmp.id] = {
        loading: true,
        warn: false,
        showPasteFallback: false,
        message: `✨ 公式URL・ES雛形・29卒目安スケジュールを反映済！さらに ${cmp.eventUrl || cmp.url} から最新の締切を自動チェック中…`
      };
      render();
      showToast(
        `✨ ${cmp.name} を自動反映！（+${reward.expGain.toFixed(2)} EXP）`,
        '公式URL・マイページ・ES設問・締切チェック項目をセットしました',
        'gold'
      );
      if (!opts.skipLiveFetch && window.CareerScout) {
        await runCompanyUrlScan(cmp.id, cmp.eventUrl || cmp.url, { silent: true });
      }
    } else if (!opts.skipLiveFetch && window.CareerScout) {
      // Unknown company -> auto-discover official website & recruiting page from Web!
      folderScanReports[cmp.id] = {
        loading: true,
        warn: false,
        showPasteFallback: false,
        message: `🌐 Webから「${cmp.name}」の公式サイト・採用ページ・締切を自動検索しています…`
      };
      render();
      showToast(
        `📂 ${cmp.name} を作成＆Web自動検索中…`,
        'ES雛形を作成しました。公式採用URLと締切を取得しています',
        'gold'
      );
      scoutBusy = true;
      try {
        const discovered = await window.CareerScout.discoverCompanyFromWeb(cmp.name);
        if (discovered.industry && cmp.industry === '志望業界') cmp.industry = discovered.industry;
        if (discovered.url && !cmp.url) cmp.url = discovered.url;
        if (discovered.mypageUrl && !cmp.mypageUrl) cmp.mypageUrl = discovered.mypageUrl;
        if (discovered.eventUrl && !cmp.eventUrl) cmp.eventUrl = discovered.eventUrl;
        if (discovered.memo && !cmp.memo) cmp.memo = discovered.memo;

        // Update starter event URLs now that official URL was discovered
        if (cmp.url || cmp.mypageUrl) {
          state.events.forEach((ev) => {
            if (ev.companyId === cmp.id && ev.isEstimate && !ev.url) {
              ev.url = cmp.eventUrl || cmp.mypageUrl || cmp.url;
            }
          });
        }

        const applied = applyAnalyzedResultToCompany(cmp, {
          recruitUrl: discovered.url,
          mypageUrl: discovered.mypageUrl,
          eventUrl: discovered.eventUrl,
          events: discovered.events || [],
          esQuestions: discovered.esQuestions || []
        }, discovered.eventUrl || discovered.url, 'Web自動検索');

        saveState();
        folderScanReports[cmp.id] = {
          loading: false,
          warn: !cmp.url && applied.addedEvents === 0,
          showPasteFallback: applied.addedEvents === 0,
          message: discovered.statusMessage || '自動検索が完了しました。'
        };
      } finally {
        scoutBusy = false;
        render();
      }
    } else {
      render();
    }
  }

  async function fetchEventUrlLiveIntoModal() {
    const form = document.getElementById('formAddEvent');
    const urlInp = document.getElementById('inputEventUrl');
    const statusEl = document.getElementById('eventPasteStatus');
    if (!form || !urlInp || !window.CareerScout) return;
    const rawUrl = normalizeExternalUrl(urlInp.value);
    if (!rawUrl) {
      showToast('先にURLを入力してください', '説明会やインターン募集ページのURLを貼ってから押します', 'info');
      urlInp.focus();
      return;
    }

    if (statusEl) {
      statusEl.classList.remove('hidden');
      statusEl.textContent = `🌐 ${rawUrl} のページを読み込んで、締切日時・タイトル・場所を自動判定しています…`;
    }

    const fetched = await window.CareerScout.fetchReadablePage(rawUrl, 12000);
    if (!fetched.ok) {
      if (statusEl) {
        statusEl.textContent = `ℹ️ サイト側の保護により直接取得できませんでした（${fetched.error}）。ページの文章を上の貼り付け欄へコピーして「✨ 自動解析」を押してください。`;
      }
      return;
    }

    const parsed = window.CareerScout.analyzePageContent(fetched.text, rawUrl, '');
    const titleEl = form.querySelector('[name="title"]');
    const dtEl = form.querySelector('[name="dateTime"]');
    const locEl = form.querySelector('[name="location"]');
    const typeEl = form.querySelector('[name="type"]');
    const noteEl = form.querySelector('[name="note"]');

    const bestEv = parsed.events && parsed.events[0] ? parsed.events[0] : null;
    if (bestEv) {
      if (titleEl) titleEl.value = bestEv.title;
      if (dtEl) dtEl.value = bestEv.dateTime;
      if (typeEl && EVENT_TYPE_OPTIONS.includes(bestEv.type)) typeEl.value = bestEv.type;
      if (locEl && !locEl.value.trim()) locEl.value = bestEv.location;
      if (noteEl && !noteEl.value.trim()) noteEl.value = bestEv.note;
      const diffInfo = getTimeDiffInfo(bestEv.dateTime);
      if (statusEl) {
        statusEl.textContent = `✅ URLから自動判定しました！締切：${formatDateJP(bestEv.dateTime)}（${diffInfo.label}）`;
      }
      playUiSound('yes');
    } else {
      if (titleEl && !titleEl.value.trim() && parsed.pageTitle) titleEl.value = parsed.pageTitle.slice(0, 72);
      if (locEl && !locEl.value.trim()) locEl.value = detectPlatformFromUrl(rawUrl).location;
      if (statusEl) {
        statusEl.textContent = parsed.loginWall
          ? '🔒 ログインが必要なマイページでした。ログイン後の文章を上の貼り付け欄に貼ると締切を自動抽出できます。'
          : '✅ ページタイトルを取得しました（具体的な締切日時は見つからなかったため、下の欄で日時を指定してください）。';
      }
    }
  }

  function formatDateJP(iso) {
    if (!iso) return '未設定';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const wd = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()}(${wd}) ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatTimeShort(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function toDtLocal(iso) {
    const d = iso ? new Date(iso) : new Date(Date.now() + 48 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatGcalUTC(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  }

  function getTimeDiffInfo(iso, done = false) {
    if (done) return { label: '提出済 ✅', level: 'done', ms: Infinity, overdue: false };
    const ms = new Date(iso).getTime() - Date.now();
    if (ms < 0) return { label: '期限超過！', level: 'urgent', ms, overdue: true };
    const mins = Math.floor(ms / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    if (hours < 24) return { label: `あと ${hours}時間`, level: 'urgent', ms, overdue: false };
    if (days <= 3) return { label: `あと ${days}日`, level: 'soon', ms, overdue: false };
    return { label: `あと ${days}日`, level: 'normal', ms, overdue: false };
  }

  function getAllEventsSortedAsc() {
    return [...state.events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
  }

  function getPendingEventsSortedAsc() {
    return getAllEventsSortedAsc().filter((e) => !e.done);
  }

  function getOverduePendingEvents() {
    return getPendingEventsSortedAsc().filter((e) => new Date(e.dateTime).getTime() < Date.now());
  }

  function getUrgentPendingEvents() {
    return getPendingEventsSortedAsc().filter((e) => new Date(e.dateTime).getTime() - Date.now() <= 48 * 3600 * 1000);
  }

  function getSwipeDeck() {
    const skipped = new Set(state.swipeSession.skippedIds || []);
    return getPendingEventsSortedAsc().filter((e) => !skipped.has(e.id));
  }

  let mobileToastTimer = null;

  // ---------- Toasts & Evolution Fanfare ----------
  function showToast(title, body, variant = 'ok', opts = {}) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const isMob = state.ui.deviceMode === 'mobile';
    const icon = variant === 'urgent' ? '🚨' : variant === 'gold' ? '✨' : variant === 'info' ? '☁️' : '✅';
    const el = document.createElement('div');
    el.className = `toast ${variant}`;

    if (isMob) {
      if (mobileToastTimer) {
        clearTimeout(mobileToastTimer);
        mobileToastTimer = null;
      }
      stack.innerHTML = '';
      const compact = String(opts.compactText || title).trim();
      const hasLeadIcon = /^[✨✅🚨☁️🎉🕵️🍰📋🌐📊🔥✍️]/.test(compact);
      el.classList.add('toast-single-row');
      el.innerHTML = `
        ${hasLeadIcon ? '' : `<span class="toast-ic" aria-hidden="true">${icon}</span>`}
        <span class="toast-line">${esc(compact)}</span>
      `;
      stack.appendChild(el);
      const stay = opts.duration || 1800;
      mobileToastTimer = setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.2s ease';
        setTimeout(() => { if (el.parentNode) el.remove(); }, 220);
      }, stay);
      return;
    }

    el.innerHTML = `
      <div style="font-size:20px;line-height:1.1;">${icon}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:15px;font-weight:900;color:var(--ink-black);">${esc(title)}</div>
        <div style="font-size:13.5px;color:var(--ink-body);margin-top:2px;line-height:1.45;">${esc(body)}</div>
      </div>
    `;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function triggerPushDemo() {
    const urgent = getPendingEventsSortedAsc()[0];
    const cmp = urgent ? getCompany(urgent.companyId) : null;
    const title = urgent ? `【${getTimeDiffInfo(urgent.dateTime).label}】${cmp ? cmp.name : '締切リマインド'}` : '【キャリパス29】通知テスト';
    const body = urgent ? `${urgent.title}（${formatDateJP(urgent.dateTime)}）` : `未提出の締切はゼロ！${state.pet.name}も大喜びだよ♪`;
    const banner = document.getElementById('iosPushBanner');
    if (state.ui.deviceMode === 'mobile' && banner) {
      document.getElementById('iosPushTitle').textContent = title;
      document.getElementById('iosPushBody').textContent = body;
      banner.classList.add('show');
      playUiSound('yes');
      setTimeout(() => banner.classList.remove('show'), 4200);
    } else {
      showToast(title, body, 'urgent');
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: './icons/icon-192.png' }); } catch {}
    }
  }

  function openEvolutionFanfare(result) {
    const root = document.getElementById('evoRoot');
    if (!root) return;
    playUiSound('evo');
    root.classList.remove('hidden');
    const titleStr = state.pet.currentTitle || result.afterStage.name;
    const pal = window.CareerPet.getPalette(state.pet.currentPaletteId);
    root.innerHTML = `
      <div class="evo-dialog">
        <div class="sakurai-kicker" style="background:var(--gold-soft);color:var(--gold-dark);border-color:var(--gold-border);">ENDLESS EVOLUTION!!</div>
        <h2 class="display-h1" style="margin:10px 0 6px;color:var(--gold-dark);">✨ Lv.${result.afterLevel} ランダム覚醒！</h2>
        <div style="font-size:15px;font-weight:900;color:var(--ink-body);margin-bottom:8px;">
          新称号：<span style="color:var(--gold-dark);font-size:17px;">「${esc(titleStr)}」</span>
        </div>
        <div style="margin:6px auto 10px;display:grid;place-items:center;padding:10px;border-radius:18px;background:${pal.bg};border:2px solid var(--ink-black);">
          ${window.CareerPet.renderCreatureSvg(result.afterStage.id, { mode: 'full', paletteId: state.pet.currentPaletteId, accessory: state.pet.equippedAccessory, isHappy: true })}
        </div>
        <div class="flex gap-1 justify-center flex-wrap mb-2">
          <span class="tag tag-black">${esc(result.afterStage.outfitName)}</span>
          <span class="tag tag-mode">${esc(pal.name)}</span>
        </div>
        <p style="margin:0 0 16px;font-size:14px;font-weight:700;color:var(--ink-body);">${esc(result.afterStage.desc)}</p>
        <div class="flex gap-2 justify-center flex-wrap">
          <button type="button" class="sbtn sbtn-gold" data-action="evo-goto-pet">✨ 育成ルームで見る</button>
          <button type="button" class="sbtn sbtn-ghost" data-action="close-evo">スキップして閉じる</button>
        </div>
      </div>
    `;
  }

  function closeEvolutionFanfare() {
    const root = document.getElementById('evoRoot');
    if (root) {
      root.classList.add('hidden');
      root.innerHTML = '';
    }
  }

  function rewardPet(opts) {
    const res = window.CareerPet.grantReward(state.pet, opts);
    petJustHappy = true;
    petPopText = `+${res.expGain.toFixed(2)} EXP!`;
    setTimeout(() => { petJustHappy = false; petPopText = ''; }, 1400);
    if (res.evolved) {
      setTimeout(() => openEvolutionFanfare(res), 220);
    }
    return res;
  }

  // ---------- Google Calendar & ICS ----------
  function buildGcalUrl(ev) {
    const cmp = getCompany(ev.companyId);
    const title = `【${ev.type}】${cmp ? cmp.name : ''}｜${ev.title}`;
    const start = formatGcalUTC(ev.dateTime);
    const end = formatGcalUTC(ev.endDateTime || addHoursISO(ev.dateTime, 1));
    const details = `キャリパス29 登録\n企業: ${cmp ? cmp.name : '-'}\nURL: ${ev.url || '-'}\nメモ: ${ev.note || '-'}`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${start}/${end}`,
      details,
      location: ev.location || 'オンライン'
    });
    if (state.auth.email) params.set('authuser', state.auth.email);
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  async function syncEventToGoogleCalendar(ev, openTabFallback = false) {
    const cmp = getCompany(ev.companyId);
    ev.gcalSynced = true;
    state.gcal.syncedCount = state.events.filter((e) => e.gcalSynced).length;
    state.gcal.lastSyncAt = new Date().toISOString();

    if (window.CareerSync && window.CareerSync.isTokenValid()) {
      try {
        const res = await window.CareerSync.pushEventToGoogleCalendar(ev, cmp ? cmp.name : '就活');
        if (res.ok) {
          saveState();
          showToast('Googleカレンダーに自動記入 ✅', `${cmp ? cmp.name : ''}「${ev.title}」を登録しました`, 'ok');
          return;
        }
      } catch {}
    }
    saveState();
    if (openTabFallback) {
      window.open(buildGcalUrl(ev), '_blank', 'noopener,noreferrer');
    }
  }

  function downloadICS(eventsList) {
    const items = (eventsList && eventsList.length ? eventsList : getPendingEventsSortedAsc());
    const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareerPath29//JP', 'CALSCALE:GREGORIAN'];
    items.forEach((ev) => {
      const cmp = getCompany(ev.companyId);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.id}@careerpath29.app`,
        `DTSTAMP:${formatGcalUTC(new Date().toISOString())}`,
        `DTSTART:${formatGcalUTC(ev.dateTime)}`,
        `DTEND:${formatGcalUTC(ev.endDateTime || addHoursISO(ev.dateTime, 1))}`,
        `SUMMARY:${escIcs(`【${ev.type}】${cmp ? cmp.name : ''}｜${ev.title}`)}`,
        `DESCRIPTION:${escIcs(ev.note || '')}`,
        `LOCATION:${escIcs(ev.location || 'オンライン')}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT24H',
        'ACTION:DISPLAY',
        'DESCRIPTION:キャリパス29 締切リマインド',
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'careerpath29_schedule.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('カレンダー(.ics)書き出し完了', `${items.length}件を保存しました`, 'ok');
  }

  function copyText(text, okMsg = 'コピーしました') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('コピー完了', okMsg, 'ok'))
        .catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('コピー完了', okMsg, 'ok');
    } catch {
      showToast('コピー失敗', '手動でコピーしてください', 'urgent');
    }
    ta.remove();
  }

  // ---------- Gmail Login & PC <-> iPhone Cloud Sync ----------
  async function handleGoogleLoginFlow(customClientId) {
    const cid = (customClientId || window.CareerSync.getClientId()).trim();
    if (!cid) {
      openGmailLoginModal();
      return;
    }
    try {
      const profile = await window.CareerSync.requestGoogleLogin({
        clientId: cid,
        hintEmail: state.auth.email || undefined
      });
      state.auth.loggedIn = true;
      if (profile.email) state.auth.email = profile.email;
      if (profile.name) state.auth.name = profile.name;
      if (profile.picture) state.auth.picture = profile.picture;
      saveState({ skipCloudPush: true, keepTimestamp: true });
      showToast('Googleログイン完了！', `${state.auth.email || 'Googleアカウント'}でPC⇔iPhone同期を開始します…`, 'info');
      await runCloudSync('auto', true);
      closeModal();
      render();
    } catch (err) {
      const msg = err && err.message ? err.message : '';
      if (msg === 'GIS_NOT_LOADED') {
        showToast('Google認証スクリプト読込中', 'オンライン接続を確認して数秒後にもう一度押してください。', 'urgent');
      } else if (msg === 'LOGIN_CANCELLED' || msg === 'popup_closed_by_user') {
        showToast('ログインをキャンセルしました', 'いつでも右上の「Gmail同期」からログインできます。', 'info');
      } else {
        showToast('Googleログインできませんでした', `Client IDまたは承認済み生成元 (${location.origin}) を確認してください。`, 'urgent');
      }
    }
  }

  async function runCloudSync(mode = 'auto', showMsg = true) {
    if (!window.CareerSync || !window.CareerSync.isTokenValid()) {
      if (showMsg) openGmailLoginModal();
      return;
    }
    try {
      const result = await window.CareerSync.syncBidirectional(state, mode, {
        onStatusChange: () => updateSyncHud()
      });
      state.auth.lastCloudSyncAt = new Date().toISOString();
      if (result.action === 'pulled' && result.remote) {
        applyRemotePayload(result.remote);
        if (showMsg) showToast('☁️ クラウドから最新データを取得！', 'PC / iPhone 間のデータを最新にそろえました。', 'ok');
      } else if (result.action === 'pushed') {
        saveState({ skipCloudPush: true, keepTimestamp: true });
        if (showMsg) showToast('☁️ Gmailクラウドへ保存完了！', 'もう一方の端末（PC / iPhone）を開くと自動で反映されます。', 'ok');
      } else if (result.action === 'up_to_date') {
        saveState({ skipCloudPush: true, keepTimestamp: true });
        if (showMsg) showToast('☁️ すでに最新で同期済みです', 'PCとiPhoneのデータは一致しています。', 'ok');
      } else if (result.action === 'empty_cloud' && showMsg) {
        showToast('クラウドに保存データがありません', '「クラウドへ保存」を押すと初回アップロードできます。', 'info');
      }
      updateSyncHud();
    } catch (err) {
      if (err && err.message === 'TOKEN_EXPIRED') {
        state.auth.loggedIn = false;
        updateSyncHud();
        if (showMsg) showToast('再ログインが必要です', 'セキュリティのため「Googleでログイン」をもう一度押してください。', 'info');
      } else if (showMsg) {
        showToast('クラウド同期エラー', 'Google Cloudで「Google Drive API」が有効か確認してください。', 'urgent');
      }
    }
  }

  function updateSyncHud() {
    const syncInfo = window.CareerSync ? window.CareerSync.getStatus() : { connected: false, status: 'idle' };
    const pill = document.getElementById('btnSyncStatusHeader');
    const lbl = document.getElementById('headerSyncLabel');
    const mobChip = document.getElementById('btnMobileSync');
    const mobTxt = document.getElementById('mobileSyncChipText');

    const cls = syncInfo.status === 'syncing'
      ? 'is-syncing'
      : syncInfo.connected
        ? 'is-synced'
        : '';

    if (pill) {
      pill.classList.remove('is-synced', 'is-syncing');
      if (cls) pill.classList.add(cls);
    }
    if (mobChip) {
      mobChip.classList.remove('is-synced', 'is-syncing');
      if (cls) mobChip.classList.add(cls);
    }

    if (lbl) {
      if (syncInfo.status === 'syncing') lbl.textContent = '同期中…';
      else if (syncInfo.connected) lbl.textContent = state.auth.email ? `☁️ ${state.auth.email.split('@')[0]}` : '☁️ 同期済';
      else lbl.textContent = state.auth.email ? `G ${state.auth.email.split('@')[0]}` : 'G Gmailログイン';
    }
    if (mobTxt) {
      if (syncInfo.status === 'syncing') mobTxt.textContent = '同期中';
      else if (syncInfo.connected) mobTxt.textContent = '同期済';
      else mobTxt.textContent = 'ログイン';
    }
  }

  // ---------- Tinder Swipe Commit -> Auto-Reflect into Folder + Grow Tamagotchi! ----------
  function commitSwipeDecision(eventId, decision) {
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;
    const cmp = getCompany(ev.companyId);

    if (decision === 'submitted') {
      const wasOnTime = new Date(ev.dateTime).getTime() >= Date.now();
      ev.done = true;
      ev.submittedAt = new Date().toISOString();
      ev.submittedVia = 'swipe';
      state.swipeSession.skippedIds = (state.swipeSession.skippedIds || []).filter((id) => id !== eventId);
      state.swipeSession.history.unshift({ eventId, decision: 'submitted', time: ev.submittedAt });
      state.swipeSession.recentReflected.unshift({
        eventId,
        companyId: ev.companyId,
        companyName: cmp ? cmp.name : '企業フォルダ',
        title: ev.title,
        time: ev.submittedAt
      });
      state.swipeSession.recentReflected = state.swipeSession.recentReflected.slice(0, 6);

      const exp = wasOnTime ? 65 : 40;
      const expDisp = (exp / 100).toFixed(2);
      const reward = rewardPet({
        exp,
        coins: 20,
        mood: 12,
        punctuality: wasOnTime ? 20 : 8,
        onTime: wasOnTime,
        swipeRight: true,
        icon: wasOnTime ? '⏰' : '✅',
        label: `${cmp ? cmp.name : ''} 提出完了${wasOnTime ? '（期限厳守ボーナス!）' : ''}`,
        speech: wasOnTime
          ? `期限を守って提出できたね！えらい！！ +${expDisp} EXP コツコツ成長中っ✨`
          : `提出おつかれさま！+${expDisp} EXP 貯まったよ♪`
      });

      playUiSound('yes');
      showToast(
        `✅ 提出済 → フォルダ反映 ＆ ${state.pet.name} +${reward.expGain.toFixed(2)} EXP！`,
        `${cmp ? `「${cmp.name}」` : ''}に反映${wasOnTime ? '（⏰期限厳守ボーナス付・🪙+20）' : '（🪙+20）'}`,
        'gold',
        { compactText: `提出済 ✓ ${cmp ? sgShortName(cmp.name) : ''} +${reward.expGain.toFixed(2)} EXP`, duration: 1500 }
      );
    } else {
      if (!state.swipeSession.skippedIds.includes(eventId)) {
        state.swipeSession.skippedIds.push(eventId);
      }
      state.swipeSession.history.unshift({ eventId, decision: 'pending', time: new Date().toISOString() });
      playUiSound('no');
      showToast('未提出として保留', `「${ev.title}」は未提出のまま残しました`, 'info', { compactText: '未提出に保留', duration: 1300 });
    }

    saveState();
    render();
  }

  function undoLastSwipe() {
    const last = (state.swipeSession.history || []).shift();
    if (!last) {
      showToast('戻す履歴がありません', '直前のスワイプ操作はありません。', 'info');
      return;
    }
    const ev = state.events.find((e) => e.id === last.eventId);
    if (ev) {
      if (last.decision === 'submitted') {
        ev.done = false;
        ev.submittedAt = null;
        ev.submittedVia = null;
        state.swipeSession.recentReflected = (state.swipeSession.recentReflected || []).filter((r) => r.eventId !== last.eventId);
      } else {
        state.swipeSession.skippedIds = (state.swipeSession.skippedIds || []).filter((id) => id !== last.eventId);
      }
    }
    playUiSound('select');
    saveState();
    render();
    showToast('1つ前に戻しました', 'もう一度スワイプできます', 'info');
  }

  // ---------- Sakurai Header & 5-Tab Navigation ----------
  function renderUrgentRibbon() {
    const ribbon = document.getElementById('urgentRibbon');
    if (!ribbon) return;
    const urgent = getUrgentPendingEvents();
    if (!urgent.length || state.ui.deviceMode === 'mobile') {
      ribbon.classList.add('hidden');
      return;
    }
    const top = urgent[0];
    const cmp = getCompany(top.companyId);
    const info = getTimeDiffInfo(top.dateTime);
    ribbon.classList.remove('hidden');
    ribbon.innerHTML = `
      <div class="flex items-center gap-2 flex-wrap">
        <span class="tag tag-black">${esc(info.label)}</span>
        <span>${esc(cmp ? cmp.name : '')}「${esc(top.title)}」（${formatDateJP(top.dateTime)}）</span>
      </div>
      <button type="button" class="sbtn sbtn-sm" data-action="goto-swipe-now">👆 スワイプで提出確認</button>
    `;
  }

  function renderHeaderAndTabs() {
    const theme = state.ui.activeTab || 'pet';
    document.body.setAttribute('data-theme', theme);
    document.body.classList.toggle('font-large', !!state.reminderSettings.fontLarge);

    const isMobile = state.ui.deviceMode === 'mobile';
    document.body.classList.toggle('mode-mobile', isMobile);
    document.body.classList.toggle('mode-pc', !isMobile);

    document.getElementById('btnModePC').classList.toggle('active', !isMobile);
    document.getElementById('btnModeMobile').classList.toggle('active', isMobile);

    updateSyncHud();

    const pendingCount = getPendingEventsSortedAsc().length;
    const petInfo = window.CareerPet.getProgressInfo(state.pet);
    const isPinch = getOverduePendingEvents().length > 0;

    const bar = document.getElementById('mainTabBar');
    bar.innerHTML = TABS.map((t) => {
      const act = state.ui.activeTab === t.id || (t.id === 'folders' && state.ui.activeTab === 'es');
      if (t.isCenter) {
        return `
          <button type="button" class="nav-tab nav-tab-center ${act ? 'active' : ''}"
            data-tab="${t.id}" data-help="${esc(t.help)}" style="--tab-color:${t.color};">
            <span class="tab-pet-avatar">
              ${window.CareerPet.renderCreatureSvg(petInfo.displayStage.id, { mode: 'face' })}
            </span>
            <span class="tab-pet-meta">
              <span class="tab-pet-name">${esc(state.pet.name || 'ななちゃん')}</span>
              <span class="tab-pet-lvl">Lv.${petInfo.level} ・ ${esc(petInfo.displayStage.name)}</span>
            </span>
          </button>
        `;
      }
      const badge = t.id === 'folders'
        ? `<span class="nav-tab-count">${state.companies.length}</span>`
        : t.id === 'swipe' && pendingCount > 0
          ? `<span class="nav-tab-count is-alert">${pendingCount}</span>`
          : t.id === 'es'
            ? `<span class="nav-tab-count">${state.esList.length}</span>`
            : '';
      return `
        <button type="button" class="nav-tab ${act ? 'active' : ''}"
          data-tab="${t.id}" data-help="${esc(t.help)}" style="--tab-color:${t.color};">
          <span style="font-size:19px;">${t.icon}</span>
          <span>${esc(t.pcLabel)}</span>
          ${badge}
        </button>
      `;
    }).join('');
  }

  // =========================================================
  // VIEW 3 (CENTER TAB): 2Dぷにキャラ無限育成 ＆ 自己分析ルーム !!
  // =========================================================
  function getPetDynamicSpeech(petInfo) {
    const overdue = getOverduePendingEvents();
    const nextPending = getPendingEventsSortedAsc()[0];
    if (overdue.length > 0) {
      const c = getCompany(overdue[0].companyId);
      return `💦 あわわ！${c ? c.name : ''}の締切が過ぎちゃってるよ！今すぐ提出チェックしよっ！`;
    }
    if (state.pet.lastActionText) {
      return state.pet.lastActionText;
    }
    if (nextPending) {
      const c = getCompany(nextPending.companyId);
      const td = getTimeDiffInfo(nextPending.dateTime);
      return `次は ${c ? c.name : ''}（${td.label}）だね！コツコツ提出して一緒に成長しよっ✨`;
    }
    return `すべての締切クリアっ！えへへ、あなたってほんと頼りになるね✨`;
  }

  function viewPet(isMobile = false) {
    const petInfo = window.CareerPet.getProgressInfo(state.pet);
    const isPinch = getOverduePendingEvents().length > 0;
    const speech = getPetDynamicSpeech(petInfo);
    const subTab = state.ui.petSubTab || 'analysis';
    const nextEv = getPendingEventsSortedAsc()[0];
    const draftEs = state.esList.find((e) => e.status !== '提出済');
    const stageBgStyle = isPinch ? '' : `style="background:${petInfo.palette.bg};"`;
    const unlockedCount = (state.pet.unlockedStages || ['lv1']).length;

    const petStageCard = `
      <div class="pet-stage-shell">
        <div class="pet-lcd-screen ${isPinch ? 'mood-pinch' : ''}" ${stageBgStyle}>
          <div class="pet-lcd-hud">
            <span class="pet-lcd-pill">Lv.${petInfo.level} ${esc(petInfo.displayStage.name)}</span>
            <span class="pet-lcd-pill">🪙 ${state.pet.coins}</span>
          </div>

          <div class="flex gap-1 flex-wrap justify-center mt-1" style="z-index:4;">
            <span class="tag tag-black" style="font-size:11.5px;">🏷️ ${esc(state.pet.currentTitle || '星降る29卒ルーキー')}</span>
            <span class="tag tag-mode" style="font-size:11px;">∞ 永遠成長・1/100</span>
          </div>

          <div class="pet-speech-bubble mt-1">${esc(speech)}</div>

          <button type="button" class="pet-creature-btn" data-action="pet-tap" data-help="タップしてほっぺをぷにっとすると +0.02 EXP ＆ 応援してくれます">
            ${petPopText ? `<span class="pet-float-pop">${esc(petPopText)}</span>` : ''}
            ${window.CareerPet.renderCreatureSvg(petInfo.displayStage.id, {
              mode: 'full',
              paletteId: state.pet.currentPaletteId,
              accessory: state.pet.equippedAccessory,
              isPinch,
              isHappy: petJustHappy
            })}
          </button>

          <div style="width:100%;z-index:4;">
            <div class="flex justify-between items-center" style="font-size:12.5px;font-weight:900;margin-bottom:5px;">
              <span class="pixel-font">EXP ${petInfo.inLevel.toFixed(2)} / ${petInfo.perLevel.toFixed(2)}</span>
              <span style="color:var(--gold-dark);">Lv.${petInfo.level + 1}まで ${petInfo.pct.toFixed(2)}%</span>
            </div>
            <div class="gauge-track pet-exp-track" style="height:14px;">
              <div class="gauge-fill" style="width:${Math.max(2, petInfo.pct)}%;background:linear-gradient(90deg,#ec4899,#f59e0b);"></div>
            </div>
          </div>
        </div>

        <div class="pet-stats-row">
          <div class="pet-stat-box">
            <div class="pet-stat-val">🔥 ${state.pet.streak}回</div>
            <div class="pet-stat-lbl">連続厳守</div>
          </div>
          <div class="pet-stat-box">
            <div class="pet-stat-val">👗 ${unlockedCount}/10</div>
            <div class="pet-stat-lbl">解放衣装</div>
          </div>
          <div class="pet-stat-box">
            <div class="pet-stat-val">✨ ${state.pet.awakeningCount || 0}回</div>
            <div class="pet-stat-lbl">無限覚醒</div>
          </div>
        </div>

        <div class="pet-actions-row">
          <button type="button" class="sbtn sbtn-gold" data-action="pet-feed" data-help="コイン10枚でスイーツを差し入れます（+0.15 EXP）">
            🍰 スイーツ (10🪙)
          </button>
          <button type="button" class="sbtn" data-action="pet-tap" data-help="ほっぺをぷにっとして応援してもらいます（+0.02 EXP）">
            💕 ぷにっと応援
          </button>
        </div>

        <button type="button" class="sbtn sbtn-indigo w-full mt-2" data-action="pet-random-evolve"
          data-help="10種の衣装×8色×12オーラ×256称号からランダム生成し、永遠に新しい姿へ進化できます">
          🎲 ランダム進化・新姿生成 (15🪙)
        </button>
      </div>
    `;

    // Right / Lower interactive subpanel
    const subTabsHtml = `
      <div class="flex gap-1 flex-wrap mb-3 pet-subtabs-strip">
        ${[
          ['analysis', '🔮 自己分析'],
          ['missions', '🎯 ごほうび'],
          ['shop', '👗 きせかえ'],
          ['dex', '📖 10種図鑑'],
          ['log', '📜 記録']
        ].map(([id, lbl]) => `
          <button type="button" class="sbtn sbtn-sm ${subTab === id ? 'sbtn-gold' : ''}" data-action="set-pet-subtab" data-sub="${id}">${lbl}</button>
        `).join('')}
      </div>
    `;

    let subBodyHtml = '';
    if (subTab === 'analysis') {
      const cat = state.ui.analysisCategory || 'pr';
      const reports = state.pet.analysisHistory || [];
      const latest = reports.find((r) => r.category === cat) || reports[0] || null;
      subBodyHtml = `
        ${isMobile ? '' : `<div style="font-size:13.5px;font-weight:900;color:var(--ink-black);margin-bottom:8px;">
          ✨ ${esc(state.pet.name)}があなたの企業フォルダ・締切実績・ESを分析して文章を作成します
        </div>`}
        <div class="flex gap-1 flex-wrap mb-2 analysis-cat-strip">
          ${[
            ['pr', '自己PR'],
            ['axis', '就活の軸'],
            ['strength', '強み・弱み'],
            ['gakuchika', 'ガクチカ']
          ].map(([cid, clbl]) => `
            <button type="button" class="sbtn sbtn-sm ${cat === cid ? 'sbtn-indigo' : ''}" data-action="set-analysis-cat" data-cat="${cid}">${clbl}</button>
          `).join('')}
        </div>

        <button type="button" class="sbtn sbtn-gold w-full mb-3" data-action="run-self-analysis"
          data-help="登録データをもとに毎回ランダムな切り口で自己分析文章を生成します（+0.10 EXP）">
          ${isMobile ? '🎲 自己分析をつくる' : '🎲 私のデータを分析して文章をランダム生成（+0.10 EXP）'}
        </button>

        ${latest ? `
          <div class="analysis-partner-box mb-3">
            <div class="analysis-partner-avatar">
              ${window.CareerPet.renderCreatureSvg(petInfo.displayStage.id, { mode: 'face' })}
            </div>
            <div style="flex:1;min-width:0;">
              <div class="flex items-center gap-1 flex-wrap mb-1">
                <span class="tag tag-black">${esc(latest.archetypeBadge)}</span>
                <span style="font-size:13px;font-weight:900;color:var(--gold-dark);">${esc(latest.archetype)}</span>
              </div>
              <div style="font-size:13px;font-weight:800;color:var(--ink-body);line-height:1.5;">${esc(latest.partnerComment)}</div>
            </div>
          </div>

          <div class="flex justify-between items-center gap-2 mb-1">
            <strong style="font-size:14.5px;">📄 ${esc(latest.title)}</strong>
            <span class="tag tag-mode mono">${(latest.text || '').replace(/\n/g, '').length}字</span>
          </div>
          <textarea class="analysis-essay-box" id="latestAnalysisText" data-analysis-id="${latest.id}">${esc(latest.text)}</textarea>
          <div class="flex gap-2 flex-wrap mt-2">
            <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="run-self-analysis">🎲 別の表現で再生成</button>
            <button type="button" class="sbtn sbtn-sm" data-action="copy-analysis-text">📋 文章をコピー</button>
            <button type="button" class="sbtn sbtn-sm sbtn-green" data-action="save-analysis-to-es">✍️ ES・メモへ保存</button>
          </div>
        ` : (isMobile ? '' : `
          <div class="sakurai-card card-pad-sm" style="background:var(--bg-soft);font-size:13.5px;font-weight:700;color:var(--ink-body);">
            上の「🎲 私のデータを分析して文章をランダム生成」を押すと、あなたの志望業界・締切厳守実績・ESメモから<strong>自己PRや就活の軸を自動作成</strong>します！
          </div>
        `)}

        ${reports.length > 1 ? `
          <div class="mt-3">
            <div style="font-size:12.5px;font-weight:900;color:var(--ink-muted);margin-bottom:6px;">📚 過去の分析履歴（PC版Excelにも自動出力）</div>
            <div class="flex-col gap-1">
              ${reports.slice(1, 4).map((r) => `
                <div class="sakurai-card card-pad-sm flex items-center justify-between gap-2">
                  <div class="truncate" style="font-size:13px;font-weight:800;">[${esc(r.categoryLabel)}] ${esc(r.title)}</div>
                  <button type="button" class="sbtn sbtn-sm" data-action="copy-analysis-item" data-id="${r.id}">コピー</button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
    } else if (subTab === 'missions') {
      subBodyHtml = `
        ${isMobile ? '' : `<div class="sakurai-card card-pad-sm mb-3" style="background:var(--gold-soft);border-color:var(--gold-border);font-size:13px;font-weight:800;color:var(--gold-dark);">
          🌱 じっくり成長モード（1/100）：Lv上限なし！毎日の提出やES執筆で少しずつ、永遠に成長し続けます。
        </div>`}
        <div class="flex-col gap-2">
          <div class="mission-item">
            <div style="min-width:0;flex:1;">
              <div style="font-size:15px;font-weight:900;">👆 締切を期限前にスワイプ提出</div>
              <div style="font-size:12.5px;color:var(--ink-body);">${nextEv ? `次：${esc(nextEv.title)}` : 'すべて提出完了！'}</div>
              <span class="mission-reward">+0.65 EXP / 🪙+20 / 連続厳守UP</span>
            </div>
            <button type="button" class="sbtn sbtn-sm sbtn-red" data-action="goto-swipe-now">実行 →</button>
          </div>

          <div class="mission-item">
            <div style="min-width:0;flex:1;">
              <div style="font-size:15px;font-weight:900;">✍️ ESを仕上げて「提出済」にする</div>
              <div style="font-size:12.5px;color:var(--ink-body);">${draftEs ? `下書き：${esc(draftEs.title)}` : '新しいESを追加しよう'}</div>
              <span class="mission-reward">+0.50 EXP / 🪙+30 / ESちせいUP</span>
            </div>
            <button type="button" class="sbtn sbtn-sm sbtn-green" data-tab="es">書く →</button>
          </div>

          <div class="mission-item">
            <div style="min-width:0;flex:1;">
              <div style="font-size:15px;font-weight:900;">🎉 Web面談・インターン決定を登録</div>
              <div style="font-size:12.5px;color:var(--ink-body);">カレンダー連携＆大成長ボーナス！</div>
              <span class="mission-reward">+0.80 EXP / 🪙+50</span>
            </div>
            <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="open-confirm-decision">登録 →</button>
          </div>
        </div>
      `;
    } else if (subTab === 'shop') {
      const owned = state.pet.ownedAccessories || ['none', 'sparkle'];
      const unlocked = state.pet.unlockedStages || ['lv1'];
      subBodyHtml = `
        <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
          <div style="font-size:13.5px;font-weight:900;">👗 衣装チェンジ（全10種・解放 ${unlocked.length}/10）</div>
          <button type="button" class="sbtn sbtn-sm" data-action="pet-free-shuffle">🎲 解放済みランダム着替</button>
        </div>
        <div class="flex gap-1 flex-wrap mb-3">
          ${window.CareerPet.STAGES.map((st) => {
            const isOpen = unlocked.includes(st.id);
            const isCur = petInfo.displayStage.id === st.id;
            return `
              <button type="button" class="sbtn sbtn-sm ${isCur ? 'sbtn-gold' : ''}"
                data-action="select-outfit" data-outfit="${st.id}" ${isOpen ? '' : 'disabled style="opacity:0.45;cursor:not-allowed;"'}>
                ${isOpen ? `${esc(st.outfitName)}` : `🔒 No.${st.index}`}
              </button>
            `;
          }).join('')}
        </div>

        <div style="font-size:13.5px;font-weight:900;margin:10px 0 6px;">🎨 ステージカラー演出（全8色）</div>
        <div class="flex gap-1 flex-wrap mb-3">
          ${window.CareerPet.PALETTES.map((pal) => `
            <button type="button" class="palette-chip ${state.pet.currentPaletteId === pal.id ? 'active' : ''}" data-action="select-palette" data-palette="${pal.id}">
              <span class="palette-swatch" style="background:${pal.bg};"></span>
              <span>${esc(pal.name)}</span>
            </button>
          `).join('')}
        </div>

        <div style="font-size:13.5px;font-weight:900;margin:10px 0 8px;">
          ✨ ステージオーラ全12種（所持：<strong style="color:var(--gold-dark);">🪙 ${state.pet.coins}</strong>）
        </div>
        <div class="shop-grid">
          ${window.CareerPet.ACCESSORIES.map((acc) => {
            const has = owned.includes(acc.id);
            const eq = state.pet.equippedAccessory === acc.id;
            return `
              <button type="button" class="shop-tile ${eq ? 'is-equipped' : ''}" data-action="pet-acc" data-acc="${acc.id}">
                <div style="font-size:26px;">${acc.emoji}</div>
                <div style="font-size:13px;font-weight:900;">${esc(acc.name)}</div>
                <div style="font-size:11px;color:var(--ink-muted);">${esc(acc.desc)}</div>
                <span class="tag ${eq ? 'tag-black' : has ? 'tag-green' : 'tag-mode'}" style="margin-top:4px;">
                  ${eq ? '演出中' : has ? '使う' : `🪙 ${acc.price}`}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (subTab === 'dex') {
      const unlocked = state.pet.unlockedStages || ['lv1'];
      const gallery = state.pet.endlessGallery || [];
      subBodyHtml = `
        <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:var(--ink-body);">
          全10種の2Dぷにキャラ衣装 × 8カラー × 12オーラ × 256称号＝<strong>24万通り以上</strong>！レベルアップやランダム進化ガチャで永遠にコレクションが増えます。
        </p>
        <div class="dex-grid mb-3">
          ${window.CareerPet.STAGES.map((st) => {
            const isOpen = unlocked.includes(st.id);
            const isCur = st.id === petInfo.displayStage.id;
            return `
              <div class="dex-card ${isCur ? 'is-current' : ''} ${isOpen ? '' : 'is-locked'}">
                <div style="display:grid;place-items:center;">
                  ${window.CareerPet.renderCreatureSvg(st.id, { mode: 'dex' })}
                </div>
                <div style="font-size:12.5px;font-weight:900;margin-top:4px;">${isOpen ? esc(st.name) : '？？？'}</div>
                <div style="font-size:10.5px;color:var(--ink-muted);font-weight:700;">[${st.rarity}] ${isOpen ? esc(st.outfitName) : 'ランダム解放'}</div>
              </div>
            `;
          }).join('')}
        </div>
        ${gallery.length ? `
          <div style="font-size:13px;font-weight:900;margin-bottom:6px;">∞ 無限ランダム覚醒ログ（タップで姿を再呼び出し）</div>
          <div class="flex-col gap-1">
            ${gallery.slice(0, 5).map((g) => {
              const st = window.CareerPet.STAGES.find((s) => s.id === g.outfitId) || window.CareerPet.STAGES[0];
              return `
                <button type="button" class="sakurai-card card-pad-sm flex items-center justify-between gap-2" data-action="apply-gallery" data-gid="${g.id}" style="text-align:left;">
                  <div class="truncate" style="font-size:12.5px;font-weight:800;">Lv.${g.level}「${esc(g.title)}」(${esc(st.outfitName)})</div>
                  <span class="tag tag-mode">着る</span>
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}
      `;
    } else {
      const hist = state.pet.history || [];
      subBodyHtml = `
        <div class="flex-col gap-2">
          ${hist.length ? hist.map((h) => `
            <div class="sakurai-card card-pad-sm flex items-center justify-between gap-2">
              <div class="flex items-center gap-2" style="min-width:0;">
                <span style="font-size:20px;">${h.icon}</span>
                <div style="min-width:0;">
                  <div style="font-size:13.5px;font-weight:800;">${esc(h.text)}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted);">${formatTimeShort(h.time)}</div>
                </div>
              </div>
              <span class="tag tag-mode">+${Number(h.exp || 0).toFixed(2)} EXP</span>
            </div>
          `).join('') : '<div style="color:var(--ink-muted);font-weight:700;">まだ成長記録はありません。</div>'}
        </div>
      `;
    }

    const panelCard = `
      <div class="sakurai-card card-pad">
        ${subTabsHtml}
        ${subBodyHtml}
      </div>
    `;

    if (isMobile) {
      const heroMobile = `
        <div class="sg-pet-hero ${isPinch ? 'mood-pinch' : ''}" ${stageBgStyle}>
          <div class="sg-pet-corner">
            <span class="sg-pill-glass">Lv.${petInfo.level}</span>
            <span class="sg-pill-glass">🪙 ${state.pet.coins}</span>
          </div>
          <div class="pet-speech-bubble sg-pet-speech">${esc(speech)}</div>
          <button type="button" class="pet-creature-btn sg-pet-creature" data-action="pet-tap" aria-label="ななちゃんをなでる">
            ${petPopText ? `<span class="pet-float-pop">${esc(petPopText)}</span>` : ''}
            ${window.CareerPet.renderCreatureSvg(petInfo.displayStage.id, {
              mode: 'full',
              paletteId: state.pet.currentPaletteId,
              accessory: state.pet.equippedAccessory,
              isPinch,
              isHappy: petJustHappy
            })}
          </button>
          <div class="sg-pet-exp" aria-label="EXP ${petInfo.pct.toFixed(1)}%">
            <div class="sg-pet-exp-fill" style="width:${Math.max(2, petInfo.pct)}%;"></div>
          </div>
        </div>
        <div class="sg-pet-actions-3">
          <button type="button" class="sg-pet-act" data-action="pet-feed">🍰<span>スイーツ</span></button>
          <button type="button" class="sg-pet-act" data-action="pet-random-evolve">🎲<span>進化</span></button>
          <button type="button" class="sg-pet-act" data-action="run-self-analysis">🔮<span>自己分析</span></button>
        </div>
        <div class="mt-3">${panelCard}</div>
        <details class="sg-quiet-details">
          <summary>ステータスと育て方</summary>
          <div class="sg-quiet-body">
            <div class="sg-stat-row"><span>🔥 連続厳守</span><b>${state.pet.streak}回</b></div>
            <div class="sg-stat-row"><span>👗 解放衣装</span><b>${unlockedCount}/10</b></div>
            <div class="sg-stat-row"><span>✨ 無限覚醒</span><b>${state.pet.awakeningCount || 0}回</b></div>
            <div class="sg-stat-row"><span>🏷️ 称号</span><b>${esc(state.pet.currentTitle || '星降る29卒ルーキー')}</b></div>
            <p class="sg-quiet-note">ESや締切を守るとEXPが貯まります。成長は1/100のゆっくり速度で、ランダム進化で永遠に新しい姿になれます。ほっぺをタップするとぷにっと応援してくれます。</p>
          </div>
        </details>
      `;
      return heroMobile;
    }

    return `
      <div class="sakurai-mode-banner">
        <div class="banner-title-wrap">
          <h1 class="display-h1">✨ ${esc(state.pet.name)} 無限育成 ＆ 自己分析ルーム</h1>
          <p class="banner-sub">1/100のじっくり速度で永遠に成長。全10衣装×ランダム進化を楽しみつつ、あなたの就活データから自己PRや就活の軸を自動生成します。</p>
        </div>
        <div class="flex gap-2">
          <button type="button" class="sbtn sbtn-gold" data-action="run-self-analysis">🔮 私を分析して文章作成</button>
          <button type="button" class="sbtn sbtn-red" data-action="goto-swipe-now">👆 スワイプで育てる</button>
        </div>
      </div>
      <div class="pet-grid">
        ${petStageCard}
        ${panelCard}
      </div>
    `;
  }

  // =========================================================
  // VIEW 1: 企業フォルダ管理 (SAKURAI BLUE — CLEAN & SCANNABLE)
  // =========================================================
  // ---------- SakuGlass v2.0: ブランドバッジ / 透かし / 短縮名 ----------
  function sgShortName(n) {
    const t = String(n || '').replace(/株式会社|（株）|\(株\)|ホールディングス/g, '').replace(/\s+/g, ' ').trim();
    return t || String(n || '');
  }

  function getBrand(name, url) {
    if (window.CareerScout && window.CareerScout.getCompanyBrandVisual) {
      return window.CareerScout.getCompanyBrandVisual(name, url);
    }
    return { host: '', faviconUrl: '', monogram: Array.from(String(name || '?'))[0], color: '#5B5BD6' };
  }

  function renderBrandBadgeHTML(name, url, size = 'md') {
    const b = getBrand(name, url);
    return `<span class="sg-brand-icon sg-brand-${size}" style="--brand:${b.color};"><span class="sg-brand-mono">${esc(b.monogram)}</span>${b.faviconUrl ? `<img src="${esc(b.faviconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="if(this.naturalWidth<=16)this.remove()" onerror="this.remove()">` : ''}</span>`;
  }

  function renderBrandWatermarkHTML(name, url) {
    const b = getBrand(name, url);
    return `<span class="sg-watermark" aria-hidden="true" style="--brand:${b.color};"><span class="sg-brand-mono">${esc(b.monogram)}</span>${b.faviconUrl ? `<img src="${esc(b.faviconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="if(this.naturalWidth<=16)this.remove()" onerror="this.remove()">` : ''}</span>`;
  }

  function renderScoutSearchResultsMobileHTML(q, hits, exactExists) {
    const rows = hits.slice(0, 4).map((item) => {
      const already = findExistingCompanyByName(item.name);
      return `
        <div class="sg-result-row">
          ${renderBrandBadgeHTML(item.name, item.url || item.mypageUrl, 'md')}
          <div class="sg-result-main">
            <div class="sg-result-name">${esc(sgShortName(item.name))}</div>
            <div class="sg-result-sub">${esc(item.industry)}</div>
          </div>
          ${already
            ? `<button type="button" class="sg-result-btn is-open" data-action="open-folder" data-company-id="${already.id}">開く</button>`
            : `<button type="button" class="sg-result-btn" data-action="scout-add-catalog" data-catalog-name="${esc(item.name)}">＋ 追加</button>`}
        </div>`;
    }).join('');
    const web = !exactExists
      ? `
        <div class="sg-result-row">
          <span class="sg-brand-icon sg-brand-md" style="--brand:#5B5BD6;"><span class="sg-brand-mono">🌐</span></span>
          <div class="sg-result-main">
            <div class="sg-result-name">「${esc(q)}」をWebから探す</div>
            <div class="sg-result-sub">採用ページ・ESを自動取得</div>
          </div>
          <button type="button" class="sg-result-btn" data-action="scout-add-web" data-query="${esc(q)}" ${scoutBusy ? 'disabled' : ''}>${scoutBusy ? '検索中…' : '取得'}</button>
        </div>`
      : '';
    return `<div class="sg-results">${rows}${web}</div>`;
  }

  function renderSgDeadlineCompactHTML(ev, showCompany = true) {
    const cmp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime, ev.done);
    const name = cmp ? sgShortName(cmp.name) : '';
    return `
      <div class="sg-deadline-compact lvl-${info.level} ${ev.done ? 'is-done' : ''}" data-action="open-event-detail" data-event-id="${ev.id}">
        ${renderBrandBadgeHTML(cmp ? cmp.name : '', cmp ? cmp.url : '', 'sm')}
        <div class="sg-dc-main">
          <div class="sg-dc-title">${esc(showCompany ? name : ev.title)}</div>
          <div class="sg-dc-sub">${esc(showCompany ? ev.title : formatDateJP(ev.dateTime))}</div>
        </div>
        <span class="sg-count-pill ${info.level}">${esc(info.label)}</span>
        <button type="button" class="sg-check ${ev.done ? 'is-on' : ''}" data-action="toggle-done" data-event-id="${ev.id}" aria-label="${ev.done ? '未提出に戻す' : '提出済にする'}">✓</button>
      </div>`;
  }

  function openEventDetailSheet(eventId) {
    const ev = state.events.find((x) => x.id === eventId);
    if (!ev) return;
    const cmp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime, ev.done);
    const link = getEventActionUrl(ev, cmp);
    openModal(`
      <div class="sg-sheet-grab"></div>
      <div class="sg-sheet-head">
        ${renderBrandBadgeHTML(cmp ? cmp.name : '', cmp ? cmp.url : '', 'md')}
        <div class="sg-sheet-headtext">
          <div class="sg-sheet-co">${esc(cmp ? sgShortName(cmp.name) : '志望企業')}</div>
          <div class="sg-sheet-type">${esc(ev.type)}${ev.isSecretRoute ? ' ・ 🕵️ 裏ルート' : ''}</div>
        </div>
        <button type="button" class="sg-sheet-x" data-action="close-modal" aria-label="閉じる">✕</button>
      </div>
      <div class="sg-sheet-title">${esc(ev.title)}</div>
      <div class="sg-sheet-count ${info.level}">${esc(info.label)}</div>
      <div class="sg-sheet-meta">📅 ${formatDateJP(ev.dateTime)}<br/>📍 ${esc(ev.location || 'オンライン')}</div>
      ${ev.note ? `<div class="sg-sheet-note">📝 ${esc(ev.note)}</div>` : ''}
      <div class="sg-sheet-links">
        ${link ? `<a class="sg-link-pill" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${link.isSecret ? '🕵️ 裏ルートURL' : '🔗 ページ'} ↗</a>` : ''}
        ${cmp ? `<button type="button" class="sg-link-pill" data-action="open-company-es" data-company-id="${cmp.id}">✍️ ES</button>` : ''}
        ${cmp ? `<button type="button" class="sg-link-pill" data-action="open-folder" data-company-id="${cmp.id}">📂 フォルダ</button>` : ''}
        <a class="sg-link-pill" href="${esc(buildGcalUrl(ev))}" target="_blank" rel="noopener noreferrer">📅 カレンダー</a>
      </div>
      <button type="button" class="sg-cta ${ev.done ? 'is-undo' : ''}" data-action="toggle-done" data-event-id="${ev.id}">${ev.done ? '↩︎ 未提出に戻す' : '✅ 提出済にする'}</button>
      <button type="button" class="sg-cta-quiet" data-action="edit-event" data-event-id="${ev.id}">✏️ 編集する</button>
    `);
  }

  function openFolderActionsModal() {
    openModal(`
      <div class="sg-sheet-grab"></div>
      <div class="sg-sheet-title" style="margin-bottom:10px;">追加する</div>
      <div class="sg-action-list">
        <button type="button" class="sg-action-row" data-action="open-add-event" data-secret-mode="1"><span>🕵️</span><b>裏ルート・URLを登録</b></button>
        <button type="button" class="sg-action-row" data-action="open-add-event"><span>🔥</span><b>締切を追加</b></button>
        <button type="button" class="sg-action-row" data-action="open-add-company"><span>＋</span><b>企業を手動で作成</b></button>
      </div>
      <button type="button" class="sg-cta-quiet" data-action="close-modal">閉じる</button>
    `);
  }

  function renderScoutSearchResultsHTML(rawQuery) {
    const q = String(rawQuery || '').trim();
    if (!q || !window.CareerScout) return '';
    const hits = window.CareerScout.searchCatalog(q, 6);
    const exactExists = findExistingCompanyByName(q);
    if (state.ui.deviceMode === 'mobile') return renderScoutSearchResultsMobileHTML(q, hits, exactExists);

    const cards = hits.map((item) => {
      const already = findExistingCompanyByName(item.name);
      const mpHost = item.mypageUrl || item.url || '';
      const evHost = item.eventUrl || item.url || '';
      return `
        <div class="scout-candidate-card">
          <div style="flex:1;min-width:210px;">
            <div class="flex items-center gap-1 flex-wrap mb-1">
              <span class="tag tag-mode">${esc(item.industry)}</span>
              <span class="tag tag-live-url">公式URL・ES対応</span>
            </div>
            <div style="font-size:16px;font-weight:900;color:var(--ink-black);">${esc(item.name)}</div>
            <div class="scout-candidate-urls">
              🌐 採用/マイページ：${esc(mpHost)}
              ${evHost && evHost !== mpHost ? `<br/>🎤 説明会/インターン：${esc(evHost)}` : ''}
            </div>
          </div>
          ${already
            ? `<button type="button" class="sbtn sbtn-sm sbtn-blue" data-action="open-folder" data-company-id="${already.id}">📂 フォルダを開く</button>`
            : `<button type="button" class="sbtn sbtn-sm sbtn-green" data-action="scout-add-catalog" data-catalog-name="${esc(item.name)}">⚡ 追加＆URL・ES・締切を自動反映</button>`}
        </div>
      `;
    }).join('');

    const hasExactCatalogHit = hits.some((h) => findExistingCompanyByName(h.name) || h.name.includes(q));
    const webDiscoverCard = !exactExists
      ? `
        <div class="scout-candidate-card" style="background:#f8fafc;border-style:dashed;">
          <div style="flex:1;min-width:210px;">
            <div class="flex items-center gap-1 flex-wrap mb-1">
              <span class="tag tag-indigo" style="background:var(--indigo-soft);color:var(--indigo-dark);">🌐 Web自動検索</span>
              ${!hasExactCatalogHit ? '<span class="tag tag-soft">カタログ外の企業もOK</span>' : ''}
            </div>
            <div style="font-size:15px;font-weight:900;color:var(--ink-black);">「${esc(q)}」の公式URL・説明会・ESをWebから自動取得</div>
            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-top:2px;">
              公式サイト・採用ページを探してマイページURL・締切・ES雛形を自動セットします
            </div>
          </div>
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="scout-add-web" data-query="${esc(q)}" ${scoutBusy ? 'disabled' : ''}>
            ${scoutBusy ? '🔍 検索中…' : '🌐 自動取得して追加'}
          </button>
        </div>
      `
      : '';

    return `
      <div class="scout-results-box">
        <div style="font-size:12.5px;font-weight:900;color:var(--blue-dark);">
          ✨ 「${esc(q)}」の検索候補（選ぶだけで公式URL・マイページ・説明会・ESが自動反映されます）
        </div>
        ${cards}
        ${webDiscoverCard}
      </div>
    `;
  }

  function renderFolderCardsHTML(isMobile = false) {
    const q = (state.ui.folderSearch || '').trim().toLowerCase();
    const onlySecret = Boolean(state.ui.folderOnlySecret);
    const secretFolderIds = new Set(state.events.filter((e) => e.isSecretRoute).map((e) => e.companyId));
    const list = state.companies.filter((c) => {
      if (onlySecret && !secretFolderIds.has(c.id)) return false;
      return !q || c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q);
    });

    const cardsHtml = list.map((c) => {
      const evs = state.events.filter((e) => e.companyId === c.id).sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
      const doneCnt = evs.filter((e) => e.done).length;
      const secretCnt = evs.filter((e) => e.isSecretRoute).length;
      const pct = evs.length ? Math.round((doneCnt / evs.length) * 100) : 0;
      const nextEv = evs.find((e) => !e.done);
      const nextInfo = nextEv ? getTimeDiffInfo(nextEv.dateTime) : null;
      const rec = getCompanyRecruitUrl(c);
      const esCnt = state.esList.filter((x) => x.companyId === c.id).length;

      if (isMobile) {
        return `
          <div class="sg-company-card ${nextInfo && nextInfo.level === 'urgent' ? 'has-urgent' : ''}" data-action="open-folder" data-company-id="${c.id}">
            ${renderBrandWatermarkHTML(c.name, c.url)}
            <div class="sg-cc-top">
              ${renderBrandBadgeHTML(c.name, c.url, 'md')}
              <div class="sg-cc-name">${esc(sgShortName(c.name))}</div>
              ${secretCnt > 0 ? '<span class="sg-cc-secret" title="裏ルートあり">🕵️</span>' : ''}
            </div>
            <div class="sg-cc-bottom">
              ${nextInfo ? `<span class="sg-count-pill ${nextInfo.level}">${esc(nextInfo.label)}</span>` : (evs.length ? '<span class="sg-count-pill done">完了 ✓</span>' : '<span class="sg-count-pill quiet">締切なし</span>')}
              <button type="button" class="sg-es-pill" data-action="open-company-es" data-company-id="${c.id}">ES${esCnt ? ` ${esCnt}` : ''}</button>
            </div>
            <div class="sg-cc-progress"><i style="width:${pct}%;"></i></div>
          </div>`;
      }

      return `
        <div class="folder-card ${nextInfo && nextInfo.level === 'urgent' ? 'has-urgent' : ''}"
          data-action="open-folder" data-company-id="${c.id}"
          data-help="クリックして「${esc(c.name)}」の締切一覧・URL自動解析・Excel管理シートを開きます">
          <div class="flex justify-between items-start gap-2">
            <div style="min-width:0;">
              <div class="flex items-center gap-1 flex-wrap mb-1">
                <span class="tag ${c.priority === 'S' ? 'tag-red' : 'tag-mode'}">志望度 ${esc(c.priority)}</span>
                <span class="tag tag-soft">${esc(c.industry)}</span>
                ${secretCnt > 0 ? `<span class="tag tag-secret">🕵️ 裏ルート ${secretCnt}件</span>` : ''}
              </div>
              <h3 class="card-title-lg">${esc(c.name)}</h3>
            </div>
            ${nextInfo
              ? `<span class="big-countdown ${nextInfo.level}" style="font-size:15px;">${esc(nextInfo.label)}</span>`
              : `<span class="tag tag-green">すべて完了 ✅</span>`}
          </div>

          <div>
            <div class="flex justify-between items-center" style="font-size:13px;font-weight:800;margin-bottom:5px;">
              <span>提出済み</span>
              <span class="mono">${doneCnt} / ${evs.length} 件（${pct}%）</span>
            </div>
            <div class="gauge-track">
              <div class="gauge-fill ${pct === 100 && evs.length > 0 ? 'is-complete' : ''}" style="width:${pct}%;"></div>
            </div>
          </div>

          <div style="font-size:13.5px;font-weight:700;color:var(--ink-body);" class="truncate">
            ${nextEv ? `次：${nextEv.isSecretRoute ? '🕵️ ' : ''}${esc(nextEv.title)}（${formatDateJP(nextEv.dateTime)}）` : '未提出の締切はありません'}
          </div>

          <div class="flex items-center justify-between gap-2 flex-wrap folder-card-footer">
            <div class="flex items-center gap-1 flex-wrap">
              <a class="url-chip" href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();">
                ${esc(rec.label)}
              </a>
              ${c.mypageUrl && c.mypageUrl !== c.url ? `
                <a class="url-chip" style="border-color:var(--indigo);background:var(--indigo-soft);color:var(--indigo-dark);" href="${esc(normalizeExternalUrl(c.mypageUrl))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();">
                  🪪 マイページ ↗
                </a>
              ` : ''}
            </div>
            ${!isMobile
              ? `<button type="button" class="sbtn sbtn-sm sbtn-green" data-action="export-company-excel" data-company-id="${c.id}" onclick="event.stopPropagation();">📊 Excel (.xlsx) ・ ES ${esCnt}</button>`
              : `<span class="tag tag-soft">ES ${esCnt}件</span>`}
          </div>
        </div>
      `;
    }).join('');

    if (cardsHtml) return cardsHtml;
    if (onlySecret) {
      return `<div class="sakurai-card card-pad">
        <div style="font-weight:900;margin-bottom:8px;">🕵️ まだ裏ルートイベントが登録されていません</div>
        <p style="font-size:13.5px;color:var(--ink-muted);margin-bottom:12px;">検索に出てこない招待制インターン・紹介選考・スカウトのURLを貼り付けて登録できます。</p>
        <button type="button" class="sbtn sbtn-indigo" data-action="open-add-event" data-secret-mode="1">🕵️ 裏ルート・URLを登録する</button>
      </div>`;
    }
    if (isMobile) {
      return q
        ? `<div class="sg-empty">「${esc(q)}」はまだ未登録です<br/><span>上の候補から追加できます</span></div>`
        : '<div class="sg-empty">まだ企業がありません<br/><span>上の検索から追加しよう</span></div>';
    }
    return q
      ? `<div class="sakurai-card card-pad" style="font-weight:800;color:var(--ink-body);">
          登録済みフォルダには「${esc(q)}」がありません。上の検索結果から <strong>「⚡ 追加＆URL・ES・締切を自動反映」</strong> を押すと、そのままフォルダ作成＆自動取得できます！
        </div>`
      : '<div class="sakurai-card card-pad">まだ企業フォルダがありません。上の検索欄から志望企業を追加しよう！</div>';
  }

  function viewFolders(isMobile = false) {
    if (state.ui.openFolderId) {
      return viewOpenFolderDetail(state.ui.openFolderId, isMobile);
    }

    const q = (state.ui.folderSearch || '').trim();
    const onlySecret = Boolean(state.ui.folderOnlySecret);
    const totalSecretEvents = state.events.filter((e) => e.isSecretRoute).length;
    const secretFolderIds = new Set(state.events.filter((e) => e.isSecretRoute).map((e) => e.companyId));
    const popularSamples = ['トヨタ自動車株式会社', '三菱商事株式会社', '株式会社キーエンス', '株式会社リクルート', '任天堂株式会社', '株式会社NTTデータ', '株式会社三菱UFJ銀行', 'サントリーホールディングス株式会社'];

    if (isMobile) {
      const chipNames = ['トヨタ自動車株式会社', '株式会社リクルート', '任天堂株式会社', '株式会社キーエンス', '三菱商事株式会社', '株式会社NTTデータ'];
      const chips = chipNames.map((name) => {
        const exists = findExistingCompanyByName(name);
        const short = sgShortName(name);
        return `<button type="button" class="sg-brand-chip ${exists ? 'is-have' : ''}" data-action="${exists ? 'open-folder' : 'scout-add-catalog'}" ${exists ? `data-company-id="${exists.id}"` : `data-catalog-name="${esc(name)}"`}>${renderBrandBadgeHTML(name, '', 'xs')}<span>${esc(short)}</span></button>`;
      }).join('');
      const secretToggle = totalSecretEvents > 0 ? `
        <div class="sg-filter-row">
          <button type="button" class="sg-filter-pill ${!onlySecret ? 'on' : ''}" data-action="toggle-folder-secret" data-only="0">すべて ${state.companies.length}</button>
          <button type="button" class="sg-filter-pill ${onlySecret ? 'on' : ''}" data-action="toggle-folder-secret" data-only="1">🕵️ 裏ルート ${secretFolderIds.size}</button>
        </div>` : '';
      return `
        <div class="sg-hero-search">
          <span class="sg-hero-icon" aria-hidden="true">🔍</span>
          <input id="smartCompanySearchInput" type="search" data-action="folder-search" value="${esc(q)}" placeholder="企業名を検索" autocomplete="off" enterkeyhint="search" />
        </div>
        <div id="scoutSearchResults">${renderScoutSearchResultsHTML(q)}</div>
        ${q ? '' : `<div class="sg-chip-row">${chips}</div>`}
        ${secretToggle}
        <div class="sg-company-grid" id="folderGridContainer">${renderFolderCardsHTML(true)}</div>
      `;
    }

    const scoutPanelHtml = `
      <div class="scout-search-panel">
        <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
          <div>
            <div style="font-size:15px;font-weight:900;color:var(--ink-black);">
              🔍 行きたい企業を検索 → マイページ・説明会URL・ES・締切を自動取得
            </div>
            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">
              Google検索に飛ばさず、アプリ内で公式採用・マイページURL・ES設問・締切カウントダウンを自動で取り込みます（65社DB＋Web自動検索）
            </div>
          </div>
        </div>
        <div class="scout-search-row">
          <input class="input" id="smartCompanySearchInput" type="search" data-action="folder-search" value="${esc(q)}"
            placeholder="企業名を入力（例：トヨタ / キーエンス / 三菱商事 / 任天堂 / リクルート…）" autocomplete="off" />
          <button type="button" class="sbtn sbtn-blue" data-action="scout-search-submit" ${scoutBusy ? 'disabled' : ''}>
            ${scoutBusy ? '🔍 取得中…' : '⚡ 検索して自動取得'}
          </button>
        </div>
        <div class="scout-popular-chips">
          <span style="font-size:11.5px;font-weight:900;color:var(--ink-muted);">ワンタップ追加：</span>
          ${popularSamples.map((name) => {
            const short = name.replace(/株式会社|ホールディングス/g, '');
            const exists = findExistingCompanyByName(name);
            return `<button type="button" class="quick-chip" data-action="${exists ? 'open-folder' : 'scout-add-catalog'}" ${exists ? `data-company-id="${exists.id}"` : `data-catalog-name="${esc(name)}"`}>${exists ? '✅ ' : '＋ '}${esc(short)}</button>`;
          }).join('')}
        </div>
        <div id="scoutSearchResults">${renderScoutSearchResultsHTML(q)}</div>
      </div>
    `;

    const filterRowHtml = `
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3">
        <div class="flex items-center gap-1 flex-wrap">
          <button type="button" class="sbtn sbtn-sm ${!onlySecret ? 'sbtn-blue' : ''}" data-action="toggle-folder-secret" data-only="0">
            📂 すべて (${state.companies.length})
          </button>
          <button type="button" class="sbtn sbtn-sm ${onlySecret ? 'sbtn-indigo' : ''}" data-action="toggle-folder-secret" data-only="1">
            🕵️ 裏ルートあり (${secretFolderIds.size}社 / ${totalSecretEvents}件)
          </button>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="open-add-event" data-secret-mode="1">
            🕵️ 裏ルート・URL登録
          </button>
          ${isMobile ? '<button type="button" class="sbtn sbtn-sm sbtn-blue" data-action="open-add-company">＋ 手動作成</button>' : ''}
        </div>
      </div>
    `;

    const headerHtml = isMobile
      ? `${scoutPanelHtml}${filterRowHtml}`
      : `
        <div class="sakurai-mode-banner">
          <div class="banner-title-wrap">
            <h1 class="display-h1">📂 志望企業のフォルダ</h1>
            <p class="banner-sub">下の検索欄から企業を選ぶだけで、公式採用・マイページURL・説明会・ESが自動反映。PC版ではExcel（.xlsx）出力も1クリック。</p>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="sbtn sbtn-green" data-action="export-all-excel" data-help="全志望企業のES・締切をまとめたExcelファイル（.xlsx）を作成します">📊 全企業Excel</button>
            <button type="button" class="sbtn sbtn-blue" data-action="open-add-company">＋ 手動で企業作成</button>
          </div>
        </div>
        ${scoutPanelHtml}
        ${filterRowHtml}
      `;

    return `${headerHtml}<div class="folder-grid" id="folderGridContainer">${renderFolderCardsHTML(isMobile)}</div>`;
  }

  function renderCompanyExcelSectionPC(cmp) {
    const compEs = state.esList.filter((e) => e.companyId === cmp.id);
    const flatRows = [];
    compEs.forEach((es) => {
      (es.questions || []).forEach((q) => {
        flatRows.push({ es, q });
      });
    });

    return `
      <div class="sakurai-card-strong card-pad mb-3" style="border-color:var(--green);">
        <div class="flex justify-between items-center gap-2 flex-wrap mb-3">
          <div>
            <div class="sakurai-kicker" style="background:var(--green-soft);color:var(--green-dark);border-color:var(--green-border);">PC EXCEL ES MANAGER</div>
            <h3 class="display-h2 mt-1">📊 ${esc(cmp.name)} のExcel（.xlsx）＆ ES管理シート</h3>
            <p style="margin:4px 0 0;font-size:13px;font-weight:700;color:var(--ink-body);">
              画面内で表のままESを直接編集でき、1クリックで本物のExcelファイル（.xlsx・3シート構成）を作成・保存できます。
            </p>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="sbtn sbtn-sm" data-action="add-excel-es-row" data-company-id="${cmp.id}">＋ ES行を追加</button>
            <button type="button" class="sbtn sbtn-sm sbtn-green" data-action="export-company-excel" data-company-id="${cmp.id}">📥 Excel (.xlsx) を作成・ダウンロード</button>
          </div>
        </div>

        <div class="excel-sheet-wrap">
          <table class="excel-table">
            <thead>
              <tr>
                <th style="width:18%;">ESタイトル</th>
                <th style="width:11%;">状態</th>
                <th style="width:24%;">設問</th>
                <th style="width:37%;">回答本文（直接入力・自動保存）</th>
                <th style="width:10%;">文字数</th>
              </tr>
            </thead>
            <tbody>
              ${flatRows.length ? flatRows.map(({ es, q }) => {
                const len = (q.answer || '').length;
                const over = len > (q.limit || 400);
                return `
                  <tr>
                    <td>
                      <input class="excel-input" data-excel-es-title="${es.id}" value="${esc(es.title)}" />
                    </td>
                    <td>
                      <select class="excel-select" data-excel-es-status="${es.id}">
                        <option value="下書き" ${es.status === '下書き' ? 'selected' : ''}>下書き</option>
                        <option value="編集中" ${es.status === '編集中' ? 'selected' : ''}>編集中</option>
                        <option value="提出済" ${es.status === '提出済' ? 'selected' : ''}>提出済</option>
                      </select>
                    </td>
                    <td>
                      <input class="excel-input" data-excel-q-prompt="${q.id}" data-es-id="${es.id}" value="${esc(q.prompt)}" />
                    </td>
                    <td>
                      <textarea class="excel-textarea" data-es-q-answer="${q.id}" data-es-id="${es.id}" placeholder="ここにES回答を入力…">${esc(q.answer || '')}</textarea>
                    </td>
                    <td style="text-align:center;font-weight:900;">
                      <span class="tag ${over ? 'tag-red' : 'tag-green'} mono" data-excel-count="${q.id}">${len}/${q.limit || 400}</span>
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="5" style="text-align:center;padding:18px;color:var(--ink-muted);font-weight:700;">
                    まだこの企業のESがありません。右上の「＋ ES行を追加」を押すと表にすぐ追加できます。
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function viewOpenFolderDetail(companyId, isMobile = false) {
    const cmp = getCompany(companyId);
    if (!cmp) {
      state.ui.openFolderId = null;
      return viewFolders(isMobile);
    }
    const evs = state.events.filter((e) => e.companyId === cmp.id).sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
    const pending = evs.filter((e) => !e.done);
    const done = evs.filter((e) => e.done);
    const pct = evs.length ? Math.round((done.length / evs.length) * 100) : 0;
    const rec = getCompanyRecruitUrl(cmp);
    const mypageHref = normalizeExternalUrl(cmp.mypageUrl);
    const eventHref = normalizeExternalUrl(cmp.eventUrl);
    const scanRep = folderScanReports[cmp.id] || null;
    const defaultScanUrl = cmp.eventUrl || cmp.url || cmp.mypageUrl || '';
    const compEsCount = state.esList.filter((e) => e.companyId === cmp.id).length;

    if (isMobile) {
      const evHref = eventHref && eventHref !== rec.url ? eventHref : '';
      return `
        <div class="sg-detail-hero">
          ${renderBrandWatermarkHTML(cmp.name, cmp.url)}
          <div class="sg-dh-top">
            ${renderBrandBadgeHTML(cmp.name, cmp.url, 'lg')}
            <div class="sg-dh-text">
              <div class="sg-dh-name">${esc(sgShortName(cmp.name))}</div>
              <div class="sg-dh-sub">${esc(cmp.industry)} ・ ${done.length}/${evs.length} 提出済</div>
            </div>
          </div>
          <div class="sg-cc-progress sg-dh-progress"><i style="width:${pct}%;"></i></div>
          <div class="sg-link-row">
            <a class="sg-link-pill" data-company-rec-link="${cmp.id}" href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer">採用 ↗</a>
            ${mypageHref ? `<a class="sg-link-pill" data-company-mypage-link="${cmp.id}" href="${esc(mypageHref)}" target="_blank" rel="noopener noreferrer">マイページ ↗</a>` : ''}
            ${evHref ? `<a class="sg-link-pill" data-company-event-link="${cmp.id}" href="${esc(evHref)}" target="_blank" rel="noopener noreferrer">説明会 ↗</a>` : ''}
            <button type="button" class="sg-link-pill is-accent" data-action="open-company-es" data-company-id="${cmp.id}">✍️ ES${compEsCount ? ` ${compEsCount}` : ''}</button>
          </div>
        </div>

        <div class="sg-section-label">未提出 <b>${pending.length}</b></div>
        <div class="sg-list">
          ${pending.length ? pending.map((ev) => renderSgDeadlineCompactHTML(ev, false)).join('') : '<div class="sg-empty-line">未提出はありません 🎉</div>'}
        </div>

        ${done.length ? `
          <div class="sg-section-label">提出済 <b>${done.length}</b></div>
          <div class="sg-list">${done.map((ev) => renderSgDeadlineCompactHTML(ev, false)).join('')}</div>
        ` : ''}

        <details class="sg-quiet-details" ${scanRep && (scanRep.loading || scanRep.showPasteFallback) ? 'open' : ''}>
          <summary>URLから締切を取り込む</summary>
          <div class="sg-quiet-body">
            <input class="input mono" id="folderScanUrlInput" style="font-size:13px;" value="${esc(defaultScanUrl)}" placeholder="https://…" />
            <button type="button" class="sg-cta mt-2" data-action="scan-company-url" data-company-id="${cmp.id}" ${scanRep && scanRep.loading ? 'disabled' : ''}>${scanRep && scanRep.loading ? '解析中…' : '🔍 締切を自動取得'}</button>
            ${scanRep ? `<div class="url-scan-report ${scanRep.warn ? 'is-warn' : ''}">${esc(scanRep.message)}</div>` : ''}
            <textarea class="textarea mt-2" id="folderPasteExtractText" rows="3" style="min-height:76px;font-size:13px;background:#fff;" placeholder="マイページの文章を貼り付け"></textarea>
            <button type="button" class="sg-cta-quiet" data-action="extract-company-pasted-text" data-company-id="${cmp.id}">✨ 本文から反映</button>
          </div>
        </details>

        <details class="sg-quiet-details">
          <summary>URL・メモ・削除</summary>
          <div class="sg-quiet-body">
            <label class="sg-field-label">採用ページURL</label>
            <input class="input mono" style="font-size:13px;" data-company-url="${cmp.id}" value="${esc(cmp.url || '')}" placeholder="https://..." />
            <label class="sg-field-label">マイページ / 説明会URL</label>
            <input class="input mono" style="font-size:13px;" data-company-mypage-url="${cmp.id}" value="${esc(cmp.mypageUrl || cmp.eventUrl || '')}" placeholder="https://..." />
            <label class="sg-field-label">メモ</label>
            <textarea class="textarea" data-company-memo="${cmp.id}" placeholder="説明会で聞いたこと…">${esc(cmp.memo || '')}</textarea>
            <button type="button" class="sg-cta-quiet is-danger" data-action="delete-company" data-company-id="${cmp.id}">この企業を削除</button>
          </div>
        </details>
      `;
    }

    return `
      <div class="flex justify-between items-center gap-2 flex-wrap mb-3">
        <button type="button" class="sbtn sbtn-sm" data-action="close-folder">← フォルダ一覧へ戻る</button>
        <div class="flex gap-2 flex-wrap">
          ${!isMobile ? `<button type="button" class="sbtn sbtn-sm sbtn-green" data-action="export-company-excel" data-company-id="${cmp.id}">📊 Excel (.xlsx) 作成</button>` : ''}
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="open-add-event" data-company-id="${cmp.id}" data-secret-mode="1">🕵️ 裏ルート・URL追加</button>
          <button type="button" class="sbtn sbtn-sm sbtn-blue" data-action="open-add-event" data-company-id="${cmp.id}">＋ 説明会・締切</button>
          <button type="button" class="sbtn sbtn-sm sbtn-ghost" data-action="delete-company" data-company-id="${cmp.id}">削除</button>
        </div>
      </div>

      <div class="sakurai-card-strong card-pad mb-3">
        <div class="flex justify-between items-start gap-2 flex-wrap">
          <div>
            <div class="flex gap-1 flex-wrap mb-1">
              <span class="tag tag-mode">${esc(cmp.industry)}</span>
              <span class="tag tag-soft">${esc(cmp.stage)}</span>
              <span class="tag tag-green">✍️ ES ${compEsCount}件</span>
              ${cmp.mypageId ? `<span class="tag tag-soft mono">ID: ${esc(cmp.mypageId)}</span>` : ''}
            </div>
            <h2 class="display-h1">${esc(cmp.name)}</h2>
          </div>
          <div style="text-align:right;">
            <div class="display-h2" style="color:var(--blue);">${done.length} / ${evs.length} 提出済</div>
            <div style="font-size:12.5px;font-weight:800;color:var(--ink-muted);">達成率 ${pct}%</div>
          </div>
        </div>
        <div class="gauge-track mt-2"><div class="gauge-fill ${pct === 100 && evs.length ? 'is-complete' : ''}" style="width:${pct}%;"></div></div>

        <div class="flex gap-2 flex-wrap mt-3">
          <a class="sbtn sbtn-sm sbtn-blue" data-company-rec-link="${cmp.id}" href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer">${esc(rec.label)}</a>
          ${mypageHref ? `<a class="sbtn sbtn-sm sbtn-indigo" data-company-mypage-link="${cmp.id}" href="${esc(mypageHref)}" target="_blank" rel="noopener noreferrer">🪪 マイページ / エントリー ↗</a>` : ''}
          ${eventHref && eventHref !== rec.url ? `<a class="sbtn sbtn-sm sbtn-green" data-company-event-link="${cmp.id}" href="${esc(eventHref)}" target="_blank" rel="noopener noreferrer">🎤 説明会・インターン一覧 ↗</a>` : ''}
          <button type="button" class="sbtn sbtn-sm" data-action="open-company-es" data-company-id="${cmp.id}">✍️ この企業のESを編集</button>
        </div>

        <div class="form-grid mt-3" style="padding-top:12px;border-top:1.5px dashed var(--border);">
          <div>
            <label style="display:block;font-size:12px;font-weight:900;color:var(--ink-muted);margin-bottom:4px;">🌐 公式採用ページURL</label>
            <input class="input mono" style="font-size:13px;" data-company-url="${cmp.id}" value="${esc(cmp.url || '')}" placeholder="https://..." />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:900;color:var(--ink-muted);margin-bottom:4px;">🪪 マイページ / 説明会URL</label>
            <input class="input mono" style="font-size:13px;" data-company-mypage-url="${cmp.id}" value="${esc(cmp.mypageUrl || cmp.eventUrl || '')}" placeholder="https://..." />
          </div>
        </div>
      </div>

      <div class="url-scanner-card">
        <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
          <div>
            <div style="font-size:14.5px;font-weight:900;color:var(--blue-dark);">⚡ URLから説明会・ES締切と残り期間を自動判定</div>
            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">
              採用・インターン募集ページのURLをそのまま読み込み、締切日時・マイページリンク・ES設問を自動抽出して管理します
            </div>
          </div>
        </div>
        <div class="scout-search-row">
          <input class="input mono" id="folderScanUrlInput" style="font-size:13px;" value="${esc(defaultScanUrl)}" placeholder="https://... （インターン・説明会・募集要項ページのURL）" />
          <button type="button" class="sbtn sbtn-sm sbtn-blue" data-action="scan-company-url" data-company-id="${cmp.id}" ${scanRep && scanRep.loading ? 'disabled' : ''}>
            ${scanRep && scanRep.loading ? '🔍 解析中…' : '🔍 このURLから締切を自動取得'}
          </button>
        </div>

        ${scanRep ? `
          <div class="url-scan-report ${scanRep.warn ? 'is-warn' : ''}">
            ${esc(scanRep.message)}
          </div>
        ` : ''}

        <details style="margin-top:10px;" ${scanRep && scanRep.showPasteFallback ? 'open' : ''}>
          <summary style="font-size:12.5px;font-weight:900;color:var(--indigo-dark);cursor:pointer;">
            📋 ログインが必要なマイページの場合：ページ本文をコピペして締切・ESを一括抽出
          </summary>
          <div class="mt-2">
            <textarea class="textarea" id="folderPasteExtractText" rows="3" style="min-height:76px;font-size:13px;background:#fff;"
              placeholder="マイページや募集ページに表示されている締切・説明会・ES設問の文章をそのまま貼り付けてボタンを押すと、全締切と残り日数を自動で登録します…"></textarea>
            <div class="flex justify-end mt-2">
              <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="extract-company-pasted-text" data-company-id="${cmp.id}">
                ✨ 本文から締切・ESを一括反映
              </button>
            </div>
          </div>
        </details>
      </div>

      ${!isMobile ? renderCompanyExcelSectionPC(cmp) : ''}

      <div class="sakurai-card card-pad mb-3">
        <h3 class="display-h2 mb-2">🔥 未提出の説明会・締切（${pending.length}件）</h3>
        <div class="flex-col gap-2">
          ${pending.length ? pending.map((ev) => renderDeadlineRowHTML(ev, true)).join('') : '<div style="color:var(--ink-muted);font-weight:700;">未提出の締切はありません！</div>'}
        </div>
      </div>

      <div class="sakurai-card card-pad mb-3">
        <h3 class="display-h2 mb-2" style="color:var(--green-dark);">✅ 提出・完了済み（${done.length}件）</h3>
        <div class="flex-col gap-2">
          ${done.length ? done.map((ev) => renderDeadlineRowHTML(ev, true)).join('') : '<div style="color:var(--ink-muted);font-weight:700;">スワイプで提出済にすると自動でここに入ります。</div>'}
        </div>
      </div>

      <div class="sakurai-card card-pad">
        <label style="display:block;font-weight:900;margin-bottom:6px;">📝 企業メモ（自動保存・Excelにも出力）</label>
        <textarea class="textarea" data-company-memo="${cmp.id}" placeholder="説明会で聞いたことや選考ポイントをメモ…">${esc(cmp.memo || '')}</textarea>
      </div>
    `;
  }

  function renderDeadlineRowHTML(ev, hideCompany = false) {
    const cmp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime, ev.done);
    const evLink = getEventActionUrl(ev, cmp);
    return `
      <div class="deadline-row ${ev.done ? 'is-done' : `level-${info.level}`} ${ev.isSecretRoute ? 'is-secret-route' : ''}">
        <div style="flex:1;min-width:200px;">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span class="big-countdown ${info.level}" style="font-size:15px;">${esc(info.label)}</span>
            ${ev.isSecretRoute ? '<span class="tag tag-secret">🕵️ 裏ルート</span>' : ''}
            ${ev.sourceKind === 'url_live' ? '<span class="tag tag-live-url">🌐 URL自動取得</span>' : ''}
            ${ev.isEstimate ? '<span class="tag tag-estimate">🗓️ 29卒目安</span>' : ''}
            <span class="tag tag-soft">${esc(ev.type)}</span>
            ${ev.routeSource && ev.sourceKind !== 'url_live' ? `<span class="tag tag-soft">📍 ${esc(ev.routeSource)}</span>` : ''}
            ${ev.submittedVia === 'swipe' ? '<span class="tag tag-green">👆 スワイプ反映</span>' : ''}
          </div>
          ${!hideCompany && cmp ? `<div style="font-size:13px;font-weight:900;color:var(--blue);">${esc(cmp.name)}</div>` : ''}
          <div style="font-size:16.5px;font-weight:900;color:var(--ink-black);">${esc(ev.title)}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ink-muted);margin-top:2px;">📅 ${formatDateJP(ev.dateTime)} ・ 📍 ${esc(ev.location || 'オンライン')}</div>
          ${ev.note ? `<div class="event-note-box">📝 ${esc(ev.note)}</div>` : ''}
          ${evLink ? `
            <div class="mt-2">
              <a class="url-chip ${evLink.isSecret ? 'url-chip-secret' : ''}" href="${esc(evLink.url)}" target="_blank" rel="noopener noreferrer">${esc(evLink.label)}</a>
            </div>
          ` : ''}
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" class="sbtn sbtn-sm ${ev.done ? '' : 'sbtn-green'}" data-action="toggle-done" data-event-id="${ev.id}">
            ${ev.done ? '未提出に戻す' : '✅ 提出済にする'}
          </button>
          <button type="button" class="sbtn sbtn-sm" data-action="edit-event" data-event-id="${ev.id}" title="URL・日時・裏ルート情報を編集">✏️ 編集</button>
          <a class="sbtn sbtn-sm sbtn-ghost" href="${esc(buildGcalUrl(ev))}" target="_blank" rel="noopener noreferrer" title="Googleカレンダーへ追加">📅</a>
        </div>
      </div>
    `;
  }

  // =========================================================
  // VIEW 2: 締切＆TINDER式スワイプ提出 (SAKURAI RED)
  // =========================================================
  function renderSwipeCardInnerHTML(ev) {
    const cmp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime);
    const evLink = getEventActionUrl(ev, cmp);
    return `
      <div>
        <div class="flex justify-between items-center gap-1 flex-wrap mb-2">
          <div class="flex items-center gap-1 flex-wrap">
            ${ev.isSecretRoute ? '<span class="tag tag-secret">🕵️ 裏ルート</span>' : ''}
            <span class="tag tag-red">${esc(ev.type)}</span>
          </div>
          <span class="tag tag-black">期限前提出で +0.65 EXP</span>
        </div>
        <div class="flex justify-between items-center gap-2 mb-1">
          <span style="font-size:15px;font-weight:900;color:var(--blue);" class="truncate">📂 ${esc(cmp ? cmp.name : '志望企業')}</span>
          ${evLink ? `<a class="url-chip ${evLink.isSecret ? 'url-chip-secret' : ''}" style="padding:3px 9px;font-size:11.5px;" href="${esc(evLink.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();">${evLink.isSecret ? '🕵️ 裏ルートURL ↗' : '🔗 ページへ ↗'}</a>` : ''}
        </div>
        <div style="font-size:19px;font-weight:900;line-height:1.35;color:var(--ink-black);">${esc(ev.title)}</div>
        ${ev.note ? `<div class="event-note-box truncate" style="margin-top:6px;">📝 ${esc(ev.note)}</div>` : ''}
      </div>

      <div class="swipe-countdown-well">
        <div style="font-size:12px;font-weight:800;color:var(--ink-muted);">締切までの残り時間</div>
        <div class="display-h1" style="font-size:26px;color:${info.level === 'urgent' ? 'var(--red)' : 'var(--ink-black)'};margin-top:2px;">${esc(info.label)}</div>
        <div style="font-size:14px;font-weight:900;color:var(--ink-body);margin-top:2px;">📅 ${formatDateJP(ev.dateTime)}</div>
      </div>

      <div class="flex justify-between items-center" style="font-size:13.5px;font-weight:900;">
        <span style="color:var(--red);">👈 左：まだ未提出</span>
        <span style="color:var(--green);">右：提出済（+0.65 EXP）👉</span>
      </div>
    `;
  }

  function renderSwipeCardMinimalHTML(ev) {
    const cmp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime);
    return `
      <div class="sg-tc-wm">${renderBrandWatermarkHTML(cmp ? cmp.name : '', cmp ? cmp.url : '')}</div>
      <div class="sg-tc-head">
        ${renderBrandBadgeHTML(cmp ? cmp.name : '', cmp ? cmp.url : '', 'md')}
        <div class="sg-tc-co">${esc(cmp ? sgShortName(cmp.name) : '志望企業')}${ev.isSecretRoute ? ' 🕵️' : ''}</div>
        <span class="sg-tc-info" aria-hidden="true">ⓘ</span>
      </div>
      <div class="sg-tc-count ${info.level}">${esc(info.label)}</div>
      <div class="sg-tc-foot">
        <div class="sg-tc-title">${esc(ev.title)}</div>
        <div class="sg-tc-date">${formatDateJP(ev.dateTime)}</div>
      </div>
    `;
  }

  function viewSwipeAndDeadlines(isMobile = false) {
    const subMode = state.ui.swipeSubMode || 'swipe';
    const deck = getSwipeDeck();
    const pendingAll = getPendingEventsSortedAsc();
    const secretPendingCount = pendingAll.filter((e) => e.isSecretRoute).length;

    const banner = isMobile
      ? `
        <div class="flex gap-2 mb-2">
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" style="flex:1;" data-action="open-add-event" data-secret-mode="1">🕵️ 裏ルート・URL登録</button>
          <button type="button" class="sbtn sbtn-sm sbtn-red" data-action="open-add-event">＋ 通常追加</button>
        </div>
      `
      : `
        <div class="sakurai-mode-banner">
          <div class="banner-title-wrap">
            <h1 class="display-h1">🔥 直近締切 ＆ スワイプ提出</h1>
            <p class="banner-sub">検索に出ない裏ルート・招待制イベントもURL貼り付けで登録OK。右スワイプで提出済にするとフォルダ反映＆ななちゃん成長！</p>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="sbtn sbtn-indigo" data-action="open-add-event" data-secret-mode="1">🕵️ 裏ルート・URL登録</button>
            <button type="button" class="sbtn sbtn-red" data-action="open-add-event">＋ 締切を追加</button>
          </div>
        </div>
      `;

    const segmentSwitch = `
      <div class="sakurai-segment" role="tablist">
        <button type="button" class="seg-btn ${subMode === 'swipe' ? 'active' : ''}" data-action="set-swipe-submode" data-sub="swipe">
          👆 スワイプ提出（${deck.length}）
        </button>
        <button type="button" class="seg-btn ${subMode === 'list' ? 'active' : ''}" data-action="set-swipe-submode" data-sub="list">
          🔥 直近締切リスト（${pendingAll.length}）
        </button>
      </div>
    `;

    const sgSegment = `
      <div class="sg-segment" role="tablist">
        <button type="button" class="${subMode === 'swipe' ? 'on' : ''}" data-action="set-swipe-submode" data-sub="swipe">スワイプ</button>
        <button type="button" class="${subMode === 'list' ? 'on' : ''}" data-action="set-swipe-submode" data-sub="list">一覧 ${pendingAll.length}</button>
      </div>`;

    if (isMobile && subMode === 'list') {
      const onlySecretM = state.ui.deadlineFilter === 'SECRET';
      const fp = onlySecretM ? pendingAll.filter((e) => e.isSecretRoute) : pendingAll;
      const dn = getAllEventsSortedAsc().filter((e) => e.done && (!onlySecretM || e.isSecretRoute));
      return `
        ${sgSegment}
        ${secretPendingCount > 0 ? `<div class="sg-filter-row">
          <button type="button" class="sg-filter-pill ${!onlySecretM ? 'on' : ''}" data-action="set-deadline-filter" data-filter="ALL">すべて</button>
          <button type="button" class="sg-filter-pill ${onlySecretM ? 'on' : ''}" data-action="set-deadline-filter" data-filter="SECRET">🕵️ 裏ルート ${secretPendingCount}</button>
        </div>` : ''}
        <div class="sg-list">${fp.length ? fp.map((ev) => renderSgDeadlineCompactHTML(ev, true)).join('') : '<div class="sg-empty-line">未提出はありません 🎉</div>'}</div>
        ${dn.length ? `<div class="sg-section-label">提出済 <b>${dn.length}</b></div><div class="sg-list">${dn.map((ev) => renderSgDeadlineCompactHTML(ev, true)).join('')}</div>` : ''}
      `;
    }

    if (subMode === 'list') {
      const onlySecret = state.ui.deadlineFilter === 'SECRET';
      const filteredPending = onlySecret ? pendingAll.filter((e) => e.isSecretRoute) : pendingAll;
      const doneAll = getAllEventsSortedAsc().filter((e) => e.done && (!onlySecret || e.isSecretRoute));
      return `
        ${banner}
        ${segmentSwitch}
        <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
          <h2 class="display-h2">近い順に並んでいます（未提出 ${filteredPending.length}件）</h2>
          <div class="flex gap-1 flex-wrap">
            <button type="button" class="sbtn sbtn-sm ${!onlySecret ? 'sbtn-red' : ''}" data-action="set-deadline-filter" data-filter="ALL">すべて (${pendingAll.length})</button>
            <button type="button" class="sbtn sbtn-sm ${onlySecret ? 'sbtn-indigo' : ''}" data-action="set-deadline-filter" data-filter="SECRET">🕵️ 裏ルートのみ (${secretPendingCount})</button>
          </div>
        </div>
        <div class="flex-col gap-2 mb-4">
          ${filteredPending.length
            ? filteredPending.map((ev) => renderDeadlineRowHTML(ev, false)).join('')
            : `<div class="sakurai-card card-pad">
                <div style="font-weight:800;color:var(--ink-body);">${onlySecret ? '未提出の裏ルートイベントはまだありません。' : '未提出の締切はありません！'}</div>
                ${onlySecret ? '<button type="button" class="sbtn sbtn-sm sbtn-indigo mt-2" data-action="open-add-event" data-secret-mode="1">🕵️ 裏ルート・URLを登録する</button>' : ''}
              </div>`}
        </div>
        ${doneAll.length ? `
          <h2 class="display-h2 mb-2" style="color:var(--green-dark);">✅ 提出・完了済み（${doneAll.length}件）</h2>
          <div class="flex-col gap-2">${doneAll.map((ev) => renderDeadlineRowHTML(ev, false)).join('')}</div>
        ` : ''}
      `;
    }

    // Tinder Swipe Mode
    const visible = deck.slice(0, 3);
    const recent = state.swipeSession.recentReflected || [];
    const stackHtml = visible.length
      ? `
        <div class="swipe-stack" id="swipeStack">
          ${visible.slice().reverse().map((ev, rIdx) => {
            const idx = visible.length - 1 - rIdx;
            const posCls = idx === 0 ? 'is-top' : idx === 1 ? 'is-next' : 'is-third';
            return `
              <div class="swipe-card ${posCls}" data-swipe-card="${ev.id}" data-is-top="${idx === 0 ? '1' : '0'}">
                <div class="swipe-stamp stamp-yes">提出済！</div>
                <div class="swipe-stamp stamp-no">未提出</div>
                ${isMobile ? renderSwipeCardMinimalHTML(ev) : renderSwipeCardInnerHTML(ev)}
              </div>
            `;
          }).join('')}
        </div>
        ${isMobile ? `
        <div class="sg-swipe-controls">
          <button type="button" class="sg-round sg-round-no" data-action="swipe-btn-no" aria-label="未提出">✕</button>
          <button type="button" class="sg-round sg-round-undo" data-action="swipe-undo" aria-label="戻す">↩</button>
          <button type="button" class="sg-round sg-round-yes" data-action="swipe-btn-yes" aria-label="提出済">✓</button>
        </div>` : `<div class="swipe-controls">
          <button type="button" class="swipe-round-btn swipe-btn-no" data-action="swipe-btn-no" data-help="まだ出していない締切として次に送ります">
            <span style="font-size:22px;line-height:1;">✕</span>
            <span style="font-size:11.5px;font-weight:900;">未提出</span>
          </button>
          <button type="button" class="swipe-round-btn swipe-btn-undo" data-action="swipe-undo" data-help="直前のスワイプを1つ元に戻します">
            <span style="font-size:20px;line-height:1;">↩</span>
          </button>
          <button type="button" class="swipe-round-btn swipe-btn-yes" data-action="swipe-btn-yes" data-help="提出済にしてフォルダに反映し、ななちゃんにEXPをあげます">
            <span style="font-size:22px;line-height:1;">✓</span>
            <span style="font-size:11.5px;font-weight:900;">提出済</span>
          </button>
        </div>`}
      `
      : `
        <div class="sakurai-card-strong card-pad" style="text-align:center;">
          <div style="font-size:44px;margin-bottom:8px;">🎉</div>
          <h3 class="display-h2">直近のカードをすべて確認しました！</h3>
          <p style="color:var(--ink-body);font-weight:700;margin:8px 0 16px;">保留にした未提出カードがある場合はもう一度チェックできます。</p>
          <div class="flex gap-2 justify-center flex-wrap">
            ${(state.swipeSession.skippedIds || []).length ? '<button type="button" class="sbtn sbtn-red" data-action="reset-skipped">🔄 保留カードをもう一度見る</button>' : ''}
            <button type="button" class="sbtn sbtn-gold" data-tab="pet">✨ ななちゃんを見る</button>
          </div>
        </div>
      `;

    const reflectedCard = `
      <div class="sakurai-card card-pad">
        <div class="flex justify-between items-center mb-2">
          <h3 class="display-h2">📂 フォルダ反映ログ</h3>
          <span class="tag tag-green">${recent.length}件 反映済</span>
        </div>
        ${recent.length ? `
          <div class="flex-col gap-2">
            ${recent.slice(0, 4).map((r) => `
              <div class="flex items-center justify-between gap-2" style="background:var(--green-soft);border:1.5px solid var(--green-border);border-radius:12px;padding:9px 12px;">
                <div style="min-width:0;">
                  <div style="font-size:13.5px;font-weight:900;color:var(--green-dark);">${esc(r.companyName)}</div>
                  <div style="font-size:12.5px;font-weight:700;" class="truncate">${esc(r.title)}</div>
                </div>
                <button type="button" class="sbtn sbtn-sm" data-action="jump-folder" data-company-id="${r.companyId}">開く</button>
              </div>
            `).join('')}
          </div>
        ` : '<div style="font-size:13.5px;color:var(--ink-muted);font-weight:700;">右スワイプで提出済にすると、該当の企業フォルダへ即反映され、ななちゃんにEXPが入ります！</div>'}
      </div>
    `;

    if (isMobile) {
      return `
        ${sgSegment}
        ${stackHtml}
        <details class="sg-quiet-details">
          <summary>使い方と反映ログ</summary>
          <div class="sg-quiet-body">
            <p class="sg-quiet-note">右へ → 提出済（フォルダに反映・ななちゃんにEXP）／ 左へ ← あとで。カードをタップすると詳細が開きます。</p>
            ${recent.length ? recent.slice(0, 4).map((r) => `
              <div class="sg-stat-row"><span class="truncate">${esc(sgShortName(r.companyName))} ・ ${esc(r.title)}</span><button type="button" class="sg-link-pill" data-action="jump-folder" data-company-id="${r.companyId}">開く</button></div>
            `).join('') : '<p class="sg-quiet-note">反映ログはまだありません。</p>'}
          </div>
        </details>
      `;
    }

    return `
      ${banner}
      ${segmentSwitch}
      <div class="swipe-layout">
        <div>${stackHtml}</div>
        <div class="flex-col gap-3">${reflectedCard}</div>
      </div>
    `;
  }

  function attachSwipePhysics() {
    activeDragCleanups.forEach((fn) => fn());
    activeDragCleanups = [];

    const stack = document.getElementById('swipeStack');
    if (!stack) return;
    const topCard = stack.querySelector('[data-is-top="1"]');
    if (!topCard) return;

    const eventId = topCard.getAttribute('data-swipe-card');
    const yesStamp = topCard.querySelector('.stamp-yes');
    const noStamp = topCard.querySelector('.stamp-no');
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let pointerMoved = false;
    let lastTapAt = 0;

    const onDown = (e) => {
      if (e.target.closest('button, a')) return;
      dragging = true;
      pointerMoved = false;
      const pt = e.touches ? e.touches[0] : e;
      startX = pt.clientX;
      startY = pt.clientY;
      dx = 0;
      dy = 0;
      topCard.classList.remove('animating');
    };

    const onMove = (e) => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      dx = pt.clientX - startX;
      dy = pt.clientY - startY;
      if (Math.hypot(dx, dy) > 10) pointerMoved = true;
      if (Math.abs(dx) > 6 && e.cancelable) e.preventDefault();
      topCard.style.transform = `translate3d(${dx}px, ${dy * 0.28}px, 0) rotate(${dx * 0.045}deg)`;
      const ratio = Math.min(1, Math.abs(dx) / 95);
      if (dx > 12) {
        yesStamp.style.opacity = String(ratio);
        noStamp.style.opacity = '0';
      } else if (dx < -12) {
        noStamp.style.opacity = String(ratio);
        yesStamp.style.opacity = '0';
      } else {
        yesStamp.style.opacity = '0';
        noStamp.style.opacity = '0';
      }
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (!pointerMoved && state.ui.deviceMode === 'mobile') {
        const now = Date.now();
        if (now - lastTapAt > 400) {
          lastTapAt = now;
          topCard.style.transform = '';
          openEventDetailSheet(eventId);
        }
        return;
      }
      if (dx > 95) {
        animateSwipeOut(topCard, eventId, 'submitted');
      } else if (dx < -95) {
        animateSwipeOut(topCard, eventId, 'pending');
      } else {
        topCard.classList.add('animating');
        topCard.style.transform = '';
        yesStamp.style.opacity = '0';
        noStamp.style.opacity = '0';
      }
    };

    topCard.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    topCard.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    activeDragCleanups.push(() => {
      topCard.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      topCard.removeEventListener('touchstart', onDown);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    });
  }

  function animateSwipeOut(cardEl, eventId, decision) {
    const dir = decision === 'submitted' ? 1 : -1;
    const stamp = cardEl.querySelector(decision === 'submitted' ? '.stamp-yes' : '.stamp-no');
    if (stamp) stamp.style.opacity = '1';
    cardEl.classList.add('animating');
    cardEl.style.transform = `translate3d(${dir * 520}px, 40px, 0) rotate(${dir * 22}deg)`;
    cardEl.style.opacity = '0';
    setTimeout(() => commitSwipeDecision(eventId, decision), 240);
  }

  // =========================================================
  // VIEW 4: ES・メモ管理 (SAKURAI GREEN — SUBMIT REWARDS PET!)
  // =========================================================
  function viewES(isMobile = false) {
    const selected = state.esList.find((e) => e.id === state.ui.selectedEsId) || state.esList[0] || null;
    if (selected) state.ui.selectedEsId = selected.id;

    if (isMobile) {
      if (!selected) {
        return `<div class="sg-empty">ESがまだありません<br/><span>フォルダの企業から ES を開こう</span></div>
          <button type="button" class="sg-cta" data-action="open-add-es">＋ ESを作る</button>`;
      }
      const esCmp = getCompany(selected.companyId);
      const sibs = state.esList.filter((e) => e.companyId === selected.companyId);
      const switcher = sibs.length > 1 ? `
        <div class="sg-es-switch">
          ${sibs.map((e) => `<button type="button" class="${e.id === selected.id ? 'on' : ''}" data-action="select-es" data-es-id="${e.id}">${esc(e.title)}</button>`).join('')}
        </div>` : '';
      const qCards = (selected.questions || []).map((q, idx) => {
        const len = (q.answer || '').length;
        const lim = q.limit || 400;
        const pct = Math.min(100, Math.round((len / Math.max(1, lim)) * 100));
        const over = len > lim;
        return `
          <div class="sg-es-card">
            <div class="sg-es-qhead"><span class="sg-es-qno">${idx + 1}</span><div class="sg-es-prompt">${esc(q.prompt)}</div></div>
            <textarea class="textarea sg-es-ta" data-es-q-answer="${q.id}" data-es-id="${selected.id}" placeholder="ここに入力">${esc(q.answer || '')}</textarea>
            <div class="sg-es-meter">
              <span class="sg-es-count ${over ? 'over' : ''}">${len} / ${lim}</span>
              <div class="sg-es-bar"><i class="${over ? 'over' : ''}" style="width:${pct}%;"></i></div>
            </div>
            <div class="sg-es-quiet">
              <button type="button" data-action="insert-template" data-es-id="${selected.id}" data-q-id="${q.id}">STAR型</button>
              <button type="button" data-action="copy-es-answer" data-es-id="${selected.id}" data-q-id="${q.id}">コピー</button>
            </div>
          </div>`;
      }).join('');
      return `
        <div class="sg-es-head">
          ${renderBrandBadgeHTML(esCmp ? esCmp.name : selected.title, esCmp ? esCmp.url : '', 'md')}
          <div class="sg-es-headtext">
            <div class="sg-es-co">${esc(esCmp ? sgShortName(esCmp.name) : selected.title)}</div>
            <div class="sg-es-st ${selected.status === '提出済' ? 'is-done' : ''}">${esc(selected.status)}</div>
          </div>
        </div>
        ${switcher}
        ${qCards}
        ${selected.status !== '提出済'
          ? `<button type="button" class="sg-cta" data-action="submit-es-reward" data-es-id="${selected.id}">✅ 提出済にする</button>`
          : '<div class="sg-es-done">🎉 提出済</div>'}
        <details class="sg-quiet-details">
          <summary>メモ・設問を追加</summary>
          <div class="sg-quiet-body">
            <textarea class="textarea" style="min-height:80px;" data-es-memo="${selected.id}" placeholder="メモ">${esc(selected.memo || '')}</textarea>
            <button type="button" class="sg-cta-quiet" data-action="add-es-question" data-es-id="${selected.id}">＋ 設問を追加</button>
            <button type="button" class="sg-cta-quiet" data-action="open-add-es">＋ 別のESを作る</button>
          </div>
        </details>
      `;
    }

    const banner = isMobile
      ? `
        <div class="flex justify-between items-center gap-2 mb-3">
          <select class="select" data-action="select-es-dropdown" style="flex:1;">
            ${state.esList.map((e) => `<option value="${e.id}" ${selected && e.id === selected.id ? 'selected' : ''}>${esc(e.title)}（${esc(e.status)}）</option>`).join('')}
          </select>
          <button type="button" class="sbtn sbtn-sm sbtn-green" data-action="open-add-es">＋新規</button>
        </div>
      `
      : `
        <div class="sakurai-mode-banner">
          <div class="banner-title-wrap">
            <h1 class="display-h1">✍️ ES・メモ管理</h1>
            <p class="banner-sub">文字数を数えながら下書きし、「提出済にする」を押すと${esc(state.pet.name)}が成長します。PC版ではExcel (.xlsx) 書き出しも可能です。</p>
          </div>
          <div class="flex gap-2 flex-wrap">
            ${selected ? `<button type="button" class="sbtn" data-action="export-company-excel" data-company-id="${selected.companyId}">📊 この企業のExcel (.xlsx)</button>` : ''}
            <button type="button" class="sbtn sbtn-green" data-action="open-add-es">＋ 新しいESを追加</button>
          </div>
        </div>
      `;

    const listCol = isMobile
      ? ''
      : `
        <div class="flex-col gap-2">
          ${state.esList.map((es) => {
            const cmp = getCompany(es.companyId);
            const act = selected && selected.id === es.id;
            return `
              <button type="button" class="sakurai-card card-pad-sm" style="text-align:left;border-color:${act ? 'var(--green)' : 'var(--border)'};background:${act ? 'var(--green-soft)' : '#fff'};"
                data-action="select-es" data-es-id="${es.id}">
                <div class="flex justify-between items-center gap-2 mb-1">
                  <span style="font-size:12.5px;font-weight:900;color:var(--green-dark);">${esc(cmp ? cmp.name : '企業')}</span>
                  <span class="tag ${es.status === '提出済' ? 'tag-green' : 'tag-soft'}">${esc(es.status)}</span>
                </div>
                <div style="font-size:15px;font-weight:900;">${esc(es.title)}</div>
              </button>
            `;
          }).join('')}
        </div>
      `;

    const editorHtml = selected
      ? `
        <div class="sakurai-card card-pad">
          <div class="flex justify-between items-center gap-2 flex-wrap mb-3">
            <div>
              <span class="tag ${selected.status === '提出済' ? 'tag-green' : 'tag-mode'}">${esc(selected.status)}</span>
              <h2 class="display-h2 mt-2">${esc(selected.title)}</h2>
            </div>
            <div class="flex gap-2 flex-wrap">
              ${selected.status !== '提出済'
                ? `<button type="button" class="sbtn sbtn-sm sbtn-green" data-action="submit-es-reward" data-es-id="${selected.id}">✅ 提出済にする（+0.50 EXP）</button>`
                : `<span class="tag tag-green">🎉 提出済＆ごほうび獲得済</span>`}
              <button type="button" class="sbtn sbtn-sm" data-action="add-es-question" data-es-id="${selected.id}">＋設問</button>
            </div>
          </div>

          <div class="flex-col gap-3">
            ${selected.questions.map((q, idx) => {
              const len = (q.answer || '').length;
              const pct = Math.min(100, Math.round((len / Math.max(1, q.limit)) * 100));
              const over = len > q.limit;
              return `
                <div class="sakurai-card card-pad-sm" style="background:var(--bg-soft);">
                  <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
                    <strong style="font-size:14.5px;">設問${idx + 1}：${esc(q.prompt)}</strong>
                    <span class="tag ${over ? 'tag-red' : 'tag-mode'} mono">${len} / ${q.limit}字</span>
                  </div>
                  <textarea class="textarea" data-es-q-answer="${q.id}" data-es-id="${selected.id}" placeholder="ここにES本文を入力（自動で保存・クラウド同期されます）">${esc(q.answer || '')}</textarea>
                  <div class="gauge-track mt-2"><div class="gauge-fill ${over ? '' : 'is-complete'}" style="width:${pct}%;${over ? 'background:var(--red);' : ''}"></div></div>
                  <div class="flex gap-2 mt-2 flex-wrap">
                    <button type="button" class="sbtn sbtn-sm" data-action="insert-template" data-es-id="${selected.id}" data-q-id="${q.id}">⚡ STAR型テンプレ挿入</button>
                    <button type="button" class="sbtn sbtn-sm sbtn-ghost" data-action="copy-es-answer" data-es-id="${selected.id}" data-q-id="${q.id}">📋 本文コピー</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="mt-3">
            <label style="display:block;font-weight:900;margin-bottom:5px;">💡 ESメモ</label>
            <textarea class="textarea" style="min-height:80px;" data-es-memo="${selected.id}" placeholder="伝えたい強みや修正ポイントをメモ…">${esc(selected.memo || '')}</textarea>
          </div>
        </div>
      `
      : '<div class="sakurai-card card-pad">左上のボタンからESを追加してください。</div>';

    if (isMobile) return `${banner}${editorHtml}`;
    return `${banner}<div class="es-workspace">${listCol}${editorHtml}</div>`;
  }

  // =========================================================
  // VIEW 5: Gmailクラウド同期 ＆ Googleカレンダー・予定 (SAKURAI INDIGO)
  // =========================================================
  function viewSyncAndCalendar(isMobile = false) {
    const syncInfo = window.CareerSync.getStatus();
    const y = state.ui.calYear;
    const m = state.ui.calMonth;
    const first = new Date(y, m, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const today = new Date();

    const byDate = {};
    state.events.forEach((ev) => {
      const d = new Date(ev.dateTime);
      if (d.getFullYear() === y && d.getMonth() === m) {
        const k = d.getDate();
        if (!byDate[k]) byDate[k] = [];
        byDate[k].push(ev);
      }
    });

    const cells = [];
    for (let i = 0; i < startWeekday; i++) cells.push('<div class="cal-cell muted"></div>');
    for (let day = 1; day <= daysInMonth; day++) {
      const isToday = today.getFullYear() === y && today.getMonth() === m && today.getDate() === day;
      const dayEvs = byDate[day] || [];
      cells.push(`
        <div class="cal-cell ${isToday ? 'today' : ''}">
          <div style="font-size:12.5px;font-weight:900;">${day}</div>
          ${dayEvs.slice(0, 2).map((ev) => `
            <div class="truncate" style="font-size:10.5px;font-weight:900;padding:1px 4px;border-radius:4px;background:${ev.done ? 'var(--green-soft)' : ev.confirmed ? 'var(--indigo-soft)' : 'var(--red-soft)'};color:${ev.done ? 'var(--green-dark)' : ev.confirmed ? 'var(--indigo-dark)' : 'var(--red-dark)'};">
              ${esc((getCompany(ev.companyId) || {}).name || ev.type)}
            </div>
          `).join('')}
        </div>
      `);
    }

    const googleSyncCard = `
      <div class="sakurai-card-strong card-pad">
        <div class="flex justify-between items-center gap-2 flex-wrap mb-2">
          <div class="sakurai-kicker">GMAIL CLOUD SYNC</div>
          <span class="tag ${syncInfo.connected ? 'tag-green' : 'tag-mode'}">
            ${syncInfo.connected ? '☁️ PC⇔iPhone 自動同期ON' : '📱 ローカル保存中'}
          </span>
        </div>
        <h2 class="display-h2 mb-2">Gmailログイン ＆ PC⇔iPhone同期</h2>
        <p style="margin:0 0 14px;font-size:14px;font-weight:700;color:var(--ink-body);">
          同じGmailアカウントでログインすると、自分のGoogleドライブ専用領域に保存され、<strong>PCで書いたESもiPhoneで育てたななちゃんも自動でそろいます</strong>。
        </p>

        ${syncInfo.connected ? `
          <div class="sakurai-card card-pad-sm mb-3 flex items-center justify-between gap-2" style="background:var(--green-soft);border-color:var(--green);">
            <div class="flex items-center gap-2" style="min-width:0;">
              ${state.auth.picture ? `<img src="${esc(state.auth.picture)}" alt="" style="width:36px;height:36px;border-radius:999px;border:2px solid var(--ink-black);" />` : '<span style="font-size:24px;">👤</span>'}
              <div style="min-width:0;">
                <div style="font-size:14.5px;font-weight:900;" class="truncate">${esc(state.auth.email || state.auth.name)}</div>
                <div style="font-size:12px;font-weight:700;color:var(--green-dark);">最終同期：${formatTimeShort(state.auth.lastCloudSyncAt)}</div>
              </div>
            </div>
            <button type="button" class="sbtn sbtn-sm" data-action="google-signout">ログアウト</button>
          </div>
          <div class="flex gap-2 flex-wrap mb-3">
            <button type="button" class="sbtn sbtn-indigo" style="flex:1;" data-action="cloud-sync-now">🔄 今すぐ最新へ同期</button>
            <button type="button" class="sbtn sbtn-sm" data-action="cloud-push-now">⬆️ クラウドへ上書き</button>
            <button type="button" class="sbtn sbtn-sm" data-action="cloud-pull-now">⬇️ クラウドから取得</button>
          </div>
        ` : `
          <button type="button" class="google-login-btn mb-3" data-action="open-gmail-login">
            <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            <span>Google（Gmail）でログインして同期</span>
          </button>
        `}

        <div style="border-top:2px dashed var(--border);padding-top:12px;">
          <div style="font-size:13.5px;font-weight:900;margin-bottom:8px;">⚡ 設定なしで今すぐ PC⇔iPhone データを移す（同期コード）</div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="sbtn sbtn-sm" style="flex:1;" data-action="copy-sync-code">📤 同期コードをコピー</button>
            <button type="button" class="sbtn sbtn-sm sbtn-indigo" style="flex:1;" data-action="open-paste-sync-code">📥 コードを貼って反映</button>
          </div>
        </div>
      </div>
    `;

    const calCard = `
      <div class="sakurai-card card-pad">
        <div class="flex justify-between items-center gap-2 flex-wrap mb-3">
          <h2 class="display-h2">📅 ${y}年${m + 1}月 カレンダー</h2>
          <div class="flex gap-1">
            <button type="button" class="sbtn sbtn-sm" data-action="cal-prev">◀</button>
            <button type="button" class="sbtn sbtn-sm" data-action="cal-next">▶</button>
          </div>
        </div>
        <div class="cal-grid mb-3">
          ${['日', '月', '火', '水', '木', '金', '土'].map((w) => `<div class="cal-head">${w}</div>`).join('')}
          ${cells.join('')}
        </div>
        ${isMobile ? '' : `<div class="flex gap-2 flex-wrap">
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="open-confirm-decision">🎉 面談・インターン決定を登録</button>
          <button type="button" class="sbtn sbtn-sm" data-action="export-ics">📥 .icsで一括書き出し</button>
        </div>`}
      </div>
    `;

    if (isMobile) {
      return renderSettingsMobileHTML(syncInfo, calCard);
    }

    return `
      <div class="sakurai-mode-banner">
        <div class="banner-title-wrap">
          <h1 class="display-h1">⚙️ 設定（同期・カレンダー・使い方）</h1>
          <p class="banner-sub">PCとiPhoneの保存内容を同じGmailで同期し、面談やインターン予定もGoogleカレンダーへ反映します。</p>
        </div>
        <button type="button" class="sbtn sbtn-indigo" data-action="open-confirm-decision">🎉 面談・インターン決定を登録</button>
      </div>
      <div class="two-col">
        ${googleSyncCard}
        ${calCard}
      </div>
      <div class="mt-3 sg-settings-pc">${renderSettingsExtrasHTML(true)}</div>
    `;
  }

  function renderTutorialItemsHTML() {
    const items = [
      ['🏢', '企業を追加する', 'フォルダの検索欄に企業名を入れて「＋ 追加」。採用ページ・マイページ・ESの雛形が自動で入ります。'],
      ['🕵️', '裏ルートを登録する', 'フォルダ右上の「＋」→「裏ルート・URLを登録」。招待メールやURLを貼るだけで締切を自動で読み取ります。'],
      ['👆', '提出をスワイプで管理', '右へ＝提出済（フォルダに反映）／左へ＝あとで。カードをタップすると詳細が開きます。'],
      ['✍️', 'ESを書く', 'フォルダの企業カードにある「ES」ボタンから開きます。提出済にすると、ななちゃんが成長します。'],
      ['✨', 'ななちゃんを育てる', 'ES提出や期限内の提出でEXPが貯まります。スイーツ・ランダム進化・自己分析で永遠に楽しめます。'],
      ['📲', 'iPhoneのホーム画面に追加', 'Safariの共有ボタン →「ホーム画面に追加」。GitHubの更新は自動で反映されます。']
    ];
    return items.map(([ic, t, d]) => `
      <details class="sg-tut-item">
        <summary><span class="sg-tut-ic">${ic}</span><span>${esc(t)}</span></summary>
        <p>${esc(d)}</p>
      </details>`).join('');
  }

  function renderSettingsExtrasHTML(isPC = false) {
    const ver = currentBuildInfo ? currentBuildInfo.version : 'ローカル版';
    const tutorial = `
      <div class="sg-group-title">使い方</div>
      <div class="sg-group">${renderTutorialItemsHTML()}</div>`;
    const display = `
      <div class="sg-group-title">表示・サウンド・キャラ</div>
      <div class="sg-group">
        <label class="sg-row" style="cursor:pointer;"><span class="sg-row-ic">🔤</span><span class="sg-row-label">文字を大きく</span>
          <span class="switch"><input type="checkbox" data-action="toggle-font-large" ${state.reminderSettings.fontLarge ? 'checked' : ''} /><span class="switch-slider"></span></span></label>
        <label class="sg-row" style="cursor:pointer;"><span class="sg-row-ic">🔊</span><span class="sg-row-label">効果音</span>
          <span class="switch"><input type="checkbox" data-action="toggle-se" ${state.reminderSettings.seEnabled ? 'checked' : ''} /><span class="switch-slider"></span></span></label>
        <div class="sg-row sg-row-input"><span class="sg-row-ic">✨</span>
          <input class="input" id="inputPetName" value="${esc(state.pet.name)}" maxlength="12" aria-label="キャラの名前" />
          <button type="button" class="sg-row-mini" data-action="save-pet-name">変更</button></div>
        <button type="button" class="sg-row" data-action="test-push-demo"><span class="sg-row-ic">🔔</span><span class="sg-row-label">通知テスト</span><span class="sg-row-chev">›</span></button>
      </div>`;
    const data = `
      <div class="sg-group-title">データ</div>
      <div class="sg-group">
        <button type="button" class="sg-row" data-action="open-add-event" data-secret-mode="1"><span class="sg-row-ic">🕵️</span><span class="sg-row-label">裏ルート・URLを登録</span><span class="sg-row-chev">›</span></button>
        <button type="button" class="sg-row" data-action="export-all-excel"><span class="sg-row-ic">📊</span><span class="sg-row-label">全企業Excel (.xlsx)</span><span class="sg-row-chev">›</span></button>
        <button type="button" class="sg-row" data-action="export-json"><span class="sg-row-ic">💾</span><span class="sg-row-label">バックアップ (JSON)</span><span class="sg-row-chev">›</span></button>
        <label class="sg-row" style="cursor:pointer;"><span class="sg-row-ic">📂</span><span class="sg-row-label">バックアップから復元</span><span class="sg-row-chev">›</span>
          <input type="file" accept="application/json" data-action="import-json" style="display:none;" /></label>
        <button type="button" class="sg-row" data-action="check-github-update"><span class="sg-row-ic">🔄</span><span class="sg-row-label">最新版を確認</span><span class="sg-row-val mono">${esc(ver)}</span></button>
      </div>
      <div class="sg-about">キャリパス29 ・ 2029年卒 就活管理</div>`;
    return isPC ? `${tutorial}${display}${data}` : `${display}${data}`;
  }

  function renderSettingsMobileHTML(syncInfo, calCard) {
    const sync = syncInfo.connected
      ? `
        <div class="sg-row"><span class="sg-row-ic">☁️</span>
          <span class="sg-row-label"><b class="truncate" style="display:block;">${esc(state.auth.email || state.auth.name)}</b><small>最終同期 ${formatTimeShort(state.auth.lastCloudSyncAt)}</small></span>
          <button type="button" class="sg-row-mini" data-action="google-signout">ログアウト</button></div>
        <button type="button" class="sg-row" data-action="cloud-sync-now"><span class="sg-row-ic">🔄</span><span class="sg-row-label">今すぐ同期</span><span class="sg-row-chev">›</span></button>`
      : `
        <button type="button" class="sg-row sg-row-google" data-action="open-gmail-login"><span class="sg-row-ic">G</span><span class="sg-row-label">Gmailでログインして同期</span><span class="sg-row-chev">›</span></button>`;
    return `
      <div class="sg-group-title">同期</div>
      <div class="sg-group">
        ${sync}
        <button type="button" class="sg-row" data-action="copy-sync-code"><span class="sg-row-ic">📤</span><span class="sg-row-label">同期コードをコピー</span><span class="sg-row-chev">›</span></button>
        <button type="button" class="sg-row" data-action="open-paste-sync-code"><span class="sg-row-ic">📥</span><span class="sg-row-label">コードを貼って反映</span><span class="sg-row-chev">›</span></button>
      </div>

      <div class="sg-group-title">使い方</div>
      <div class="sg-group">${renderTutorialItemsHTML()}</div>

      <div class="sg-group-title">予定カレンダー</div>
      <div class="sg-group sg-group-pad">${calCard}</div>
      <div class="sg-group">
        <button type="button" class="sg-row" data-action="open-confirm-decision"><span class="sg-row-ic">🎉</span><span class="sg-row-label">面談・インターン決定を登録</span><span class="sg-row-chev">›</span></button>
        <button type="button" class="sg-row" data-action="export-ics"><span class="sg-row-ic">📥</span><span class="sg-row-label">.icsで書き出し</span><span class="sg-row-chev">›</span></button>
      </div>

      ${renderSettingsExtrasHTML(false)}
    `;
  }

  // =========================================================
  // IPHONE NATIVE STAGE & 5-TAB BOTTOM DOCK (CENTER = TAMAGOTCHI!)
  // =========================================================
  let lastMobileScrollKey = '';

  function renderMobile() {
    const tab = state.ui.activeTab || 'pet';
    const petInfo = window.CareerPet.getProgressInfo(state.pet);
    const pendingCount = getPendingEventsSortedAsc().length;

    const openCmp = tab === 'folders' && state.ui.openFolderId ? getCompany(state.ui.openFolderId) : null;
    const backBtn = (action, label) => `<button type="button" class="sg-top-back" data-action="${action}"><span>‹</span>${esc(label)}</button>`;
    const plusBtn = (attrs) => `<button type="button" class="sg-top-btn" ${attrs} aria-label="追加">＋</button>`;

    let title = '';
    let back = '';
    let right = '';
    if (tab === 'folders') {
      if (openCmp) {
        title = sgShortName(openCmp.name);
        back = backBtn('close-folder', 'フォルダ');
        right = plusBtn(`data-action="open-add-event" data-company-id="${openCmp.id}"`);
      } else {
        title = 'フォルダ';
        right = plusBtn('data-action="open-folder-actions"');
      }
    } else if (tab === 'es') {
      title = 'ES';
      const retCmp = state.ui.esReturnFolderId ? getCompany(state.ui.esReturnFolderId) : null;
      back = backBtn('back-from-es', retCmp ? sgShortName(retCmp.name) : 'フォルダ');
    } else if (tab === 'swipe') {
      title = 'スワイプ';
      right = plusBtn('data-action="open-add-event"');
    } else if (tab === 'pet') {
      title = state.pet.name || 'ななちゃん';
    } else {
      title = '設定';
    }

    const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
    const titleEl = document.getElementById('mobileTitle');
    if (titleEl) titleEl.textContent = title;
    setHtml('mobileBackSlot', back);
    setHtml('mobileRightSlot', right);

    const clock = document.getElementById('iosClock');
    if (clock) {
      const now = new Date();
      clock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    const body = document.getElementById('mobileBody');
    if (tab === 'folders') body.innerHTML = viewFolders(true);
    else if (tab === 'swipe') body.innerHTML = viewSwipeAndDeadlines(true);
    else if (tab === 'pet') body.innerHTML = viewPet(true);
    else if (tab === 'es') body.innerHTML = viewES(true);
    else body.innerHTML = viewSyncAndCalendar(true);

    const scrollKey = `${tab}|${state.ui.openFolderId || ''}|${tab === 'es' ? state.ui.selectedEsId || '' : ''}`;
    if (scrollKey !== lastMobileScrollKey) {
      body.scrollTop = 0;
      lastMobileScrollKey = scrollKey;
    }

    const dockBtn = (t) => {
      const act = tab === t.id || (t.id === 'folders' && tab === 'es');
      if (t.id === 'pet') {
        return `
          <button type="button" class="mobile-tab ${act ? 'active' : ''}" data-tab="pet" style="--tab-color:${t.color};">
            <span class="mobile-tab-pet-avatar">
              ${window.CareerPet.renderCreatureSvg(petInfo.displayStage.id, { mode: 'face' })}
            </span>
            <span class="mobile-tab-label">${esc(state.pet.name || t.label)}</span>
          </button>`;
      }
      const badge = t.id === 'swipe' && pendingCount > 0 ? `<span class="mobile-tab-badge">${pendingCount}</span>` : '';
      return `
        <button type="button" class="mobile-tab ${act ? 'active' : ''}" data-tab="${t.id}" style="--tab-color:${t.color};">
          ${badge}
          <span class="mobile-tab-icon">${t.icon}</span>
          <span class="mobile-tab-label">${esc(t.label)}</span>
        </button>`;
    };
    const nav = document.getElementById('mobileBottomNav');
    nav.innerHTML = `<div class="mobile-dock-pill">${TABS.map(dockBtn).join('')}</div>`;
  }

  // =========================================================
  // MODALS (Gmail Login, Paste Sync Code, Add Company/Event/ES, Decision, Settings)
  // =========================================================
  function openModal(html) {
    const root = document.getElementById('modalRoot');
    root.classList.remove('hidden');
    root.innerHTML = `<div class="modal-dialog">${html}</div>`;
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function openGmailLoginModal() {
    const cid = window.CareerSync.getClientId();
    const origin = window.location.origin;
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">☁️ PC⇔iPhone データ同期</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>

      ${cid ? `
        <div class="sakurai-card card-pad-sm mb-3" style="background:var(--green-soft);border-color:var(--green);">
          <div style="font-size:14.5px;font-weight:900;color:var(--green-dark);margin-bottom:8px;">✅ Gmailログイン自動同期の準備OK！</div>
          <button type="button" class="google-login-btn" data-action="run-google-login">
            <span>G</span><span>Google（Gmail）を選んでログイン</span>
          </button>
          <button type="button" class="sbtn sbtn-sm w-full mt-2" data-action="copy-iphone-gclient-link">
            📱 iPhone用ワンタップ設定リンクをコピー
          </button>
        </div>
      ` : ''}

      <div class="sakurai-card card-pad-sm mb-3" style="background:var(--gold-soft);border-color:var(--gold-border);">
        <div style="font-size:14.5px;font-weight:900;color:var(--gold-dark);margin-bottom:4px;">⚡ ① いちばん簡単（設定ゼロで今すぐ移す）</div>
        <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:var(--ink-body);">
          難しい設定なしでOK！下の「コードをコピー」→ LINEのKeepメモ等でもう1台の端末（PC/iPhone）へ送って「コードを貼る」だけで、企業・ES・${esc(state.pet.name)}がそのまま同期されます。
        </p>
        <div class="flex gap-2">
          <button type="button" class="sbtn sbtn-sm" style="flex:1;" data-action="copy-sync-code">📤 コードをコピー</button>
          <button type="button" class="sbtn sbtn-sm sbtn-indigo" style="flex:1;" data-action="open-paste-sync-code">📥 コードを貼る</button>
        </div>
      </div>

      <details class="sync-details" ${cid ? '' : ''}>
        <summary>
          <span>☁️ ② 毎回自動でGmail同期する設定（初回のみ・PC推奨）</span>
          <span>▼</span>
        </summary>
        <div style="margin-top:10px;">
          <p style="margin:0 0 8px;font-size:12.5px;font-weight:700;color:var(--ink-body);">
            GitHub Pagesの無料アプリからGoogleドライブへ安全に自動保存するため、初回だけ自分のGoogleキー（無料）を発行して貼ります。
          </p>
          <ol style="margin:0 0 10px 18px;padding:0;font-size:12.5px;font-weight:700;color:var(--ink-body);line-height:1.7;">
            <li>PCで <a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noopener">Google Cloud</a> を開き、<strong>Google Drive API</strong> を有効化</li>
            <li>「OAuth 同意画面」でテストユーザーに自分のGmailを追加</li>
            <li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">認証情報</a> →「OAuth クライアント ID（ウェブアプリ）」を作成し、承認済みJS生成元に下記を登録：
              <div class="flex gap-1 items-center mt-1">
                <code style="background:#fff;padding:3px 8px;border-radius:6px;border:1px solid var(--border);font-size:11.5px;">${esc(origin)}</code>
                <button type="button" class="sbtn sbtn-sm" data-action="copy-origin">コピー</button>
              </div>
            </li>
            <li>発行された <code>xxxx.apps.googleusercontent.com</code> を下に貼って保存！</li>
          </ol>
          <div class="field">
            <label>Google OAuth クライアントID</label>
            <input class="input mono" id="inputGoogleClientId" value="${esc(cid)}" placeholder="123456789-xxxx.apps.googleusercontent.com" />
          </div>
          <button type="button" class="sbtn sbtn-indigo w-full mt-2" data-action="save-and-google-login">
            保存してGoogleでログイン
          </button>
        </div>
      </details>
    `);
  }

  function openPasteSyncCodeModal() {
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">📥 同期コードを貼ってデータ復元</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>
      <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:var(--ink-body);">
        もう一方の端末（PC / iPhone）でコピーした <code>CP29:...</code> コードを貼り付けてください。
      </p>
      <textarea class="textarea mono" id="inputSyncCodePaste" style="min-height:110px;font-size:12.5px;" placeholder="CP29:... を貼り付け"></textarea>
      <div class="flex justify-end gap-2 mt-3">
        <button type="button" class="sbtn" data-action="close-modal">キャンセル</button>
        <button type="button" class="sbtn sbtn-indigo" data-action="apply-sync-code">反映する</button>
      </div>
    `);
  }

  function openSettingsModal() {
    const ver = currentBuildInfo ? currentBuildInfo.version : 'ローカル版';
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">⚙️ 設定・見やすさ・GitHub更新</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>

      <div class="flex-col gap-3">
        <div class="sakurai-card card-pad-sm flex justify-between items-center gap-2">
          <div>
            <div style="font-size:15px;font-weight:900;">🔤 文字を大きくする（桜井UIアクセシビリティ）</div>
            <div style="font-size:12.5px;color:var(--ink-muted);">画面全体の文字サイズをさらに見やすく拡大します</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-action="toggle-font-large" ${state.reminderSettings.fontLarge ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>

        <div class="sakurai-card card-pad-sm flex justify-between items-center gap-2">
          <div>
            <div style="font-size:15px;font-weight:900;">🔊 操作サウンド（スワイプ・ランクアップ音）</div>
            <div style="font-size:12.5px;color:var(--ink-muted);">ボタンやスワイプ時の気持ちいい効果音</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-action="toggle-se" ${state.reminderSettings.seEnabled ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>

        <div class="sakurai-card card-pad-sm">
          <div style="font-size:15px;font-weight:900;margin-bottom:6px;">✨ 育成キャラの名前を変える</div>
          <div class="flex gap-2 items-center">
            <input class="input" id="inputPetName" style="flex:1;min-width:0;" value="${esc(state.pet.name)}" maxlength="12" />
            <button type="button" class="sbtn sbtn-sm sbtn-gold" style="flex-shrink:0;white-space:nowrap;min-width:64px;" data-action="save-pet-name">変更</button>
          </div>
        </div>

        <div class="sakurai-card card-pad-sm">
          <div style="font-size:15px;font-weight:900;margin-bottom:6px;">🔄 GitHub 自動アップデート（iPhone PWA）</div>
          <div style="font-size:13px;color:var(--ink-body);margin-bottom:10px;">現在バージョン：<span class="mono">${esc(ver)}</span></div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="sbtn sbtn-sm sbtn-green" data-action="check-github-update">🔄 今すぐ最新版を確認</button>
            <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="open-gmail-login">☁️ PC⇔iPhone同期</button>
            <button type="button" class="sbtn sbtn-sm" data-action="export-json">💾 JSONバックアップ</button>
            <label class="sbtn sbtn-sm" style="cursor:pointer;">
              📂 JSON復元
              <input type="file" accept="application/json" data-action="import-json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>
    `);
  }

  function openAddCompanyModal() {
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">📂 志望企業を検索・作成（URL・ES自動反映）</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>
      <form id="formAddCompany" class="flex-col gap-3">
        <div class="field">
          <label>企業名 *（入力すると公式採用・マイページURL候補が出ます）</label>
          <input class="input" id="inputAddCompanyName" name="name" required autocomplete="off" placeholder="例：トヨタ自動車 / キーエンス / 三菱商事 / Google" />
          <div id="modalCompanySuggestBox" class="modal-suggest-list hidden"></div>
          <div id="modalCompanyAutoBadge" class="parse-status-banner hidden"></div>
        </div>
        <div class="form-grid">
          <div class="field"><label>業界</label><input class="input" id="inputAddCompanyIndustry" name="industry" placeholder="例：IT・Web / 総合商社 / メーカー" /></div>
          <div class="field">
            <label>志望度</label>
            <select class="select" name="priority"><option value="S">S（第一志望群）</option><option value="A">A（本命）</option><option value="B">B（併願）</option></select>
          </div>
        </div>
        <div class="field">
          <label>公式採用ページURL（空欄でも作成時にWebから自動検索します）</label>
          <input class="input mono" id="inputAddCompanyUrl" name="url" placeholder="https://..." />
        </div>
        <div class="form-grid">
          <div class="field"><label>マイページ / エントリーURL（自動入力）</label><input class="input mono" id="inputAddCompanyMypageUrl" name="mypageUrl" placeholder="https://..." /></div>
          <div class="field"><label>説明会・インターンURL（自動入力）</label><input class="input mono" id="inputAddCompanyEventUrl" name="eventUrl" placeholder="https://..." /></div>
        </div>
        <input type="hidden" id="inputAddCompanyMemo" name="memo" value="" />
        <div style="font-size:12px;font-weight:700;color:var(--blue-dark);background:var(--blue-soft);border-radius:10px;padding:8px 11px;">
          ✨ 作成すると同時に、公式URLから最新の説明会・ES締切を自動解析し、この企業専用のES雛形（PC版Excel対応）も自動生成します！
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="sbtn" data-action="close-modal">キャンセル</button>
          <button type="submit" class="sbtn sbtn-blue">⚡ 作成＆URL・ES・締切を自動取得（+0.20 EXP）</button>
        </div>
      </form>
    `);
  }

  const EVENT_TYPE_OPTIONS = [
    '🕵️ 裏ルートインターン',
    '🎟️ 招待制・非公開イベント',
    '🤝 紹介・リファラル選考',
    '📩 スカウト・早期選考',
    '夏インターンES',
    '説明会締切',
    '夏インターン締切',
    'Webテスト締切',
    'その他イベント（手入力）'
  ];

  const ROUTE_SOURCE_OPTIONS = [
    'OB/OG・先輩紹介',
    'スカウト・DM',
    '大学・研究室推薦',
    'X・SNS・オプチャ',
    'イベント参加者限定',
    '就活エージェント',
    '企業マイページ限定',
    '手入力・その他'
  ];

  function updateEventUrlPreviewLink() {
    const inp = document.getElementById('inputEventUrl');
    const link = document.getElementById('previewEventUrlBtn');
    if (!inp || !link) return;
    const norm = normalizeExternalUrl(inp.value);
    if (norm) {
      link.setAttribute('href', norm);
      link.style.display = 'inline-flex';
    } else {
      link.style.display = 'none';
    }
  }

  function applyParsedPasteToEventForm(rawText, forceOverwrite = false) {
    const form = document.getElementById('formAddEvent');
    if (!form) return;
    const parsed = parseEventPasteInput(rawText);
    const statusEl = document.getElementById('eventPasteStatus');

    const urlEl = form.querySelector('[name="url"]');
    const titleEl = form.querySelector('[name="title"]');
    const dtEl = form.querySelector('[name="dateTime"]');
    const locEl = form.querySelector('[name="location"]');
    const typeEl = form.querySelector('[name="type"]');
    const secretEl = form.querySelector('[name="isSecretRoute"]');
    const sourceEl = form.querySelector('[name="routeSource"]');
    const noteEl = form.querySelector('[name="note"]');
    const compEl = form.querySelector('[name="companyId"]');

    if (parsed.url && urlEl && (forceOverwrite || !urlEl.value.trim())) {
      urlEl.value = parsed.url;
    }
    if (parsed.title && titleEl && (forceOverwrite || !titleEl.value.trim())) {
      titleEl.value = parsed.title;
    }
    if (parsed.dateTime && dtEl) {
      dtEl.value = parsed.dateTime;
    }
    if (parsed.location && locEl && (forceOverwrite || !locEl.value.trim())) {
      locEl.value = parsed.location;
    }
    if (parsed.isSecretRoute && secretEl) {
      secretEl.checked = true;
    }
    if (parsed.type && typeEl) {
      typeEl.value = parsed.type;
    }
    if (parsed.routeSource && sourceEl && (forceOverwrite || !sourceEl.value)) {
      sourceEl.value = parsed.routeSource;
    }
    if (parsed.note && noteEl && (forceOverwrite || !noteEl.value.trim())) {
      noteEl.value = parsed.note;
    }
    if (parsed.matchedCompanyId && compEl && compEl.value !== '__NEW__') {
      compEl.value = parsed.matchedCompanyId;
    }
    updateEventUrlPreviewLink();

    if (statusEl) {
      if (parsed.found && parsed.found.length) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = `✨ 自動解析して入力しました：${parsed.found.join('・')}（内容は下で自由に手直しできます）`;
      } else {
        statusEl.classList.remove('hidden');
        statusEl.textContent = '📝 テキストを読み込みました。タイトルやURLを下の欄で調整して登録してください。';
      }
    }
  }

  function openAddEventModal(opts = '') {
    const conf = typeof opts === 'string'
      ? { presetCompanyId: opts, secretMode: false, editEventId: '' }
      : (opts || {});
    const editEv = conf.editEventId ? state.events.find((x) => x.id === conf.editEventId) : null;
    const isEdit = Boolean(editEv);
    const isSecretDefault = isEdit ? Boolean(editEv.isSecretRoute) : Boolean(conf.secretMode);
    const selectedCompanyId = isEdit
      ? editEv.companyId
      : (conf.presetCompanyId || (state.companies[0] ? state.companies[0].id : '__NEW__'));
    const selectedType = isEdit
      ? (editEv.type || '夏インターンES')
      : (isSecretDefault ? '🕵️ 裏ルートインターン' : '夏インターンES');
    const selectedSource = isEdit ? (editEv.routeSource || '') : (isSecretDefault ? '手入力・その他' : '');
    const typeList = EVENT_TYPE_OPTIONS.includes(selectedType) ? EVENT_TYPE_OPTIONS : [selectedType, ...EVENT_TYPE_OPTIONS];
    const defaultDt = isEdit ? toDtLocal(editEv.dateTime) : toDtLocal(offsetISO(72, 23, 59));
    const showNewCompanyInit = selectedCompanyId === '__NEW__' || state.companies.length === 0;

    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">${isEdit ? '✏️ イベント・裏ルート情報を編集' : (isSecretDefault ? '🕵️ 裏ルート・URL貼り付け登録' : '🔥 説明会・イベント・締切を手入力 / URL登録')}</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>

      <form id="formAddEvent" class="flex-col gap-3">
        <input type="hidden" name="editEventId" value="${isEdit ? esc(editEv.id) : ''}" />

        <div class="secret-paste-box">
          <div class="flex justify-between items-center gap-2 flex-wrap mb-1">
            <label for="eventPasteBox" style="font-size:13px;font-weight:900;color:#312e81;margin:0;">
              🔗 URL または LINE・DM・メールの案内文をそのまま貼り付け（自動入力）
            </label>
            <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="paste-from-clipboard">📋 クリップボード貼付</button>
          </div>
          <textarea class="textarea" id="eventPasteBox" rows="2" style="min-height:66px;font-size:13.5px;background:#fff;"
            placeholder="例：https://forms.gle/xxxx や、スカウトDM・紹介LINEの案内文をまるごと貼るだけでURL・日時・場所・合言葉を自動抽出！"></textarea>
          <div class="flex justify-between items-center gap-2 flex-wrap mt-2">
            <span style="font-size:11.5px;font-weight:700;color:#4338ca;">検索に出ない非公開URL・Googleフォーム・Zoom・紹介文に対応</span>
            <button type="button" class="sbtn sbtn-sm" data-action="parse-paste-box">✨ 自動解析して下の欄に入力</button>
          </div>
          <div id="eventPasteStatus" class="parse-status-banner hidden"></div>
        </div>

        <label class="secret-toggle-card">
          <div>
            <div style="font-size:14px;font-weight:900;color:#312e81;">🕵️ 裏ルート・検索非公開イベントとしてマーク</div>
            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">一覧・スワイプ・Excelで「裏ルート」バッジ付きで管理＆絞り込みできます</div>
          </div>
          <input type="checkbox" name="isSecretRoute" value="1" ${isSecretDefault ? 'checked' : ''} />
        </label>

        <div class="form-grid">
          <div class="field">
            <label>企業フォルダ *</label>
            <select class="select" name="companyId" id="selectEventCompany" required>
              ${state.companies.map((c) => `<option value="${c.id}" ${c.id === selectedCompanyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              <option value="__NEW__" ${showNewCompanyInit ? 'selected' : ''}>＋ 新しい企業フォルダを同時作成（手入力）</option>
            </select>
          </div>
          <div class="field">
            <label>イベント種別</label>
            <select class="select" name="type">
              ${typeList.map((tp) => `<option value="${esc(tp)}" ${tp === selectedType ? 'selected' : ''}>${esc(tp)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div id="newCompanyInlineBox" class="sakurai-card card-pad-sm ${showNewCompanyInit ? '' : 'hidden'}" style="background:#f8fafc;">
          <div style="font-size:12.5px;font-weight:900;color:var(--blue);margin-bottom:8px;">📂 新規企業フォルダを同時作成</div>
          <div class="form-grid">
            <div class="field">
              <label>新しい企業名 *</label>
              <input class="input" name="newCompanyName" id="inputNewCompanyName" ${showNewCompanyInit ? 'required' : ''} placeholder="例：〇〇株式会社 / スタートアップ名" />
            </div>
            <div class="field">
              <label>業界（任意）</label>
              <input class="input" name="newCompanyIndustry" placeholder="例：IT / コンサル / AIスタートアップ" />
            </div>
          </div>
        </div>

        <div class="field">
          <label>イベント・インターン名（手入力OK）*</label>
          <input class="input" name="title" required value="${isEdit ? esc(editEv.title) : ''}" placeholder="例：【非公開】29卒 裏ルート夏インターン / OB紹介限定座談会" />
        </div>

        <div class="field">
          <div class="flex justify-between items-center gap-2 flex-wrap mb-1">
            <label style="margin:0;">応募・参加URL（貼り付けで即リンク化＆自動判定）</label>
            <div class="flex items-center gap-1 flex-wrap">
              <button type="button" class="sbtn sbtn-sm sbtn-blue" style="padding:3px 9px;font-size:11.5px;" data-action="fetch-event-url-live">🌐 URL先から締切を自動判定</button>
              <a id="previewEventUrlBtn" class="url-chip url-chip-secret" style="padding:2px 9px;font-size:11.5px;display:${isEdit && normalizeExternalUrl(editEv.url) ? 'inline-flex' : 'none'};"
                href="${isEdit && normalizeExternalUrl(editEv.url) ? esc(normalizeExternalUrl(editEv.url)) : '#'}" target="_blank" rel="noopener noreferrer">↗ 開く</a>
            </div>
          </div>
          <input class="input mono" id="inputEventUrl" name="url" value="${isEdit ? esc(editEv.url || '') : ''}" placeholder="https://forms.gle/... / https://zoom.us/... / 限定マイページURL" />
        </div>

        <div class="form-grid">
          <div class="field">
            <label>締切・開催日時 *</label>
            <input class="input" type="datetime-local" id="inputEventDateTime" name="dateTime" value="${defaultDt}" required />
            <div class="quick-chip-row">
              <button type="button" class="quick-chip" data-action="set-quick-date" data-days="0">今日23:59</button>
              <button type="button" class="quick-chip" data-action="set-quick-date" data-days="3">3日後</button>
              <button type="button" class="quick-chip" data-action="set-quick-date" data-days="7">1週間後</button>
              <button type="button" class="quick-chip" data-action="set-quick-date" data-days="14">2週間後</button>
            </div>
          </div>
          <div class="field">
            <label>入手ルート（どこから知ったか）</label>
            <select class="select" name="routeSource">
              <option value="">（未設定）</option>
              ${ROUTE_SOURCE_OPTIONS.map((src) => `<option value="${esc(src)}" ${src === selectedSource ? 'selected' : ''}>${esc(src)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label>場所・提出先</label>
            <input class="input" name="location" value="${isEdit ? esc(editEv.location || '') : ''}" placeholder="Googleフォーム / Zoom / 専用マイページ" />
          </div>
          <div class="field">
            <label>紹介者・合言葉・優遇メモ（任意）</label>
            <input class="input" name="note" value="${isEdit ? esc(editEv.note || '') : ''}" placeholder="例：〇〇先輩紹介 / 合言葉:2029 / ES免除" />
          </div>
        </div>

        <div class="flex justify-between items-center gap-2 flex-wrap mt-1">
          ${isEdit
            ? `<button type="button" class="sbtn sbtn-sm sbtn-ghost" style="color:var(--red);" data-action="delete-event" data-event-id="${esc(editEv.id)}">🗑️ このイベントを削除</button>`
            : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" class="sbtn" data-action="close-modal">キャンセル</button>
            <button type="submit" class="sbtn ${isSecretDefault ? 'sbtn-indigo' : 'sbtn-red'}">
              ${isEdit ? '💾 変更を保存' : (isSecretDefault ? '🕵️ 裏ルートを登録（+0.25 EXP）' : '＋ イベントを登録（+0.15 EXP）')}
            </button>
          </div>
        </div>
      </form>
    `);
  }

  function openConfirmDecisionModal() {
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">🎉 Web面談・インターン決定を登録</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>
      <form id="formConfirmDecision" class="flex-col gap-3">
        <div class="form-grid">
          <div class="field">
            <label>企業フォルダ *</label>
            <select class="select" name="companyId" required>
              ${state.companies.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>決定内容</label>
            <select class="select" name="type">
              <option value="Web面談（決定）">Web面談（決定）</option>
              <option value="インターン（決定）">インターン（決定）</option>
            </select>
          </div>
        </div>
        <div class="field"><label>タイトル *</label><input class="input" name="title" required placeholder="例：【決定】1次Web面接 / 5days夏インターン" /></div>
        <div class="form-grid">
          <div class="field"><label>開始日時 *</label><input class="input" type="datetime-local" name="dateTime" value="${toDtLocal(offsetISO(72, 14, 0))}" required /></div>
          <div class="field"><label>場所・会議ツール</label><input class="input" name="location" placeholder="Zoom / Google Meet" /></div>
        </div>
        <div class="field"><label>参加URL・マイページURL（任意）</label><input class="input" name="url" placeholder="https://..." /></div>
        <div class="flex justify-end gap-2">
          <button type="button" class="sbtn" data-action="close-modal">キャンセル</button>
          <button type="submit" class="sbtn sbtn-indigo">登録＆カレンダー同期（+0.80 EXP）</button>
        </div>
      </form>
    `);
  }

  function openAddEsModal() {
    openModal(`
      <div class="flex justify-between items-center mb-3">
        <h2 class="display-h2">✍️ 新しいESを作成</h2>
        <button type="button" class="sbtn sbtn-sm" data-action="close-modal">✕</button>
      </div>
      <form id="formAddEs" class="flex-col gap-3">
        <div class="field">
          <label>企業フォルダ</label>
          <select class="select" name="companyId">
            ${state.companies.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>ESタイトル *</label><input class="input" name="title" required placeholder="例：夏インターン本応募ES" /></div>
        <div class="field"><label>設問1 *</label><input class="input" name="prompt" required placeholder="例：学生時代に最も力を入れたことは？" /></div>
        <div class="field"><label>文字数上限</label><input class="input" type="number" name="limit" value="400" min="50" max="2000" /></div>
        <div class="flex justify-end gap-2">
          <button type="button" class="sbtn" data-action="close-modal">キャンセル</button>
          <button type="submit" class="sbtn sbtn-green">作成する</button>
        </div>
      </form>
    `);
  }

  // =========================================================
  // MASTER RENDER
  // =========================================================
  function render() {
    renderUrgentRibbon();
    renderHeaderAndTabs();

    if (state.ui.deviceMode === 'mobile') {
      renderMobile();
    } else {
      const stage = document.getElementById('desktopStage');
      const tab = state.ui.activeTab || 'pet';
      if (tab === 'folders') stage.innerHTML = viewFolders(false);
      else if (tab === 'swipe') stage.innerHTML = viewSwipeAndDeadlines(false);
      else if (tab === 'pet') stage.innerHTML = viewPet(false);
      else if (tab === 'es') stage.innerHTML = viewES(false);
      else stage.innerHTML = viewSyncAndCalendar(false);
    }

    if (state.ui.activeTab === 'swipe' && state.ui.swipeSubMode === 'swipe') {
      attachSwipePhysics();
    } else {
      activeDragCleanups.forEach((fn) => fn());
      activeDragCleanups = [];
    }
  }

  // =========================================================
  // GLOBAL EVENT DELEGATION
  // =========================================================
  document.addEventListener('mouseover', (e) => {
    const h = e.target.closest('[data-help]');
    if (h) {
      const el = document.getElementById('sakuraiHelpText');
      if (el) el.textContent = h.getAttribute('data-help');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeEvolutionFanfare();
      return;
    }
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (state.ui.activeTab === 'swipe' && state.ui.swipeSubMode === 'swipe') {
      const topCard = document.querySelector('#swipeStack [data-is-top="1"]');
      if (e.key === 'ArrowRight' && topCard) {
        e.preventDefault();
        animateSwipeOut(topCard, topCard.getAttribute('data-swipe-card'), 'submitted');
      } else if (e.key === 'ArrowLeft' && topCard) {
        e.preventDefault();
        animateSwipeOut(topCard, topCard.getAttribute('data-swipe-card'), 'pending');
      } else if (e.key.toLowerCase() === 'z') {
        undoLastSwipe();
      }
    }
  });

  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      playUiSound('select');
      const prevTab = state.ui.activeTab;
      state.ui.activeTab = tabBtn.getAttribute('data-tab');
      if (state.ui.activeTab !== 'folders' || prevTab === 'folders') state.ui.openFolderId = null;
      saveState({ skipCloudPush: true, keepTimestamp: true });
      render();
      const mb = document.getElementById('mobileBody');
      if (mb) mb.scrollTop = 0;
      return;
    }

    const modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      playUiSound('select');
      state.ui.deviceMode = modeBtn.getAttribute('data-mode');
      saveState({ skipCloudPush: true, keepTimestamp: true });
      render();
      return;
    }

    const actEl = e.target.closest('[data-action]');
    if (!actEl) {
      if (e.target.id === 'modalRoot') closeModal();
      if (e.target.id === 'evoRoot') closeEvolutionFanfare();
      return;
    }

    const action = actEl.getAttribute('data-action');
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'close-evo') { closeEvolutionFanfare(); return; }
    if (action === 'evo-goto-pet') {
      closeEvolutionFanfare();
      state.ui.activeTab = 'pet';
      render();
      return;
    }

    if (action === 'goto-swipe-now') {
      playUiSound('select');
      state.ui.activeTab = 'swipe';
      state.ui.swipeSubMode = 'swipe';
      render();
      return;
    }

    if (action === 'set-swipe-submode') {
      playUiSound('select');
      state.ui.swipeSubMode = actEl.getAttribute('data-sub');
      render();
      return;
    }

    if (action === 'set-pet-subtab') {
      playUiSound('select');
      state.ui.petSubTab = actEl.getAttribute('data-sub');
      render();
      return;
    }

    if (action === 'pet-tap') {
      playUiSound('pet');
      const curStage = window.CareerPet.getDisplayedStage(state.pet);
      const msgs = (curStage && curStage.lines && curStage.lines.length)
        ? curStage.lines
        : ['えへへ！ほっぺぷにっとありがとうっ！今日もいっしょに頑張ろうね✨'];
      rewardPet({
        exp: 2, // 1/100 scale -> +0.02 EXP
        coins: 0,
        mood: 4,
        icon: '💕',
        label: `${state.pet.name}をぷにっと応援した`,
        speech: msgs[Math.floor(Math.random() * msgs.length)]
      });
      petJustHappy = true;
      petPopText = '💖 ぷにっ +0.02';
      saveState();
      render();
      setTimeout(() => { petJustHappy = false; petPopText = ''; }, 1050);
      return;
    }

    if (action === 'pet-feed') {
      if (Number(state.pet.coins || 0) < 10) {
        showToast('コインが足りません', '締切スワイプ提出やES提出でコインを集めよう！', 'info');
        return;
      }
      state.pet.coins -= 10;
      const reward = rewardPet({
        exp: 15, // 1/100 scale -> +0.15 EXP
        coins: 0,
        mood: 15,
        icon: '🍰',
        label: 'ごほうびスイーツを差し入れた！',
        speech: 'わぁっマカロン＆ケーキ！？おいし〜い！！+0.15 EXP コツコツ成長中っ♪'
      });
      playUiSound('yes');
      saveState();
      render();
      showToast('🍰 スイーツを差し入れました！', `${state.pet.name} +${reward.expGain.toFixed(2)} EXP（残りコイン 🪙${state.pet.coins}）`, 'gold');
      return;
    }

    if (action === 'pet-random-evolve') {
      if (Number(state.pet.coins || 0) < 15) {
        showToast('コインが足りません（15🪙必要）', '締切スワイプやES提出でコインを貯めてね！', 'info');
        return;
      }
      state.pet.coins -= 15;
      const rolled = window.CareerPet.rollRandomVariation(state.pet, { unlockNew: true });
      const info = window.CareerPet.getProgressInfo(state.pet);
      state.pet.lastActionText = `じゃーん✨「${rolled.title}」×「${rolled.outfit.outfitName}」（${rolled.palette.name}）にランダム変化したよっ！`;
      petJustHappy = true;
      petPopText = '🎲 ランダム覚醒！';
      playUiSound('evo');
      saveState();
      render();
      setTimeout(() => { petJustHappy = false; petPopText = ''; }, 1300);
      showToast(
        rolled.newlyUnlockedOutfit ? `🎉 新衣装「${rolled.outfit.outfitName}」解放！` : `🎲 ランダム新バリエーション覚醒！`,
        `称号「${rolled.title}」・${rolled.palette.name}・${rolled.acc.emoji}${rolled.acc.name}（Lv.${info.level}）`,
        'gold'
      );
      return;
    }

    if (action === 'pet-free-shuffle') {
      const rolled = window.CareerPet.rollRandomVariation(state.pet, { unlockNew: false });
      state.pet.lastActionText = `解放済みの衣装から「${rolled.outfit.outfitName}」×「${rolled.title}」に着替えたよっ✨`;
      petJustHappy = true;
      petPopText = '🎲 ランダム着替♪';
      playUiSound('pet');
      saveState();
      render();
      setTimeout(() => { petJustHappy = false; petPopText = ''; }, 1050);
      return;
    }

    if (action === 'select-palette') {
      const pid = actEl.getAttribute('data-palette');
      const pal = window.CareerPet.getPalette(pid);
      state.pet.currentPaletteId = pal.id;
      playUiSound('select');
      saveState();
      render();
      showToast('ステージカラーを変更！', `${pal.name} に切り替えました`, 'gold');
      return;
    }

    if (action === 'apply-gallery') {
      const gid = actEl.getAttribute('data-gid');
      const entry = (state.pet.endlessGallery || []).find((g) => g.id === gid);
      if (!entry) return;
      state.pet.preferredOutfitId = entry.outfitId;
      state.pet.currentPaletteId = entry.paletteId;
      state.pet.equippedAccessory = entry.accId;
      state.pet.currentTitle = entry.title;
      state.pet.lastActionText = `思い出の「${entry.title}」スタイルに変身したよっ✨`;
      playUiSound('pet');
      saveState();
      render();
      showToast('スタイルを呼び出しました！', `「${entry.title}」に変更`, 'gold');
      return;
    }

    if (action === 'set-analysis-cat') {
      playUiSound('select');
      state.ui.analysisCategory = actEl.getAttribute('data-cat');
      render();
      return;
    }

    if (action === 'run-self-analysis') {
      state.ui.activeTab = 'pet';
      state.ui.petSubTab = 'analysis';
      const cat = state.ui.analysisCategory || 'pr';
      const report = window.CareerPet.generateSelfAnalysis(state, cat);
      const reward = rewardPet({
        exp: 10, // 1/100 scale -> +0.10 EXP
        coins: 5,
        mood: 6,
        intellect: 5,
        icon: '🔮',
        label: `自己分析文章を生成（${report.categoryLabel}）`,
        speech: report.partnerComment
      });
      playUiSound('yes');
      saveState();
      render();
      showToast(`🔮 ${report.categoryLabel}の分析文章を生成しました！`, `${state.pet.name} +${reward.expGain.toFixed(2)} EXP ＆ 🪙+5`, 'gold');
      return;
    }

    if (action === 'copy-analysis-text') {
      const ta = document.getElementById('latestAnalysisText');
      if (ta) copyText(ta.value, '自己分析文章をコピーしました');
      return;
    }

    if (action === 'copy-analysis-item') {
      const item = (state.pet.analysisHistory || []).find((r) => r.id === actEl.getAttribute('data-id'));
      if (item) copyText(item.text, `${item.title} をコピーしました`);
      return;
    }

    if (action === 'save-analysis-to-es') {
      const ta = document.getElementById('latestAnalysisText');
      const reports = state.pet.analysisHistory || [];
      const latest = reports.find((r) => r.id === (ta && ta.getAttribute('data-analysis-id'))) || reports[0];
      if (!latest) return;
      const bodyText = ta ? ta.value : latest.text;
      const cmpId = (state.companies[0] && state.companies[0].id) || '';
      const es = {
        id: uid('es'),
        companyId: cmpId,
        title: `【${state.pet.name}自己分析】${latest.title}`,
        status: '下書き',
        rewardedSubmit: false,
        deadline: offsetISO(120, 23, 59),
        memo: `タイプ診断：${latest.archetype}\n${latest.partnerComment}`,
        questions: [{ id: uid('q'), prompt: `${latest.categoryLabel}（自動分析ベース）`, limit: 400, answer: bodyText }]
      };
      state.esList.unshift(es);
      state.ui.selectedEsId = es.id;
      saveState();
      playUiSound('yes');
      showToast('✍️ ES・メモへ保存しました！', '「ES・メモ」タブ＆PC版Excelでそのまま編集・出力できます', 'ok');
      render();
      return;
    }

    if (action === 'export-company-excel') {
      const cid = actEl.getAttribute('data-company-id') || state.ui.openFolderId;
      const cmp = getCompany(cid);
      if (!cmp) return;
      const compEvs = state.events.filter((ev) => ev.companyId === cmp.id).sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
      const compEs = state.esList.filter((es) => es.companyId === cmp.id);
      const fname = window.CareerExcel.downloadCompanyWorkbook(cmp, compEvs, compEs, state.pet.analysisHistory || []);
      playUiSound('yes');
      showToast('📊 Excel (.xlsx) を作成しました！', `${fname} をダウンロードしました（3シート構成）`, 'ok');
      return;
    }

    if (action === 'export-all-excel') {
      const fname = window.CareerExcel.downloadAllCompaniesWorkbook(state);
      playUiSound('yes');
      showToast('📊 全企業まとめExcel (.xlsx) を作成しました！', `${fname} をダウンロードしました`, 'ok');
      return;
    }

    if (action === 'add-excel-es-row') {
      const cid = actEl.getAttribute('data-company-id') || state.ui.openFolderId;
      const cmp = getCompany(cid);
      if (!cmp) return;
      let targetEs = state.esList.find((es) => es.companyId === cmp.id);
      if (!targetEs) {
        targetEs = {
          id: uid('es'),
          companyId: cmp.id,
          title: `${cmp.name} 29卒ES`,
          status: '下書き',
          rewardedSubmit: false,
          deadline: offsetISO(96, 23, 59),
          memo: '',
          questions: []
        };
        state.esList.unshift(targetEs);
      }
      targetEs.questions.push({
        id: uid('q'),
        prompt: '志望動機・ガクチカなど設問を入力',
        limit: 400,
        answer: ''
      });
      saveState();
      playUiSound('select');
      render();
      showToast('ES行を追加しました', '表の中で直接入力してExcel (.xlsx) へ出力できます', 'ok');
      return;
    }

    if (action === 'select-outfit') {
      const outfitId = actEl.getAttribute('data-outfit');
      const unlocked = state.pet.unlockedStages || ['lv1'];
      if (!unlocked.includes(outfitId)) return;
      const st = window.CareerPet.STAGES.find((s) => s.id === outfitId);
      if (!st) return;
      state.pet.preferredOutfitId = outfitId;
      state.pet.lastActionText = `「${st.outfitName}」に着替えたよっ！どうどう、似合ってる？✨`;
      petJustHappy = true;
      petPopText = '👗 おきがえ♪';
      playUiSound('pet');
      saveState();
      render();
      setTimeout(() => { petJustHappy = false; petPopText = ''; }, 1050);
      showToast('衣装チェンジ完了！', `${st.outfitName} に着替えました`, 'gold');
      return;
    }

    if (action === 'pet-acc') {
      const accId = actEl.getAttribute('data-acc');
      const item = window.CareerPet.ACCESSORIES.find((a) => a.id === accId);
      if (!item) return;
      if (!Array.isArray(state.pet.ownedAccessories)) state.pet.ownedAccessories = ['none', 'sparkle'];
      if (state.pet.ownedAccessories.includes(accId)) {
        state.pet.equippedAccessory = accId;
        playUiSound('pet');
        saveState();
        render();
        showToast('ステージ演出を切替！', `${item.emoji} ${item.name} に変更しました`, 'gold');
      } else {
        if (state.pet.coins < item.price) {
          showToast('コインが足りません', `あと 🪙${item.price - state.pet.coins} 必要です（提出で獲得できます）`, 'info');
          return;
        }
        state.pet.coins -= item.price;
        state.pet.ownedAccessories.push(accId);
        state.pet.equippedAccessory = accId;
        playUiSound('yes');
        saveState();
        render();
        showToast('ステージ演出ゲット！', `${item.emoji} ${item.name} を解放しました！`, 'gold');
      }
      return;
    }

    if (action === 'open-folder' || action === 'jump-folder') {
      if (e.target.closest('a')) return;
      closeModal();
      playUiSound('select');
      state.ui.activeTab = 'folders';
      state.ui.openFolderId = actEl.getAttribute('data-company-id');
      render();
      return;
    }

    if (action === 'close-folder') {
      state.ui.openFolderId = null;
      render();
      return;
    }

    if (action === 'open-folder-actions') { openFolderActionsModal(); return; }
    if (action === 'open-event-detail') { openEventDetailSheet(actEl.getAttribute('data-event-id')); return; }
    if (action === 'test-push-demo') { triggerPushDemo(); return; }
    if (action === 'back-from-es') {
      playUiSound('select');
      state.ui.activeTab = 'folders';
      const retId = state.ui.esReturnFolderId;
      state.ui.openFolderId = retId && getCompany(retId) ? retId : null;
      state.ui.esReturnFolderId = null;
      render();
      return;
    }

    if (action === 'delete-company') {
      const cid = actEl.getAttribute('data-company-id');
      state.companies = state.companies.filter((c) => c.id !== cid);
      state.events = state.events.filter((ev) => ev.companyId !== cid);
      state.esList = state.esList.filter((es) => es.companyId !== cid);
      state.ui.openFolderId = null;
      saveState();
      render();
      showToast('企業フォルダを削除しました', '関連する締切も整理しました', 'info');
      return;
    }

    if (action === 'toggle-done') {
      const ev = state.events.find((x) => x.id === actEl.getAttribute('data-event-id'));
      if (!ev) return;
      closeModal();
      if (!ev.done) {
        commitSwipeDecision(ev.id, 'submitted');
      } else {
        ev.done = false;
        ev.submittedAt = null;
        ev.submittedVia = null;
        saveState();
        render();
      }
      return;
    }

    if (action === 'swipe-btn-yes' || action === 'swipe-btn-no') {
      const topCard = document.querySelector('#swipeStack [data-is-top="1"]');
      if (topCard) {
        animateSwipeOut(topCard, topCard.getAttribute('data-swipe-card'), action === 'swipe-btn-yes' ? 'submitted' : 'pending');
      }
      return;
    }

    if (action === 'swipe-undo') { undoLastSwipe(); return; }
    if (action === 'reset-skipped') {
      state.swipeSession.skippedIds = [];
      saveState({ skipCloudPush: true, keepTimestamp: true });
      render();
      return;
    }

    if (action === 'select-es') {
      state.ui.selectedEsId = actEl.getAttribute('data-es-id');
      render();
      return;
    }

    if (action === 'submit-es-reward') {
      const es = state.esList.find((x) => x.id === actEl.getAttribute('data-es-id'));
      if (!es) return;
      es.status = '提出済';
      if (!es.rewardedSubmit) {
        es.rewardedSubmit = true;
        const reward = rewardPet({
          exp: 50,
          coins: 30,
          mood: 15,
          intellect: 25,
          esSubmit: true,
          icon: '✍️',
          label: `ES提出完了「${es.title}」`,
          speech: 'ESを仕上げて提出できたね！ちせいがグンと伸びたよ！+0.50 EXP コツコツ成長中っ✨'
        });
        playUiSound('yes');
        showToast(`✍️ ES提出完了！${state.pet.name} +${reward.expGain.toFixed(2)} EXP！`, 'ESちせい＋25 ＆ コイン+30 を獲得しました！', 'gold');
      }
      saveState();
      render();
      return;
    }

    if (action === 'add-es-question') {
      const es = state.esList.find((x) => x.id === actEl.getAttribute('data-es-id'));
      if (!es) return;
      es.questions.push({ id: uid('q'), prompt: '新しい設問（例：自己PR・志望動機）', limit: 400, answer: '' });
      saveState();
      render();
      return;
    }

    if (action === 'insert-template') {
      const es = state.esList.find((x) => x.id === actEl.getAttribute('data-es-id'));
      const q = es && es.questions.find((x) => x.id === actEl.getAttribute('data-q-id'));
      if (!q) return;
      q.answer = '【結論】私は〇〇の経験で△△という成果を出しました。\n【課題】当時、□□が原因で目標に届かない状況でした。\n【行動】そこで××の工夫を徹底し、周囲を巻き込んで改善しました。\n【結果】結果として数値が〇%向上し、この力を貴社のインターンでも活かしたいです。';
      saveState();
      render();
      showToast('STAR型テンプレートを挿入しました', '自分の体験に書き換えて仕上げよう！', 'ok');
      return;
    }

    if (action === 'copy-es-answer') {
      const es = state.esList.find((x) => x.id === actEl.getAttribute('data-es-id'));
      const q = es && es.questions.find((x) => x.id === actEl.getAttribute('data-q-id'));
      if (q) copyText(q.answer || '', 'ES本文をコピーしました');
      return;
    }

    if (action === 'cal-prev' || action === 'cal-next') {
      let m = state.ui.calMonth + (action === 'cal-next' ? 1 : -1);
      let y = state.ui.calYear;
      if (m < 0) { m = 11; y--; }
      if (m > 11) { m = 0; y++; }
      state.ui.calMonth = m;
      state.ui.calYear = y;
      render();
      return;
    }

    if (action === 'open-add-company') { openAddCompanyModal(); return; }
    if (action === 'scout-add-catalog') {
      const catName = actEl.getAttribute('data-catalog-name') || '';
      if (catName) addCompanyAndAutoPopulate({ name: catName });
      return;
    }
    if (action === 'scout-add-web') {
      const qName = actEl.getAttribute('data-query') || '';
      if (qName) addCompanyAndAutoPopulate({ name: qName, keepExactName: true });
      return;
    }
    if (action === 'scout-search-submit') {
      const inp = document.getElementById('smartCompanySearchInput');
      const val = inp ? inp.value.trim() : (state.ui.folderSearch || '').trim();
      if (!val) {
        showToast('企業名を入力してください', '例：トヨタ / キーエンス / 三菱商事 / 任天堂 など', 'info');
        if (inp) inp.focus();
        return;
      }
      addCompanyAndAutoPopulate({ name: val });
      return;
    }
    if (action === 'pick-modal-catalog') {
      const catName = actEl.getAttribute('data-catalog-name') || '';
      const hit = window.CareerScout ? window.CareerScout.findBestCatalogMatch(catName) : null;
      if (hit) {
        const nEl = document.getElementById('inputAddCompanyName');
        const iEl = document.getElementById('inputAddCompanyIndustry');
        const uEl = document.getElementById('inputAddCompanyUrl');
        const mEl = document.getElementById('inputAddCompanyMypageUrl');
        const eEl = document.getElementById('inputAddCompanyEventUrl');
        const memoEl = document.getElementById('inputAddCompanyMemo');
        const box = document.getElementById('modalCompanySuggestBox');
        const badge = document.getElementById('modalCompanyAutoBadge');
        if (nEl) nEl.value = hit.name;
        if (iEl) iEl.value = hit.industry;
        if (uEl) uEl.value = hit.url || '';
        if (mEl) mEl.value = hit.mypageUrl || hit.url || '';
        if (eEl) eEl.value = hit.eventUrl || hit.url || '';
        if (memoEl) memoEl.value = hit.memo || '';
        if (box) box.classList.add('hidden');
        if (badge) {
          badge.classList.remove('hidden');
          badge.textContent = `✅ 「${hit.name}」の公式採用・マイページ・説明会URLを自動入力しました！作成するとES・締切も自動反映されます。`;
        }
        playUiSound('yes');
      }
      return;
    }
    if (action === 'scan-company-url') {
      const cid = actEl.getAttribute('data-company-id');
      const urlInp = document.getElementById('folderScanUrlInput');
      runCompanyUrlScan(cid, urlInp ? urlInp.value.trim() : '');
      return;
    }
    if (action === 'extract-company-pasted-text') {
      const cid = actEl.getAttribute('data-company-id');
      const ta = document.getElementById('folderPasteExtractText');
      const urlInp = document.getElementById('folderScanUrlInput');
      runCompanyPastedTextScan(cid, ta ? ta.value : '', urlInp ? urlInp.value.trim() : '');
      return;
    }
    if (action === 'open-company-es') {
      const cid = actEl.getAttribute('data-company-id');
      const cmp = getCompany(cid);
      if (!cmp) return;
      const compEs = ensureCompanyStarterKit(cmp);
      saveState();
      closeModal();
      state.ui.esReturnFolderId = state.ui.activeTab === 'folders' && state.ui.openFolderId ? state.ui.openFolderId : null;
      state.ui.activeTab = 'es';
      state.ui.selectedEsId = compEs.id;
      playUiSound('select');
      render();
      return;
    }
    if (action === 'fetch-event-url-live') {
      fetchEventUrlLiveIntoModal();
      return;
    }
    if (action === 'open-add-event') {
      openAddEventModal({
        presetCompanyId: actEl.getAttribute('data-company-id') || '',
        secretMode: actEl.getAttribute('data-secret-mode') === '1'
      });
      return;
    }
    if (action === 'edit-event') {
      openAddEventModal({ editEventId: actEl.getAttribute('data-event-id') || '' });
      return;
    }
    if (action === 'delete-event') {
      const evId = actEl.getAttribute('data-event-id');
      const target = state.events.find((x) => x.id === evId);
      if (!target) return;
      state.events = state.events.filter((x) => x.id !== evId);
      state.swipeSession.skippedIds = (state.swipeSession.skippedIds || []).filter((id) => id !== evId);
      saveState();
      closeModal();
      render();
      showToast('イベントを削除しました', `「${target.title}」を削除しました`, 'info');
      return;
    }
    if (action === 'toggle-folder-secret') {
      state.ui.folderOnlySecret = actEl.getAttribute('data-only') === '1';
      render();
      return;
    }
    if (action === 'set-deadline-filter') {
      state.ui.deadlineFilter = actEl.getAttribute('data-filter') || 'ALL';
      render();
      return;
    }
    if (action === 'paste-from-clipboard') {
      const box = document.getElementById('eventPasteBox');
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then((txt) => {
          if (!txt || !txt.trim()) {
            showToast('クリップボードが空です', 'URLや案内文をコピーしてから押してください', 'info');
            return;
          }
          if (box) box.value = txt;
          applyParsedPasteToEventForm(txt, false);
          playUiSound('yes');
        }).catch(() => {
          if (box) box.focus();
          showToast('貼り付け欄を長押ししてペーストしてください', '貼り付けると自動でURL・日時・場所を読み取ります', 'info');
        });
      } else {
        if (box) box.focus();
        showToast('貼り付け欄にペーストしてください', '貼り付けると自動でURL・日時・場所を読み取ります', 'info');
      }
      return;
    }
    if (action === 'parse-paste-box') {
      const box = document.getElementById('eventPasteBox');
      const txt = box ? box.value.trim() : '';
      if (!txt) {
        showToast('URLまたは案内文を貼り付けてください', '例：https://forms.gle/... や招待メッセージ', 'info');
        if (box) box.focus();
        return;
      }
      applyParsedPasteToEventForm(txt, true);
      playUiSound('yes');
      return;
    }
    if (action === 'set-quick-date') {
      const days = Number(actEl.getAttribute('data-days') || 0);
      const dtInp = document.getElementById('inputEventDateTime');
      if (dtInp) {
        dtInp.value = toDtLocal(offsetISO(days * 24, 23, 59));
        playUiSound('select');
      }
      return;
    }
    if (action === 'open-confirm-decision') { openConfirmDecisionModal(); return; }
    if (action === 'open-add-es') { openAddEsModal(); return; }
    if (action === 'open-gmail-login') { openGmailLoginModal(); return; }
    if (action === 'open-paste-sync-code') { openPasteSyncCodeModal(); return; }
    if (action === 'export-ics') { downloadICS(getPendingEventsSortedAsc()); return; }

    if (action === 'run-google-login') { handleGoogleLoginFlow(); return; }
    if (action === 'save-and-google-login') {
      const inp = document.getElementById('inputGoogleClientId');
      const val = inp ? inp.value.trim() : '';
      if (!val) {
        showToast('Client IDを入力してください', 'xxxx.apps.googleusercontent.com の形式で入力します', 'urgent');
        return;
      }
      window.CareerSync.setClientId(val);
      handleGoogleLoginFlow(val);
      return;
    }
    if (action === 'google-signout') {
      window.CareerSync.signOut();
      state.auth.loggedIn = false;
      saveState({ skipCloudPush: true, keepTimestamp: true });
      render();
      showToast('ログアウトしました', 'データは端末内に安全に残っています', 'info');
      return;
    }
    if (action === 'cloud-sync-now') { runCloudSync('auto', true); return; }
    if (action === 'cloud-push-now') { runCloudSync('push', true); return; }
    if (action === 'cloud-pull-now') { runCloudSync('pull', true); return; }
    if (action === 'copy-origin') { copyText(window.location.origin, '承認済みJS生成元URLをコピーしました'); return; }
    if (action === 'copy-iphone-gclient-link') {
      copyText(window.CareerSync.buildIphoneConfigLink(), 'iPhone用ワンタップ設定リンクをコピーしました！iPhoneのSafariで開いてください');
      return;
    }

    if (action === 'copy-sync-code') {
      try {
        const code = window.CareerSync.encodeSyncCode(state);
        copyText(code, '同期コードをコピーしました！PC/iPhoneでもう一方に貼り付けてください');
      } catch {
        showToast('コード生成エラー', 'JSONバックアップをお試しください', 'urgent');
      }
      return;
    }

    if (action === 'apply-sync-code') {
      const ta = document.getElementById('inputSyncCodePaste');
      try {
        const decoded = window.CareerSync.decodeSyncCode(ta ? ta.value : '');
        applyRemotePayload(decoded);
        closeModal();
        playUiSound('yes');
        showToast('✅ 同期コードからデータを反映しました！', '企業フォルダ・ES・ななちゃんを丸ごと同期しました', 'ok');
      } catch (err) {
        showToast('同期コードを読み込めませんでした', err.message || 'コードを確認してください', 'urgent');
      }
      return;
    }

    if (action === 'save-pet-name') {
      const inp = document.getElementById('inputPetName');
      const v = inp ? inp.value.trim() : '';
      if (v) {
        state.pet.name = v;
        saveState();
        render();
        showToast('名前を変更しました', `今日から「${v}」だよ！`, 'gold');
      }
      return;
    }

    if (action === 'check-github-update') { checkForGitHubUpdate(true); return; }
    if (action === 'apply-github-update') { applyPendingGitHubUpdate(); return; }

    if (action === 'export-json') {
      const payload = window.CareerSync.extractSyncablePayload(state);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careerpath29_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('バックアップを保存しました', '別端末の「JSON復元」から読み込めます', 'ok');
      return;
    }
  });

  // Enter-key support on smart search & folder URL scanner
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const t = e.target;
    if (!t) return;
    if (t.id === 'smartCompanySearchInput') {
      e.preventDefault();
      const val = t.value.trim();
      if (val) addCompanyAndAutoPopulate({ name: val });
    } else if (t.id === 'folderScanUrlInput' && state.ui.openFolderId) {
      e.preventDefault();
      runCompanyUrlScan(state.ui.openFolderId, t.value.trim());
    }
  });

  // Auto-parse when pasting URL or invitation text into the event modal
  document.addEventListener('paste', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'eventPasteBox') {
      setTimeout(() => {
        if (t.value && t.value.trim()) applyParsedPasteToEventForm(t.value, false);
      }, 15);
    } else if (t.id === 'inputEventUrl') {
      setTimeout(() => {
        updateEventUrlPreviewLink();
        const form = document.getElementById('formAddEvent');
        const locEl = form && form.querySelector('[name="location"]');
        const norm = normalizeExternalUrl(t.value);
        if (norm && locEl && !locEl.value.trim()) {
          const plat = detectPlatformFromUrl(norm);
          if (plat.location) locEl.value = plat.location;
        }
      }, 15);
    }
  });

  // Live input handlers
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'inputEventUrl') {
      updateEventUrlPreviewLink();
      return;
    }
    if (t.id === 'inputAddCompanyName') {
      const box = document.getElementById('modalCompanySuggestBox');
      if (box && window.CareerScout) {
        const val = t.value.trim();
        const hits = val ? window.CareerScout.searchCatalog(val, 5) : [];
        if (hits.length) {
          box.classList.remove('hidden');
          box.innerHTML = hits.map((h) => `
            <button type="button" class="modal-suggest-item" data-action="pick-modal-catalog" data-catalog-name="${esc(h.name)}">
              <div style="min-width:0;">
                <div style="font-size:14px;font-weight:900;color:var(--ink-black);">${esc(h.name)}</div>
                <div style="font-size:11.5px;font-weight:700;color:var(--blue-dark);" class="truncate">🌐 ${esc(h.url)}</div>
              </div>
              <span class="tag tag-live-url" style="flex-shrink:0;">自動入力</span>
            </button>
          `).join('');
        } else {
          box.classList.add('hidden');
          box.innerHTML = '';
        }
      }
      return;
    }
    if (t.getAttribute('data-action') === 'folder-search') {
      state.ui.folderSearch = t.value;
      const isMob = state.ui.deviceMode === 'mobile';
      const resBox = document.getElementById('scoutSearchResults');
      const gridBox = document.getElementById('folderGridContainer');
      if (resBox && gridBox) {
        resBox.innerHTML = renderScoutSearchResultsHTML(t.value);
        gridBox.innerHTML = renderFolderCardsHTML(isMob);
      } else {
        render();
      }
      return;
    }
    if (t.hasAttribute('data-company-url')) {
      const c = getCompany(t.getAttribute('data-company-url'));
      if (c) {
        c.url = t.value.trim();
        saveState();
        const link = document.querySelector(`[data-company-rec-link="${c.id}"]`);
        if (link) {
          const rec = getCompanyRecruitUrl(c);
          link.setAttribute('href', rec.url);
          link.textContent = rec.label;
        }
        const scanInp = document.getElementById('folderScanUrlInput');
        if (scanInp && !scanInp.value.trim()) scanInp.value = c.url;
      }
      return;
    }
    if (t.hasAttribute('data-company-mypage-url')) {
      const c = getCompany(t.getAttribute('data-company-mypage-url'));
      if (c) {
        c.mypageUrl = t.value.trim();
        saveState();
        const link = document.querySelector(`[data-company-mypage-link="${c.id}"]`);
        if (link && normalizeExternalUrl(c.mypageUrl)) {
          link.setAttribute('href', normalizeExternalUrl(c.mypageUrl));
        }
      }
      return;
    }
    if (t.hasAttribute('data-company-memo')) {
      const c = getCompany(t.getAttribute('data-company-memo'));
      if (c) { c.memo = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-excel-es-title')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-excel-es-title'));
      if (es) { es.title = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-excel-q-prompt')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-es-id'));
      const q = es && es.questions.find((x) => x.id === t.getAttribute('data-excel-q-prompt'));
      if (q) { q.prompt = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-analysis-id')) {
      const rep = (state.pet.analysisHistory || []).find((r) => r.id === t.getAttribute('data-analysis-id'));
      if (rep) { rep.text = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-es-memo')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-es-memo'));
      if (es) { es.memo = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-es-q-answer')) {
      const qId = t.getAttribute('data-es-q-answer');
      const es = state.esList.find((x) => x.id === t.getAttribute('data-es-id'));
      const q = es && es.questions.find((x) => x.id === qId);
      if (q) {
        q.answer = t.value;
        saveState();
        const len = q.answer.length;
        const limit = q.limit || 400;
        const excelBadge = document.querySelector(`[data-excel-count="${qId}"]`);
        if (excelBadge) {
          excelBadge.textContent = `${len}/${limit}`;
          excelBadge.className = `tag ${len > limit ? 'tag-red' : 'tag-green'} mono`;
        }
        const sgCard = t.closest('.sg-es-card');
        if (sgCard) {
          const cnt = sgCard.querySelector('.sg-es-count');
          const bar = sgCard.querySelector('.sg-es-bar i');
          const pctM = Math.min(100, Math.round((len / Math.max(1, limit)) * 100));
          if (cnt) { cnt.textContent = `${len} / ${limit}`; cnt.classList.toggle('over', len > limit); }
          if (bar) { bar.style.width = `${pctM}%`; bar.classList.toggle('over', len > limit); }
        }
        const card = t.closest('.sakurai-card');
        if (card && !t.closest('.excel-table')) {
          const badge = card.querySelector('.tag');
          const fill = card.querySelector('.gauge-fill');
          const pct = Math.min(100, Math.round((len / Math.max(1, limit)) * 100));
          if (badge) {
            badge.textContent = `${len} / ${limit}字`;
            badge.className = `tag ${len > limit ? 'tag-red' : 'tag-mode'} mono`;
          }
          if (fill) {
            fill.style.width = `${pct}%`;
            fill.style.background = len > limit ? 'var(--red)' : '';
          }
        }
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'selectEventCompany') {
      const box = document.getElementById('newCompanyInlineBox');
      const nameInp = document.getElementById('inputNewCompanyName');
      const isNew = t.value === '__NEW__';
      if (box) box.classList.toggle('hidden', !isNew);
      if (nameInp) {
        if (isNew) {
          nameInp.setAttribute('required', 'required');
          nameInp.focus();
        } else {
          nameInp.removeAttribute('required');
        }
      }
      return;
    }
    if (t.hasAttribute('data-excel-es-status')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-excel-es-status'));
      if (es) {
        es.status = t.value;
        if (es.status === '提出済' && !es.rewardedSubmit) {
          es.rewardedSubmit = true;
          const reward = rewardPet({
            exp: 50,
            coins: 30,
            mood: 15,
            intellect: 25,
            esSubmit: true,
            icon: '✍️',
            label: `ES提出完了「${es.title}」`,
            speech: 'ExcelシートからES提出完了！ちせいが伸びて +0.50 EXP コツコツ成長中っ✨'
          });
          playUiSound('yes');
          showToast(`✍️ ES提出完了！${state.pet.name} +${reward.expGain.toFixed(2)} EXP！`, 'ESちせい＋25 ＆ コイン+30 を獲得しました！', 'gold');
        }
        saveState();
        render();
      }
      return;
    }
    const act = t.getAttribute('data-action');
    if (act === 'select-es-dropdown') {
      state.ui.selectedEsId = t.value;
      render();
      return;
    }
    if (act === 'toggle-font-large') {
      state.reminderSettings.fontLarge = t.checked;
      saveState();
      render();
      return;
    }
    if (act === 'toggle-se') {
      state.reminderSettings.seEnabled = t.checked;
      saveState();
      if (t.checked) playUiSound('yes');
      return;
    }
    if (act === 'import-json' && t.files && t.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          applyRemotePayload(parsed);
          closeModal();
          showToast('JSONバックアップから復元しました ✅', 'すべてのデータを読み込みました', 'ok');
        } catch {
          showToast('読み込み失敗', '有効なバックアップJSONではありません', 'urgent');
        }
      };
      reader.readAsText(t.files[0]);
    }
  });

  // Form Submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form.id === 'formAddCompany') {
      e.preventDefault();
      const fd = new FormData(form);
      addCompanyAndAutoPopulate({
        name: String(fd.get('name') || '').trim(),
        industry: String(fd.get('industry') || '').trim(),
        priority: String(fd.get('priority') || 'A'),
        url: String(fd.get('url') || '').trim(),
        mypageUrl: String(fd.get('mypageUrl') || '').trim(),
        eventUrl: String(fd.get('eventUrl') || '').trim(),
        memo: String(fd.get('memo') || '').trim()
      });
      return;
    }

    if (form.id === 'formAddEvent') {
      e.preventDefault();
      const fd = new FormData(form);
      const editEventId = String(fd.get('editEventId') || '').trim();
      let companyId = String(fd.get('companyId') || '');
      let createdCompanyName = '';

      if (companyId === '__NEW__') {
        const newName = String(fd.get('newCompanyName') || '').trim();
        if (!newName) {
          showToast('企業名を入力してください', '新しい企業フォルダ名を入力すると同時に作成できます', 'urgent');
          return;
        }
        const newCmp = {
          id: uid('cmp'),
          name: newName,
          industry: String(fd.get('newCompanyIndustry') || '志望業界').trim(),
          priority: 'S',
          stage: '裏ルート・個別応募',
          mypageId: '',
          url: '',
          memo: ''
        };
        state.companies.unshift(newCmp);
        companyId = newCmp.id;
        createdCompanyName = newCmp.name;
      }

      const dt = String(fd.get('dateTime'));
      const isSecretRoute = fd.get('isSecretRoute') === '1';
      const routeSource = String(fd.get('routeSource') || '').trim();
      const url = String(fd.get('url') || '').trim();
      const note = String(fd.get('note') || '').trim();
      const type = String(fd.get('type') || '夏インターンES');
      const title = String(fd.get('title') || '').trim();
      const location = String(fd.get('location') || (url ? detectPlatformFromUrl(normalizeExternalUrl(url)).location : 'オンライン')).trim();

      if (editEventId) {
        const existing = state.events.find((x) => x.id === editEventId);
        if (existing) {
          existing.companyId = companyId;
          existing.type = type;
          existing.title = title;
          existing.dateTime = dt;
          existing.endDateTime = addHoursISO(dt, 1);
          existing.location = location;
          existing.url = url;
          existing.isSecretRoute = isSecretRoute;
          existing.routeSource = routeSource;
          existing.note = note;
          saveState();
          closeModal();
          render();
          showToast('✏️ イベント情報を更新しました', `${existing.title}${createdCompanyName ? `（新規フォルダ：${createdCompanyName}）` : ''}`, 'ok');
          return;
        }
      }

      const ev = {
        id: uid('evt'),
        companyId,
        type,
        title,
        dateTime: dt,
        endDateTime: addHoursISO(dt, 1),
        location,
        url,
        isSecretRoute,
        routeSource,
        done: false,
        submittedAt: null,
        submittedVia: null,
        confirmed: false,
        esId: '',
        gcalSynced: false,
        note
      };
      state.events.push(ev);
      if (state.gcal.autoSync) syncEventToGoogleCalendar(ev, false);

      const reward = rewardPet({
        exp: isSecretRoute ? 25 : 15,
        coins: isSecretRoute ? 15 : 10,
        mood: 8,
        icon: isSecretRoute ? '🕵️' : '🔥',
        label: isSecretRoute ? `裏ルート登録「${ev.title}」` : `イベント登録「${ev.title}」`,
        speech: isSecretRoute
          ? 'おおっ！検索に出ない裏ルート見つけたの！？情報収集力すごすぎるっ✨ +0.25 EXP！'
          : '新しい締切・イベントを登録したよ！忘れないように管理しようね♪ +0.15 EXP！'
      });

      saveState();
      closeModal();
      render();
      playUiSound('yes');
      showToast(
        isSecretRoute
          ? `🕵️ 裏ルートを登録しました！（+${reward.expGain.toFixed(2)} EXP）`
          : `イベントを登録しました！（+${reward.expGain.toFixed(2)} EXP）`,
        `${ev.title}${createdCompanyName ? ` ／ 新規フォルダ「${createdCompanyName}」作成` : ''}（${formatDateJP(ev.dateTime)}）`,
        isSecretRoute ? 'gold' : 'ok'
      );
      return;
    }

    if (form.id === 'formConfirmDecision') {
      e.preventDefault();
      const fd = new FormData(form);
      const dt = String(fd.get('dateTime'));
      const ev = {
        id: uid('evt'),
        companyId: String(fd.get('companyId')),
        type: String(fd.get('type')),
        title: String(fd.get('title')).trim(),
        dateTime: dt,
        endDateTime: addHoursISO(dt, 1),
        location: String(fd.get('location') || 'オンライン').trim(),
        url: String(fd.get('url') || '').trim(),
        done: false,
        submittedAt: null,
        submittedVia: null,
        confirmed: true,
        esId: '',
        gcalSynced: true,
        note: '決定済み予定'
      };
      state.events.push(ev);
      const reward = rewardPet({
        exp: 80,
        coins: 50,
        mood: 20,
        punctuality: 15,
        intellect: 15,
        icon: '🎉',
        label: `決定登録「${ev.title}」`,
        speech: 'おめでとう！！面談・インターン決定すごい！！ +0.80 EXP コツコツ成長中っ✨'
      });
      syncEventToGoogleCalendar(ev, !window.CareerSync.isTokenValid());
      saveState();
      closeModal();
      render();
      showToast(`🎉 決定を登録！${state.pet.name} +${reward.expGain.toFixed(2)} EXP！`, `${ev.title} をカレンダーと連携しました`, 'gold');
      return;
    }

    if (form.id === 'formAddEs') {
      e.preventDefault();
      const fd = new FormData(form);
      const es = {
        id: uid('es'),
        companyId: String(fd.get('companyId')),
        title: String(fd.get('title')).trim(),
        status: '下書き',
        rewardedSubmit: false,
        deadline: offsetISO(96, 23, 59),
        memo: '',
        questions: [{ id: uid('q'), prompt: String(fd.get('prompt')).trim(), limit: Number(fd.get('limit') || 400), answer: '' }]
      };
      state.esList.unshift(es);
      state.ui.activeTab = 'es';
      state.ui.selectedEsId = es.id;
      saveState();
      closeModal();
      render();
      showToast('新しいESを作成しました', es.title, 'ok');
    }
  });

  // =========================================================
  // GITHUB PAGES OTA AUTO-UPDATE ENGINE (iPhone & PC PWA)
  // =========================================================
  function showUpdateBanner(remoteInfo) {
    pendingUpdateInfo = remoteInfo;
    const deskBanner = document.getElementById('updateBanner');
    const mobNotice = document.getElementById('mobileUpdateNotice');
    if (deskBanner) {
      deskBanner.classList.remove('hidden');
      deskBanner.innerHTML = `
        <span>✨ GitHub最新版（${esc(remoteInfo.version)}）を公開しました！</span>
        <button type="button" class="sbtn sbtn-sm" data-action="apply-github-update">🔄 今すぐ更新</button>
      `;
    }
    if (mobNotice) {
      mobNotice.classList.remove('hidden');
      mobNotice.innerHTML = `
        <span class="truncate">✨ 最新版あり (${esc(remoteInfo.commit || remoteInfo.version)})</span>
        <button type="button" class="sbtn sbtn-sm sbtn-indigo" data-action="apply-github-update">更新</button>
      `;
    }
  }

  async function applyPendingGitHubUpdate() {
    try {
      if (pendingUpdateInfo && pendingUpdateInfo.version) {
        localStorage.setItem(VERSION_KEY, pendingUpdateInfo.version);
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if (swReg) {
        await swReg.update();
        if (swReg.waiting) swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    } catch {}
    window.location.reload();
  }

  async function checkForGitHubUpdate(manual = false) {
    try {
      if (swReg) swReg.update().catch(() => {});
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) {
        if (manual) showToast('確認完了', 'ローカル環境で動作中です', 'info');
        return;
      }
      const remote = await res.json();
      if (!remote || !remote.version) return;
      currentBuildInfo = remote;
      const verEl = document.getElementById('footerBuildVer');
      if (verEl) verEl.textContent = remote.version;

      const installed = localStorage.getItem(VERSION_KEY);
      if (!installed) {
        localStorage.setItem(VERSION_KEY, remote.version);
        if (manual) showToast('最新版です ✅', `現在：${remote.version}`, 'ok');
        return;
      }
      if (installed !== remote.version) {
        showUpdateBanner(remote);
        const tag = document.activeElement && document.activeElement.tagName;
        if (!manual && tag !== 'INPUT' && tag !== 'TEXTAREA') {
          showToast('✨ 最新版へ自動更新します', `GitHub更新（${remote.version}）を反映します…`, 'info');
          setTimeout(() => applyPendingGitHubUpdate(), 1600);
        } else if (manual) {
          showToast('✨ 最新版があります', '「今すぐ更新」を押すと最新になります', 'info');
        }
      } else if (manual) {
        showToast('すでに最新版です ✅', `現在：${remote.version}`, 'ok');
      }
    } catch {
      if (manual) showToast('オフラインです', '通信環境を確認してください', 'info');
    }
  }

  // Static Bindings
  document.getElementById('btnLogoHome').addEventListener('click', () => {
    playUiSound('select');
    state.ui.activeTab = 'pet';
    state.ui.openFolderId = null;
    render();
  });
  document.getElementById('btnSyncStatusHeader').addEventListener('click', () => {
    playUiSound('select');
    if (window.CareerSync.isTokenValid()) runCloudSync('auto', true);
    else openGmailLoginModal();
  });
  document.getElementById('btnProfileHeader').addEventListener('click', () => {
    playUiSound('select');
    state.ui.activeTab = 'settings';
    state.ui.openFolderId = null;
    render();
  });
  document.getElementById('btnSimulateIosPush').addEventListener('click', () => triggerPushDemo());
  document.getElementById('btnCheckUpdateCompanion').addEventListener('click', () => checkForGitHubUpdate(true));
  document.getElementById('btnReturnPCMobile').addEventListener('click', () => {
    state.ui.deviceMode = 'pc';
    render();
  });

  // Boot URL Params & Hash Shortcuts
  if (window.CareerSync && window.CareerSync.consumeClientIdFromUrl()) {
    setTimeout(() => {
      showToast('✅ iPhone用Googleログイン設定を読み込みました！', '「Googleでログイン」を押すとPCと自動同期できます', 'ok');
    }, 500);
  }

  const initHash = (location.hash || '').replace('#', '');
  if (initHash === 'sync' || initHash === 'calendar') {
    state.ui.activeTab = 'settings';
  } else if (['folders', 'swipe', 'pet', 'es', 'settings'].includes(initHash)) {
    state.ui.activeTab = initHash;
  } else if (initHash === 'deadlines') {
    state.ui.activeTab = 'swipe';
    state.ui.swipeSubMode = 'list';
  }

  window.addEventListener('resize', () => {
    if (window.innerWidth <= 768 && state.ui.deviceMode !== 'mobile') {
      state.ui.deviceMode = 'mobile';
      render();
    }
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      swReg = reg;
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (nw) {
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              checkForGitHubUpdate(false);
            }
          });
        }
      });
    }).catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForGitHubUpdate(false);
      if (window.CareerSync && window.CareerSync.isTokenValid()) {
        runCloudSync('auto', false);
      }
    }
  });

  render();
  checkForGitHubUpdate(false);
  if (window.CareerSync && window.CareerSync.isTokenValid()) {
    runCloudSync('auto', false);
  }
})();
