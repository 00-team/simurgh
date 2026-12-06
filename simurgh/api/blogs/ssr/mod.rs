use actix_web::get;
use actix_web::web::{Data, Json, Path, Query};
use cercis::prelude::*;
use sqlx::SqlitePool;
use std::collections::{HashMap, HashSet};

use crate::models::blog::{Blog, BlogCategory, BlogItem, BlogTag};
use crate::models::project::Project;
use crate::models::{AppErr, Jorp, JsonStr};
use crate::state::SimurghDb;

mod render;
use render::{BlogCard, NextIcon, PastIcon};

async fn get_cats(
    pid: i64, cats: impl Iterator<Item = i64>, pool: &SqlitePool,
) -> HashMap<i64, BlogCategory> {
    let cat_ids = HashSet::<i64>::from_iter(cats);
    if cat_ids.is_empty() {
        return Default::default();
    }

    let cat_ids = JsonStr(cat_ids);
    let cats = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where project = ? and id IN
            (SELECT value FROM json_each(?))",
        pid, cat_ids
    }
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    let mut out = HashMap::with_capacity(cats.len());
    for c in cats {
        out.insert(c.id, c);
    }
    out
}

#[derive(serde::Deserialize, utoipa::IntoParams)]
struct BlogSsrListInput {
    #[param(example = 0)]
    page: u32,
    tag: Option<i64>,
    category: Option<i64>,
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct BlogItemCat {
    blog: BlogItem,
    category: BlogCategory,
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct BlogSsrListResult {
    blogs: Vec<BlogItemCat>,
    category: Option<BlogCategory>,
    tag: Option<BlogTag>,
    html: String,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), BlogSsrListInput),
    responses((status = 200, body = BlogSsrListResult))
)]
/// Ssr List
#[get("/ssr/")]
async fn r_list(
    project: Project, q: Query<BlogSsrListInput>, db: Data<SimurghDb>,
) -> Jorp<BlogSsrListResult> {
    let now = nest::sys_now() as i64;
    let offset = q.page * 32;
    let blogs = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where project = ?1 AND publish_at < ?2
            and (?4 is null or category like ?4)
            and (?5 is null or id in (select blog from blog_tag where tag = ?5))
            order by id desc limit 32 offset ?3",
        project.id, now, offset, q.category, q.tag
    }
    .fetch_all(&db.sql)
    .await?;

    let cats =
        get_cats(project.id, blogs.iter().map(|b| b.category), &db.sql).await;
    let blogs_it =
        blogs.iter().filter_map(|b| cats.get(&b.category).map(|c| (b, c)));

    let category = if let Some(id) = q.category {
        sqlx::query_as! {
            BlogCategory,
            "select * from blog_categories where project = ? and id = ?",
            project.id, id
        }
        .fetch_optional(&db.sql)
        .await?
    } else {
        None
    };

    let tag = if let Some(id) = q.tag {
        sqlx::query_as! {
            BlogTag,
            "select * from blog_tags where project = ? and id = ?",
            project.id, id
        }
        .fetch_optional(&db.sql)
        .await?
    } else {
        None
    };

    let mut pages = 0u32;
    let mut pvec = Vec::<u32>::with_capacity(5);

    if blogs.len() >= 32 {
        let count = sqlx::query! {
            r#"select COUNT(*) as "count!: i64" from blogs where
                project = ?1 AND publish_at < ?2
                and (?3 is null or category = ?3)
                and (?4 is null or id in (select blog from blog_tag where tag = ?4))"#,
            project.id, now, q.category, q.tag
        }
        .fetch_one(&db.sql)
        .await?;

        pages = (count.count / 32) as u32;
        if q.page > 2 {
            pvec.push(q.page - 2)
        }
        if q.page > 1 {
            pvec.push(q.page - 1)
        }
        if pages > 0 {
            pvec.push(q.page);
        }
        if q.page + 1 < pages {
            pvec.push(q.page + 1)
        }
        if q.page + 2 < pages {
            pvec.push(q.page + 2)
        }
    }

    let result = rsx! {
        section {
            class: "simurgh--blogs",
            ul {
                class: "simurgh--blogs__list",

                for (blog, cat) in blogs_it.clone() {
                    li {
                        class: "simurgh--blogs__item",
                        BlogCard { cat: cat, blog: &blog }
                    }
                }
            }
        }
        section {
            class: "simurgh--pagination",
            if q.page > 0 {
                a {
                    class: "ends",
                    href: "?page={q.page - 1}",
                    PastIcon {}
                }
            }
            div {
                class: "jumps",
                for p in pvec {
                    if p == q.page {
                        a { class: "active", href: "?page={p}", "{p+1}" }
                    } else {
                        a { href: "?page={p}", "{p+1}" }
                    }
                }
            }
            if q.page < pages {
                a {
                    class: "ends",
                    href: "?page={q.page + 1}",
                    NextIcon {}
                }
            }
        }
    }
    .render();

    let blogs = blogs_it
        .map(|(b, c)| BlogItemCat { blog: b.clone(), category: c.clone() })
        .collect();

    Ok(Json(BlogSsrListResult { blogs, category, tag, html: result }))
}

async fn get_related(
    blog: &Blog, db: &SimurghDb, now: i64,
) -> Result<Vec<BlogItem>, AppErr> {
    let next = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where
        project = ? AND id > ? AND publish_at < ?
        order by id asc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let past = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where
        project = ? AND id < ? AND publish_at < ?
        order by id desc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let mut related = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where project = ?1 and publish_at < ?2 and (
            id IN (select blog from blog_tag where tag in (
                select tag from blog_tag where blog = ?3)
            ) OR category = ?4
        ) limit 5",
        blog.project, now, blog.id, blog.category
    }
    .fetch_all(&db.sql)
    .await?;

    if let Some(blog) = past {
        related.push(blog);
    }
    if let Some(blog) = next {
        related.push(blog);
    }

    Ok(related)
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct BlogSsrResult {
    blog: Blog,
    category: BlogCategory,
    html: String,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("slug" = String, Path)),
    responses((status = 200, body = BlogSsrResult))
)]
/// Ssr Get
#[get("/ssr/{slug}/")]
async fn r_get(
    project: Project, path: Path<(i64, String)>, db: Data<SimurghDb>,
) -> Jorp<BlogSsrResult> {
    let now = nest::sys_now() as i64;
    let blog = sqlx::query_as! {
        Blog,
        "select * from blogs where project = ? AND slug = ? and publish_at < ?",
        project.id, path.1, now
    }
    .fetch_one(&db.sql)
    .await?;

    let category = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where id = ? and project = ?",
        blog.category, blog.project
    }
    .fetch_one(&db.sql)
    .await?;

    let tags = sqlx::query_as! {
        BlogTag,
        "select * from blog_tags where project = ? and id in
            (select tag from blog_tag where blog = ?)",
        blog.project, blog.id
    }
    .fetch_all(&db.sql)
    .await?;

    // let preview = VContent::new(&blog.html).raw(true);
    let related = get_related(&blog, &db, now).await?;
    let cats =
        get_cats(blog.project, related.iter().map(|b| b.category), &db.sql)
            .await;

    let html = render::render_blog(&blog, &category, &tags, &related, &cats);

    Ok(Json(BlogSsrResult { blog, category, html }))
}
