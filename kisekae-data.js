// きせかえのお店
// -----------------------------------------------------------------------------
// 服の絵はメタ空間（Space）にあるものを、そのまま見せています。
// いまある10着はぜんぶ無料です。ここに足すのは「これから作る新しい服」だけ。
//
//   { id:"sakura_coat", label:"さくらのコート", folder:"outfits/sakura_coat", price:500 }
//     id     … Space の outfits.js に足したID
//     label  … 画面に出す名前
//     folder … 絵が入っているフォルダ（Space の public/avatar-illustration/ の下）
//     price  … ねだん（ポイント）
//
// 新しい服を出すときの順番:
//   1. Space に絵とIDを足す       (public/avatar-illustration/outfits/<ID>/ と outfits.js)
//   2. Space で鍵をかける         (public/outfit-locks.js の LOCKED_OUTFITS に <ID> を足す)
//   3. ここ（items）に1行足す     ← ねだんを決める場所
//
// 1と2は絵を入れる作業なので、絵ができたら一緒にやります。
// ねだんを変えたい・売るのをやめたいだけなら、3だけを直してください。
// -----------------------------------------------------------------------------
window.RMCKisekae = {
  // メタ空間の場所（絵もここから見せています）
  space: "https://metalife-space.onrender.com",

  // 持っているポイント。いまは仮の数字です。
  // あとで「日報を出したら貯まる」などにつなぐときは、ここを変えます。
  points: 0,

  // いまある服。ぜんぶ無料。
  free: [
    { id: "lavender",       label: "ラベンダーニット",       folder: "body" },
    { id: "mint",           label: "ミントパーカー",         folder: "outfits/mint" },
    { id: "cream_cardigan", label: "クリームカーディガン",   folder: "outfits/cream_cardigan" },
    { id: "sky_overalls",   label: "水色シャツとサロペット", folder: "outfits/sky_overalls" },
    { id: "coral_dress",    label: "コーラルワンピース",     folder: "outfits/coral_dress" },
    { id: "white_plaid",    label: "白シャツとチェックパンツ", folder: "outfits/white_plaid" },
    { id: "olive_jacket",   label: "オリーブジャケット",     folder: "outfits/olive_jacket" },
    { id: "pink_sweatshirt",label: "ピンクスウェット",       folder: "outfits/pink_sweatshirt" },
    { id: "navy_knit",      label: "紺のケーブルニット",     folder: "outfits/navy_knit" },
    { id: "yellow_raincoat",label: "黄色のレインコート",     folder: "outfits/yellow_raincoat" }
  ],

  // ポイントで買う服。ここがねだんを決める場所です。
  // 売るのをやめたいときは、その行を消すか、行の先頭に // を付けます。
  items: [
    // ↓ 新しい服ができたら、この形で1行足します（いまは例として止めてあります）
    // { id: "sakura_coat", label: "さくらのコート", folder: "outfits/sakura_coat", price: 500 },
  ]
};
