CREATE TABLE podcasts (id TEXT PRIMARY KEY,title TEXT NOT NULL,author TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',category TEXT,url TEXT NOT NULL,discovered_at TEXT NOT NULL,refreshed_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'candidate');
CREATE TABLE podcast_images (podcast_id TEXT PRIMARY KEY,url TEXT NOT NULL,source_type TEXT NOT NULL DEFAULT 'public_page',width INTEGER,height INTEGER,format TEXT,verified_at TEXT NOT NULL,is_valid INTEGER NOT NULL DEFAULT 1);
CREATE TABLE curations (podcast_id TEXT PRIMARY KEY,is_published INTEGER NOT NULL DEFAULT 0,issue TEXT,category TEXT,design_note TEXT NOT NULL DEFAULT '',accent TEXT NOT NULL DEFAULT '#b74735',sort_order INTEGER NOT NULL DEFAULT 9999,published_at TEXT);
CREATE TABLE featured_covers (slot INTEGER PRIMARY KEY CHECK(slot BETWEEN 1 AND 4),podcast_id TEXT NOT NULL UNIQUE);
CREATE TABLE volumes (id TEXT PRIMARY KEY,volume_number INTEGER UNIQUE,title TEXT NOT NULL,introduction TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),is_visible INTEGER NOT NULL DEFAULT 1,published_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE volume_members (volume_id TEXT NOT NULL,podcast_id TEXT NOT NULL,position INTEGER NOT NULL,featured_slot INTEGER CHECK(featured_slot BETWEEN 1 AND 4),PRIMARY KEY(volume_id,podcast_id),UNIQUE(volume_id,position),UNIQUE(volume_id,featured_slot));
CREATE TABLE site_settings (key TEXT PRIMARY KEY,value TEXT);

INSERT INTO curations(podcast_id,is_published) VALUES
('61a3847fc9d6793ec50e0e65',0),
('6666bf8794977a26ef594cd5',0),
('689a1c1616cbfc56f6893235',0),
('5e280faa418a84a0461f9ad8',0),
('5e280faa418a84a0461f9bfb',0),
('5e285247418a84a046271f33',0),
('5e280fb8418a84a0461fd076',0),
('5e2831ed418a84a046231c00',0),
('5e4ee557418a84a0466737b7',0),
('5e7bab45418a84a0460b58f6',0),
('5e4515bd418a84a046e2b11a',0),
('5e74da7f418a84a046fc6139',0);

INSERT INTO podcasts(id,title,author,description,category,url,discovered_at,refreshed_at,status) VALUES('live-current-cover','数据库当前封面','当前主播','','字体为主','https://www.xiaoyuzhoufm.com/podcast/live-current-cover','2026-07-27T00:00:00.000Z','2026-07-27T00:00:00.000Z','published');
INSERT INTO podcast_images(podcast_id,url,source_type,verified_at,is_valid) VALUES('live-current-cover','https://image.xyzcdn.net/live-current-cover.jpg','admin_url','2026-07-27T00:00:00.000Z',1);
INSERT INTO curations(podcast_id,is_published,category,design_note,accent,sort_order,published_at) VALUES('live-current-cover',1,'字体为主','只应由数据库首屏渲染','#123456',1,'2026-07-27T00:00:00.000Z');
INSERT INTO volumes(id,volume_number,title,introduction,status,is_visible,published_at,created_at,updated_at) VALUES('live-volume',1,'数据库当前卷','只应由数据库卷页渲染','published',1,'2026-07-27T00:00:00.000Z','2026-07-27T00:00:00.000Z','2026-07-27T00:00:00.000Z');
INSERT INTO volume_members(volume_id,podcast_id,position,featured_slot) VALUES('live-volume','live-current-cover',1,1);
INSERT INTO site_settings(key,value) VALUES('current_volume_id','live-volume');
