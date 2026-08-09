UPDATE volumes
SET introduction = '收录中文播客里那些让人眼前一亮、值得多看几眼的封面。',
    updated_at = datetime('now')
WHERE introduction = '收录小宇宙上那些让人眼前一亮，想要多看几眼的播客封面。';
