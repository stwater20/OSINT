import { readFileSync } from "node:fs";
import { sources, topics } from "./catalog.mjs";
export const questions = readFileSync("questions.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [topic, slug, title, answer, example, keywords, order] =
      line.split("|");
    const tools = sources.filter((r) => r.topic === topic);
    const group = tools[0]?.group;
    if (
      !tools.length ||
      !/^[a-z0-9-]+$/.test(slug) ||
      !answer ||
      !example ||
      !keywords ||
      !title.endsWith("？") ||
      order.split(" ").some((id) => !tools.some((r) => r.id === id))
    )
      throw Error(line);
    return {
      topic,
      slug,
      title,
      answer,
      example,
      group,
      keywords: keywords.split(" "),
      ids: order.split(" "),
    };
  });
if (
  questions.length !== topics.length ||
  ["topic", "slug", "title"].some(
    (k) => new Set(questions.map((q) => q[k])).size !== topics.length,
  )
)
  throw Error("Missing or duplicate topic page");
export const intents = questions.map(
  ({ topic, slug, title, keywords, ids }) => ({
    topic,
    slug,
    title,
    keywords,
    ids,
  }),
);
// Narrow everyday requests that can be answered more precisely than a whole category.
const shortcuts = [
  [
    "電話號碼 陌生來電 查電話 詐騙電話 來電辨識 誰打來的 電話查詢 來電顯示",
    "ref79 ref10_1 ref74 ref10_20",
  ],
  [
    "信箱外洩 個資外洩 我的email外洩 我的信箱有沒有外洩 外洩查詢",
    "ref1_25 ref207",
  ],
  [
    "釣魚連結 網站詐騙 詐騙網站 網址安全 網址是不是詐騙 釣魚網站 假網站 網站安全",
    "ref13 ref2_65 ref14 ref74",
  ],
  [
    "詐騙簡訊 信用卡詐騙 簡訊詐騙 反詐騙 假投資 詐騙集團 165",
    "ref74 ref9 ref151",
  ],
  ["車身號碼 vin 車身編號", "ref14_1 ref14_3 ref97"],
  ["台灣假消息 假新聞查證 轉傳訊息 LINE查證", "ref149 ref150 ref151 factcheck"],
  [
    "找人 查詢這個人 查人名 查作者 同名作者",
    "ref60 ref61 ref62 ref65 openalex",
  ],
  ["以太坊 eth 以太幣", "ref23_12 ref165 ref23_10"],
  ["比特幣 btc", "ref157 ref158 ref23_10"],
  ["solana", "ref159 ref160"],
  ["instagram廣告 臉書廣告 fb廣告 ig廣告", "ref42 ref51"],
  ["ig instagram", "ref50 ref42 ref51"],
  ["youtube影片", "ref38 ref5_72 invid"],
  ["商船 船名 船隻 船舶", "ref99 ref98 ports ref14_15 ref14_18"],
  ["信用卡 盜刷 信用卡詐騙", "ref74"],
  ["車牌 車型", "ref14_6 ref14_3"],
  ["商品認證 美國產品認證 fccid", "ref12_15"],
  ["歷史航班 班機紀錄", "ref14_9 ref96"],
  ["氣象衛星 雲圖動畫 颱風路徑", "ref15_24 nasa weather"],
  ["照片憑證 內容憑證", "ref5_48 credentials c2pa"],
  ["查航班 飛機延誤 班機延誤 航班取消", "ref96 iata airports"],
  ["查IP IP地址 ip位址 IP分配", "ref29 ref32 ref33"],
  ["MAC位址 網卡廠商", "ref31 ref30"],

  [
    "勞基法 違法雇主 加班費 欠薪 慣老闆 勞動裁罰 勞動法令 違反勞工 勞檢 公司被罰 雇主開罰 公司開罰 公司違規 公司被開罰 公司有沒有被開罰 公司有沒有違法",
    "labor business laws judgment",
  ],
  ["統一編號 公司統編 公司有沒有登記 這家公司是否合法 合法公司", "business"],
  ["台股財報 台灣財報 公司財報 重大訊息 月營收 上市櫃", "mops"],
  ["商標註冊 商標查詢 商標被註冊 品牌註冊 商標有沒有 商標是否", "mark brands"],
  ["台灣專利 專利查詢", "patent gpatent"],
  ["液化 土壤液化", "soil quake"],
  ["水庫 水情 缺水 蓄水量", "water weather"],
  ["震央 剛剛地震 地震報告 地震規模 地震幾級 地震了", "quake usgs"],
  ["空氣品質 空汙 空污 pm2.5 霧霾", "air"],
  ["郵遞區號 郵遞區碼", "post"],
  ["地號 地籍 門牌查 土地位置", "land"],
  ["看醫生 附近診所 健保 診所 藥局 特約醫院", "nhi"],
  ["商品召回 電器召回 被召回", "recall"],
  ["古蹟 古蹟查詢 歷史建築", "heritage"],
  ["通膨 物價 薪資漲幅 平均薪資 消費者物價", "economy ilostat"],
  ["法規查詢 法條 法律條文", "laws"],
  ["申辦 申請戶籍 戶籍謄本", "gov"],
  ["影片來源 影片出處 影片真假 以影片搜影片", "invid vlc lens"],
  ["ai生成 ai照片 ai圖片 ai合成", "credentials c2pa exif"],
  ["老照片在哪裡拍 照片在哪裡拍 哪裡拍的", "lens streetview osm"],
  ["衛星雲圖 雲量 看雲層", "nasa copernicus"],
  ["公報 政府公告", "gazette bill"],
];
export const directIntents = shortcuts.map(([terms, order]) => {
  const ids = order.split(" ");
  const topic = sources.find((r) => r.id === ids[0]).topic;
  if (ids.some((id) => !sources.some((r) => r.id === id))) throw Error(order);
  return { topic, keywords: terms.split(" "), ids };
});
