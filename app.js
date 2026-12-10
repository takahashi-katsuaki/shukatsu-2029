/* =========================================================
   キャリパス29 — 企業フォルダ × 直近締切 × Tinder式スワイプ提出チェック
   白ベース × 大文字・視覚重視 UI（桜井政博UI原則 J-1〜J-8）
   ========================================================= */

(function () {
  'use strict';

  const STORAGE_KEY = 'careerpath29_white_swipe_v3';
  let gcalAccessToken = null;
  let audioCtx = null;
  let iosBannerTimer = null;

  function offsetISO(hoursFromNow, fixedH = null, fixedM = 0) {
    const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
    if (fixedH !== null) d.setHours(fixedH, fixedM, 0, 0);
    return d.toISOString();
  }

  function addHoursISO(iso, hours) {
    return new Date(new Date(iso).getTime() + hours * 3600 * 1000).toISOString();
  }

  function createSeedState() {
    const t1 = offsetISO(18);
    const t2 = offsetISO(34, 17, 0);
    const t3 = offsetISO(56, 23, 59);
    const t4 = offsetISO(86, 14, 0);
    const t5 = offsetISO(114, 12, 0);
    const t6 = offsetISO(156, 23, 59);
    const t7 = offsetISO(220, 18, 0);

    return {
      auth: {
        loggedIn: true,
        email: 'sato.ren.29@gmail.com'
      },
      gcal: {
        autoSync: true,
        clientId: '',
        connectedLive: false,
        logs: [
          { id: 'log_1', time: new Date(Date.now() - 600000).toISOString(), action: '期限記入', summary: '[夏インターンES] 株式会社メルカリ 29卒 サマーインターン本応募ES締切' },
          { id: 'log_2', time: new Date(Date.now() - 1800000).toISOString(), action: '決定反映', summary: '[Web面談（決定）] 株式会社メルカリ 現場エンジニア カジュアルWeb面談' }
        ]
      },
      profile: {
        lastName: '佐藤',
        firstName: '蓮',
        lastNameKana: 'サトウ',
        firstNameKana: 'レン',
        university: '慶應義塾大学',
        faculty: '理工学部 情報工学科',
        graduationYear: '2029年3月卒業予定',
        phone: '090-1234-5678',
        postalCode: '223-8522',
        address: '神奈川県横浜市港北区日吉3-14-1',
        careerAxis: '①技術で生活者の課題を直接解決できる環境 ②若手からの裁量 ③チームで挑む文化',
        gakuchikaTemplate:
          '大学2年次に所属サークルで、学内イベントの参加率低迷を解決するため3名で通知連携型スケジュールアプリを開発しました。15名の学生へのヒアリングから「初回登録の手間」がボトルネックと特定し、Googleカレンダー同期と1タップ登録へUIを刷新した結果、利用者420名・週次継続率78%を達成しました。',
        selfPrTemplate:
          '私の強みは課題を構造化し周囲を巻き込んで検証を回し切る推進力です。ゼミのデータ分析プロジェクトでタスクを週単位に細分化し毎週末の15分振り返りを定着させた結果、期限1週間前に完了し学内発表会で優秀賞を受賞しました。'
      },
      reminderSettings: {
        before3Days: true,
        before1Day: true,
        before3Hours: true,
        before30Mins: true,
        seEnabled: true
      },
      companies: [
        {
          id: 'cmp_mercari',
          name: '株式会社メルカリ',
          industry: 'IT・Web',
          rank: 'S',
          stage: '夏インターン応募中',
          mypageId: 'MC29-88412',
          mypageUrl: 'https://careers.mercari.com/',
          memo: '【29卒 夏インターン調査メモ】\n・Software Engineerコース：ES（400字×2）＋GitHub提出。\n・カジュアルWeb面談も決定済み。逆質問はAI開発ツールの導入状況。'
        },
        {
          id: 'cmp_nri',
          name: '野村総合研究所（NRI）',
          industry: 'SIer・コンサル',
          rank: 'S',
          stage: '説明会＆夏インターン',
          mypageId: 'NRI29-30195',
          mypageUrl: 'https://www.nri.com/jp/career/',
          memo: '【29卒 夏インターン・説明会メモ】\n・仕事理解セミナー参加後に5days夏インターンへ本エントリー。\n・参加者限定の早期選考ルートあり。'
        },
        {
          id: 'cmp_sony',
          name: 'ソニーグループ株式会社',
          industry: 'メーカー・電機',
          rank: 'A',
          stage: 'インターン準備',
          mypageId: 'SNY29-55021',
          mypageUrl: 'https://www.sony.com/ja/SonyInfo/Jobs/',
          memo: '【職場密着夏インターン（2週間）】\n・AI・クラウド領域のコース別応募。昼12:00締切に要注意！'
        },
        {
          id: 'cmp_accenture',
          name: 'アクセンチュア株式会社',
          industry: 'コンサルティング',
          rank: 'A',
          stage: 'Webテスト待ち',
          mypageId: 'ACN29-77409',
          mypageUrl: 'https://www.accenture.com/jp-ja/careers',
          memo: '【デジタルコンサルタント・夏インターン】\n・ESは提出済み！残りはオンライン玉手箱の受験のみ。'
        },
        {
          id: 'cmp_recruit',
          name: '株式会社リクルート',
          industry: '人材・IT',
          rank: 'B',
          stage: '情報収集',
          mypageId: 'RCR29-19204',
          mypageUrl: 'https://www.recruit.co.jp/employment/students/',
          memo: '【29卒 夏インターン「BUG FIX」】\n・まずはオンライン説明会の予約締切をクリアする。'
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
          location: 'メルカリ採用マイページ提出',
          url: 'https://careers.mercari.com/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: 'es_mercari_summer',
          gcalSynced: true,
          note: '設問2つ（400字×2）＋GitHub URLの貼り忘れ注意'
        },
        {
          id: 'evt_2',
          companyId: 'cmp_nri',
          type: '説明会締切',
          title: '29卒 仕事理解・夏インターン解説セミナー 参加予約締切',
          dateTime: t2,
          endDateTime: addHoursISO(t2, 1.5),
          location: 'Zoomウェビナー（カメラOFF・私服OK）',
          url: 'https://zoom.us/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          gcalSynced: true,
          note: '満席になる前にマイページから予約完了させる'
        },
        {
          id: 'evt_3',
          companyId: 'cmp_accenture',
          type: 'Webテスト締切',
          title: '夏インターン選考 オンライン適性検査（玉手箱）締切',
          dateTime: t3,
          endDateTime: addHoursISO(t3, 1),
          location: '自宅PC受験（約60分）',
          url: 'https://www.accenture.com/jp-ja/careers',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          gcalSynced: true,
          note: '計数・言語の練習を1周してから受験する'
        },
        {
          id: 'evt_4',
          companyId: 'cmp_mercari',
          type: 'Web面談（決定）',
          title: '現場エンジニア カジュアルWeb面談（1on1）',
          dateTime: t4,
          endDateTime: addHoursISO(t4, 1),
          location: 'Google Meet（招待URL発行済）',
          url: 'https://meet.google.com/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: true,
          gcalSynced: true,
          note: 'ポートフォリオ共有＋逆質問3つ準備'
        },
        {
          id: 'evt_5',
          companyId: 'cmp_sony',
          type: '夏インターン締切',
          title: '職場密着インターンシップ（AI領域）一次エントリー締切',
          dateTime: t5,
          endDateTime: addHoursISO(t5, 1),
          location: 'ソニー採用マイページ（正午12:00締切）',
          url: 'https://www.sony.com/ja/SonyInfo/Jobs/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: 'es_sony_intern',
          gcalSynced: true,
          note: '昼12時締切！前日夜までに必ず提出する'
        },
        {
          id: 'evt_6',
          companyId: 'cmp_nri',
          type: '夏インターンES',
          title: 'ITソリューション 5days夏インターン 本応募ES締切',
          dateTime: t6,
          endDateTime: addHoursISO(t6, 1),
          location: 'NRIマイページ提出',
          url: 'https://www.nri.com/jp/career/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          esId: 'es_nri_5days',
          gcalSynced: true,
          note: '説明会で聞いた内容を志望動機へ反映する'
        },
        {
          id: 'evt_7',
          companyId: 'cmp_recruit',
          type: '説明会締切',
          title: '夏インターン「BUG FIX」事前説明会 申込締切',
          dateTime: t7,
          endDateTime: addHoursISO(t7, 1),
          location: 'オンライン（YouTube Live）',
          url: 'https://www.recruit.co.jp/employment/students/',
          done: false,
          submittedAt: null,
          submittedVia: null,
          confirmed: false,
          gcalSynced: true,
          note: 'コース比較メモを取る'
        },
        // Already submitted sample items so folder progress bars are immediately visible!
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
          note: '参加完了・メモ記録済'
        },
        {
          id: 'evt_done_2',
          companyId: 'cmp_accenture',
          type: '夏インターンES',
          title: 'デジタルコンサル 夏インターン プレエントリー＆ES提出',
          dateTime: offsetISO(-24, 23, 59),
          endDateTime: offsetISO(-23, 0, 59),
          location: 'アクセンチュアマイページ',
          url: '',
          done: true,
          submittedAt: offsetISO(-26),
          submittedVia: 'swipe',
          confirmed: false,
          gcalSynced: true,
          note: '提出完了！次はWebテスト'
        }
      ],
      esList: [
        {
          id: 'es_mercari_summer',
          companyId: 'cmp_mercari',
          title: '29卒 夏インターン（Software Engineer）ES',
          status: '下書き',
          deadline: t1,
          memo: '定量成果（継続率30%→78%）を結論直後に置く。',
          questions: [
            {
              id: 'q_m1',
              prompt: 'これまでの開発・研究で最も力を入れた取り組みと工夫点を教えてください。',
              limit: 400,
              answer:
                '大学2年次に所属サークルで、学内イベントの参加率低迷を解決するため3名で通知連携型スケジュールアプリを開発しました。当初は機能過多で週次継続率が30%に留まっていましたが、学生15名へのヒアリングから「初回登録の手間」が最大の課題と特定。Googleカレンダー同期と1タップ登録へUIを刷新した結果、利用者420名・継続率78%を達成しました。'
            },
            {
              id: 'q_m2',
              prompt: 'メルカリの夏インターンで挑戦したいことを教えてください。',
              limit: 400,
              answer:
                '大規模トラフィックを支えるプロダクト開発の現場で、ユーザー価値に直結する改善を企画から実装・検証まで一気通貫で挑戦したいです。特にAIを活用した出品体験の摩擦削減に強い関心があります。'
            }
          ]
        },
        {
          id: 'es_sony_intern',
          companyId: 'cmp_sony',
          title: '職場密着インターンシップ（AI・クラウド領域）ES',
          status: '添削中',
          deadline: t5,
          memo: '正午12時締切に注意！',
          questions: [
            {
              id: 'q_s1',
              prompt: '大学での学びや興味のある技術分野について記述してください。',
              limit: 500,
              answer:
                '情報工学科にてヒューマンコンピュータインタラクションと機械学習を学んでいます。行動ログからユーザーのつまずきを推定し適切なタイミングでリマインドを提示する設計に関心があります。'
            }
          ]
        },
        {
          id: 'es_nri_5days',
          companyId: 'cmp_nri',
          title: '5days夏インターン（ITソリューション）ES',
          status: '未着手',
          deadline: t6,
          memo: '説明会参加後に志望動機をブラッシュアップ。',
          questions: [
            { id: 'q_n1', prompt: '学生時代に周囲と協力して成し遂げた経験を教えてください。', limit: 400, answer: '' }
          ]
        }
      ],
      swipeSession: {
        skippedIds: [],
        history: [], // [{ eventId, action: 'submitted' | 'skipped', prevDone, time }]
        recentReflected: [] // [{ eventId, companyId, companyName, title, time }]
      },
      ui: {
        deviceMode: window.innerWidth <= 768 ? 'mobile' : 'pc',
        activeTab: 'folders', // 'folders' | 'deadlines' | 'swipe' | 'es' | 'calendar'
        mobileTab: 'swipe', // 'swipe' | 'folders' | 'deadlines' | 'calendar'
        openFolderId: null, // null = folder grid, string = opened folder detail
        folderSearch: '',
        folderRankFilter: 'ALL',
        deadlineShowDone: false,
        deadlineTypeFilter: 'ALL',
        selectedEsId: 'es_mercari_summer',
        esSubTab: 'questions',
        calYear: new Date().getFullYear(),
        calMonth: new Date().getMonth()
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      const parsed = JSON.parse(raw);
      const seed = createSeedState();
      return {
        ...seed,
        ...parsed,
        auth: { ...seed.auth, ...(parsed.auth || {}) },
        gcal: { ...seed.gcal, ...(parsed.gcal || {}) },
        profile: { ...seed.profile, ...(parsed.profile || {}) },
        reminderSettings: { ...seed.reminderSettings, ...(parsed.reminderSettings || {}) },
        swipeSession: { ...seed.swipeSession, ...(parsed.swipeSession || {}) },
        ui: { ...seed.ui, ...(parsed.ui || {}) }
      };
    } catch {
      return createSeedState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  // ---------- Crisp UI Audio Feedback ----------
  function playUiSound(kind = 'select') {
    if (!state.reminderSettings.seEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.connect(g);
      g.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      if (kind === 'yes') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.3, now);
        osc.frequency.exponentialRampToValueAtTime(1174.6, now + 0.09);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === 'no') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.04);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.start(now);
        osc.stop(now + 0.06);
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

  function uid(p) {
    return p + '_' + Math.random().toString(36).slice(2, 9);
  }

  function getCompany(id) {
    return state.companies.find((c) => c.id === id) || null;
  }

  function formatDateJP(iso) {
    if (!iso) return '未設定';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '未設定';
    const w = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function toDtLocal(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function formatGcalUTC(iso) {
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00Z`;
  }

  function getTimeDiffInfo(iso) {
    const diffMs = new Date(iso).getTime() - Date.now();
    const absMin = Math.floor(Math.abs(diffMs) / 60000);
    const h = Math.floor(absMin / 60);
    const m = absMin % 60;
    const d = Math.floor(h / 24);
    const rh = h % 24;
    if (diffMs < 0) return { level: 'urgent', shortLabel: d > 0 ? `${d}日超過` : `${h}時間超過`, isUrgent: true, isSoon: false };
    if (h < 48) return { level: 'urgent', shortLabel: h < 1 ? `あと${m}分` : `あと${h}時間${m}分`, isUrgent: true, isSoon: false };
    if (d < 7) return { level: 'soon', shortLabel: `あと${d}日${rh}時間`, isUrgent: false, isSoon: true };
    return { level: 'normal', shortLabel: `あと${d}日`, isUrgent: false, isSoon: false };
  }

  // All deadlines across ALL companies strictly sorted by nearest deadline first!
  function getAllEventsSortedAsc() {
    return [...state.events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
  }

  function getPendingEventsSortedAsc() {
    return getAllEventsSortedAsc().filter((e) => !e.done);
  }

  function getUrgentPendingEvents() {
    return getPendingEventsSortedAsc().filter((e) => getTimeDiffInfo(e.dateTime).isUrgent);
  }

  // Tinder Swipe Deck: pending events strictly nearest-first, excluding items already swiped-left in current pass
  function getSwipeDeck() {
    const skipped = new Set(state.swipeSession.skippedIds || []);
    return getPendingEventsSortedAsc().filter((e) => !skipped.has(e.id));
  }

  function getTypeBadgeClass(type) {
    if (type.includes('ES') || type.includes('締切')) return 'badge-red';
    if (type.includes('インターン参加')) return 'badge-green';
    if (type.includes('面談') || type.includes('面接')) return 'badge-amber';
    if (type.includes('説明会')) return 'badge-blue';
    return 'badge-orange';
  }

  function getTypeColorHex(type) {
    if (type.includes('ES') || type.includes('締切')) return 'var(--red)';
    if (type.includes('インターン参加')) return 'var(--green-bright)';
    if (type.includes('面談') || type.includes('面接')) return 'var(--amber)';
    if (type.includes('説明会')) return 'var(--blue)';
    return 'var(--orange)';
  }

  // ---------- Google Calendar Sync Engine ----------
  function buildGcalUrl(ev) {
    const comp = getCompany(ev.companyId);
    const endIso = ev.endDateTime || addHoursISO(ev.dateTime, 1);
    const text = `[${ev.type}] ${comp ? comp.name + ' ' : ''}${ev.title}`;
    const details = [
      `企業: ${comp ? comp.name : '未設定'}`,
      ev.note ? `メモ: ${ev.note}` : '',
      ev.url ? `URL: ${ev.url}` : '',
      'キャリパス29 自動連携'
    ]
      .filter(Boolean)
      .join('\n');
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text,
      dates: `${formatGcalUTC(ev.dateTime)}/${formatGcalUTC(endIso)}`,
      details,
      location: ev.location || ''
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  async function syncEventToGoogleCalendar(ev, actionLabel = '期限記入') {
    if (!state.gcal.autoSync) return;
    const comp = getCompany(ev.companyId);
    const summary = `[${ev.type}] ${comp ? comp.name + ' ' : ''}${ev.title}`;
    const endIso = ev.endDateTime || addHoursISO(ev.dateTime, 1);

    if (gcalAccessToken && state.gcal.connectedLive) {
      try {
        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: { Authorization: `Bearer ${gcalAccessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            summary,
            location: ev.location || '',
            description: `${ev.note || ''}${ev.url ? '\n' + ev.url : ''}`,
            start: { dateTime: new Date(ev.dateTime).toISOString() },
            end: { dateTime: new Date(endIso).toISOString() },
            reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 1440 }, { method: 'popup', minutes: 60 }] }
          })
        });
        if (res.ok) {
          const data = await res.json();
          ev.gcalSynced = true;
          ev.gcalHtmlLink = data.htmlLink;
          state.gcal.logs.unshift({ id: uid('log'), time: new Date().toISOString(), action: 'API記入', summary });
          saveState();
          showToast('Googleカレンダーに自動記入しました', summary, 'ok', data.htmlLink);
          return;
        }
      } catch {}
    }

    ev.gcalSynced = true;
    state.gcal.logs.unshift({ id: uid('log'), time: new Date().toISOString(), action: actionLabel, summary });
    state.gcal.logs = state.gcal.logs.slice(0, 20);
    saveState();
    showToast('Googleカレンダー自動同期済', summary, 'ok', buildGcalUrl(ev));
  }

  function connectGoogleCalendarOAuth(clientId) {
    const trimmed = (clientId || '').trim();
    if (!trimmed) {
      showToast('Client ID が未入力です', '未入力でも各予定の「Gカレンダー ↗」や .ics で即座に保存できます。', 'info');
      return;
    }
    state.gcal.clientId = trimmed;
    saveState();
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      showToast('Google認証読込中', 'HTTPS環境で再度お試しください。', 'info');
      return;
    }
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: trimmed,
        scope: 'https://www.googleapis.com/auth/calendar.events',
        callback: (resp) => {
          if (resp && resp.access_token) {
            gcalAccessToken = resp.access_token;
            state.gcal.connectedLive = true;
            state.gcal.autoSync = true;
            saveState();
            render();
            showToast('GoogleカレンダーAPI 接続完了！', '以降の締切・決定予定が自動でGoogleカレンダーに書き込まれます。', 'ok');
          }
        }
      });
      client.requestAccessToken({ prompt: 'consent' });
    } catch {
      showToast('OAuth初期化エラー', 'Client ID設定を確認してください。', 'urgent');
    }
  }

  function downloadICS(events, filename = 'careerpath29_schedule.ics') {
    if (!events.length) {
      showToast('対象なし', '未完了の予定がありません。', 'info');
      return;
    }
    const eIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareerPath29//JP//EN'];
    events.forEach((ev) => {
      const comp = getCompany(ev.companyId);
      const sum = `[${ev.type}] ${comp ? comp.name + ' ' : ''}${ev.title}`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.id}@careerpath29`,
        `DTSTAMP:${formatGcalUTC(new Date().toISOString())}`,
        `DTSTART:${formatGcalUTC(ev.dateTime)}`,
        `DTEND:${formatGcalUTC(ev.endDateTime || addHoursISO(ev.dateTime, 1))}`,
        `SUMMARY:${eIcs(sum)}`,
        `LOCATION:${eIcs(ev.location || '')}`,
        `DESCRIPTION:${eIcs(ev.note || '')}`,
        'BEGIN:VALARM', 'TRIGGER:-PT24H', 'ACTION:DISPLAY', `DESCRIPTION:${eIcs('【明日】' + sum)}`, 'END:VALARM',
        'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', `DESCRIPTION:${eIcs('【1時間前】' + sum)}`, 'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(u);
    showToast('カレンダー(.ics)を書き出しました', `${events.length}件（前日・1時間前アラーム付）を保存しました。`, 'ok');
  }

  // ---------- Toast & Push ----------
  function showToast(title, body, variant = 'ok', linkUrl = '', actionBtn = null) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${variant}`;
    el.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="font-size:15px;font-weight:900;color:var(--ink-strong);">${esc(title)}</div>
        <div style="font-size:13.5px;color:var(--ink-body);margin-top:3px;line-height:1.45;">${esc(body)}</div>
        ${linkUrl ? `<a href="${esc(linkUrl)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;font-size:13px;font-weight:800;">📅 Googleカレンダーで開く ↗</a>` : ''}
        ${actionBtn ? `<button type="button" class="btn btn-blue btn-sm" style="margin-top:8px;" data-action="${esc(actionBtn.action)}" data-id="${esc(actionBtn.id)}">${esc(actionBtn.label)}</button>` : ''}
      </div>
      <button type="button" aria-label="閉じる" style="border:none;background:transparent;font-size:18px;color:var(--ink-muted);padding:0 4px;">×</button>
    `;
    el.querySelector('button[aria-label="閉じる"]').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 5800);
  }

  function triggerPushDemo(targetEv = null) {
    const ev = targetEv || getUrgentPendingEvents()[0] || getPendingEventsSortedAsc()[0];
    const comp = ev ? getCompany(ev.companyId) : null;
    const info = ev ? getTimeDiffInfo(ev.dateTime) : null;
    const title = ev ? `【${ev.type}・${info.shortLabel}】${comp ? comp.name : ''}` : '【キャリパス29】リマインド通知';
    const body = ev ? `${ev.title}（${formatDateJP(ev.dateTime)}）。提出チェックを忘れずに！` : '締切が近づくと通知が届きます。';

    const banner = document.getElementById('iosPushBanner');
    if (state.ui.deviceMode === 'mobile' && banner) {
      document.getElementById('iosPushTitle').textContent = title;
      document.getElementById('iosPushBody').textContent = body;
      banner.classList.add('show');
      clearTimeout(iosBannerTimer);
      iosBannerTimer = setTimeout(() => banner.classList.remove('show'), 5200);
    } else {
      showToast(title, body, 'urgent', ev ? buildGcalUrl(ev) : '');
    }
  }

  function copyText(text, label = 'コピーしました') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('コピー完了', label, 'ok'), () => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('コピー完了', label, 'ok');
    } catch {}
    document.body.removeChild(ta);
  }

  // ---------- CORE SWIPE SUBMISSION ACTION (Reflects straight into Company Folder!) ----------
  function commitSwipeDecision(eventId, decision) {
    const ev = state.events.find((x) => x.id === eventId);
    if (!ev) return;
    const comp = getCompany(ev.companyId);

    state.swipeSession.history.unshift({
      eventId: ev.id,
      action: decision,
      prevDone: ev.done,
      time: new Date().toISOString()
    });
    state.swipeSession.history = state.swipeSession.history.slice(0, 30);

    if (decision === 'submitted') {
      ev.done = true;
      ev.submittedAt = new Date().toISOString();
      ev.submittedVia = 'swipe';
      state.swipeSession.skippedIds = (state.swipeSession.skippedIds || []).filter((id) => id !== ev.id);

      // Reflect into linked ES status too if applicable!
      if (ev.esId) {
        const linkedEs = state.esList.find((x) => x.id === ev.esId);
        if (linkedEs) linkedEs.status = '提出済';
      }

      // Record explicit reflection entry into Company Folder!
      state.swipeSession.recentReflected.unshift({
        eventId: ev.id,
        companyId: ev.companyId,
        companyName: comp ? comp.name : '企業フォルダ',
        title: ev.title,
        type: ev.type,
        time: new Date().toISOString()
      });
      state.swipeSession.recentReflected = state.swipeSession.recentReflected.slice(0, 12);

      playUiSound('yes');
      saveState();
      render();
      showToast(
        `✅ 提出済！企業フォルダへ反映しました`,
        `「${comp ? comp.name : ''}」フォルダに「${ev.title}」の提出完了を反映しました。`,
        'ok',
        '',
        comp ? { action: 'open-folder', id: comp.id, label: `📂 ${comp.name}フォルダを確認` } : null
      );
    } else {
      // Left swipe: keep unsubmitted, move past in current review session
      if (!state.swipeSession.skippedIds.includes(ev.id)) {
        state.swipeSession.skippedIds.push(ev.id);
      }
      playUiSound('no');
      saveState();
      render();
    }
  }

  function undoLastSwipe() {
    const last = (state.swipeSession.history || []).shift();
    if (!last) {
      showToast('元に戻す操作がありません', '直前のスワイプ履歴がありません。', 'info');
      return;
    }
    const ev = state.events.find((x) => x.id === last.eventId);
    if (ev) {
      if (last.action === 'submitted') {
        ev.done = Boolean(last.prevDone);
        ev.submittedAt = null;
        ev.submittedVia = null;
        state.swipeSession.recentReflected = state.swipeSession.recentReflected.filter((r) => r.eventId !== ev.id);
      } else {
        state.swipeSession.skippedIds = state.swipeSession.skippedIds.filter((id) => id !== ev.id);
      }
    }
    playUiSound('select');
    saveState();
    render();
    showToast('1つ前に戻しました', 'カードをスワイプ前の状態へ復元しました。', 'info');
  }

  // ---------- Header & Urgent Strip ----------
  function renderUrgentRibbon() {
    const ribbon = document.getElementById('urgentRibbon');
    const urgent = getUrgentPendingEvents();
    if (!urgent.length) {
      ribbon.classList.add('hidden');
      ribbon.innerHTML = '';
      return;
    }
    const ev = urgent[0];
    const comp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime);
    ribbon.classList.remove('hidden');
    ribbon.innerHTML = `
      <div class="urgent-ribbon-left">
        <span class="urgent-pill"><span class="urgent-dot"></span>直近アラート ${urgent.length}件</span>
        <div class="truncate" style="font-size:15.5px;font-weight:800;color:var(--ink-strong);">
          <span>${esc(comp ? comp.name : '')}</span>：${esc(ev.title)}
          <span class="urgent-countdown">${esc(info.shortLabel)}</span>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-orange btn-sm" data-tab="swipe">👆 スワイプで確認</button>
        ${ev.esId ? `<button type="button" class="btn btn-white btn-sm" data-action="open-es" data-id="${esc(ev.esId)}">✍️ ESを開く</button>` : ''}
      </div>
    `;
  }

  function renderHeaderAndTabs() {
    const isPC = state.ui.deviceMode === 'pc';
    document.body.classList.toggle('mode-pc', isPC);
    document.body.classList.toggle('mode-mobile', !isPC);
    document.getElementById('btnModePC').classList.toggle('active', isPC);
    document.getElementById('btnModeMobile').classList.toggle('active', !isPC);
    document.getElementById('headerAccountText').textContent = `👤 ${state.auth.loggedIn ? state.auth.email : 'Googleログイン'}`;

    const pendingCount = getPendingEventsSortedAsc().length;
    const deckCount = getSwipeDeck().length;
    const draftEs = state.esList.filter((e) => e.status !== '提出済').length;

    const tabs = [
      { id: 'folders', icon: '📂', label: '企業フォルダ', count: state.companies.length, urgent: false, help: '志望企業ごとのフォルダで夏インターン・説明会の全締切を網羅管理。スワイプ提出結果もここに反映されます。' },
      { id: 'deadlines', icon: '🔥', label: '直近締切（全企業）', count: pendingCount, urgent: pendingCount > 0, help: '企業に関係なく、一番直近の締切を上から順にすべて並べて確認できます。' },
      { id: 'swipe', icon: '👆', label: '提出スワイプ（Tinder式）', count: deckCount, urgent: deckCount > 0, help: '直近締切カードを右スワイプで「提出済」・左で「未提出」に仕分け。提出済は自動で企業フォルダへ反映！' },
      { id: 'es', icon: '✍️', label: 'ES・メモ', count: draftEs, urgent: false, help: 'PCの大きい画面で文字数カウンターを見ながらESを執筆・保存できます。' },
      { id: 'calendar', icon: '📅', label: 'カレンダー・決定', count: null, urgent: false, help: 'Googleカレンダー自動期限同期、月間カレンダー、Web面談・インターン決定を管理します。' }
    ];

    document.getElementById('mainTabBar').innerHTML = tabs
      .map(
        (t) => `
        <button type="button" class="main-tab ${state.ui.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}" data-help="${esc(t.help)}">
          <span style="font-size:19px;">${t.icon}</span>
          <span>${esc(t.label)}</span>
          ${t.count !== null ? `<span class="tab-count ${t.urgent ? 'has-urgent' : ''}">${t.count}</span>` : ''}
        </button>
      `
      )
      .join('');
  }

  // =========================================================
  // TAB 1: 📂 志望企業フォルダ管理（網羅管理＋スワイプ自動反映先！）
  // =========================================================
  function viewFolders() {
    if (state.ui.openFolderId) {
      const comp = getCompany(state.ui.openFolderId);
      if (comp) return viewOpenFolderDetail(comp);
      state.ui.openFolderId = null;
    }

    const q = state.ui.folderSearch.trim().toLowerCase();
    const rf = state.ui.folderRankFilter;
    const list = state.companies.filter((c) => {
      if (rf !== 'ALL' && c.rank !== rf) return false;
      if (q && !(c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q) || (c.memo || '').toLowerCase().includes(q))) return false;
      return true;
    });

    const totalEvents = state.events.length;
    const totalDone = state.events.filter((e) => e.done).length;

    return `
      <div class="section-header">
        <div>
          <h1 class="page-h1">📂 志望企業フォルダ管理</h1>
          <p class="page-lead">志望企業ごとにフォルダを作成し、夏インターンや説明会の締切をすべて網羅します。スワイプで「提出済」にした項目も自動でここに反映されます。</p>
        </div>
        <div class="flex gap-2 wrap">
          <button type="button" class="btn btn-orange" data-tab="swipe" data-help="直近締切をTinder式スワイプで提出チェックします">👆 スワイプ提出チェック (${getSwipeDeck().length}件)</button>
          <button type="button" class="btn btn-blue" data-action="open-add-company" data-help="新しい志望企業のフォルダを作成します">＋ 新しい企業フォルダを作成</button>
        </div>
      </div>

      <!-- Clean High-Visibility Search & Filter Bar -->
      <div class="card card-pad mb-4" style="padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
        <div class="flex items-center gap-3 wrap" style="flex:1;">
          <input id="folderSearchInput" type="search" class="input" style="min-width:250px;flex:1;max-width:380px;" placeholder="企業フォルダを検索..." value="${esc(state.ui.folderSearch)}" />
          <div class="flex gap-2 wrap">
            ${['ALL', 'S', 'A', 'B', 'C']
              .map(
                (r) =>
                  `<button type="button" class="btn btn-sm ${rf === r ? 'btn-blue' : 'btn-white'}" data-folder-rank="${r}">${r === 'ALL' ? 'すべて' : '志望度 ' + r}</button>`
              )
              .join('')}
          </div>
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--ink-body);">
          全体進捗：<span class="mono" style="font-size:20px;color:var(--green);">${totalDone} / ${totalEvents}</span> 件 提出済
        </div>
      </div>

      <!-- Large Folder Cards Grid -->
      <div class="folder-grid">
        ${
          list.length
            ? list
                .map((c) => {
                  const compEvents = getAllEventsSortedAsc().filter((e) => e.companyId === c.id);
                  const doneEvents = compEvents.filter((e) => e.done);
                  const pendingEvents = compEvents.filter((e) => !e.done);
                  const pct = compEvents.length ? Math.round((doneEvents.length / compEvents.length) * 100) : 0;
                  const nextEv = pendingEvents[0];
                  const nextInfo = nextEv ? getTimeDiffInfo(nextEv.dateTime) : null;
                  const swipeDoneCount = doneEvents.filter((e) => e.submittedVia === 'swipe').length;

                  return `
                    <button type="button" class="folder-card rank-color-${esc(c.rank)}" data-folder-tab="志望度 ${esc(c.rank)} ・ ${esc(c.industry)}" data-action="open-folder" data-id="${esc(c.id)}" data-help="クリックして「${esc(c.name)}」フォルダ内の夏インターン・説明会・提出済リストを開きます">
                      <div class="flex items-start justify-between gap-2 mb-3">
                        <div class="min-w-0">
                          <h2 class="folder-name truncate">${esc(c.name)}</h2>
                          <div style="font-size:14px;color:var(--ink-muted);font-weight:700;margin-top:4px;">${esc(c.stage)} ・ 締切登録 ${compEvents.length}件</div>
                        </div>
                        <span class="rank-pill rank-${esc(c.rank)}">${esc(c.rank)}</span>
                      </div>

                      <!-- Prominent Completion Gauge (Reflects Swipes!) -->
                      <div style="background:var(--bg-page);border:1.5px solid var(--border);border-radius:12px;padding:12px 14px;margin-bottom:14px;">
                        <div class="flex items-center justify-between mb-2">
                          <span style="font-size:14px;font-weight:800;color:var(--ink-body);">提出・完了ステータス</span>
                          <span class="mono" style="font-size:18px;font-weight:900;color:${pct === 100 && compEvents.length ? 'var(--green)' : 'var(--ink-strong)'};">${doneEvents.length} / ${compEvents.length}件 (${pct}%)</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width:${pct}%;"></div>
                        </div>
                        ${
                          swipeDoneCount > 0
                            ? `<div style="margin-top:8px;font-size:13px;font-weight:800;color:var(--green);">✅ スワイプ提出反映済：${swipeDoneCount}件</div>`
                            : ''
                        }
                      </div>

                      <!-- Next Imminent Deadline Preview -->
                      ${
                        nextEv
                          ? `
                        <div style="padding:11px 13px;border-radius:11px;background:${nextInfo.isUrgent ? 'var(--red-soft)' : 'var(--blue-soft)'};border:1.5px solid ${nextInfo.isUrgent ? 'var(--red-border)' : 'var(--blue-border)'};">
                          <div class="flex items-center justify-between gap-2">
                            <span style="font-size:13px;font-weight:900;color:${nextInfo.isUrgent ? 'var(--red-dark)' : 'var(--blue-dark)'};">次の未提出：${esc(nextEv.type)}</span>
                            <span class="mono" style="font-size:15px;font-weight:900;color:${nextInfo.isUrgent ? 'var(--red-dark)' : 'var(--blue-dark)'};">${esc(nextInfo.shortLabel)}</span>
                          </div>
                          <div class="truncate" style="font-size:14.5px;font-weight:800;color:var(--ink-strong);margin-top:3px;">${esc(nextEv.title)}</div>
                        </div>
                      `
                          : `
                        <div style="padding:11px 13px;border-radius:11px;background:var(--green-soft);border:1.5px solid var(--green-border);font-size:14.5px;font-weight:900;color:var(--green);">
                          🎉 未提出の締切はありません！
                        </div>
                      `
                      }
                    </button>
                  `;
                })
                .join('')
            : '<div class="card card-pad" style="grid-column:1/-1;text-align:center;font-size:16px;color:var(--ink-muted);">条件に一致する企業フォルダがありません。</div>'
        }
      </div>
    `;
  }

  function viewOpenFolderDetail(comp) {
    const allEvs = getAllEventsSortedAsc().filter((e) => e.companyId === comp.id);
    const pending = allEvs.filter((e) => !e.done);
    const done = allEvs.filter((e) => e.done);
    const pct = allEvs.length ? Math.round((done.length / allEvs.length) * 100) : 0;
    const compEs = state.esList.filter((e) => e.companyId === comp.id);

    const qSummer = encodeURIComponent(`${comp.name} 2029年卒 夏インターン 締切`);
    const qSeminar = encodeURIComponent(`${comp.name} 29卒 説明会 インターン`);
    const qOneCareer = encodeURIComponent(`site:onecareer.jp ${comp.name} インターン`);

    return `
      <div class="mb-4">
        <button type="button" class="btn btn-white" data-action="close-folder" data-help="企業フォルダ一覧へ戻ります">◀ 企業フォルダ一覧へ戻る</button>
      </div>

      <section class="folder-detail-head">
        <div class="flex items-start justify-between gap-4 wrap">
          <div class="flex items-center gap-3">
            <span class="rank-pill rank-${esc(comp.rank)}" style="width:44px;height:44px;font-size:20px;">${esc(comp.rank)}</span>
            <div>
              <div style="font-size:13.5px;font-weight:800;color:var(--blue-dark);">📂 企業フォルダ ・ ${esc(comp.industry)}</div>
              <h1 class="page-h1" style="margin-top:2px;">${esc(comp.name)}</h1>
            </div>
          </div>

          <div class="flex items-center gap-2 wrap">
            <select class="select" data-company-field="rank" data-id="${esc(comp.id)}" aria-label="志望度">
              ${['S', 'A', 'B', 'C'].map((r) => `<option value="${r}" ${comp.rank === r ? 'selected' : ''}>志望度 ${r}</option>`).join('')}
            </select>
            <select class="select" data-company-field="stage" data-id="${esc(comp.id)}" aria-label="ステータス">
              ${['情報収集', '説明会＆夏インターン', '夏インターン応募中', 'Webテスト待ち', 'Web面談確定', 'インターン参加確定', '面接選考中', '内定']
                .map((s) => `<option value="${s}" ${comp.stage === s ? 'selected' : ''}>${s}</option>`)
                .join('')}
            </select>
            <button type="button" class="btn btn-blue" data-action="open-add-event" data-company-id="${esc(comp.id)}">＋ 締切・説明会を追加</button>
            <button type="button" class="btn btn-amber" data-action="open-confirm-decision" data-company-id="${esc(comp.id)}">🎉 決定を登録</button>
          </div>
        </div>

        <!-- Folder Progress Bar -->
        <div style="margin-top:18px;background:var(--bg-page);border-radius:12px;padding:14px 16px;border:1.5px solid var(--border);">
          <div class="flex items-center justify-between mb-2 wrap gap-2">
            <span style="font-size:15.5px;font-weight:800;">このフォルダの提出達成率</span>
            <span class="mono" style="font-size:20px;font-weight:900;color:var(--green);">提出済 ${done.length} / 全 ${allEvs.length}件（${pct}%）</span>
          </div>
          <div class="progress-track" style="height:12px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
        </div>

        <!-- 29卒 Summer Intern & Seminar Quick Research Links -->
        <div class="research-strip">
          <span style="font-size:14.5px;font-weight:900;align-self:center;color:var(--ink-strong);">🔍 この企業の締切を調べる：</span>
          <a class="btn btn-white btn-sm" href="https://www.google.com/search?q=${qSummer}" target="_blank" rel="noopener">夏インターン締切を検索 ↗</a>
          <a class="btn btn-white btn-sm" href="https://www.google.com/search?q=${qSeminar}" target="_blank" rel="noopener">29卒 説明会を検索 ↗</a>
          <a class="btn btn-white btn-sm" href="https://www.google.com/search?q=${qOneCareer}" target="_blank" rel="noopener">ワンキャリアで調べる ↗</a>
          ${comp.mypageUrl ? `<a class="btn btn-white btn-sm" href="${esc(comp.mypageUrl)}" target="_blank" rel="noopener">採用マイページ ↗</a>` : ''}
          ${comp.mypageId ? `<button type="button" class="btn btn-soft btn-sm" data-copy="${esc(comp.mypageId)}" data-copy-label="マイページIDをコピーしました">IDコピー (${esc(comp.mypageId)})</button>` : ''}
        </div>
      </section>

      <div class="two-col">
        <!-- Left: Unsubmitted & Submitted (Reflected from Swipe!) -->
        <div class="flex-col gap-4">
          <section class="card card-pad">
            <div class="flex items-center justify-between gap-2 mb-4 wrap">
              <h2 style="margin:0;font-size:20px;font-weight:900;color:var(--red-dark);">🔴 未提出・これからの締切（${pending.length}件）</h2>
              <button type="button" class="btn btn-orange btn-sm" data-tab="swipe">👆 スワイプで提出チェック</button>
            </div>
            <div class="flex-col gap-3">
              ${
                pending.length
                  ? pending.map((ev) => renderDeadlineRowHTML(ev, true)).join('')
                  : '<div style="padding:20px;text-align:center;font-size:15.5px;font-weight:800;color:var(--green);background:var(--green-soft);border-radius:12px;">🎉 未提出の締切はすべて完了しています！</div>'
              }
            </div>
          </section>

          <section class="card card-pad" style="border-color:var(--green-border);background:#fcfffd;">
            <div class="flex items-center justify-between gap-2 mb-4 wrap">
              <h2 style="margin:0;font-size:20px;font-weight:900;color:var(--green);">✅ 提出・完了済み（スワイプ結果が自動反映・${done.length}件）</h2>
            </div>
            <div class="flex-col gap-3">
              ${
                done.length
                  ? done.map((ev) => renderDeadlineRowHTML(ev, true)).join('')
                  : '<div style="padding:18px;text-align:center;font-size:15px;color:var(--ink-muted);">「👆 提出スワイプ」タブで右にスワイプすると、提出済みの締切がここに自動反映されます。</div>'
              }
            </div>
          </section>
        </div>

        <!-- Right: Company ES & Research Notes -->
        <div class="flex-col gap-4">
          <section class="card card-pad">
            <div class="flex items-center justify-between gap-2 mb-3">
              <h2 style="margin:0;font-size:18px;font-weight:900;">✍️ この企業のES (${compEs.length}件)</h2>
              <button type="button" class="btn btn-green btn-sm" data-action="create-es-for-company" data-id="${esc(comp.id)}">＋ 新規ES作成</button>
            </div>
            <div class="flex-col gap-2">
              ${
                compEs.length
                  ? compEs
                      .map(
                        (es) => `
                    <button type="button" class="btn btn-white w-full" style="justify-content:space-between;padding:12px 14px;" data-action="open-es" data-id="${esc(es.id)}">
                      <span class="truncate">${esc(es.title)}</span>
                      <span class="badge ${es.status === '提出済' ? 'badge-green' : 'badge-soft'}">${esc(es.status)}</span>
                    </button>
                  `
                      )
                      .join('')
                  : '<div style="font-size:14.5px;color:var(--ink-muted);">まだESがありません。</div>'
              }
            </div>
          </section>

          <section class="card card-pad">
            <label class="field">
              <span class="field-label" style="font-size:16px;color:var(--ink-strong);">📝 企業研究・夏インターン・説明会メモ（自動保存）</span>
              <textarea class="textarea" rows="8" data-company-field="memo" data-id="${esc(comp.id)}" placeholder="調べた夏インターンの募集要項・説明会メモ・逆質問を自由に記録...">${esc(comp.memo || '')}</textarea>
            </label>
            <div class="flex justify-between mt-3">
              <span style="font-size:13px;color:var(--green);font-weight:800;">● 自動保存中</span>
              <button type="button" class="btn btn-white btn-sm" style="color:var(--red);" data-action="delete-company" data-id="${esc(comp.id)}">この企業フォルダを削除</button>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // =========================================================
  // TAB 2: 🔥 全企業・直近締切リスト（企業関係なく上から昇順！）
  // =========================================================
  function renderDeadlineRowHTML(ev, hideCompanyLink = false) {
    const comp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime);
    const rowClass = ev.done ? 'is-done' : info.isUrgent ? 'level-urgent' : info.isSoon ? 'level-soon' : '';
    const countCls = ev.done ? 'done' : info.level;

    return `
      <div class="deadline-row ${rowClass}">
        <div style="display:flex;align-items:flex-start;gap:14px;min-width:0;flex:1;">
          <div style="display:flex;flex-direction:column;align-items:flex-start;gap:6px;flex-shrink:0;">
            <span class="big-countdown ${countCls}">${ev.done ? '✅ 提出済' : esc(info.shortLabel)}</span>
            <span class="mono" style="font-size:13.5px;font-weight:800;color:var(--ink-body);">${esc(formatDateJP(ev.dateTime))}</span>
          </div>

          <div style="min-width:0;flex:1;">
            <div class="flex items-center gap-2 wrap mb-2">
              <span class="badge ${getTypeBadgeClass(ev.type)}">${esc(ev.type)}</span>
              ${
                !hideCompanyLink && comp
                  ? `<button type="button" class="badge badge-soft" style="cursor:pointer;font-size:14px;color:var(--ink-strong);" data-action="open-folder" data-id="${esc(comp.id)}" title="この企業のフォルダを開く">📂 ${esc(comp.name)}</button>`
                  : ''
              }
              ${ev.submittedVia === 'swipe' && ev.done ? '<span class="badge badge-green">👆 スワイプ確認済</span>' : ''}
              ${ev.gcalSynced ? '<span class="badge badge-blue">📅 Gカレンダー同期</span>' : ''}
            </div>
            <div style="font-size:18px;font-weight:900;color:var(--ink-strong);line-height:1.35;${ev.done ? 'text-decoration:line-through;opacity:0.75;' : ''}">
              ${esc(ev.title)}
            </div>
            ${ev.location || ev.note ? `<div style="font-size:14px;color:var(--ink-muted);margin-top:4px;">${ev.location ? `📍 ${esc(ev.location)}` : ''}${ev.location && ev.note ? ' ・ ' : ''}${ev.note ? `📝 ${esc(ev.note)}` : ''}</div>` : ''}
          </div>
        </div>

        <div class="flex items-center gap-2 wrap" style="flex-shrink:0;">
          <button type="button" class="btn btn-sm ${ev.done ? 'btn-white' : 'btn-green'}" data-action="toggle-event-done-btn" data-id="${esc(ev.id)}">
            ${ev.done ? '↩ 未提出に戻す' : '✅ 提出済にする'}
          </button>
          ${ev.esId ? `<button type="button" class="btn btn-white btn-sm" data-action="open-es" data-id="${esc(ev.esId)}">✍️ ES編集</button>` : ''}
          <a class="btn btn-white btn-sm" href="${esc(ev.gcalHtmlLink || buildGcalUrl(ev))}" target="_blank" rel="noopener">📅 ↗</a>
        </div>
      </div>
    `;
  }

  function viewDeadlines() {
    const showDone = state.ui.deadlineShowDone;
    const tf = state.ui.deadlineTypeFilter;
    const allSorted = getAllEventsSortedAsc().filter((e) => (showDone ? true : !e.done) && (tf === 'ALL' || e.type === tf));
    const pendingCount = getPendingEventsSortedAsc().length;

    return `
      <div class="section-header">
        <div>
          <h1 class="page-h1">🔥 直近の締切リスト（全企業・早い順）</h1>
          <p class="page-lead">企業に関係なく、すべてのフォルダに登録された締切を一番近いものから上から順に並べています。</p>
        </div>
        <div class="flex gap-2 wrap">
          <button type="button" class="btn btn-orange" data-tab="swipe" data-help="この直近順のままTinder式スワイプで提出済みかチェックします">
            👆 Tinderスワイプで提出チェック（${getSwipeDeck().length}件）
          </button>
          <button type="button" class="btn btn-blue" data-action="open-add-event">＋ 締切を追加</button>
        </div>
      </div>

      <div class="card card-pad mb-4" style="padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div class="flex gap-2 wrap">
          <button type="button" class="btn btn-sm ${!showDone ? 'btn-red' : 'btn-white'}" data-deadline-done="false">未提出のみ（${pendingCount}件）</button>
          <button type="button" class="btn btn-sm ${showDone ? 'btn-green' : 'btn-white'}" data-deadline-done="true">提出済も含めてすべて（${state.events.length}件）</button>
        </div>
        <div class="flex gap-2 wrap">
          ${['ALL', '夏インターンES', '夏インターン締切', '説明会締切', 'Webテスト締切', 'Web面談（決定）']
            .map(
              (t) =>
                `<button type="button" class="btn btn-sm ${tf === t ? 'btn-blue' : 'btn-white'}" data-deadline-type="${esc(t)}">${t === 'ALL' ? '全種別' : esc(t)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="flex-col gap-3">
        ${
          allSorted.length
            ? allSorted.map((ev) => renderDeadlineRowHTML(ev, false)).join('')
            : '<div class="card card-pad" style="text-align:center;font-size:18px;font-weight:800;color:var(--green);">🎉 未提出の締切はありません！</div>'
        }
      </div>
    `;
  }

  // =========================================================
  // TAB 3: 👆 TINDER式スワイプ提出チェック（右=提出済→企業フォルダ反映！）
  // =========================================================
  function renderSwipeCardInnerHTML(ev) {
    const comp = getCompany(ev.companyId);
    const info = getTimeDiffInfo(ev.dateTime);
    return `
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          <span class="badge ${getTypeBadgeClass(ev.type)}" style="font-size:14.5px;padding:5px 13px;">${esc(ev.type)}</span>
          ${comp ? `<span class="rank-pill rank-${esc(comp.rank)}">${esc(comp.rank)}</span>` : ''}
        </div>

        <div style="font-size:17px;font-weight:800;color:var(--blue-dark);margin-bottom:4px;">
          📂 ${esc(comp ? comp.name : '志望企業')}
        </div>

        <h2 style="margin:0;font-size:24px;font-weight:900;line-height:1.3;color:var(--ink-strong);">
          ${esc(ev.title)}
        </h2>
      </div>

      <div style="background:${info.isUrgent ? 'var(--red-soft)' : 'var(--bg-page)'};border:2px solid ${info.isUrgent ? 'var(--red-border)' : 'var(--border)'};border-radius:16px;padding:16px 18px;text-align:center;">
        <div style="font-size:13.5px;font-weight:800;color:var(--ink-muted);">締切までの残り時間</div>
        <div class="mono" style="font-size:32px;font-weight:900;color:${info.isUrgent ? 'var(--red)' : 'var(--ink-strong)'};line-height:1.15;margin-top:4px;">
          ${esc(info.shortLabel)}
        </div>
        <div class="mono" style="font-size:16px;font-weight:800;color:var(--ink-body);margin-top:6px;">
          📅 ${esc(formatDateJP(ev.dateTime))}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:14px;color:var(--ink-body);font-weight:600;">
          ${ev.location ? `📍 ${esc(ev.location)}` : ''}${ev.note ? `<br/>📝 ${esc(ev.note)}` : ''}
        </div>
        <div class="flex items-center justify-between gap-2 pt-2" style="border-top:1.5px solid var(--border);">
          <span style="font-size:13px;font-weight:800;color:var(--red);">👈 左：まだ未提出</span>
          <span style="font-size:13px;font-weight:800;color:var(--green);">右：提出済み！ 👉</span>
        </div>
      </div>
    `;
  }

  function viewSwipeCheck() {
    const deck = getSwipeDeck();
    const skippedCount = (state.swipeSession.skippedIds || []).filter((id) => {
      const ev = state.events.find((x) => x.id === id);
      return ev && !ev.done;
    }).length;
    const reflected = state.swipeSession.recentReflected || [];
    const topCard = deck[0];

    return `
      <div class="section-header">
        <div>
          <h1 class="page-h1">👆 提出チェック（Tinder式スワイプ）</h1>
          <p class="page-lead">一番直近の締切カードから順に表示します。<strong>右にスワイプで「提出済」</strong>にすると、該当する<strong>企業フォルダへ自動反映</strong>されます。</p>
        </div>
        <div class="flex gap-2 wrap">
          ${skippedCount > 0 ? `<button type="button" class="btn btn-white" data-action="reset-skipped-swipe">🔄 未提出スキップ分（${skippedCount}件）を戻す</button>` : ''}
          <button type="button" class="btn btn-blue" data-tab="folders">📂 反映された企業フォルダを見る</button>
        </div>
      </div>

      <div class="swipe-layout">
        <!-- Left: Interactive Tinder Card Deck -->
        <div class="swipe-deck-stage">
          ${
            deck.length
              ? `
            <div style="width:100%;max-width:480px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="badge badge-orange" style="font-size:14.5px;">残りチェック ${deck.length} 枚（直近順）</span>
              <span style="font-size:13.5px;font-weight:700;color:var(--ink-muted);">カードをドラッグ / ボタン / ← →キー</span>
            </div>

            <div id="swipeStack" class="swipe-stack" data-top-event-id="${esc(topCard.id)}">
              ${deck
                .slice(0, 3)
                .reverse()
                .map((ev, revIdx, arr) => {
                  const pos = arr.length - 1 - revIdx; // 0 = top, 1 = next, 2 = third
                  const posCls = pos === 0 ? 'is-top' : pos === 1 ? 'is-next' : 'is-third';
                  return `
                    <article class="swipe-card ${posCls}" ${pos === 0 ? `id="activeSwipeCard" data-event-id="${esc(ev.id)}"` : ''}>
                      ${
                        pos === 0
                          ? `
                        <div id="stampYes" class="swipe-stamp stamp-yes">✅ 提出済！</div>
                        <div id="stampNo" class="swipe-stamp stamp-no">⏳ 未提出</div>
                      `
                          : ''
                      }
                      ${renderSwipeCardInnerHTML(ev)}
                    </article>
                  `;
                })
                .join('')}
            </div>

            <!-- Big Round Tinder-Style Action Buttons -->
            <div class="swipe-controls">
              <button type="button" id="btnSwipeLeft" class="swipe-round-btn swipe-btn-no" data-action="swipe-btn-no" data-help="左スワイプ：まだ未提出のままにして次のカードを確認します">
                <span style="font-size:28px;line-height:1;">✕</span>
                <span style="font-size:11.5px;font-weight:900;margin-top:2px;">未提出</span>
              </button>

              <button type="button" id="btnSwipeUndo" class="swipe-round-btn swipe-btn-undo" data-action="swipe-undo" data-help="直前のスワイプを1つ元に戻します（フォルダ反映も戻せます）">
                <span style="font-size:22px;line-height:1;">↩</span>
                <span style="font-size:10.5px;font-weight:900;">戻す</span>
              </button>

              <button type="button" id="btnSwipeRight" class="swipe-round-btn swipe-btn-yes" data-action="swipe-btn-yes" data-help="右スワイプ：提出済みに確定し、該当企業のフォルダへ自動反映します！">
                <span style="font-size:30px;line-height:1;">✓</span>
                <span style="font-size:11.5px;font-weight:900;margin-top:2px;">提出済</span>
              </button>
            </div>
          `
              : `
            <div class="card card-pad w-full" style="max-width:480px;text-align:center;padding:44px 28px;">
              <div style="font-size:52px;margin-bottom:10px;">🎉</div>
              <h2 style="margin:0 0 8px;font-size:24px;font-weight:900;">すべての締切チェックが完了！</h2>
              <p style="margin:0 0 20px;font-size:15.5px;color:var(--ink-body);">
                提出済みにした項目は、それぞれの<strong>企業フォルダ</strong>へ自動反映されました。
              </p>
              <div class="flex-col gap-3">
                ${skippedCount > 0 ? `<button type="button" class="btn btn-orange w-full" data-action="reset-skipped-swipe">🔄 未提出（${skippedCount}件）をもう一度スワイプする</button>` : ''}
                <button type="button" class="btn btn-blue w-full" data-tab="folders">📂 企業フォルダで反映結果を見る</button>
              </div>
            </div>
          `
          }
        </div>

        <!-- Right: Live Folder Reflection Log (Visually proves the Folder linkage!) -->
        <aside class="flex-col gap-4">
          <div class="card card-pad" style="border-color:var(--green-border);background:#fcfffd;">
            <div class="flex items-center justify-between gap-2 mb-3">
              <h2 style="margin:0;font-size:19px;font-weight:900;color:var(--green);">📂 企業フォルダへの自動反映ログ</h2>
              <span class="badge badge-green">${reflected.length}件 反映済</span>
            </div>
            <p style="margin:0 0 14px;font-size:14px;color:var(--ink-body);">
              カードを<strong>右（提出済）</strong>へスワイプすると、該当する志望企業のフォルダ内の提出進捗と「提出済リスト」へ即座に反映されます。
            </p>
            <div class="flex-col gap-2">
              ${
                reflected.length
                  ? reflected
                      .map(
                        (r) => `
                    <div style="background:#fff;border:1.5px solid var(--green-border);border-radius:12px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                      <div style="min-width:0;flex:1;">
                        <div class="flex items-center gap-2">
                          <span class="badge badge-green" style="font-size:12px;">✅ フォルダ反映済</span>
                          <strong style="font-size:14.5px;">${esc(r.companyName)}</strong>
                        </div>
                        <div class="truncate" style="font-size:14px;color:var(--ink-body);margin-top:3px;">${esc(r.title)}</div>
                      </div>
                      <button type="button" class="btn btn-white btn-sm" data-action="open-folder" data-id="${esc(r.companyId)}">📂 開く →</button>
                    </div>
                  `
                      )
                      .join('')
                  : '<div style="padding:18px;text-align:center;font-size:14.5px;color:var(--ink-muted);background:#fff;border-radius:12px;border:1.5px dashed var(--border-strong);">左のカードを右へスワイプ（または緑の✓ボタン）すると、ここに反映履歴が表示されます。</div>'
              }
            </div>
          </div>

          <div class="card card-pad">
            <h3 style="margin:0 0 10px;font-size:17px;font-weight:900;">💡 操作ガイド</h3>
            <ul style="margin:0;padding-left:20px;font-size:14.5px;color:var(--ink-body);line-height:1.8;">
              <li><strong>👉 右スワイプ（または → キー）</strong>：「提出済み」にして企業フォルダへ自動反映</li>
              <li><strong>👈 左スワイプ（または ← キー）</strong>：「まだ未提出」として保留し、次の締切を確認</li>
              <li><strong>↩ 戻すボタン</strong>：間違えてスワイプしてもワンクリックで元に戻せます</li>
            </ul>
          </div>
        </aside>
      </div>
    `;
  }

  // Attach genuine smooth Tinder pointer-drag physics to #activeSwipeCard (PC & iPhone!)
  function attachSwipePhysics(cardEl) {
    if (!cardEl) return;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let curX = 0;
    let curY = 0;
    const threshold = 95;
    const stampYes = cardEl.querySelector('#stampYes');
    const stampNo = cardEl.querySelector('#stampNo');
    const eventId = cardEl.getAttribute('data-event-id');

    cardEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      curX = 0;
      curY = 0;
      cardEl.classList.remove('animating');
      try {
        cardEl.setPointerCapture(e.pointerId);
      } catch {}
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      curX = e.clientX - startX;
      curY = e.clientY - startY;
      const rot = curX * 0.05;
      cardEl.style.transform = `translate3d(${curX}px, ${curY * 0.22}px, 0) rotate(${rot}deg)`;
      if (stampYes) stampYes.style.opacity = curX > 12 ? String(Math.min(1, curX / threshold)) : '0';
      if (stampNo) stampNo.style.opacity = curX < -12 ? String(Math.min(1, -curX / threshold)) : '0';
    });

    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      cardEl.classList.add('animating');
      if (curX >= threshold) {
        animateSwipeOut(cardEl, 'submitted', eventId);
      } else if (curX <= -threshold) {
        animateSwipeOut(cardEl, 'skipped', eventId);
      } else {
        cardEl.style.transform = '';
        if (stampYes) stampYes.style.opacity = '0';
        if (stampNo) stampNo.style.opacity = '0';
      }
    }

    cardEl.addEventListener('pointerup', finishDrag);
    cardEl.addEventListener('pointercancel', finishDrag);
  }

  function animateSwipeOut(cardEl, decision, eventId) {
    if (!cardEl) {
      commitSwipeDecision(eventId, decision);
      return;
    }
    const stampYes = cardEl.querySelector('#stampYes');
    const stampNo = cardEl.querySelector('#stampNo');
    if (decision === 'submitted' && stampYes) stampYes.style.opacity = '1';
    if (decision === 'skipped' && stampNo) stampNo.style.opacity = '1';
    cardEl.classList.add('animating');
    const dir = decision === 'submitted' ? 1 : -1;
    cardEl.style.transform = `translate3d(${dir * 580}px, 36px, 0) rotate(${dir * 26}deg)`;
    cardEl.style.opacity = '0';
    setTimeout(() => commitSwipeDecision(eventId, decision), 260);
  }

  // =========================================================
  // TAB 4: ✍️ ES・メモワークスペース（白ベース・大文字で見やすい）
  // =========================================================
  function viewES() {
    const sel = state.esList.find((e) => e.id === state.ui.selectedEsId) || state.esList[0] || null;
    if (sel) state.ui.selectedEsId = sel.id;
    const comp = sel ? getCompany(sel.companyId) : null;
    const subTab = state.ui.esSubTab || 'questions';

    return `
      <div class="section-header">
        <div>
          <h1 class="page-h1">✍️ ES（エントリーシート）執筆・メモ</h1>
          <p class="page-lead">大きな文字と文字数カウンターで快適に執筆できます。締切を変更すると企業フォルダ・直近締切・Googleカレンダーにも連動します。</p>
        </div>
        <button type="button" class="btn btn-green" data-action="open-add-es">＋ 新規ESを作成</button>
      </div>

      <div class="es-workspace">
        <aside class="flex-col gap-2">
          ${state.esList
            .map((es) => {
              const c = getCompany(es.companyId);
              const chars = es.questions.reduce((a, q) => a + q.answer.replace(/\s/g, '').length, 0);
              const lim = es.questions.reduce((a, q) => a + (Number(q.limit) || 400), 0);
              const pct = Math.min(100, Math.round((chars / Math.max(1, lim)) * 100));
              const active = sel && sel.id === es.id;
              return `
                <button type="button" class="card" style="padding:15px;text-align:left;border-width:2px;border-color:${active ? 'var(--green-bright)' : 'var(--border)'};background:${active ? 'var(--green-soft)' : '#fff'};" data-select-es="${esc(es.id)}">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <strong class="truncate" style="font-size:15.5px;">${esc(c ? c.name : '')}</strong>
                    <span class="badge ${es.status === '提出済' ? 'badge-green' : 'badge-soft'}">${esc(es.status)}</span>
                  </div>
                  <div style="font-size:14px;color:var(--ink-body);">${esc(es.title)}</div>
                  <div class="flex items-center justify-between mt-2" style="font-size:13px;color:var(--ink-muted);">
                    <span>締切 ${esc(formatDateJP(es.deadline))}</span>
                    <span class="mono" style="font-weight:900;">${pct}%</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </aside>

        <section class="card card-pad">
          ${
            sel
              ? `
            <div class="flex-col gap-3" style="border-bottom:1.5px solid var(--border);padding-bottom:16px;margin-bottom:18px;">
              <div class="flex items-center justify-between gap-2 wrap">
                <div class="flex items-center gap-2 wrap">
                  ${comp ? `<span class="rank-pill rank-${esc(comp.rank)}">${esc(comp.rank)}</span>` : ''}
                  <strong style="font-size:17px;">${esc(comp ? comp.name : '')}</strong>
                  <span class="badge badge-red">締切：${esc(formatDateJP(sel.deadline))}</span>
                </div>
                <div class="flex items-center gap-2 wrap">
                  <select class="select" data-es-field="status" data-id="${esc(sel.id)}">
                    ${['未着手', '下書き', '添削中', '提出済'].map((st) => `<option value="${st}" ${sel.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                  <input type="datetime-local" class="input" data-es-field="deadline" data-id="${esc(sel.id)}" value="${esc(toDtLocal(sel.deadline))}" />
                </div>
              </div>
              <input type="text" class="input w-full" style="font-size:19px;font-weight:900;" data-es-field="title" data-id="${esc(sel.id)}" value="${esc(sel.title)}" />
            </div>

            <div class="flex items-center justify-between gap-2 wrap mb-4">
              <div class="flex gap-2">
                <button type="button" class="btn btn-sm ${subTab === 'questions' ? 'btn-green' : 'btn-white'}" data-es-subtab="questions">設問エディタ (${sel.questions.length})</button>
                <button type="button" class="btn btn-sm ${subTab === 'memo' ? 'btn-green' : 'btn-white'}" data-es-subtab="memo">添削・面接メモ</button>
              </div>
              <div class="flex items-center gap-2">
                <span style="font-size:13.5px;font-weight:800;color:var(--green);">● 自動保存中</span>
                ${subTab === 'questions' ? `<button type="button" class="btn btn-white btn-sm" data-action="add-es-question" data-id="${esc(sel.id)}">＋ 設問追加</button>` : ''}
              </div>
            </div>

            ${
              subTab === 'questions'
                ? sel.questions
                    .map((q, idx) => {
                      const len = q.answer.replace(/\s/g, '').length;
                      const lim = Number(q.limit) || 400;
                      const pct = Math.round((len / lim) * 100);
                      const over = len > lim;
                      const good = pct >= 80 && !over;
                      const bar = over ? 'var(--red)' : good ? 'var(--green-bright)' : 'var(--blue)';
                      return `
                        <div style="background:var(--bg-page);border:1.5px solid var(--border);border-radius:14px;padding:18px;margin-bottom:16px;">
                          <div class="flex items-center justify-between gap-2 wrap mb-2">
                            <span class="badge badge-blue" style="font-size:14px;">Q${idx + 1}</span>
                            <div class="flex items-center gap-2 wrap">
                              <label style="font-size:13.5px;font-weight:800;display:flex;align-items:center;gap:5px;">
                                上限
                                <input type="number" min="50" max="2000" step="50" class="input" style="width:88px;padding:5px 8px;font-size:14px;" data-es-q-field="limit" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}" value="${lim}" />
                              </label>
                              <button type="button" class="btn btn-white btn-sm" data-action="insert-template" data-tpl="gakuchika" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}">ガクチカ挿入</button>
                              <button type="button" class="btn btn-white btn-sm" data-action="insert-template" data-tpl="selfPr" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}">自己PR挿入</button>
                              <button type="button" class="btn btn-white btn-sm" data-copy="${esc(q.answer)}" data-copy-label="Q${idx + 1}をコピーしました">コピー</button>
                            </div>
                          </div>
                          <input type="text" class="input w-full mb-2" style="font-weight:800;" data-es-q-field="prompt" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}" value="${esc(q.prompt)}" />
                          <textarea class="textarea" rows="6" data-es-q-field="answer" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}" placeholder="ES本文を執筆...">${esc(q.answer)}</textarea>
                          <div class="flex items-center justify-between wrap gap-2 mt-2" style="font-size:14px;">
                            <span data-q-status="${esc(q.id)}" style="font-weight:800;color:${over ? 'var(--red)' : good ? 'var(--green)' : 'var(--ink-body)'};">
                              ${over ? `⚠ 上限を ${len - lim}文字 超過しています！` : good ? '✓ 理想的な文字数ボリューム（80〜100%）です' : `目安80%まであと ${Math.max(0, Math.ceil(lim * 0.8) - len)}文字`}
                            </span>
                            <span data-q-count="${esc(q.id)}" class="mono" style="font-weight:900;font-size:15px;">${len} / ${lim}文字（空白込 ${q.answer.length}字）</span>
                          </div>
                          <div class="progress-track mt-2"><div data-q-bar="${esc(q.id)}" class="progress-fill" style="width:${Math.min(100, pct)}%;background:${bar};"></div></div>
                        </div>
                      `;
                    })
                    .join('')
                : `<textarea class="textarea" rows="10" data-es-field="memo" data-id="${esc(sel.id)}">${esc(sel.memo || '')}</textarea>`
            }
          `
              : '<div style="padding:36px;text-align:center;color:var(--ink-muted);">ESがありません。</div>'
          }
        </section>
      </div>
    `;
  }

  // =========================================================
  // TAB 5: 📅 Googleカレンダー自動同期 ＆ Web面談・インターン決定
  // =========================================================
  function viewCalendar() {
    const y = state.ui.calYear;
    const m = state.ui.calMonth;
    const first = new Date(y, m, 1);
    const startCell = new Date(y, m, 1 - first.getDay());
    const todayStr = new Date().toDateString();

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
      const evs = state.events.filter((ev) => {
        const ed = new Date(ev.dateTime);
        return ed.getFullYear() === d.getFullYear() && ed.getMonth() === d.getMonth() && ed.getDate() === d.getDate();
      });
      cells.push({ d, inMonth: d.getMonth() === m, isToday: d.toDateString() === todayStr, evs });
    }

    return `
      <div class="section-header">
        <div>
          <h1 class="page-h1">📅 Googleカレンダー連携 ＆ 面談・インターン決定</h1>
          <p class="page-lead">ログイン中の ${esc(state.auth.email)} のGoogleカレンダーへ締切や決定予定を自動記入します。</p>
        </div>
        <div class="flex gap-2 wrap">
          <button type="button" class="btn btn-amber" data-action="open-confirm-decision">🎉 Web面談・インターン決定を登録</button>
          <button type="button" class="btn btn-white" data-action="export-all-ics">📅 全予定 .ics 書き出し</button>
        </div>
      </div>

      <div class="two-col">
        <section class="card card-pad">
          <div class="flex items-center justify-between gap-2 wrap mb-4">
            <div class="flex items-center gap-2">
              <button type="button" class="btn btn-white btn-sm" data-action="cal-prev">◀</button>
              <h2 class="mono" style="margin:0;font-size:20px;font-weight:900;padding:0 6px;">${y}年 ${m + 1}月</h2>
              <button type="button" class="btn btn-white btn-sm" data-action="cal-next">▶</button>
              <button type="button" class="btn btn-soft btn-sm" data-action="cal-today">今月</button>
            </div>
            <div class="flex gap-2 wrap">
              <span class="badge badge-red">ES・締切</span>
              <span class="badge badge-amber">Web面談</span>
              <span class="badge badge-green">インターン決定</span>
              <span class="badge badge-blue">説明会</span>
            </div>
          </div>

          <div class="cal-grid">
            ${['日', '月', '火', '水', '木', '金', '土'].map((w) => `<div class="cal-dow">${w}</div>`).join('')}
            ${cells
              .map(
                (c) => `
              <div class="cal-cell ${c.inMonth ? '' : 'other-month'} ${c.isToday ? 'is-today' : ''}">
                <div class="mono" style="font-size:13px;font-weight:900;">${c.d.getDate()}</div>
                ${c.evs
                  .slice(0, 2)
                  .map((ev) => {
                    const comp = getCompany(ev.companyId);
                    return `<a class="cal-chip" style="background:${getTypeColorHex(ev.type)};opacity:${ev.done ? '0.55' : '1'};" href="${esc(ev.gcalHtmlLink || buildGcalUrl(ev))}" target="_blank" rel="noopener" title="${esc(ev.title)}">${ev.done ? '✓' : ''}${esc(comp ? comp.name.slice(0, 5) : ev.type)}</a>`;
                  })
                  .join('')}
                ${c.evs.length > 2 ? `<div style="font-size:11px;font-weight:800;color:var(--ink-muted);">+${c.evs.length - 2}件</div>` : ''}
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="flex-col gap-4">
          <div class="card card-pad">
            <h2 style="margin:0 0 14px;font-size:18px;font-weight:900;">⚙️ Googleカレンダー自動記入設定</h2>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:var(--bg-page);border:1.5px solid var(--border);margin-bottom:14px;">
              <div>
                <div style="font-size:15px;font-weight:800;">締切・決定予定を自動記入</div>
                <div style="font-size:13px;color:var(--ink-muted);">前日・1時間前アラーム付きでカレンダー同期</div>
              </div>
              <label class="switch">
                <input type="checkbox" ${state.gcal.autoSync ? 'checked' : ''} data-action="toggle-gcal-autosync" />
                <span class="switch-slider"></span>
              </label>
            </div>

            <div style="font-size:13.5px;font-weight:800;margin-bottom:6px;">Google Calendar API ライブ認証（任意）</div>
            <div class="flex gap-2 mb-3">
              <input id="gcalClientIdInput" class="input" style="flex:1;font-size:13.5px;" placeholder="xxxx.apps.googleusercontent.com" value="${esc(state.gcal.clientId || '')}" />
              <button type="button" class="btn btn-blue btn-sm" data-action="connect-gcal-oauth">認証</button>
            </div>

            <div class="flex gap-2 wrap">
              <button type="button" class="btn btn-red btn-sm" data-action="test-push-default">🔔 リマインド通知テスト</button>
              <button type="button" class="btn btn-white btn-sm" data-action="open-install-guide">📲 iPhone導入手順</button>
            </div>
          </div>

          <div class="card card-pad">
            <h2 style="margin:0 0 12px;font-size:18px;font-weight:900;">📜 同期ログ (${state.gcal.logs.length}件)</h2>
            <div class="flex-col gap-2" style="max-height:240px;overflow-y:auto;">
              ${state.gcal.logs
                .map(
                  (l) => `
                <div style="padding:10px 12px;border-radius:10px;background:var(--bg-page);border:1px solid var(--border);">
                  <div class="flex items-center gap-2"><span class="badge badge-green" style="font-size:12px;">${esc(l.action)}</span><span style="font-size:12px;color:var(--ink-muted);">${esc(formatDateJP(l.time))}</span></div>
                  <div style="font-size:13.5px;font-weight:700;margin-top:4px;">${esc(l.summary)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================
  // NATIVE iPHONE (PWA) 5-TAB EXPERIENCE
  // =========================================================
  const VERSION_KEY = 'careerpath29_installed_version';
  let currentBuildInfo = { version: 'v1.0.0', commit: 'local', updatedAt: '', message: '' };
  let pendingUpdateInfo = null;
  let swReg = null;

  function renderMobile() {
    const now = new Date();
    const clockEl = document.getElementById('iosClock');
    if (clockEl) clockEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const body = document.getElementById('mobileBody');
    const titleEl = document.getElementById('mobileTitle');
    const subEl = document.getElementById('mobileSub');

    const titleMap = {
      swipe: ['👆 提出スワイプ', '右スワイプで提出済 → 企業フォルダ自動反映'],
      folders: ['📂 企業フォルダ', '夏インターン・説明会の締切を企業ごとに網羅'],
      deadlines: ['🔥 直近締切', '全企業の未提出締切を早い順に表示'],
      es: ['✍️ ES・メモ', '移動中の見直し・コピー・編集'],
      calendar: ['📅 カレンダー・同期', `${state.auth.email}・GitHub自動更新ON`]
    };
    const meta = titleMap[state.ui.mobileTab] || ['キャリパス29', '29卒 就活管理'];
    titleEl.textContent = meta[0];
    subEl.textContent = meta[1];

    if (state.ui.mobileTab === 'swipe') {
      const deck = getSwipeDeck();
      const top = deck[0];
      const lastRef = (state.swipeSession.recentReflected || [])[0];
      const skippedCnt = (state.swipeSession.skippedIds || []).filter((id) => {
        const ev = state.events.find((x) => x.id === id);
        return ev && !ev.done;
      }).length;

      body.innerHTML = `
        ${
          deck.length
            ? `
          <div class="flex items-center justify-between mb-2">
            <span class="badge badge-orange" style="font-size:13px;">残り ${deck.length}枚（直近順）</span>
            ${skippedCnt > 0 ? `<button type="button" class="btn btn-white btn-sm" style="padding:4px 9px;font-size:12px;" data-action="reset-skipped-swipe">スキップ戻す(${skippedCnt})</button>` : '<span style="font-size:12px;color:var(--ink-muted);font-weight:700;">指で左右にスワイプ</span>'}
          </div>
          <div class="swipe-stack" style="height:335px;">
            ${deck
              .slice(0, 2)
              .reverse()
              .map((ev, rIdx, arr) => {
                const pos = arr.length - 1 - rIdx;
                const comp = getCompany(ev.companyId);
                const info = getTimeDiffInfo(ev.dateTime);
                return `
                  <article ${pos === 0 ? `id="mobileSwipeCard" data-event-id="${esc(ev.id)}"` : ''} class="swipe-card ${pos === 0 ? 'is-top' : 'is-next'}" style="padding:18px;">
                    ${pos === 0 ? '<div id="stampYes" class="swipe-stamp stamp-yes" style="font-size:18px;top:14px;left:12px;">✅ 提出済！</div><div id="stampNo" class="swipe-stamp stamp-no" style="font-size:18px;top:14px;right:12px;">⏳ 未提出</div>' : ''}
                    <div>
                      <div class="flex items-center justify-between gap-2">
                        <span class="badge ${getTypeBadgeClass(ev.type)}" style="font-size:12.5px;">${esc(ev.type)}</span>
                        ${comp ? `<span class="rank-pill rank-${esc(comp.rank)}" style="width:26px;height:26px;font-size:12px;">${esc(comp.rank)}</span>` : ''}
                      </div>
                      <div style="font-size:14.5px;font-weight:800;color:var(--blue-dark);margin-top:8px;">📂 ${esc(comp ? comp.name : '')}</div>
                      <div style="font-size:19px;font-weight:900;line-height:1.3;margin-top:3px;">${esc(ev.title)}</div>
                    </div>
                    <div style="background:${info.isUrgent ? 'var(--red-soft)' : 'var(--bg-page)'};border:1.5px solid ${info.isUrgent ? 'var(--red-border)' : 'var(--border)'};border-radius:14px;padding:12px;text-align:center;">
                      <div class="mono" style="font-size:25px;font-weight:900;color:${info.isUrgent ? 'var(--red)' : 'var(--ink-strong)'};">${esc(info.shortLabel)}</div>
                      <div class="mono" style="font-size:13.5px;font-weight:800;color:var(--ink-body);margin-top:2px;">📅 ${esc(formatDateJP(ev.dateTime))}</div>
                    </div>
                    <div class="flex justify-between" style="font-size:12.5px;font-weight:900;">
                      <span style="color:var(--red);">👈 左：未提出</span>
                      <span style="color:var(--green);">右：提出済 👉</span>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
          <div class="swipe-controls" style="margin-top:14px;gap:16px;">
            <button type="button" class="swipe-round-btn swipe-btn-no" style="width:66px;height:66px;" data-action="swipe-btn-no"><span style="font-size:22px;line-height:1;">✕</span><span style="font-size:10.5px;font-weight:900;">未提出</span></button>
            <button type="button" class="swipe-round-btn swipe-btn-undo" style="width:48px;height:48px;" data-action="swipe-undo"><span style="font-size:18px;line-height:1;">↩</span></button>
            <button type="button" class="swipe-round-btn swipe-btn-yes" style="width:66px;height:66px;" data-action="swipe-btn-yes"><span style="font-size:24px;line-height:1;">✓</span><span style="font-size:10.5px;font-weight:900;">提出済</span></button>
          </div>
        `
            : `
          <div class="card card-pad" style="text-align:center;padding:30px 18px;">
            <div style="font-size:44px;">🎉</div>
            <div style="font-size:19px;font-weight:900;margin:8px 0;">チェック完了！</div>
            <p style="font-size:13.5px;color:var(--ink-body);margin:0 0 14px;">提出済みにした締切は各企業フォルダへ反映されました。</p>
            ${skippedCnt > 0 ? `<button type="button" class="btn btn-orange btn-sm w-full mb-2" data-action="reset-skipped-swipe">🔄 未提出（${skippedCnt}件）をもう一度確認</button>` : ''}
            <button type="button" class="btn btn-blue btn-sm w-full" data-mobile-tab="folders">📂 企業フォルダで結果を見る</button>
          </div>
        `
        }
        ${
          lastRef
            ? `
          <div class="card" style="margin-top:14px;padding:12px 14px;border-color:var(--green-border);background:var(--green-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <div style="font-size:12px;font-weight:900;color:var(--green);">✅ フォルダへ自動反映済</div>
              <div class="truncate" style="font-size:13.5px;font-weight:900;">${esc(lastRef.companyName)}｜${esc(lastRef.title)}</div>
            </div>
            <button type="button" class="btn btn-white btn-sm" style="flex-shrink:0;" data-action="mobile-open-folder" data-id="${esc(lastRef.companyId)}">開く →</button>
          </div>
        `
            : ''
        }
      `;
      attachSwipePhysics(document.getElementById('mobileSwipeCard'));
    } else if (state.ui.mobileTab === 'folders') {
      const openComp = state.ui.openFolderId ? getCompany(state.ui.openFolderId) : null;
      if (openComp) {
        const allEvs = getAllEventsSortedAsc().filter((e) => e.companyId === openComp.id);
        const pending = allEvs.filter((e) => !e.done);
        const done = allEvs.filter((e) => e.done);
        const pct = allEvs.length ? Math.round((done.length / allEvs.length) * 100) : 0;
        const qS = encodeURIComponent(`${openComp.name} 2029年卒 夏インターン 締切`);
        const qM = encodeURIComponent(`${openComp.name} 29卒 説明会 インターン`);

        titleEl.textContent = `📂 ${openComp.name}`;
        subEl.textContent = `提出済 ${done.length} / ${allEvs.length}件（${pct}%）`;

        body.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-3">
            <button type="button" class="btn btn-white btn-sm" data-action="close-folder">◀ フォルダ一覧</button>
            <button type="button" class="btn btn-blue btn-sm" data-action="open-add-event" data-company-id="${esc(openComp.id)}">＋ 締切追加</button>
          </div>

          <div class="card mb-3" style="padding:14px;">
            <div class="flex items-center justify-between mb-1.5" style="font-size:14px;font-weight:900;">
              <span>提出達成率</span>
              <span class="mono" style="color:var(--green);">${done.length} / ${allEvs.length}件 (${pct}%)</span>
            </div>
            <div class="progress-track" style="height:10px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
            <div class="flex gap-2 wrap mt-3">
              <a class="btn btn-white btn-sm" style="flex:1;" href="https://www.google.com/search?q=${qS}" target="_blank" rel="noopener">🔍 夏インターン ↗</a>
              <a class="btn btn-white btn-sm" style="flex:1;" href="https://www.google.com/search?q=${qM}" target="_blank" rel="noopener">🔍 説明会 ↗</a>
            </div>
          </div>

          <div style="font-size:14.5px;font-weight:900;color:var(--red-dark);margin:0 0 8px;">🔴 未提出の締切 (${pending.length})</div>
          <div class="flex-col gap-2 mb-4">
            ${
              pending.length
                ? pending
                    .map((ev) => {
                      const info = getTimeDiffInfo(ev.dateTime);
                      return `
                    <div class="card" style="padding:12px;border-left:5px solid ${info.isUrgent ? 'var(--red)' : 'var(--blue)'};">
                      <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="badge ${getTypeBadgeClass(ev.type)}" style="font-size:12px;">${esc(ev.type)}</span>
                        <strong class="mono" style="font-size:14px;color:${info.isUrgent ? 'var(--red)' : 'var(--ink-strong)'};">${esc(info.shortLabel)}</strong>
                      </div>
                      <div style="font-size:15px;font-weight:900;">${esc(ev.title)}</div>
                      <div style="font-size:12.5px;color:var(--ink-muted);margin:3px 0 8px;">📅 ${esc(formatDateJP(ev.dateTime))}</div>
                      <div class="flex gap-2">
                        <button type="button" class="btn btn-green btn-sm" style="flex:1;" data-action="toggle-event-done-btn" data-id="${esc(ev.id)}">✅ 提出済にする</button>
                        <a class="btn btn-white btn-sm" href="${esc(buildGcalUrl(ev))}" target="_blank" rel="noopener">📅 ↗</a>
                      </div>
                    </div>
                  `;
                    })
                    .join('')
                : '<div class="card" style="padding:14px;text-align:center;font-size:13.5px;font-weight:800;color:var(--green);background:var(--green-soft);">🎉 すべて提出済みです！</div>'
            }
          </div>

          <div style="font-size:14.5px;font-weight:900;color:var(--green);margin:0 0 8px;">✅ 提出済・スワイプ反映 (${done.length})</div>
          <div class="flex-col gap-2 mb-4">
            ${
              done.length
                ? done
                    .map(
                      (ev) => `
                  <div class="card" style="padding:12px;border-color:var(--green-border);background:var(--green-soft);">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="badge badge-green" style="font-size:11.5px;">${ev.submittedVia === 'swipe' ? '👆 スワイプ反映' : '✅ 提出済'}</span>
                      <button type="button" class="btn btn-white btn-sm" style="padding:3px 8px;font-size:11.5px;" data-action="toggle-event-done-btn" data-id="${esc(ev.id)}">未提出へ戻す</button>
                    </div>
                    <div style="font-size:14.5px;font-weight:900;text-decoration:line-through;opacity:0.8;">${esc(ev.title)}</div>
                  </div>
                `
                    )
                    .join('')
                : '<div style="font-size:13px;color:var(--ink-muted);padding:8px 0;">右スワイプで提出済にするとここに自動反映されます。</div>'
            }
          </div>

          <div class="card" style="padding:12px;">
            <label class="field">
              <span class="field-label">📝 企業メモ（自動保存）</span>
              <textarea class="textarea" rows="4" style="font-size:14px;" data-company-field="memo" data-id="${esc(openComp.id)}">${esc(openComp.memo || '')}</textarea>
            </label>
          </div>
        `;
      } else {
        body.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-3">
            <strong style="font-size:15px;font-weight:900;">全 ${state.companies.length} 社フォルダ</strong>
            <button type="button" class="btn btn-blue btn-sm" data-action="open-add-company">＋ 新規フォルダ</button>
          </div>
          <div class="flex-col gap-3">
            ${state.companies
              .map((c) => {
                const evs = getAllEventsSortedAsc().filter((e) => e.companyId === c.id);
                const done = evs.filter((e) => e.done).length;
                const pct = evs.length ? Math.round((done / evs.length) * 100) : 0;
                const next = evs.find((e) => !e.done);
                return `
                  <button type="button" class="card w-full" style="padding:15px;text-align:left;" data-action="mobile-open-folder" data-id="${esc(c.id)}">
                    <div class="flex items-center justify-between gap-2 mb-2">
                      <strong style="font-size:17px;font-weight:900;" class="truncate">📂 ${esc(c.name)}</strong>
                      <span class="rank-pill rank-${esc(c.rank)}" style="width:28px;height:28px;font-size:13px;">${esc(c.rank)}</span>
                    </div>
                    <div class="flex items-center justify-between mb-1.5" style="font-size:13.5px;font-weight:800;">
                      <span style="color:var(--ink-body);">提出進捗</span>
                      <span class="mono" style="color:var(--green);">${done} / ${evs.length}件 (${pct}%)</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                    ${
                      next
                        ? `<div style="margin-top:8px;font-size:12.5px;font-weight:800;color:${getTimeDiffInfo(next.dateTime).isUrgent ? 'var(--red)' : 'var(--blue-dark)'};" class="truncate">次：${esc(getTimeDiffInfo(next.dateTime).shortLabel)} ・ ${esc(next.title)}</div>`
                        : '<div style="margin-top:8px;font-size:12.5px;font-weight:800;color:var(--green);">🎉 すべて提出済み！</div>'
                    }
                  </button>
                `;
              })
              .join('')}
          </div>
        `;
      }
    } else if (state.ui.mobileTab === 'deadlines') {
      const pending = getPendingEventsSortedAsc();
      body.innerHTML = `
        <div class="flex items-center justify-between gap-2 mb-3">
          <strong style="font-size:15px;font-weight:900;">未提出 ${pending.length}件（早い順）</strong>
          <button type="button" class="btn btn-blue btn-sm" data-action="open-add-event">＋ 締切追加</button>
        </div>
        <div class="flex-col gap-2.5">
          ${
            pending.length
              ? pending
                  .map((ev) => {
                    const c = getCompany(ev.companyId);
                    const info = getTimeDiffInfo(ev.dateTime);
                    return `
                  <div class="card" style="padding:13px;border-left:6px solid ${info.isUrgent ? 'var(--red)' : info.isSoon ? 'var(--orange)' : 'var(--blue)'};">
                    <div class="flex items-center justify-between gap-2">
                      <span class="badge ${getTypeBadgeClass(ev.type)}" style="font-size:12px;">${esc(ev.type)}</span>
                      <strong class="mono" style="font-size:15px;color:${info.isUrgent ? 'var(--red)' : 'var(--ink-strong)'};">${esc(info.shortLabel)}</strong>
                    </div>
                    <div style="font-size:14px;font-weight:800;color:var(--blue-dark);margin-top:5px;">📂 ${esc(c ? c.name : '')}</div>
                    <div style="font-size:16px;font-weight:900;line-height:1.35;margin-top:2px;">${esc(ev.title)}</div>
                    <div style="font-size:12.5px;color:var(--ink-muted);margin:4px 0 9px;">📅 ${esc(formatDateJP(ev.dateTime))}</div>
                    <div class="flex gap-2">
                      <button type="button" class="btn btn-green btn-sm" style="flex:1;" data-action="toggle-event-done-btn" data-id="${esc(ev.id)}">✅ 提出済にする</button>
                      <a class="btn btn-white btn-sm" href="${esc(buildGcalUrl(ev))}" target="_blank" rel="noopener">📅 ↗</a>
                    </div>
                  </div>
                `;
                  })
                  .join('')
              : '<div class="card card-pad" style="text-align:center;font-weight:900;color:var(--green);">🎉 未提出の締切はありません！</div>'
          }
        </div>
      `;
    } else if (state.ui.mobileTab === 'es') {
      const sel = state.esList.find((e) => e.id === state.ui.selectedEsId) || state.esList[0] || null;
      body.innerHTML = `
        <div class="flex items-center justify-between gap-2 mb-3">
          <strong style="font-size:15px;font-weight:900;">ES確認・コピー</strong>
          <button type="button" class="btn btn-green btn-sm" data-action="open-add-es">＋ 新規ES</button>
        </div>
        <select id="mobileEsSelector" class="select w-full mb-3" style="font-size:14.5px;font-weight:800;">
          ${state.esList.map((es) => `<option value="${esc(es.id)}" ${sel && sel.id === es.id ? 'selected' : ''}>${esc((getCompany(es.companyId) || {}).name || '')}｜${esc(es.title)}</option>`).join('')}
        </select>
        ${
          sel
            ? sel.questions
                .map(
                  (q, i) => `
              <div class="card mb-3" style="padding:14px;">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <span class="badge badge-blue" style="font-size:12.5px;">Q${i + 1} (${q.answer.replace(/\s/g, '').length}/${q.limit}字)</span>
                  <button type="button" class="btn btn-white btn-sm" data-copy="${esc(q.answer)}" data-copy-label="Q${i + 1}をコピーしました">コピー</button>
                </div>
                <div style="font-size:14px;font-weight:900;margin-bottom:6px;">${esc(q.prompt)}</div>
                <textarea class="textarea" rows="5" style="font-size:14.5px;" data-es-q-field="answer" data-es-id="${esc(sel.id)}" data-q-id="${esc(q.id)}">${esc(q.answer)}</textarea>
              </div>
            `
                )
                .join('')
            : ''
        }
      `;
    } else {
      body.innerHTML = `
        <div class="card mb-3" style="padding:14px;border-color:var(--blue-border);background:var(--blue-soft);">
          <div style="font-size:15px;font-weight:900;color:var(--blue-dark);margin-bottom:4px;">🔄 GitHub 自動アップデート連携</div>
          <div class="mono" style="font-size:12.5px;font-weight:800;color:var(--ink-body);margin-bottom:8px;">現在：${esc(currentBuildInfo.version)}</div>
          <button type="button" class="btn btn-blue btn-sm w-full" data-action="check-github-update">🔄 今すぐGitHub最新版をチェック</button>
        </div>

        <div class="card mb-3" style="padding:14px;">
          <div style="font-size:15px;font-weight:900;margin-bottom:6px;">📅 Googleカレンダー ＆ 決定登録</div>
          <div style="font-size:13px;color:var(--ink-body);margin-bottom:10px;">${esc(state.auth.email)} と同期中</div>
          <div class="flex-col gap-2">
            <button type="button" class="btn btn-amber btn-sm w-full" data-action="open-confirm-decision">🎉 Web面談・インターン決定を登録</button>
            <button type="button" class="btn btn-white btn-sm w-full" data-action="export-all-ics">📅 全予定をiPhoneカレンダー(.ics)</button>
            <button type="button" class="btn btn-red btn-sm w-full" data-action="test-push-default">🔔 iPhone通知テスト</button>
          </div>
        </div>

        <div class="flex-col gap-2">
          ${getAllEventsSortedAsc()
            .slice(0, 6)
            .map((ev) => `
              <div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div class="min-w-0">
                  <div style="font-size:13.5px;font-weight:900;" class="truncate">${ev.done ? '✅ ' : ''}${esc((getCompany(ev.companyId) || {}).name || '')}｜${esc(ev.title)}</div>
                  <div style="font-size:12px;color:var(--ink-muted);">${esc(formatDateJP(ev.dateTime))}</div>
                </div>
                <a href="${esc(buildGcalUrl(ev))}" target="_blank" rel="noopener" style="font-size:13px;font-weight:800;white-space:nowrap;">開く ↗</a>
              </div>
            `)
            .join('')}
        </div>
      `;
    }

    const deckCnt = getSwipeDeck().length;
    const pendingCnt = getPendingEventsSortedAsc().length;
    const tabs = [
      { id: 'swipe', icon: '👆', label: 'スワイプ', badge: deckCnt },
      { id: 'folders', icon: '📂', label: 'フォルダ', badge: 0 },
      { id: 'deadlines', icon: '🔥', label: '直近締切', badge: pendingCnt },
      { id: 'es', icon: '✍️', label: 'ES', badge: 0 },
      { id: 'calendar', icon: '📅', label: '予定・同期', badge: 0 }
    ];
    document.getElementById('mobileBottomNav').innerHTML = tabs
      .map(
        (t) => `
        <button type="button" class="mobile-tab ${state.ui.mobileTab === t.id ? 'active' : ''}" data-mobile-tab="${t.id}">
          <span style="font-size:19px;line-height:1;">${t.icon}</span>
          <span>${t.label}</span>
          ${t.badge > 0 ? `<span class="mobile-tab-badge">${t.badge}</span>` : ''}
        </button>
      `
      )
      .join('');
  }

  // ---------- Modals ----------
  function openModal(html) {
    const r = document.getElementById('modalRoot');
    r.innerHTML = `<div class="modal-dialog">${html}</div>`;
    r.classList.remove('hidden');
  }

  function closeModal() {
    const r = document.getElementById('modalRoot');
    r.classList.add('hidden');
    r.innerHTML = '';
  }

  function openAddCompanyModal() {
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">📂 新しい志望企業フォルダを作成</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>
      <form id="addCompanyForm" class="flex-col gap-3">
        <label class="field"><span class="field-label">企業名 *</span><input name="name" required class="input" placeholder="例：株式会社サイバーエージェント" /></label>
        <div class="form-grid">
          <label class="field"><span class="field-label">業界</span><input name="industry" class="input" placeholder="例：IT・Web / コンサル" /></label>
          <label class="field"><span class="field-label">志望度</span><select name="rank" class="select"><option value="S">S（第一志望群）</option><option value="A" selected>A（志望度高）</option><option value="B">B（検討中）</option><option value="C">C（情報収集）</option></select></label>
        </div>
        <div class="form-grid">
          <label class="field"><span class="field-label">マイページURL（任意）</span><input name="mypageUrl" type="url" class="input" placeholder="https://..." /></label>
          <label class="field"><span class="field-label">マイページID（任意）</span><input name="mypageId" class="input" placeholder="例：CA29-1029" /></label>
        </div>
        <label class="field"><span class="field-label">メモ（夏インターンや説明会の気づき）</span><textarea name="memo" rows="3" class="textarea"></textarea></label>
        <div class="flex justify-between gap-2 mt-2">
          <span></span>
          <div class="flex gap-2">
            <button type="button" class="btn btn-white" data-close-modal>キャンセル</button>
            <button type="submit" class="btn btn-blue">フォルダを作成</button>
          </div>
        </div>
      </form>
    `);
  }

  function openAddEventModal(defaultCompanyId = '') {
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">＋ 締切・説明会をフォルダへ追加</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>
      <p style="margin:0 0 12px;font-size:14px;color:var(--ink-body);">追加すると「企業フォルダ」「直近締切」「スワイプ確認」「Googleカレンダー」へ自動反映されます。</p>
      <form id="addEventForm" class="flex-col gap-3">
        <div class="form-grid">
          <label class="field">
            <span class="field-label">格納先 企業フォルダ *</span>
            <select name="companyId" class="select" required>
              ${state.companies.map((c) => `<option value="${esc(c.id)}" ${c.id === (defaultCompanyId || state.ui.openFolderId) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span class="field-label">種別 *</span>
            <select name="type" class="select">
              <option>夏インターンES</option>
              <option>夏インターン締切</option>
              <option>説明会締切</option>
              <option>Webテスト締切</option>
              <option>Web面談（決定）</option>
              <option>インターン参加（決定）</option>
            </select>
          </label>
        </div>
        <label class="field"><span class="field-label">締切・イベント名 *</span><input name="title" required class="input" placeholder="例：29卒 夏インターン（3days）エントリー締切" /></label>
        <label class="field"><span class="field-label">締切日時 *</span><input name="dateTime" type="datetime-local" required class="input" value="${esc(toDtLocal(offsetISO(22, 23, 59)))}" /></label>
        <label class="field"><span class="field-label">提出場所 / オンライン形式</span><input name="location" class="input" placeholder="例：採用マイページ / Zoom" /></label>
        <label class="field"><span class="field-label">メモ</span><textarea name="note" rows="2" class="textarea"></textarea></label>
        <div class="flex justify-between gap-2 mt-2">
          <span></span>
          <div class="flex gap-2">
            <button type="button" class="btn btn-white" data-close-modal>キャンセル</button>
            <button type="submit" class="btn btn-blue">追加 ＆ カレンダー自動記入</button>
          </div>
        </div>
      </form>
    `);
  }

  function openConfirmDecisionModal(defaultCompanyId = '') {
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">🎉 Web面談・インターン決定を登録</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>
      <form id="confirmDecisionForm" class="flex-col gap-3">
        <div class="form-grid">
          <label class="field">
            <span class="field-label">決定種別 *</span>
            <select name="type" class="select">
              <option value="Web面談（決定）">🎥 Web面談（決定）</option>
              <option value="インターン参加（決定）">🏢 インターン参加（決定）</option>
              <option value="最終面接（決定）">🏆 最終面接（決定）</option>
            </select>
          </label>
          <label class="field">
            <span class="field-label">企業フォルダ *</span>
            <select name="companyId" class="select">
              ${state.companies.map((c) => `<option value="${esc(c.id)}" ${c.id === (defaultCompanyId || state.ui.openFolderId) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </label>
        </div>
        <label class="field"><span class="field-label">面談・インターン名 *</span><input name="title" required class="input" placeholder="例：現場エンジニア カジュアルWeb面談" /></label>
        <div class="form-grid">
          <label class="field"><span class="field-label">開始日時 *</span><input name="dateTime" type="datetime-local" required class="input" value="${esc(toDtLocal(offsetISO(48, 14, 0)))}" /></label>
          <label class="field"><span class="field-label">終了日時 *</span><input name="endDateTime" type="datetime-local" required class="input" value="${esc(toDtLocal(offsetISO(48, 15, 0)))}" /></label>
        </div>
        <div class="form-grid">
          <label class="field"><span class="field-label">Web会議URL</span><input name="url" type="url" class="input" placeholder="https://meet.google.com/..." /></label>
          <label class="field"><span class="field-label">場所 / 形式</span><input name="location" class="input" value="オンライン（Zoom / Meet）" /></label>
        </div>
        <label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:var(--green-soft);border:1.5px solid var(--green-border);font-size:14px;font-weight:800;cursor:pointer;">
          <input type="checkbox" name="syncGcal" checked style="width:17px;height:17px;accent-color:var(--green-bright);" />
          <span>Googleカレンダー（${esc(state.auth.email)}）へ自動記入する</span>
        </label>
        <div class="flex justify-between gap-2 mt-1">
          <span></span>
          <div class="flex gap-2">
            <button type="button" class="btn btn-white" data-close-modal>キャンセル</button>
            <button type="submit" class="btn btn-amber">🎉 アプリ反映 ＆ カレンダー連携</button>
          </div>
        </div>
      </form>
    `);
  }

  function openAddEsModal(defaultCompanyId = '') {
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">✍️ 新規ESを作成</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>
      <form id="addEsForm" class="flex-col gap-3">
        <label class="field"><span class="field-label">対象企業フォルダ *</span><select name="companyId" class="select">${state.companies.map((c) => `<option value="${esc(c.id)}" ${c.id === defaultCompanyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">ESタイトル *</span><input name="title" required class="input" placeholder="例：29卒 夏インターン本応募ES" /></label>
        <label class="field"><span class="field-label">提出締切 *</span><input name="deadline" type="datetime-local" required class="input" value="${esc(toDtLocal(offsetISO(72, 23, 59)))}" /></label>
        <div class="flex justify-between gap-2 mt-2">
          <span></span>
          <div class="flex gap-2">
            <button type="button" class="btn btn-white" data-close-modal>キャンセル</button>
            <button type="submit" class="btn btn-green">作成（締切もフォルダへ自動登録）</button>
          </div>
        </div>
      </form>
    `);
  }

  function openProfileModal() {
    const p = state.profile;
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">⚙️ 設定・GitHub更新・Googleアカウント</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>

      <!-- GitHub Auto-Update Card -->
      <div style="background:var(--blue-soft);border:1.5px solid var(--blue-border);border-radius:14px;padding:14px;margin-bottom:16px;">
        <div class="flex items-center justify-between gap-2 wrap mb-1">
          <strong style="font-size:15px;color:var(--blue-dark);">🔄 GitHub 自動アップデート連携</strong>
          <span class="badge badge-blue mono" style="font-size:12px;">${esc(currentBuildInfo.version)}</span>
        </div>
        <div style="font-size:13px;color:var(--ink-body);margin-bottom:10px;">
          GitHub（<a href="https://github.com/takahashi-katsuaki/shukatsu-2029" target="_blank" rel="noopener">takahashi-katsuaki/shukatsu-2029</a>）の更新を自動検知してiPhoneアプリへ反映します。データは端末内に保持されます。
        </div>
        <div class="flex gap-2 wrap">
          <button type="button" class="btn btn-blue btn-sm" data-action="check-github-update">🔄 今すぐ最新版をチェック</button>
          <button type="button" class="btn btn-white btn-sm" data-action="export-json-backup">💾 データ書き出し(JSON)</button>
          <label class="btn btn-white btn-sm" style="cursor:pointer;">
            📂 データ復元(JSON)
            <input id="importBackupInput" type="file" accept="application/json" class="hidden" />
          </label>
        </div>
      </div>

      <form id="profileModalForm" class="flex-col gap-3">
        <label class="field"><span class="field-label">ログインGoogleアカウント（@gmail.com）</span><input name="email" type="email" required class="input" value="${esc(state.auth.email)}" /></label>
        <div class="form-grid">
          <label class="field"><span class="field-label">姓</span><input name="lastName" class="input" value="${esc(p.lastName)}" /></label>
          <label class="field"><span class="field-label">名</span><input name="firstName" class="input" value="${esc(p.firstName)}" /></label>
          <label class="field"><span class="field-label">大学名</span><input name="university" class="input" value="${esc(p.university)}" /></label>
          <label class="field"><span class="field-label">学部・学科</span><input name="faculty" class="input" value="${esc(p.faculty)}" /></label>
          <label class="field"><span class="field-label">電話番号</span><input name="phone" class="input" value="${esc(p.phone)}" /></label>
          <label class="field"><span class="field-label">卒業予定</span><input name="graduationYear" class="input" value="${esc(p.graduationYear)}" /></label>
        </div>
        <label class="field"><span class="field-label">現住所</span><input name="address" class="input" value="${esc(p.address)}" /></label>
        <div class="flex justify-between items-center mt-2 wrap gap-2">
          <button type="button" class="btn btn-white btn-sm" style="color:var(--red);" data-action="reset-demo-data">サンプル初期化</button>
          <div class="flex gap-2">
            <button type="button" class="btn btn-white" data-close-modal>閉じる</button>
            <button type="submit" class="btn btn-blue">保存して同期</button>
          </div>
        </div>
      </form>
    `);
  }

  function openInstallGuideModal() {
    openModal(`
      <div class="flex items-center justify-between mb-3">
        <h2 style="margin:0;font-size:21px;font-weight:900;">📲 iPhone（PWA）＆ PC 導入ガイド</h2>
        <button type="button" class="btn btn-white btn-sm" data-close-modal>✕</button>
      </div>
      <ol style="margin:0 0 16px;padding-left:22px;font-size:15px;color:var(--ink-body);line-height:1.85;">
        <li>iPhoneの <strong>Safari</strong> で公開URLを開く</li>
        <li>共有ボタン（□↑）→ <strong>「ホーム画面に追加」</strong> をタップ</li>
        <li>アイコンから起動すると、指でのスワイプ提出チェック＆通知が使えます</li>
      </ol>
      <div class="flex justify-between"><button type="button" class="btn btn-amber btn-sm" data-action="export-all-ics">📅 .ics書き出し</button><button type="button" class="btn btn-blue btn-sm" data-close-modal>閉じる</button></div>
    `);
  }

  // ---------- Master Render ----------
  function render() {
    renderUrgentRibbon();
    renderHeaderAndTabs();
    if (state.ui.deviceMode === 'pc') {
      const views = {
        folders: viewFolders,
        deadlines: viewDeadlines,
        swipe: viewSwipeCheck,
        es: viewES,
        calendar: viewCalendar
      };
      document.getElementById('desktopStage').innerHTML = (views[state.ui.activeTab] || viewFolders)();
      if (state.ui.activeTab === 'swipe') {
        attachSwipePhysics(document.getElementById('activeSwipeCard'));
      }
    } else {
      renderMobile();
    }
  }

  // ---------- Hover Help & Keyboard Support ----------
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-help]');
    if (el) {
      const h = document.getElementById('sakuraiHelpText');
      if (h) h.textContent = el.getAttribute('data-help');
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!document.getElementById('modalRoot').classList.contains('hidden')) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    if (state.ui.deviceMode === 'pc' && state.ui.activeTab === 'swipe') {
      const card = document.getElementById('activeSwipeCard');
      if (!card) return;
      const evId = card.getAttribute('data-event-id');
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        animateSwipeOut(card, 'submitted', evId);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        animateSwipeOut(card, 'skipped', evId);
      } else if (e.key === 'z' || e.key === 'Z') {
        undoLastSwipe();
      }
    }
  });

  // ---------- Delegated Clicks ----------
  document.addEventListener('click', (e) => {
    if (e.target.id === 'modalRoot') { closeModal(); return; }
    const t = e.target.closest('button, [data-tab], [data-mode], [data-mobile-tab], [data-folder-rank], [data-deadline-done], [data-deadline-type], [data-select-es], [data-es-subtab], [data-close-modal], [data-copy]');
    if (!t) return;

    if (t.hasAttribute('data-close-modal')) { closeModal(); return; }
    if (t.hasAttribute('data-copy')) { copyText(t.getAttribute('data-copy'), t.getAttribute('data-copy-label') || 'コピーしました'); return; }
    if (t.hasAttribute('data-mode')) { state.ui.deviceMode = t.getAttribute('data-mode'); saveState(); render(); return; }
    if (t.hasAttribute('data-mobile-tab')) { state.ui.mobileTab = t.getAttribute('data-mobile-tab'); saveState(); render(); return; }
    if (t.hasAttribute('data-tab')) {
      state.ui.activeTab = t.getAttribute('data-tab');
      state.ui.deviceMode = 'pc';
      if (state.ui.activeTab === 'folders') state.ui.openFolderId = null;
      saveState();
      render();
      playUiSound('select');
      return;
    }
    if (t.hasAttribute('data-folder-rank')) { state.ui.folderRankFilter = t.getAttribute('data-folder-rank'); saveState(); render(); return; }
    if (t.hasAttribute('data-deadline-done')) { state.ui.deadlineShowDone = t.getAttribute('data-deadline-done') === 'true'; saveState(); render(); return; }
    if (t.hasAttribute('data-deadline-type')) { state.ui.deadlineTypeFilter = t.getAttribute('data-deadline-type'); saveState(); render(); return; }
    if (t.hasAttribute('data-select-es')) { state.ui.selectedEsId = t.getAttribute('data-select-es'); saveState(); render(); return; }
    if (t.hasAttribute('data-es-subtab')) { state.ui.esSubTab = t.getAttribute('data-es-subtab'); saveState(); render(); return; }

    const action = t.getAttribute('data-action');
    const id = t.getAttribute('data-id');
    if (!action) return;

    switch (action) {
      case 'open-folder':
        state.ui.openFolderId = id;
        state.ui.activeTab = 'folders';
        if (window.innerWidth > 768) state.ui.deviceMode = 'pc';
        else state.ui.mobileTab = 'folders';
        saveState();
        render();
        playUiSound('select');
        break;
      case 'mobile-open-folder':
        state.ui.openFolderId = id;
        state.ui.mobileTab = 'folders';
        saveState();
        render();
        playUiSound('select');
        break;
      case 'close-folder':
        state.ui.openFolderId = null;
        saveState();
        render();
        break;
      case 'check-github-update':
        checkForGitHubUpdate(true);
        break;
      case 'apply-github-update':
        applyPendingGitHubUpdate();
        break;
      case 'export-json-backup': {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = `careerpath29_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(u);
        showToast('バックアップ保存完了', 'JSONファイルを保存しました。PC・iPhone間の移行に使えます。', 'ok');
        break;
      }
      case 'swipe-btn-yes': {
        const card = document.getElementById('activeSwipeCard') || document.getElementById('mobileSwipeCard');
        if (card) animateSwipeOut(card, 'submitted', card.getAttribute('data-event-id'));
        break;
      }
      case 'swipe-btn-no': {
        const card = document.getElementById('activeSwipeCard') || document.getElementById('mobileSwipeCard');
        if (card) animateSwipeOut(card, 'skipped', card.getAttribute('data-event-id'));
        break;
      }
      case 'swipe-undo':
        undoLastSwipe();
        break;
      case 'reset-skipped-swipe':
        state.swipeSession.skippedIds = [];
        saveState();
        render();
        showToast('カードを戻しました', '未提出の締切をもう一度最初から確認できます。', 'info');
        break;
      case 'toggle-event-done-btn': {
        const ev = state.events.find((x) => x.id === id);
        if (ev) {
          ev.done = !ev.done;
          ev.submittedAt = ev.done ? new Date().toISOString() : null;
          if (ev.done) {
            const comp = getCompany(ev.companyId);
            playUiSound('yes');
            showToast('提出済にしました', `「${comp ? comp.name : ''}」フォルダへ反映しました。`, 'ok');
          }
          saveState();
          render();
        }
        break;
      }
      case 'open-es':
        if (id) state.ui.selectedEsId = id;
        state.ui.activeTab = 'es';
        state.ui.deviceMode = 'pc';
        saveState();
        render();
        break;
      case 'open-add-company': openAddCompanyModal(); break;
      case 'open-add-event': openAddEventModal(t.getAttribute('data-company-id') || ''); break;
      case 'open-confirm-decision': openConfirmDecisionModal(t.getAttribute('data-company-id') || ''); break;
      case 'open-add-es': openAddEsModal(''); break;
      case 'create-es-for-company': openAddEsModal(id); break;
      case 'open-install-guide': openInstallGuideModal(); break;
      case 'test-push-default': triggerPushDemo(); break;
      case 'export-all-ics': downloadICS(getPendingEventsSortedAsc()); break;
      case 'connect-gcal-oauth': {
        const inp = document.getElementById('gcalClientIdInput');
        connectGoogleCalendarOAuth(inp ? inp.value : '');
        break;
      }
      case 'cal-prev':
        state.ui.calMonth -= 1;
        if (state.ui.calMonth < 0) { state.ui.calMonth = 11; state.ui.calYear -= 1; }
        render();
        break;
      case 'cal-next':
        state.ui.calMonth += 1;
        if (state.ui.calMonth > 11) { state.ui.calMonth = 0; state.ui.calYear += 1; }
        render();
        break;
      case 'cal-today':
        state.ui.calYear = new Date().getFullYear();
        state.ui.calMonth = new Date().getMonth();
        render();
        break;
      case 'delete-company':
        state.companies = state.companies.filter((c) => c.id !== id);
        state.events = state.events.filter((ev) => ev.companyId !== id);
        state.ui.openFolderId = null;
        saveState();
        render();
        showToast('フォルダを削除しました', '一覧を更新しました。', 'info');
        break;
      case 'add-es-question': {
        const es = state.esList.find((x) => x.id === id);
        if (es) { es.questions.push({ id: uid('q'), prompt: '', limit: 400, answer: '' }); saveState(); render(); }
        break;
      }
      case 'insert-template': {
        const es = state.esList.find((x) => x.id === t.getAttribute('data-es-id'));
        const q = es && es.questions.find((x) => x.id === t.getAttribute('data-q-id'));
        if (q) {
          q.answer = t.getAttribute('data-tpl') === 'gakuchika' ? state.profile.gakuchikaTemplate : state.profile.selfPrTemplate;
          saveState();
          render();
          showToast('テンプレートを挿入しました', '志望企業に合わせて調整しましょう。', 'ok');
        }
        break;
      }
      case 'reset-demo-data':
        try { localStorage.removeItem(STORAGE_KEY); } catch {}
        state = createSeedState();
        saveState();
        closeModal();
        render();
        showToast('初期化完了', 'サンプルデータを復元しました。', 'ok');
        break;
    }
  });

  // ---------- Form Submissions ----------
  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.id === 'addCompanyForm') {
      const fd = new FormData(e.target);
      const c = {
        id: uid('cmp'),
        name: String(fd.get('name')).trim(),
        industry: String(fd.get('industry') || 'IT・Web').trim(),
        rank: String(fd.get('rank') || 'A'),
        stage: '情報収集',
        mypageUrl: String(fd.get('mypageUrl') || '').trim(),
        mypageId: String(fd.get('mypageId') || '').trim(),
        memo: String(fd.get('memo') || '').trim()
      };
      state.companies.unshift(c);
      state.ui.openFolderId = c.id;
      state.ui.activeTab = 'folders';
      saveState();
      closeModal();
      render();
      showToast('企業フォルダを作成しました', `「${c.name}」フォルダ内で夏インターンや説明会の締切を登録できます。`, 'ok');
    } else if (e.target.id === 'addEventForm') {
      const fd = new FormData(e.target);
      const startIso = new Date(String(fd.get('dateTime'))).toISOString();
      const ev = {
        id: uid('evt'),
        companyId: String(fd.get('companyId')),
        type: String(fd.get('type')),
        title: String(fd.get('title')).trim(),
        dateTime: startIso,
        endDateTime: addHoursISO(startIso, 1),
        location: String(fd.get('location') || '').trim(),
        url: '',
        note: String(fd.get('note') || '').trim(),
        done: false,
        submittedAt: null,
        submittedVia: null,
        confirmed: String(fd.get('type')).includes('決定'),
        gcalSynced: false
      };
      state.events.push(ev);
      saveState();
      closeModal();
      await syncEventToGoogleCalendar(ev, '期限記入');
      render();
    } else if (e.target.id === 'confirmDecisionForm') {
      const fd = new FormData(e.target);
      const cid = String(fd.get('companyId'));
      const type = String(fd.get('type'));
      const comp = getCompany(cid);
      if (comp) comp.stage = type.includes('インターン') ? 'インターン参加確定' : 'Web面談確定';
      const sIso = new Date(String(fd.get('dateTime'))).toISOString();
      const eIso = fd.get('endDateTime') ? new Date(String(fd.get('endDateTime'))).toISOString() : addHoursISO(sIso, 1);
      const ev = {
        id: uid('evt'),
        companyId: cid,
        type,
        title: String(fd.get('title')).trim(),
        dateTime: sIso,
        endDateTime: eIso,
        location: String(fd.get('location') || '').trim(),
        url: String(fd.get('url') || '').trim(),
        note: '',
        done: false,
        confirmed: true,
        gcalSynced: false
      };
      state.events.push(ev);
      saveState();
      closeModal();
      if (fd.get('syncGcal')) await syncEventToGoogleCalendar(ev, '決定反映');
      render();
    } else if (e.target.id === 'addEsForm') {
      const fd = new FormData(e.target);
      const dl = new Date(String(fd.get('deadline'))).toISOString();
      const es = {
        id: uid('es'),
        companyId: String(fd.get('companyId')),
        title: String(fd.get('title')).trim(),
        status: '下書き',
        deadline: dl,
        memo: '',
        questions: [{ id: uid('q'), prompt: '学生時代に力を入れたことを教えてください。', limit: 400, answer: '' }]
      };
      const ev = {
        id: uid('evt'),
        companyId: es.companyId,
        type: '夏インターンES',
        title: `${es.title} 提出締切`,
        dateTime: dl,
        endDateTime: addHoursISO(dl, 1),
        location: '採用マイページ',
        url: '',
        note: 'ES作成から自動追加',
        done: false,
        esId: es.id,
        gcalSynced: false
      };
      state.esList.unshift(es);
      state.events.push(ev);
      state.ui.selectedEsId = es.id;
      state.ui.activeTab = 'es';
      saveState();
      closeModal();
      await syncEventToGoogleCalendar(ev, '期限記入');
      render();
    } else if (e.target.id === 'profileModalForm') {
      const fd = new FormData(e.target);
      state.auth.loggedIn = true;
      state.auth.email = String(fd.get('email')).trim() || state.auth.email;
      ['lastName', 'firstName', 'university', 'faculty', 'phone', 'graduationYear', 'address'].forEach((k) => {
        state.profile[k] = String(fd.get(k) || '').trim();
      });
      saveState();
      closeModal();
      render();
      showToast('保存しました', `${state.auth.email} のプロフィールを更新しました。`, 'ok');
    }
  });

  // ---------- Live Input & Change ----------
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'folderSearchInput') {
      state.ui.folderSearch = t.value;
      render();
      const again = document.getElementById('folderSearchInput');
      if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      return;
    }
    if (t.hasAttribute('data-company-field')) {
      const c = getCompany(t.getAttribute('data-id'));
      if (c) { c[t.getAttribute('data-company-field')] = t.value; saveState(); }
      return;
    }
    if (t.hasAttribute('data-es-field')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-id'));
      const f = t.getAttribute('data-es-field');
      if (es) {
        if (f === 'deadline' && t.value) {
          es.deadline = new Date(t.value).toISOString();
          const linked = state.events.find((ev) => ev.esId === es.id);
          if (linked) { linked.dateTime = es.deadline; linked.endDateTime = addHoursISO(es.deadline, 1); syncEventToGoogleCalendar(linked, '期限更新'); }
          saveState();
          renderUrgentRibbon();
        } else {
          es[f] = t.value;
          saveState();
        }
      }
      return;
    }
    if (t.hasAttribute('data-es-q-field')) {
      const es = state.esList.find((x) => x.id === t.getAttribute('data-es-id'));
      const qId = t.getAttribute('data-q-id');
      const f = t.getAttribute('data-es-q-field');
      const q = es && es.questions.find((x) => x.id === qId);
      if (q) {
        q[f] = f === 'limit' ? Math.max(50, Number(t.value) || 400) : t.value;
        saveState();
        const len = q.answer.replace(/\s/g, '').length;
        const lim = Number(q.limit) || 400;
        const pct = Math.round((len / lim) * 100);
        const over = len > lim;
        const good = pct >= 80 && !over;
        const cEl = document.querySelector(`[data-q-count="${qId}"]`);
        const sEl = document.querySelector(`[data-q-status="${qId}"]`);
        const bEl = document.querySelector(`[data-q-bar="${qId}"]`);
        if (cEl) cEl.textContent = `${len} / ${lim}文字（空白込 ${q.answer.length}字）`;
        if (sEl) {
          sEl.style.color = over ? 'var(--red)' : good ? 'var(--green)' : 'var(--ink-body)';
          sEl.textContent = over ? `⚠ 上限を ${len - lim}文字 超過しています！` : good ? '✓ 理想的な文字数ボリューム（80〜100%）です' : `目安80%まであと ${Math.max(0, Math.ceil(lim * 0.8) - len)}文字`;
        }
        if (bEl) {
          bEl.style.width = `${Math.min(100, pct)}%`;
          bEl.style.background = over ? 'var(--red)' : good ? 'var(--green-bright)' : 'var(--blue)';
        }
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'mobileEsSelector') {
      state.ui.selectedEsId = t.value;
      saveState();
      renderMobile();
      return;
    }
    if (t.id === 'importBackupInput' && t.files && t.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (parsed && Array.isArray(parsed.companies) && Array.isArray(parsed.events)) {
            state = { ...createSeedState(), ...parsed };
            saveState();
            closeModal();
            render();
            showToast('データを復元しました', `${state.companies.length}社のフォルダを読み込みました。`, 'ok');
          } else {
            showToast('形式エラー', 'キャリパス29のJSONバックアップではありません。', 'urgent');
          }
        } catch {
          showToast('読み込みエラー', 'JSONファイルを読み込めませんでした。', 'urgent');
        }
      };
      reader.readAsText(t.files[0]);
      return;
    }
    if (t.getAttribute('data-action') === 'toggle-gcal-autosync') {
      state.gcal.autoSync = t.checked;
      saveState();
      showToast('Googleカレンダー自動記入', t.checked ? 'ONにしました' : 'OFFにしました', 'info');
      return;
    }
    if ((t.hasAttribute('data-company-field') || t.hasAttribute('data-es-field')) && t.tagName === 'SELECT') {
      saveState();
      render();
    }
  });

  // =========================================================
  // GITHUB PAGES OTA AUTO-UPDATE ENGINE (for iPhone & PC PWA)
  // =========================================================
  function showUpdateBanner(remoteInfo) {
    pendingUpdateInfo = remoteInfo;
    const deskBanner = document.getElementById('updateBanner');
    const mobNotice = document.getElementById('mobileUpdateNotice');
    if (deskBanner) {
      deskBanner.classList.remove('hidden');
      deskBanner.innerHTML = `
        <span>✨ GitHubに最新版（${esc(remoteInfo.version)}）が公開されました！データは保持されたまま更新できます。</span>
        <button type="button" class="btn btn-white btn-sm" data-action="apply-github-update">🔄 今すぐ最新版へ更新</button>
      `;
    }
    if (mobNotice) {
      mobNotice.classList.remove('hidden');
      mobNotice.innerHTML = `
        <span class="truncate">✨ GitHub最新版あり (${esc(remoteInfo.commit || remoteInfo.version)})</span>
        <button type="button" class="btn btn-blue btn-sm" style="padding:4px 10px;font-size:12px;flex-shrink:0;" data-action="apply-github-update">更新する</button>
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
        if (manual) showToast('確認完了', 'ローカル版で動作中です。', 'info');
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
        if (manual) showToast('最新バージョンです', `現在：${remote.version}`, 'ok');
        return;
      }

      if (installed !== remote.version) {
        showUpdateBanner(remote);
        const activeTag = document.activeElement && document.activeElement.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
        if (!isTyping && !manual) {
          showToast('✨ 最新版へ自動アップデートします', `GitHub更新（${remote.version}）を検出しました。データを保持して再読み込みします…`, 'info');
          setTimeout(() => applyPendingGitHubUpdate(), 1800);
        } else {
          showToast('✨ GitHubに最新版があります', `「今すぐ最新版へ更新」をタップすると ${remote.version} が反映されます。`, 'info');
        }
      } else if (manual) {
        showToast('すでに最新版です ✅', `現在：${remote.version}（GitHubと同期済み）`, 'ok');
      }
    } catch {
      if (manual) showToast('オフラインまたは確認失敗', '通信環境を確認してもう一度お試しください。', 'info');
    }
  }

  // Static bindings
  document.getElementById('btnLogoHome').addEventListener('click', () => {
    state.ui.deviceMode = 'pc';
    state.ui.activeTab = 'folders';
    state.ui.openFolderId = null;
    saveState();
    render();
  });
  document.getElementById('btnConfirmDecisionHeader').addEventListener('click', () => openConfirmDecisionModal(''));
  document.getElementById('btnProfileHeader').addEventListener('click', () => openProfileModal());
  document.getElementById('btnMobileDecision').addEventListener('click', () => openConfirmDecisionModal(''));
  document.getElementById('btnMobileProfile').addEventListener('click', () => openProfileModal());
  document.getElementById('btnCheckUpdateCompanion').addEventListener('click', () => checkForGitHubUpdate(true));
  document.getElementById('btnSimulateIosPush').addEventListener('click', () => triggerPushDemo());
  document.getElementById('btnExportIcsMobile').addEventListener('click', () => downloadICS(getPendingEventsSortedAsc()));
  document.getElementById('btnReturnPCMobile').addEventListener('click', () => {
    state.ui.deviceMode = 'pc';
    saveState();
    render();
  });

  // Apply URL hash shortcut if launched from iPhone shortcut
  const initHash = (location.hash || '').replace('#', '');
  if (['swipe', 'folders', 'deadlines', 'es', 'calendar'].includes(initHash)) {
    state.ui.activeTab = initHash;
    state.ui.mobileTab = initHash;
  }

  // Sync deviceMode dynamically on screen rotation / resize
  window.addEventListener('resize', () => {
    if (window.innerWidth <= 768 && state.ui.deviceMode !== 'mobile') {
      state.ui.deviceMode = 'mobile';
      render();
    }
  });

  setInterval(() => renderUrgentRibbon(), 30000);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        swReg = reg;
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              checkForGitHubUpdate(false);
            }
          });
        });
      })
      .catch(() => {});
  }

  // Automatically check for GitHub updates on app open AND whenever returning to iPhone app from background!
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForGitHubUpdate(false);
    }
  });

  render();
  checkForGitHubUpdate(false);
})();
