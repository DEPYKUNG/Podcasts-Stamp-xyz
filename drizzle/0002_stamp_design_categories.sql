-- 分类维度迁移：题材（文化/生活/社会/叙事）→ 设计语言（字体为主/图形符号/插画手绘/影像人像）
-- 旧值无法自动推导，先按 seed 的 12 条精确改写，其余仍持旧值的记录兜底到「字体为主」，待 /admin 逐条复核。
UPDATE curations SET category = '字体为主' WHERE podcast_id IN ('61a3847fc9d6793ec50e0e65','5e280faa418a84a0461f9bfb','5e280fb8418a84a0461fd076','5e4ee557418a84a0466737b7','5e4515bd418a84a046e2b11a');--> statement-breakpoint
UPDATE curations SET category = '图形符号' WHERE podcast_id IN ('5e280faa418a84a0461f9ad8','5e2831ed418a84a046231c00','5e7bab45418a84a0460b58f6');--> statement-breakpoint
UPDATE curations SET category = '插画手绘' WHERE podcast_id IN ('6666bf8794977a26ef594cd5','5e285247418a84a046271f33','5e74da7f418a84a046fc6139');--> statement-breakpoint
UPDATE curations SET category = '影像人像' WHERE podcast_id IN ('689a1c1616cbfc56f6893235');--> statement-breakpoint
UPDATE curations SET category = '字体为主' WHERE category IN ('文化','生活','社会','叙事');--> statement-breakpoint
UPDATE podcasts SET category = (SELECT category FROM curations WHERE curations.podcast_id = podcasts.id) WHERE category IN ('文化','生活','社会','叙事') AND EXISTS (SELECT 1 FROM curations WHERE curations.podcast_id = podcasts.id);--> statement-breakpoint
UPDATE podcasts SET category = '字体为主' WHERE category IN ('文化','生活','社会','叙事');
