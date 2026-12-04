use actix_web::http::header::ContentType;
use actix_web::web::{Data, Json, Path, Query};
use actix_web::{HttpResponse, get};
use cercis::html::VContent;
use cercis::prelude::*;
use chrono::TimeZone;
use serde::Serialize;
use sqlx::SqlitePool;
use std::collections::{HashMap, HashSet};
use utoipa::ToSchema;

use crate::models::blog::{Blog, BlogCategory};
use crate::models::project::Project;
use crate::models::{AppErr, Horp, JsonStr};
use crate::state::SimurghDb;

macro_rules! icon {
    ($name:ident, $path:literal) => {
        #[component]
        fn $name() -> Element {
            let svg = VContent::new(std::include_str!(std::concat!(
                "icons/", $path, ".svg"
            )))
            .raw(true);
            rsx!(svg)
        }
    };
}

icon!(ReadtimeIcon, "reading-time");
icon!(CalendarDaysIcon, "calendar");
icon!(CalendarUpdateIcon, "calendar-update");
icon!(PastIcon, "past");
icon!(NextIcon, "next");

#[component]
fn ReadTime(value: i64) -> Element {
    let rt = *value;
    let hours = rt / 3600;
    let rt = rt % 3600;
    let minutes = rt / 60;
    let seconds = rt % 60;

    let values = [(hours, "ساعت"), (minutes, "دقیقه"), (seconds, "ثانیه")]
        .iter()
        .filter(|(a, _)| *a > 0)
        .map(|(a, b)| format!("{a} {b}"))
        .collect::<Vec<_>>()
        .join(" و ");

    rsx! { "{values}" }
}

#[component]
fn DateTime(value: i64) -> Element {
    let dt = chrono::Local
        .timestamp_opt(*value, 0)
        .latest()
        .map(|v| v.format("%F").to_string())
        .unwrap_or("---".to_string());

    rsx! { "{dt}" }
}

#[component]
fn Multiline<'a>(value: &'a str) -> Element {
    let value = value.split('\n').collect::<Vec<_>>();
    let it = value.iter().enumerate().map(|(i, v)| {
        let line = v.to_string();
        rsx! {
            line
            if i != value.len() -1 {
                br {}
            }
        }
    });

    rsx! { for item in it { item } }
}

#[component]
fn BlogCard(blog: Blog, cat: Option<Option<BlogCategory>>) -> Element {
    let ts = blog.publish_at.unwrap_or(blog.created_at).max(blog.updated_at);

    rsx! {
        article {
            if let Some(t) = &blog.thumbnail_url {
                img {
                    decode: "async",
                    loading: "lazy",
                    src: r"{t}",
                    alt: "{blog.title}"
                }
            }

            h2 { a { href: "/blogs/{blog.slug}/", "{blog.title}" } }

            if let Some(Some(cat)) = cat {
                a { href: "/blogs/categories/{cat.slug}/", "{cat.label}" }
            }

            div {
                span {
                    class: "detail-container",
                    ReadtimeIcon {}
                    span { ReadTime { value: blog.read_time } }
                }
                span {
                    class:"detail-container",
                    span { DateTime { value: ts } }
                    CalendarDaysIcon {}
                }
            }

            p { Multiline { value: &blog.detail } }
        }
    }
}

async fn get_cats(
    pid: i64, blogs: &[Blog], pool: &SqlitePool,
) -> HashMap<i64, BlogCategory> {
    let cat_ids =
        HashSet::<i64>::from_iter(blogs.iter().filter_map(|b| b.category));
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
pub struct BlogSsrListInput {
    #[param(example = 0)]
    pub page: u32,
    pub tag: Option<i64>,
    pub category: Option<i64>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), BlogSsrListInput),
    responses((status = 200, body = String, content_type = "text/html"))
)]
/// Ssr List
#[get("/ssr/")]
async fn r_list(
    project: Project, q: Query<BlogSsrListInput>, db: Data<SimurghDb>,
) -> Horp {
    let now = nest::sys_now() as i64;
    let offset = q.page * 32;
    let blogs = sqlx::query_as! {
        Blog,
        "select * from blogs where project = ?1 AND publish_at < ?2
            and (?4 is null or category like ?4)
            and (?5 is null or id in (select blog from blog_tag where tag = ?5))
            order by id desc limit 32 offset ?3",
        project.id, now, offset, q.category, q.tag
    }
    .fetch_all(&db.sql)
    .await?;

    let cats = if q.category.is_none() {
        get_cats(project.id, blogs.as_slice(), &db.sql).await
    } else {
        Default::default()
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
            for blog in blogs {
                BlogCard { cat: cats.get(&blog.id).cloned(), blog: blog }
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

    Ok(HttpResponse::Ok().content_type(ContentType::html()).body(result))
}

async fn get_related<'a>(
    blog: &'a Blog, db: &'a SimurghDb, now: i64,
) -> Result<Element<'a>, AppErr> {
    let next = sqlx::query_as! {
        Blog,
        "select * from blogs where
        project = ? AND id > ? AND publish_at < ?
        order by id asc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let past = sqlx::query_as! {
        Blog,
        "select * from blogs where
        project = ? AND id < ? AND publish_at < ?
        order by id desc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let related = sqlx::query_as! {
        Blog,
        "select * from blogs where project = ?1 and publish_at < ?2 and (
            id IN (select blog from blog_tag where tag in (
                select tag from blog_tag where blog = ?3)
            ) OR category = ?4
        ) limit 5",
        blog.project, now, blog.id, blog.category
    }
    .fetch_all(&db.sql)
    .await?;

    let cats = get_cats(blog.project, &related, &db.sql).await;

    Ok(rsx! {
        section {
            class: "related-blogs",
            h3 { "مقاله های مشابه" }
            div {
                class: "related-wrapper",
                if let Some(blog) = past {
                    BlogCard { cat: cats.get(&blog.id).cloned(), blog: blog }
                }

                for blog in related {
                    BlogCard { cat: cats.get(&blog.id).cloned(), blog: blog }
                }

                if let Some(blog) = next {
                    BlogCard { cat: cats.get(&blog.id).cloned(), blog: blog }
                }
            }
        }
    })
}

#[derive(Serialize, ToSchema)]
struct BlogSSRR {
    blog: Blog,
    html: String,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("slug" = String, Path)),
    responses((status = 200, body = BlogSSRR))
)]
/// Ssr Get
#[get("/ssr/{slug}/")]
async fn r_get(
    project: Project, path: Path<(i64, String)>, db: Data<SimurghDb>,
) -> Result<Json<BlogSSRR>, AppErr> {
    let now = nest::sys_now() as i64;
    let blog = sqlx::query_as! {
        Blog,
        "select * from blogs where project = ? AND slug = ? AND publish_at < ?",
        project.id, path.1, now
    }
    .fetch_one(&db.sql)
    .await?;

    let preview = VContent::new(&blog.html).raw(true);
    let related = get_related(&blog, &db, now).await?;

    let html = rsx! {
        main {
            class: "simurgh--blog-fnd",

            if let Some(t) = &blog.thumbnail {
                img {
                    class: "simurgh--blog-thumbnail",
                    src: "/simurgh-record/bt-{blog.id}-{t}"
                }
            }

            section {
                class: "simurgh--blog-options",

                div {
                    class: "simurgh--blog-option",
                    div { ReadtimeIcon {} "زمان مطالعه:" }
                    span { ReadTime { value: blog.read_time } }
                }

                div {
                    class: "simurgh--blog-option",
                    div { CalendarDaysIcon {} "تاریخ ثبت:" }
                    span { DateTime { value: blog.created_at } }
                }

                div {
                    class: "simurgh--blog-option",
                    div { CalendarUpdateIcon {} "تاریخ به روز رسانی:" }
                    span { DateTime { value: blog.updated_at } }
                }
            }

            header { span { "{blog.title}" } }

            article {
                class: "simurgh--blog-preview",
                preview
            }

            related
        }
    }
    .render();

    Ok(Json(BlogSSRR { blog: blog.clone(), html }))
}
