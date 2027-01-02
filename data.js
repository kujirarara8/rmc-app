// 毎月ここだけ書き換えれば画面が変わる。表示に使う言葉は「授業」「添削会」「月報会」「作業会」。
window.RMC = {
  month: "2026年12月",
  // 予定は Discord「スケジュール」から自動で入る（feed.js）。ここには「手直し」だけ書く。
  // 同じ日・同じ時間の予定があれば、ここに書いたほうが優先される（延期・Zoomのリンクを足すなど）
  // 例：zoom: "https://..." を足すと「Zoomに入る」が出る。zoomRoles: ["役割ID"] でその役割の人にだけ出る
  // ここに書いた月の予定は、Discordのスケジュールに出ても、アプリには出さない（出す時は消す）
  hideMonths: [],
  events: [
    { date: "2026-12-02", time: "10:00", title: "全体授業「ジャーナリングで自分を知る」（延期）", who: "おとよ", kind: "授業", note: "12/21（月）10:00〜に行いました" },
    { date: "2026-12-21", time: "10:00", title: "全体授業「ジャーナリングで『自分の本質』を知る」", who: "おとよ", kind: "授業", note: "12/2の振替の授業です" },
    { date: "2026-12-26", time: "22:00", end: "22:30", title: "月報会（30万円以上）", who: "はな", kind: "月報会", bands: ["30-50","50+"] },
    { date: "2026-12-28", time: "22:00", end: "22:30", title: "月報会（0〜10万円）", who: "しほ", kind: "月報会", bands: ["0-5","5-10"] },
    { date: "2026-12-29", time: "22:00", end: "22:30", title: "月報会（10〜30万円）", who: "おとよ", kind: "月報会", bands: ["10-20","20-30"] },
    { date: "2027-01-04", time: "22:00", title: "5期の入会説明会", who: "はな", kind: "説明会", note: "5期のみなさんの会です" },
    { date: "2027-01-08", time: "22:00", title: "全体授業「売れる商品の決め方」", who: "はな", kind: "授業" },
    { date: "2027-01-12", time: "22:00", title: "全体添削会", who: "おとよ", kind: "添削会" },
    { date: "2027-01-15", time: "22:00", title: "ブライトアップ8期の説明会", who: "はな", kind: "説明会" },
    { date: "2027-01-18", time: "10:00", title: "全体授業「RMCに入った理由、覚えていますか？」", who: "あやの", kind: "授業", note: "朝10:00からです" },
    { date: "2027-01-21", time: "22:00", title: "クラス企画会", who: "各クラスの講師", kind: "授業", note: "3クラス同時です。クラスで何をするかを、みんなで決める回です" },
    { date: "2027-01-25", time: "22:00", title: "クラス添削会", who: "各クラスの講師", kind: "添削会", note: "3クラス同時です。自分のクラスの人だけの添削会です" },
    { date: "2027-01-27", time: "22:00", title: "全体添削会", who: "はな", kind: "添削会" },
    { date: "2027-01-31", time: "10:00", title: "月報会", who: "しほ", kind: "月報会", note: "朝10:00からです" }
  ],
  countdown: { date: "2026-12-30", title: "3人で話す会" },
  // URLが空のものは「準備中」と表示される。URLが決まったらここに入れる
  links: [
    { label: "スタンプカード", url: "https://rmc-stampcard.netlify.app", note: "授業の最後のQRでスタンプがたまる" },
    { label: "動画教材", url: "https://utage-system.com/members/yHt4Gm9Qmskm/login", note: "授業の録画・ノウハウ動画" }
  ],
  // 資料室：url を入れると「開く」ボタンが出る（空なら準備中）。受講生は開いて「ファイル → コピーを作成」で自分用にする
  // kind … なし＝コピーして使う／"print"＝印刷して使う／"read"＝見て参考にする
  templates: [
    { title: "2027年の年間計画シート", note: "年間 → 3ヶ月 → 1ヶ月 → 1週間 → 3日間の順に、やることを小さくしていくシート。はなの記入例つき", url: "https://docs.google.com/spreadsheets/d/1G4ml-Ie993UX09km6BhwUZa-mkBTzpbv_Gzaq542Ixw/edit?usp=sharing" },
    { title: "1ヶ月シート", note: "1ヶ月の投稿と販売の予定を立てるシート。いつも販売している人用・販売会をする人用・白紙の3つ", url: "https://docs.google.com/spreadsheets/d/1spQaGeO6pPa_cxQLxt_nXspWtib1v2FDhDBUzQxavL0/edit?usp=sharing" },
    { title: "週末販売会シート", note: "金・土・日だけお店を開ける時の、1ヶ月の投稿の流れ。monoの記入例つき", url: "https://docs.google.com/spreadsheets/d/1jb-n1lW59nPK7p4gI1YyxOMmw7qSTd--TDAVn1hFbY4/edit?usp=sharing" },
    { title: "5日間セールシート", note: "セールの前・当日・終わったあとに、何を投稿するかが分かるシート。白紙つき", url: "https://docs.google.com/spreadsheets/d/1-aZ241a7SWF7UtsF6pmHZxv-4m5AZWSVSHCGssvuIqo/edit?usp=sharing" },
    { title: "新商品を月2回出すシート", note: "新商品を匂わせるところから販売したあとまでの、投稿の流れ。白紙つき", url: "https://docs.google.com/spreadsheets/d/1GdaMtVo54pfeuO_Q2QOENg8VuRAiQtP3cDL2A3cs7NQ/edit?usp=sharing" },
    { title: "投稿分析シート", note: "広告・ストーリーズ・フィード・リールの数字を記録して振り返るシート", url: "https://docs.google.com/spreadsheets/d/1L-jx8TNYkBe-bRicrNSplxzupynUZZ7PCS_MzoVccUs/edit?usp=sharing" },
    { title: "曼荼羅シート", note: "商品やお店のことを書き出して、発信のネタを見つけるシート。dolloiの記入例つき", url: "https://docs.google.com/spreadsheets/d/18oUtpREJkiUpwTR4YXGIanvqnt6HFLnGMKNy9JOMC-Q/edit?usp=sharing" },
    { title: "1ヶ月シナリオ アナログ設計シート", note: "しほさんが使っている、紙に手書きで1ヶ月の流れを組み立てるシート（PDF・2枚）", url: "https://drive.google.com/file/d/1fRlu5X34Kzn4MIIbVcdjvQhBBUa3cwml/view?usp=sharing", kind: "print" },
    { title: "よく見られたストーリーズ54本", note: "おとよさんの1年分のストーリーズから、よく見られた54本をまとめたもの。1枚目の言葉やつづきの流れの参考に", url: "https://docs.google.com/spreadsheets/d/1Elk2M_KnwzFY8IPNBFvwL1UGsNFg6e9qXdJRvtZdFqk/edit?usp=sharing", kind: "read" },
    { title: "撮影ライト 松竹梅プラン", note: "予算別に選べる、撮影ライトの3つの組み合わせ。値段は変わることがあるので、買う前に確認してください", url: "https://kujirarara8.github.io/handmade_light_plan_1/", kind: "read" },
    { title: "PRの選び方と返し方", note: "誰にお願いするかの選び方と、最初のDM・返事が来た時・断られた時の文面", url: "./pr.html", kind: "read" }
  ],
  metaPresence: "https://metalife-space.onrender.com/presence/count", // メタ空間の在室人数（人数だけ）
  radioRoom: "1400788472658264104", // Discordのラジオ部屋
  // RMC掲示板。ホームには上から3件、「すべて見る」に全部出る
  //   lead … ホームの2行目に出す短い一言。until の日を過ぎると自動で消える（from を付けると、その日から出る）
  posts: [
    { tag: "月報会", title: "月報会は、売上別の部屋で行います", lead: "12/28（月）・12/29（火）22:00〜", body: "12/28（月）22:00〜 しほさん：0〜10万円の部屋\n12/29（火）22:00〜 おとよさん：10〜30万円の部屋\nどちらも30分です。", until: "2026-12-29" },
    { tag: "イベント", title: "今年最後のZoom「3人で話す会」", lead: "「先輩に聞いてみた」の回答も公開します", body: "12/30（水）22:00〜\nはな・しほさん・おとよさんの3人で話す、今年最後のZoomです。\n11月に集めた「先輩に聞いてみた」の回答もここで公開します。", until: "2026-12-30" },
    { tag: "ポイント", title: "ポイントを0から数えなおします", lead: "1月1日から。いまの点はお試しの分です", body: "いまのポイントは、12/22から12/31までのお試しの分です。\n1月1日に0から数えなおします。", until: "2026-12-31" },
    { tag: "資料", title: "資料室に、資料が11個入りました", lead: "1ヶ月シートや販売会シートなど", body: "「わたしの部屋」の「資料室」から開けます。\n\nコピーして使う\n・2027年の年間計画シート\n・1ヶ月シート\n・週末販売会シート\n・5日間セールシート\n・新商品を月2回出すシート\n・投稿分析シート\n・曼荼羅シート\n\n印刷して使う\n・1ヶ月シナリオ アナログ設計シート（しほさん）\n\n見て参考にする\n・よく見られたストーリーズ54本（おとよさん）\n・撮影ライト 松竹梅プラン（史也さん）\n・PRの選び方と返し方\n\n全部やらなくて大丈夫です。いま使いたいものを1つ選んでください。", until: "2027-01-31" },
    { tag: "わたしの部屋", title: "2027年のウィッシュリストが書けます", lead: "moyuluのあゆみさんが考えてくれました", body: "moyuluのあゆみさんが考えてくれたウィッシュリストが、アプリに入りました。\n\n・今年の目標と、そのためにすること\n・やりたいことリスト（100個まで）\n・叶ったらチェック\n・画像やPDFで保存\n\n「わたしの部屋」から開けます。まずは、それぞれ3個から書いてみてください。\nDiscordでログインすると、スマホを変えても残ります。書いた内容は、ほかの会員には見えません。", until: "2027-01-31" },
    { tag: "月報", title: "月報の締切は1月5日です", lead: "12月の振り返りと1月の目標", body: "12月の振り返りと、1月の目標です。月報報告部屋に出してください。「月報を出す」から作れます。", until: "2027-01-05" },
    { tag: "授業", title: "おとよさんの振替の授業、アーカイブが見られます", lead: "ジャーナリングで『自分の本質』を知る", body: "12/2から延期になっていた「ジャーナリングで『自分の本質』を知る」は、12/21に行いました。下のアーカイブから見られます。", until: "2027-01-10" }
  ],
  // ホームの掲示板の追加枠（buboard.js）。空のあいだは枠ごと出ない。使い方と中身の控えは手元の進行表にある
  buBoard: { room: "", posts: [], talks: [] },
  // 最新のアーカイブ。Discordのアーカイブ部屋から自動で入る（feed.js）。ここは「手直し」用：同じURLのものを書くと、題名や yt（YouTube動画ID＝サムネ）がこちらになる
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
  // データの置き場（Supabase）。この2つが空のあいだは、お気に入り・記録はその端末の中だけに残り、
  // 募集掲示板は自分にしか見えない。鍵を入れると、ログインした人みんなで使えるようになる。
  supabase: {
    url: "https://sugmlhmtfaxdaamvzjcl.supabase.co",
    // 公開してよい鍵（publishable key）。秘密鍵（sb_secret_…）は絶対にここに書かない
    anonKey: "sb_publishable_A_vjs00dWbzMd2cerWgJ5g_xr_pMcg9"
  },
  // 旧・Discordログイン（clientIdが空のあいだは動かない）。Supabaseのログインに引っ越し済み
  auth: { clientId: "", requiredRoleIds: [], recheckDays: 3 },
  // RMCの合言葉。RMC会員だけが開けるようにする（ブライトアップとは料金が別なので、入口で分ける）
  //   合言葉を変えるときは、ターミナルで： printf '新しい合言葉' | shasum -a 256
  //   その結果を hash に入れる（合言葉そのものはコードに入らない）
  gate: {
    // ↓ 合言葉から作った値。合言葉そのものはここに書かない（公開リポジトリなので誰でも読めてしまう）
    hash: "5e61c4be05700bf762ddfd19e09f3985c4f196e2944a52ece0ed94ed3ef69ea9",
    lead: "RMCの会員だけが開けます",
    note: "合言葉は、入会のときのご案内に書いてあります"
  },
  community: [
    { kind: "discord", label: "Discord", url: "https://discord.com/channels/1400630282964701254", note: "質問・雑談・月報の提出はこちら", button: "Discordを開く" },
    { kind: "meta", label: "作業場（メタ作業会）", url: "https://metalife-space.onrender.com/", note: "黙々と作業しても、おしゃべりしながらでもOK。夜23:00から、1回30人まで。日程は決まり次第ここに載せます", button: "メタ空間に入る" }
  ]
};

// ブライトアップ掲示板の中身（ホームの「次のZoom・月報の締切」のすぐ下。出すものが無い日は枠ごと消える）
//   from〜until の間だけ出る。時刻も書ける。このファイルは誰でも読めるので、価格・Zoomのリンク・申込ページのURLは書かない
window.RMC.buBoard = {
  room: "1451556787399426098",   // bright-up説明会部屋。button を付けた投稿を出す前に、RMC生に見えるようにする
  posts: [
    { tag: "8期のお知らせ", title: "1/15（金）22:00\n予定を空けておいてください", from: "2026-12-30", until: "2027-01-12 14:59",
      body: "授業の時間に\nブライトアップ8期の説明会をします。\n4ヶ月かけて\nハンドメイドを仕事にする講座です。\n聞くだけでも大丈夫！\n詳しくは12日にお知らせします。" },
    { tag: "8期のお知らせ", title: "ブライトアップ8期の説明会\n1/15（金）22:00〜", from: "2027-01-12 15:00", until: "2027-01-12", button: "Discordのお知らせを見る",
      body: "いつもの授業のZoomで入れます。\n2月〜5月の4ヶ月で\n趣味から仕事に変える講座です。\n\n定員20名・審査制。\n募集はRMCの中からだけ！\n入会前個別相談受付は\n1/15〜1/19の5日間限定です。\n\n「子どもがいて時間がない」という方にも\n聞いてほしいです！\n詳しくはDiscordのお知らせを見てください。" },
    { tag: "8期のお知らせ", title: "子どもがいて\n時間がない方へ\n1/15（金）22:00〜", from: "2027-01-13", until: "2027-01-13", button: "Discordのお知らせを見る",
      body: "7期のジャム作家さんは\n子育てをしながら\n12月の売上50万円を達成！\n\n7期のポーチ作家 れれさんは\n12月の売上100万円を達成！\n\n時間がない中で どう動いてきたのか\nブライトアップ8期の説明会でお話しします。\n\nあさって 1/15（金）22:00〜\nいつもの授業のZoomです。\n顔出しなしで 聞くだけでも大丈夫！" },
    { tag: "8期のお知らせ", title: "ブライトアップ8期の説明会は\n1/15（金）22:00です", from: "2027-01-14", until: "2027-01-14", button: "Discordのお知らせを見る",
      body: "「対面では売れるのにネットでは売れない」\n「売れてきたけど頭打ち」\n「子どもがいて まとまった時間がない」\n「今年こそ本業にしたい」\n\nひとつでも当てはまる方は来てください！\nいつもの授業のZoomで入れます。\n顔出しなしで 聞くだけでも大丈夫！" },
    { tag: "8期のお知らせ", title: "今夜22:00\nブライトアップ8期の説明会です", from: "2027-01-15", until: "2027-01-15 22:59", button: "Discordのお知らせを見る",
      body: "いよいよ今夜です！\nいつもの授業のZoomで入れます。\n\nお子さんを寝かしつけながら\n耳だけの参加でも大丈夫！\n\n今夜22:00 お待ちしています！" },
    { tag: "8期 募集中", title: "募集が始まりました！", from: "2027-01-15 23:00", until: "2027-01-16 11:59", deadline: "2027-01-19", button: "申込ページのご案内を見る",
      body: "ブライトアップ8期の受付は\n1/19（火）23:59まで。\n申込ページはDiscordから見られます。" },
    { tag: "8期 募集中", title: "オンライン売上ほぼゼロ\n→ 3ヶ月で約58万円\n夏子さん", from: "2027-01-16 12:00", until: "2027-01-19", deadline: "2027-01-19", button: "申込ページのご案内を見る",
      body: "革小物の作家さんです。\n思い切ってアカウントを作り直して\n0からのスタート！\nそこから3ヶ月で ここまで伸びました。\n対談の動画はYouTubeにあります。\n\nブライトアップ8期の受付は\n1/19（火）23:59まで。\n申込ページもDiscordから見られます。" }
  ],
  // 対談：YouTubeに公開したら1行足す。いちばん新しい1本だけ出る。名前は本名ではなく、RMCのDiscordの名前
  talks: [
    { title: "7期 tomomiさん（vetelnova）\nの対談がアップされました！", url: "https://youtu.be/-qJ9Dd9EFww", yt: "-qJ9Dd9EFww", from: "2026-12-29" }
  ]
};

// 新しく入った期の「最初にやること」（first.js）。ホームのいちばん上に、until の日まで出る。次の期は、この中身を書き換える
//   id … 期ごとに変える（押した印が前の期と混ざらないように）／since … この日より前にDiscordへ日報・月報を出している人には出さない
//   notes … 4つの下に出す補足。from・until を付けると、その間だけ出る
window.RMC.firstSteps = {
  id: "5ki", term: "5期", until: "2027-01-10", since: "2026-12-25",
  due: "2027-01-04 22:00", dueText: "1/4（月）22:00の入会説明会までで大丈夫です", lateText: "まだの方は、今からで大丈夫です",
  steps: [
    { title: "Discordの名前を変える", small: "あだ名＋ショップ名（例：はな｜dolloi）",
      how: ["Discordの右下の、自分のアイコンを押す", "「プロフィールを編集」を押す", "「表示名」を、あだ名＋ショップ名に変える", "「自己紹介」の欄に②も入れて、保存する"] },
    { title: "プロフィールにお店のURLを入れる", small: "①と同じ画面の「自己紹介」の欄です",
      body: "InstagramとショップのURLを入れてください。お名前を押すだけで、お互いのお店を見に行けるようになります。ショップは、お持ちの方だけで大丈夫です。",
      copy: "Instagram：https://www.instagram.com/\nショップ：https://", copyLabel: "書く形をコピーする" },
    { title: "自己紹介を書く", small: "Discordの「自己紹介部屋」に書きます",
      body: "ほかの方の投稿を参考にして大丈夫です。", button: "自己紹介部屋へ", room: "1400791200625328160" },
    { title: "入会アンケートに答える", small: "お名前を変えたあとに答えてください",
      body: "お名前は、お申し込みの時と同じお名前（本名）で書いてください。\n「ユーザーID」は、Discordの右下の自分のアイコンを押すと、名前の下に出る英数字です。\nアカウント添削部屋に入りたい方は「参加」を選んでください。",
      button: "アンケートに答える", url: "https://forms.gle/p2jxUdS6eePemKCTA" }
  ],
  notes: [
    { text: "アンケートに答えてくださった方から、順番に売上別の部屋へご案内します。1週間ほどかかることがあります。" },
    { text: "クラス分けは、1/3（日）12:00に発表します。それまでは、この4つだけで大丈夫です。", until: "2027-01-03 11:29" },
    { text: "年末年始でお忙しい方は、落ち着いてからゆっくりで大丈夫です。", until: "2027-01-04 22:00" }
  ],
  thanks: "1/4（月）22:00の入会説明会でお待ちしています", thanksLate: "売上別の部屋へのご案内まで、少しお待ちください"
};
