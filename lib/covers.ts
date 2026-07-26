import type { Cover } from "./types";

export const seedCovers: Cover[] = [
  ["61a3847fc9d6793ec50e0e65","正面连接","正面连接编辑部","字体为主","zhengmian","#a94f43","NO. 001",2021,"六边形把标题稳稳框住，米色底几乎不用力，留白替严肃议题挡掉了压迫感。"],
  ["6666bf8794977a26ef594cd5","小豆园子","小豆园子","插画手绘","xiaodou","#e65f2f","NO. 002",2024,"撞色边框先跳出来，手作质感的图形随后跟上，整张图有种正在被翻动的热闹。"],
  ["689a1c1616cbfc56f6893235","小天章","章泽天与朋友们","影像人像","xiaotianzhang","#e9b42a","NO. 003",2025,"人像占满画面，文字压到边缘，取舍很果断，也是这册里最像独立杂志的一枚。"],
  ["5e280faa418a84a0461f9ad8","日谈公园","李志明、冯广健、小日","图形符号","ritan","#d64232","NO. 004",2016,"标识做成公园指示牌的样子，色块干脆，十年过去仍然一眼能认出来。"],
  ["5e280faa418a84a0461f9bfb","展开讲讲","洞姐、康堤、王总","字体为主","zhankai","#6f4bb8","NO. 005",2020,"手写字撑满明亮底色，看的人几乎能听见语气，聊天的动作被直接画了出来。"],
  ["5e285247418a84a046271f33","日谈物语","冯广健、李淼、小日","插画手绘","ritan-story","#7e302a","NO. 006",2018,"暗红压住整体，绘制的细节藏进阴影，悬疑感是构图给的，不是文字给的。"],
  ["5e280fb8418a84a0461fd076","不合时宜","若含、Qing、不合时宜团队","字体为主","buhe","#24636c","NO. 007",2019,"墨绿配黑本该沉闷，规整方形里偏偏留了点故意的错位，名字算是说到做到。"],
  ["5e2831ed418a84a046231c00","声东击西","声动活泼","图形符号","shengdong","#e44538","NO. 008",2016,"几何切分加上高饱和红，识别度优先于精致，缩到很小也不会认错。"],
  ["5e4ee557418a84a0466737b7","忽左忽右","JustPod","字体为主","huzuo","#111111","NO. 009",2018,"只有黑白与文字排布，方向感全靠字距和错行做出来，克制得近乎固执。"],
  ["5e7bab45418a84a0460b58f6","跳岛FM","跳岛编辑部","图形符号","tiaodao","#306b58","NO. 010",2020,"岛屿被简化成几块色形，绿调压得很低，文学节目少见这样轻盈的处理。"],
  ["5e4515bd418a84a046e2b11a","文化有限","大壹、星光、超哥","字体为主","wenhua","#5362a4","NO. 011",2019,"排版冷静到几乎没有情绪，「有限」于是成了一条边界，而不是一句自谦。"],
  ["5e74da7f418a84a046fc6139","宇宙乘客","小姨小姨","插画手绘","passenger","#5176bd","NO. 012",2020,"柔蓝配具象小图形，很私人的表达被包成一张票，看着就想收进册子里。"],
].map(([id,title,author,category,slug,accent,issue,year,note]) => ({
  id: id as string, title: title as string, author: author as string,
  category: category as Cover["category"], image: `/covers/${slug}.jpg`, accent: accent as string,
  issue: issue as string, year: year as number, url: `https://www.xiaoyuzhoufm.com/podcast/${id}`, note: note as string,
}));

export const seedYearById = Object.fromEntries(seedCovers.map((cover) => [cover.id, cover.year]));
