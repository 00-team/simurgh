
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

create table contents (
    id integer primary key not null,
    project integer not null references projects(id) on delete cascade,
    item_id integer not null,
    html text not null default '',
    data text not null default '[]',
    updated_at integer not null default 0,
    created_at integer not null
);

drop table users;

CREATE TABLE users (
    id integer primary key not null,
    phone text not null unique,
    name text not null default '',
    token text,
    admin boolean not null default false,
    banned boolean not null default false
);

insert into users(phone, name, admin) values ('1', '007', true);
insert into users(phone, name) values ('2', 'saied');
insert into users(phone, name, admin) values ('3', 'sadra', true);

create index idx_users_phone on users(phone);

alter table projects rename column user to owner;
alter table projects add column storage_limit_mg integer not null default 1024;
alter table projects add column subscription_until integer not null default 0;

create index idx_projects_owner on projects(owner);

create table project_members (
    project integer not null references projects(id) on delete cascade,
    user integer not null references users(id) on delete cascade,
    primary key(project, user)
) without rowid;

create index idx_project_members_user on project_members(user);


CREATE TABLE records_new (
    id integer primary key not null,
    project integer not null references projects(id) on delete cascade,
    salt text not null,
    size integer not null,
    kind integer not null,

    tag text not null default 'none',
    duration double not null default 0,
    has_m3u8 boolean not null default false,
    width integer not null default 0,
    height integer not null default 0,

    usage_count integer not null default 0,
    external_usage boolean not null default false,

    created_at integer not null
);

INSERT INTO records_new (id, project, salt, size, created_at, kind)
    SELECT id, project, salt, size, created_at, 0 FROM records;

DROP TABLE records;
ALTER TABLE records_new RENAME TO records;

create index idx_records_tag on records(tag);
create index idx_records_project on records(project);

create table record_blog_usage (
    record integer not null references records(id) on delete cascade,
    blog integer not null references blogs(id) on delete cascade,
    primary key(blog, record)
) without rowid;

create table record_content_usage (
    record integer not null references records(id) on delete cascade,
    content integer not null references contents(id) on delete cascade,
    primary key(content, record)
) without rowid;


-- record blog triggers
CREATE TRIGGER record_blog_usage_ai
AFTER INSERT ON record_blog_usage
BEGIN UPDATE records SET usage_count = usage_count + 1 WHERE id = NEW.record; END;

CREATE TRIGGER record_blog_usage_ad
AFTER DELETE ON record_blog_usage
BEGIN UPDATE records SET usage_count = usage_count - 1 WHERE id = OLD.record; END;

-- record content triggers
CREATE TRIGGER record_content_usage_ai
AFTER INSERT ON record_content_usage
BEGIN UPDATE records SET usage_count = usage_count + 1 WHERE id = NEW.record; END;

CREATE TRIGGER record_content_usage_ad
AFTER DELETE ON record_content_usage
BEGIN UPDATE records SET usage_count = usage_count - 1 WHERE id = OLD.record; END;


update projects set
    blog_count = (select count(*) from blogs where project = projects.id),
    blog_tag_count = (select count(*) from blog_tags where project = projects.id),
    blog_category_count = (select count(*) from blog_categories where project = projects.id),
    record_count = (select count(*) from records where project = projects.id),
    storage = COALESCE((select SUM(size) from records where project = projects.id), 0)
;

--- projects triggers

CREATE TRIGGER projects_blog_count_ai
AFTER INSERT ON blogs
BEGIN UPDATE projects SET blog_count = blog_count + 1 WHERE id = NEW.project; END;

CREATE TRIGGER projects_blog_count_ad
AFTER DELETE ON blogs
BEGIN UPDATE projects SET blog_count = blog_count - 1 WHERE id = OLD.project; END;


CREATE TRIGGER projects_record_count_ai
AFTER INSERT ON records
BEGIN UPDATE projects SET
    record_count = record_count + 1,
    storage = storage + NEW.size
WHERE id = NEW.project; END;

CREATE TRIGGER projects_record_count_ad
AFTER DELETE ON records
BEGIN UPDATE projects SET 
    record_count = record_count - 1,
    storage = storage - OLD.size
WHERE id = OLD.project; END;


CREATE TRIGGER projects_blog_tag_count_ai
AFTER INSERT ON blog_tags
BEGIN UPDATE projects SET blog_tag_count = blog_tag_count + 1 WHERE id = NEW.project; END;

CREATE TRIGGER projects_blog_tag_count_ad
AFTER DELETE ON blog_tags
BEGIN UPDATE projects SET blog_tag_count = blog_tag_count - 1 WHERE id = OLD.project; END;


CREATE TRIGGER projects_blog_category_count_ai
AFTER INSERT ON blog_categories 
BEGIN UPDATE projects SET blog_category_count = blog_category_count + 1 WHERE id = NEW.project; END;

CREATE TRIGGER projects_blog_category_count_ad
AFTER DELETE ON blog_categories
BEGIN UPDATE projects SET blog_category_count = blog_category_count - 1 WHERE id = OLD.project; END;

--- end

PRAGMA foreign_key_check;

COMMIT;


create table blogs_new (
    id integer primary key not null,
    slug text not null,
    project integer not null references projects(id) on delete cascade,
    category integer not null references blog_categories(id) on delete cascade,
    author integer references users(id) on delete set null,
    created_at integer not null,
    updated_at integer not null default 0,
    publish_at integer,
    title text not null default '',
    detail text not null default '',
    table_of_content text not null default '[]',
    html text not null default '',
    data text not null default '[]',
    read_time integer not null default 0,
    thumbnail integer references records(id) on delete set null,
    thumbnail_url text,
    unique(slug, project)
);

insert into blog_categories(slug, project, label)
    select 'default', id, 'پیشفرض' from projects;

delete from blogs where project is null;

update blogs set publish_at = created_at where publish_at is null and status == 1;
update blogs set category = (
    select id from blog_categories
    where project = blogs.project limit 1
);

INSERT INTO blogs_new (
    id, slug, category, project, author, created_at, updated_at,
    publish_at, title, detail, html, data, read_time, thumbnail_url
) SELECT 
    id, slug, category, project, author, created_at, updated_at,
    publish_at, title, detail, html, data, read_time, thumbnail
FROM blogs;

DROP TABLE blogs;
ALTER TABLE blogs_new RENAME TO blogs;

create index idx_blog_tag_tag on   blog_tag(tag);
create index idx_blogs_category on blogs(category);
create index idx_blogs_project on  blogs(project);
create index idx_blogs_author on   blogs(author);
create index idx_blogs_title on    blogs(title);
create index idx_blogs_slug on     blogs(slug);

create index idx_blog_categories_slug on     blog_categories(slug);
create index idx_blog_categories_label on    blog_categories(label);
create index idx_blog_categories_project on  blog_categories(project);

create index idx_blog_tags_project on  blog_tags(project);
create index idx_blog_tags_slug on     blog_tags(slug);
create index idx_blog_tags_label on    blog_tags(label);

CREATE VIEW blog_items AS SELECT 
    id, slug, project, category, author, created_at, updated_at,
    publish_at, title, detail, read_time, thumbnail, thumbnail_url
FROM blogs;

PRAGMA foreign_key_check;

CREATE TRIGGER blogs_clear_thumbnail_url
BEFORE DELETE ON records
BEGIN UPDATE blogs SET thumbnail_url = NULL WHERE thumbnail = OLD.id; END;


CREATE TRIGGER blog_tags_count_ai
AFTER INSERT ON blog_tag
BEGIN UPDATE blog_tags SET count = count + 1 WHERE id = NEW.tag; END;

CREATE TRIGGER blog_tags_count_ad
AFTER DELETE ON blog_tag
BEGIN UPDATE blog_tags SET count = count - 1 WHERE id = OLD.tag; END;


create trigger if not exists blogs_category_count_insert
after insert on blogs begin
    update blog_categories set count = count + 1 where id = new.category;
end;

create trigger if not exists blogs_category_count_delete
after delete on blogs begin
    update blog_categories set count = count - 1 where id = old.category;
end;

create trigger if not exists blogs_category_count_update
after update of category on blogs
when old.category is not new.category begin
    update blog_categories set count = count - 1 where id = old.category;
    update blog_categories set count = count + 1 where id = new.category;
end;

update blog_categories set
    count = (select count(*) from blogs where category = blog_categories.id)
;

create trigger blogs_thumbnail_update
after update of thumbnail on blogs
when old.thumbnail is not new.thumbnail
begin
    delete from record_blog_usage
    where blog = old.id and record = old.thumbnail;

    insert or ignore into record_blog_usage (record, blog)
    select new.thumbnail, new.id where new.thumbnail is not null;
end;

begin;

INSERT INTO records (project, salt, size, created_at, kind)
    SELECT project, thumbnail_url, 0, unixepoch(), 0
    FROM blogs
    WHERE thumbnail_url IS NOT NULL AND thumbnail_url <> '';


UPDATE blogs SET
    thumbnail = r.id,
    thumbnail_url = '/simurgh-record/' || blogs.project
        || '/' || substr(r.salt, 1, 2)
        || '/' || r.id || '-' || r.salt || '.webp'
    FROM records r
    WHERE r.project = blogs.project
        AND r.salt = blogs.thumbnail_url
        AND blogs.thumbnail_url IS NOT NULL AND blogs.thumbnail_url <> '';

COMMIT;

