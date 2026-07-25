import type { Cover } from "./types";

export const seedCovers: Cover[] = [
  ["61a3847fc9d6793ec50e0e65","正面连接","正面连接编辑部","社会","zhengmian","#a94f43","NO. 001",2021,"克制的米色、留白和六边形结构，让复杂议题有了安静的入口。"],
  ["6666bf8794977a26ef594cd5","小豆园子","小豆园子","生活","xiaodou","#e65f2f","NO. 002",2024,"像一张正在播放的手作海报，撞色边框把日常聊天变得活泼。"],
  ["689a1c1616cbfc56f6893235","小天章","章泽天与朋友们","生活","xiaotianzhang","#e9b42a","NO. 003",2025,"极简人像与高饱和文字形成一本独立杂志般的视觉张力。"],
  ["5e280faa418a84a0461f9ad8","日谈公园","李志明、冯广健、小日","生活","ritan","#d64232","NO. 004",2016,"一枚像城市公园指示牌的经典标识，简单、热闹，又很耐看。"],
  ["5e280faa418a84a0461f9bfb","展开讲讲","洞姐、康堤、王总","文化","zhankai","#6f4bb8","NO. 005",2020,"大胆的手写字体和明亮底色，把“聊天”直接变成一种视觉动作。"],
  ["5e285247418a84a046271f33","日谈物语","冯广健、李淼、小日","叙事","ritan-story","#7e302a","NO. 006",2018,"复古剧场感的构图，像一张从旧书里掉出来的悬疑节目单。"],
  ["5e280fb8418a84a0461fd076","不合时宜","若含、Qing、不合时宜团队","社会","buhe","#24636c","NO. 007",2019,"旧报纸般的绿与黑，在规整方形里保留了一点故意的不合时宜。"],
  ["5e2831ed418a84a046231c00","声东击西","声动活泼","社会","shengdong","#e44538","NO. 008",2016,"强烈几何与高识别度红色，让全球议题看上去像一封航空信。"],
  ["5e4ee557418a84a0466737b7","忽左忽右","JustPod","文化","huzuo","#111111","NO. 009",2018,"黑白文字构成方向感，像一枚永远在重新校准坐标的印章。"],
  ["5e7bab45418a84a0460b58f6","跳岛FM","跳岛编辑部","文化","tiaodao","#306b58","NO. 010",2020,"文学、海岛和跳跃感被压进一枚小小方图，像一张远方寄来的邮票。"],
  ["5e4515bd418a84a046e2b11a","文化有限","大壹、星光、超哥","文化","wenhua","#5362a4","NO. 011",2019,"冷静的排版让“有限”成为边界，也让每次阅读与谈话有了余地。"],
  ["5e74da7f418a84a046fc6139","宇宙乘客","小姨小姨","生活","passenger","#5176bd","NO. 012",2020,"柔软的蓝与具象图形，把私人表达包裹成一张宇宙登机牌。"],
].map(([id,title,author,category,slug,accent,issue,year,note]) => ({
  id: id as string, title: title as string, author: author as string,
  category: category as Cover["category"], image: `/covers/${slug}.jpg`, accent: accent as string,
  issue: issue as string, year: year as number, url: `https://www.xiaoyuzhoufm.com/podcast/${id}`, note: note as string,
}));

export const seedYearById = Object.fromEntries(seedCovers.map((cover) => [cover.id, cover.year]));
