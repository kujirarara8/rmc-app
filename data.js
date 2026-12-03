// 毎月ここだけ書き換えれば画面が変わる。表示に使う言葉は「授業」「添削会」「月報会」「作業会」。
window.RMC = {
  month: "2026年12月",
  // 確定：Discord「スケジュール」12/25の投稿（12/1の延期のお知らせを反映）。時間が null のものは終日扱い
  events: [
    // zoom: "https://..." を足すと、予定のカードに「Zoomに入る」が出る。zoomRoles: ["役割ID"] を足すと、その役割の人にだけ出る（ログイン設定後）
    { date: "2026-12-02", time: "10:00", title: "全体授業「ジャーナリングで自分を知る」（延期）", who: "おとよ", kind: "授業", note: "延期になりました。新しい日程は決まり次第お知らせします" },
    { date: "2026-12-06", time: "22:00", title: "全体授業「2027年の年間計画をつくる」", who: "はな", kind: "授業", note: "来年の目標と、いつ何をするかを整理して、年間の計画を作ります" },
    { date: "2026-12-08", time: "10:00", title: "全体の添削会", who: "おとよ", kind: "添削会" },
    { date: "2026-12-09", time: "22:00", title: "全体の添削会", who: "はな", kind: "添削会" },
    { date: "2026-12-12", time: "22:00", title: "売上別添削会（0〜10万円）", who: "しほ", kind: "添削会", bands: ["0-5","5-10"] },
    { date: "2026-12-15", time: "22:00", title: "売上別添削会（30万円以上）", who: "はな", kind: "添削会", bands: ["30-50","50+"] },
    { date: "2026-12-18", time: "22:00", title: "売上別添削会（10〜30万円）", who: "おとよ", kind: "添削会", bands: ["10-20","20-30"] },
    { date: "2026-12-20", time: "22:00", title: "全体授業「改めて、分析について学んでみよう」", who: "しほ", kind: "授業", note: "数字の見方を基本から振り返って、これからの改善に活かす方法をお話しします" },
    { date: "2026-12-24", time: "10:00", title: "全体の添削会", who: "しほ", kind: "添削会" },
    { date: "2026-12-26", time: "22:00", end: "22:30", title: "月報会", who: "はな", kind: "月報会" },
    { date: "2026-12-28", time: "22:00", end: "22:30", title: "月報会", who: "しほ", kind: "月報会" },
    { date: "2026-12-29", time: "22:00", end: "22:30", title: "月報会", who: "おとよ", kind: "月報会" },
    { date: "2026-12-30", time: "22:00", title: "3人で話す会", who: "はな・しほ・おとよ", kind: "授業", note: "今年最後のZoomです。「先輩に聞いてみた」の回答も公開します" }
  ],
  countdown: { date: "2026-12-30", title: "3人で話す会" },
  report: { month: "11月分", start: "2026-11-25", deadline: "2026-12-05" },
  notices: [
    "12/2（水）おとよさんの全体授業は延期になりました。新しい日程は決まり次第お知らせします",
    "11月分の月報は12/5（土）締切。12月分は12/25スタートです",
    "12/30（水）22:00〜 今年最後のZoom「3人で話す会」"
  ],
  // URLが空のものは「準備中」と表示される。URLが決まったらここに入れる
  links: [
    { label: "スタンプカード", url: "https://rmc-stampcard.netlify.app", note: "授業の最後のQRでスタンプがたまる" },
    { label: "動画教材", url: "https://utage-system.com/members/yHt4Gm9Qmskm/login", note: "授業の録画・ノウハウ動画" }
  ],
  // 資料室：コピーして使うテンプレ。url を入れると「開く」ボタンが出る（空なら準備中）。受講生は開いて「ファイル → コピーを作成」で自分用にする
  templates: [
    { title: "ロードマップシート", note: "「次に何をやるか」を自分で決めるシート。授業を見たら、つながるワークを書く", url: "https://docs.google.com/spreadsheets/d/1farWRXlAaqNXgeu-NzKttWUi8zPwOpbgHcJOT2OKdwQ/edit?usp=sharing" },
    { title: "1ヶ月シート", note: "1ヶ月の投稿と販売の予定を立てるシート", url: "" },
    { title: "分析シート", note: "インスタと売上の数字を記録して振り返るシート", url: "" }
  ],
  metaPresence: "https://metalife-space.onrender.com/presence/count", // メタ空間の在室人数（人数だけ）
  radioRoom: "1400788472658264104", // Discordのラジオ部屋
  // 掲示板（運営が書き換える）
  posts: [
    { tag: "お知らせ", title: "12/2（水）おとよさん授業は延期です", body: "おとよさんのご家庭の事情により延期になりました。新しい日程は決まり次第お知らせします。ほかの12月の授業は予定どおりです。" },
    { tag: "イベント", title: "12/30（水）22:00〜 3人で話す会", body: "はな・しほさん・おとよさんの3人で話す、今年最後のZoomです。\n11月に集めた「先輩に聞いてみた」の回答もここで公開します。" },
    { tag: "月報", title: "11月分の月報は12/5（土）締切", body: "12月分は12/25からスタートします。月末の月報会で、講師が自分の月報を作るところも見られます。" }
  ],
  // 最新のアーカイブ（新しい順）。yt＝YouTube動画ID（サムネ用。無いものは日付のカードが出る）。date＝授業の日、posted＝Discordに出した日。Discordのアーカイブ部屋と同じものを入れる
  archivesRoom: "1400788451900526702",
  archives: [
    { date: "2026-11-22", posted: "2026-11-25", title: "しほ 添削会", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/15iXeS7pBwiw" },
    { date: "2026-11-19", posted: "2026-11-20", title: "おとよ ストーリーズ添削会", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/oVFSaVlbA1Pe" },
    { date: "2026-11-17", posted: "2026-11-17", title: "おとよ授業「AIで仕事を減らす」", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/oD0BVKOUNDfc/lesson/8SLdX8j7IHeE" },
    { date: "2026-11-11", posted: "2026-11-12", title: "はな 添削会", yt: "cJ_WV6SmWck", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/enfRCVqVpPQp" },
    { date: "2026-11-10", posted: "2026-11-12", title: "ふみや 特別授業【カメラ授業】", yt: "ztdmdVt93hw", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/zwBYntmgUROM/lesson/q8IpFiGATrEc" },
    { date: "2026-11-04", posted: "2026-11-07", title: "はな 全体授業「その場で1ヶ月シートを作る会」", yt: "FXmSr_BC798", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/yQBoADrEcqBM" },
    { date: "2026-11-03", posted: "2026-11-05", title: "しほ 授業「繁忙期の前にこれだけは直して」", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/0IcwNX4Sq9j6/lesson/XE5M9APXZfvN" },
    { date: "2026-10-27", posted: "2026-10-28", title: "jiaiみこ 特別授業「行動できない時に考えてみてほしいこと」", yt: "pVieT_mybjo", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/zwBYntmgUROM/lesson/ZiEOpup40KIv" },
    { date: "2026-10-15", posted: "2026-10-15", title: "はな 添削会", yt: "C352ocNh8ck", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/JEkZmQGgHAkq" },
    { date: "2026-10-13", posted: "2026-10-14", title: "おとよ 添削会", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/3JrVuvRfDNQi/lesson/Vn6uIqn161BT" },
    { date: "2026-10-12", posted: "2026-10-14", title: "あやの 特別授業", url: "https://utage-system.com/members/yHt4Gm9Qmskm/course/zwBYntmgUROM/lesson/E81owZbz2uSI" }
  ],
  // 作業会・朝夜活のいま（Discordの部屋の様子。人数だけで名前は出さない）
  workNow: {
    asOf: "2026-11-22",
    lines: [
      "朝・夜活の部屋：11/21は4人、11/20は6人が「やります」と宣言しました",
      "いちばん最近の夜の作業会（メタ）：11/18（水）23:00〜 30万円以上の回",
      "次の作業会：決まり次第ここに載せます"
    ]
  },
  roomIds: { work: "1523546883828748369", morning: "1488417247331618816" },
  // 売上別の部屋（非公開の部屋。入れる人にだけ開く）。予定の rooms に ids を入れると「部屋でZoomを確認」が出る
  bandRooms: {
    "0-5":   { label: "0〜5万円",   id: "1467760706538700943" },
    "5-10":  { label: "5〜10万円",  id: "1404454900716404867" },
    "10-20": { label: "10〜20万円", id: "1404455013228478514" },
    "20-30": { label: "20〜30万円", id: "1404455058296279181" },
    "30-50": { label: "30〜50万円", id: "1404455112134365307" },
    "50+":   { label: "50万円以上", id: "1404455692185899039" }
  },
  rooms: [
    { label: "日報タスク部屋", note: "毎日の日報はここ", id: "1400791174687490078" },
    { label: "月報報告部屋", note: "月に1回の振り返り", id: "1408439269042950297" },
    { label: "雑談・質問部屋", note: "気軽にどうぞ", id: "1400790398556831816" },
    { label: "アウトプット部屋", note: "学んだことをアウトプット", id: "1434221478802362460" },
    { label: "朝and夜活部屋", note: "一緒に作業しよう", id: "1488417247331618816" },
    { label: "作業会部屋", note: "作業会の案内", id: "1523546883828748369" }
  ],
  guild: "1400630282964701254",
  // Discordでログイン。clientIdが空のあいだは、ログインなしで表示される（開発中）
  auth: { clientId: "1573892854823256085", requiredRoleIds: [], recheckDays: 3 },
  community: [
    { kind: "discord", label: "Discord", url: "https://discord.com/channels/1400630282964701254", note: "質問・雑談・月報の提出はこちら", button: "Discordを開く" },
    { kind: "meta", label: "作業場（メタ作業会）", url: "https://metalife-space.onrender.com/", note: "黙々と作業しても、おしゃべりしながらでもOK。夜23:00から、1回30人まで。日程は決まり次第ここに載せます", button: "メタ空間に入る" }
  ]
};
