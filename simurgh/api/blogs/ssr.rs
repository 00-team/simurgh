use actix_web::http::header::ContentType;
use actix_web::web::{Data, Json, Path, Query};
use actix_web::{HttpResponse, get};
use cercis::html::VContent;
use cercis::prelude::*;
use chrono::TimeZone;
use sqlx::SqlitePool;
use std::collections::{HashMap, HashSet};

use crate::models::blog::{Blog, BlogCategory, BlogTag};
use crate::models::project::Project;
use crate::models::{AppErr, Horp, Jorp, JsonStr};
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
fn DateTime<'a>(value: i64, itemprop: &'a str) -> Element {
    let dt =
        chrono::Local.timestamp_opt(*value, 0).latest().unwrap_or_default();
    // .map(|v| v.format("%F").to_string())
    // .unwrap_or("---".to_string());

    let iso = dt.format("%Y-%m-%dT%H:%M:%S%:z").to_string();
    let fmt = dt.format("%F").to_string();

    rsx! {
        time {
            datetime: "{iso}",
            itemprop: "{itemprop}",
            "{fmt}"
        }
    }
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
fn BlogCard<'a>(blog: &'a Blog, cat: &'a BlogCategory) -> Element {
    let ts = blog.publish_at.unwrap_or(blog.created_at).max(blog.updated_at);

    rsx! {
        article {
            class: "simurgh-card",
            if let Some(t) = &blog.thumbnail_url {
                img {
                    class: "simurgh-card__image",
                    src: "{t}",
                    alt: "{blog.title}",
                    width: "640", height: "400",
                    loading: "lazy", decoding: "async",
                }
            }
            div {
                class: "simurgh-card__body",
                a {
                    class: "simurgh-card__category",
                    href: "/blogs/categories/{cat.slug}",
                    "{cat.label}"
                }
                h3 {
                    class: "simurgh-card__title",
                    a {
                        class: "simurgh-card__link",
                        href: "/blogs/{blog.slug}",
                        "{blog.title}"
                    }
                }
                p {
                    class: "simurgh-card__description",
                    Multiline { value: &blog.detail }
                }
                p {
                    class: "simurgh-card__meta",
                    DateTime { value: ts, itemprop: "" }
                }
            }
        }

        // article {
        //     if let Some(t) = &blog.thumbnail_url {
        //         img {
        //             decode: "async",
        //             loading: "lazy",
        //             src: r"{t}",
        //             alt: "{blog.title}"
        //         }
        //     }
        //
        //     h2 { a { href: "/blogs/{blog.slug}/", "{blog.title}" } }
        //
        //     if let Some(Some(cat)) = cat {
        //         a { href: "/blogs/categories/{cat.slug}/", "{cat.label}" }
        //     }
        //
        //     div {
        //         span {
        //             class: "detail-container",
        //             ReadtimeIcon {}
        //             span { ReadTime { value: blog.read_time } }
        //         }
        //         span {
        //             class:"detail-container",
        //             span { DateTime { value: ts } }
        //             CalendarDaysIcon {}
        //         }
        //     }
        //
        //     p {  }
        // }
    }
}

async fn get_cats(
    pid: i64, blogs: &[Blog], pool: &SqlitePool,
) -> HashMap<i64, BlogCategory> {
    let cat_ids = HashSet::<i64>::from_iter(blogs.iter().map(|b| b.category));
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

    let cats = get_cats(project.id, &blogs, &db.sql).await;
    let blogs_it =
        blogs.iter().filter_map(|b| cats.get(&b.category).map(|c| (b, c)));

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

                for (blog, cat) in blogs_it {
                    li {
                        class: "simurgh--blogs__item",
                        BlogCard { cat: cat, blog: blog }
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

    Ok(HttpResponse::Ok().content_type(ContentType::html()).body(result))
}

async fn get_related<'a>(
    blog: &'a Blog, db: &SimurghDb, now: i64,
) -> Result<Vec<Blog>, AppErr> {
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

    let mut related = sqlx::query_as! {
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

    if let Some(blog) = past {
        related.push(blog);
    }
    if let Some(blog) = next {
        related.push(blog);
    }

    Ok(related)

    // let cats = get_cats(blog.project, &related, &db.sql).await;
    //
    // Ok(rsx! {
    //     for blog in related.iter() {
    //         if let Some(cat) = cats.get(&blog.id) {
    //             BlogCard { cat: cat, blog: &blog }
    //         }
    //     }
    // })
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

    let pubdate = blog.publish_at.unwrap_or(blog.created_at);

    // let preview = VContent::new(&blog.html).raw(true);
    let related = get_related(&blog, &db, now).await?;
    let cats = get_cats(blog.project, &related, &db.sql).await;

    let related_it =
        related.iter().filter_map(|b| cats.get(&b.category).map(|c| (b, c)));

    let read_timem = blog.read_time / 60;
    let tags_keyword =
        tags.iter().map(|t| t.label.clone()).collect::<Vec<_>>().join(",");

    #[component]
    fn BreadcrumbItem<'a>(
        url: &'a str, name: &'a str, pos: &'a str,
    ) -> Element {
        rsx! {
            li {
                class: "simurgh-breadcrumb__item",
                itemprop: "itemListElement",
                itemscope: true,
                itemtype: "https://schema.org/ListItem",

                a {
                    class: "simurgh-breadcrumb__link",
                    href: "{url}",
                    itemprop: "item",

                    span { itemprop: "name", name }
                }
                meta { itemprop: "position", content: "{pos}" }
            }
        }
    }

    #[component]
    fn MetaItem<'a>(label: &'a str, children: Element<'a>) -> Element {
        rsx! {
            div {
                class: "simurgh-meta__item",
                dt {
                    class: "simurgh-meta__label",
                    "{label}"
                }
                dd {
                    class: "simurgh-meta__value",
                    children
                }
            }
        }
    }

    let html = rsx! {
        main {
            class: "simurgh-blog",
            id: "main-content",
            lang: "fa",
            dir: "rtl",

            div {
                class: "simurgh-blog__container",

                nav {
                    class: "simurgh-breadcrumb",
                    "aria-label": "مسیر صفحه",

                    ol {
                        class: "simurgh-breadcrumb__list",
                        itemscope: true,
                        itemtype: "https://schema.org/BreadcrumbList",

                        BreadcrumbItem { name: "خانه", url: "/", pos: "1" }
                        BreadcrumbItem { name: "مقالات", url: "/blogs", pos: "2" }
                        BreadcrumbItem {
                            name: &category.label,
                            url: &format!("/blogs/categories/{}", category.slug),
                            pos: "3"
                        }
                    }
                }

                article {
                    class: "simurgh-article",
                    itemscope: true,
                    itemtype: "https://schema.org/BlogPosting",

                    meta { itemprop: "inLanguage", content: "fa" }
                    meta { itemprop: "timeRequired", content: "PT{read_timem}M" }
                    if !tags_keyword.is_empty() {
                        meta { itemprop: "keywords", content: "{tags_keyword}" }
                    }

                    header {
                        class: "simurgh-article-header",
                        a {
                            class: "simurgh-article-header__category",
                            href: "/blogs/categories/{category.slug}",
                            span { itemprop: "articleSection", "{category.label}" }
                        }

                        h1 {
                            class: "simurgh-article-header__title",
                            itemprop: "headline",
                            "{blog.title}"
                        }


                        p {
                            class: "simurgh-article-header__description",
                            itemprop: "description",
                            "{blog.detail}"
                        }

                        dl {
                            class: "simurgh-meta",

                            MetaItem {
                                label: "تاریخ انتشار",
                                DateTime { value: pubdate, itemprop: "datePublished" }
                            }

                            MetaItem {
                                label: "آخرین به‌روزرسانی",
                                DateTime { value: pubdate, itemprop: "dateModified" }
                            }

                            MetaItem {
                                label: "زمان مطالعه",
                                "{read_timem} دقیقه"
                            }
                        }

                        if let Some(tu) = &blog.thumbnail_url {
                            figure {
                                class: "simurgh-article-header__figure",
                                img {
                                    class: "simurgh-article-header__image",
                                    src: "{tu}",
                                    alt: "{blog.title}",
                                    width: "1280",
                                    height: "720",
                                    fetchpriority: "high",
                                    decoding: "async",
                                    itemprop: "image",
                                }
                            }
                        }
                    }


                    div {
                        class: "simurgh-article-body",

                        nav {
                            class: "simurgh-toc",
                            "aria-labelledby": "simurgh-toc-title",

                            h2 {
                                class: "simurgh-toc__title",
                                id: "simurgh-toc-title",
                                "فهرست مطالب"
                            }
                            ol {
                                class: "simurgh-toc__list",
                                for item in blog.table_of_content.iter() {
                                li {
                                    class: "simurgh-toc__item",
                                    a {
                                        class: "simurgh-toc__link",
                                        href: "#{item.id}",
                                        "{item.label}"
                                    }

                                    if !item.children.is_empty() {
                                    ol {
                                        class: "simurgh-toc__sublist",
                                        for child in item.children.iter() {
                                        li { 
                                            class: "simurgh-toc__item",
                                            a {
                                                class: "simurgh-toc__link simurgh-toc__link--sub",
                                                href: "#{child.id}",
                                                "{child.label}"
                                            }
                                        }
                                    }
                                    }
                                }
                                }
                                }
                            }
                        }

                        div {
                            class: "simurgh-prose",
                            itemprop: "articleBody",

                            r"{blog.html}"
                        }
                    }

                    if !tags.is_empty() {
                    footer {
                        class: "simurgh-article-footer",
                        section {
                            class: "simurgh-tags",
                            "aria-labelledby": "simurgh-tags-title",
                            h2 {
                                class: "simurgh-section-title",
                                id: "simurgh-tags-title",
                                "برچسب‌ها"
                            }
                            ul {
                                class: "simurgh-tags__list",
                                for tag in tags {
                                    li {
                                        class: "simurgh-tags__item",
                                        a {
                                            class: "simurgh-tags__link",
                                            href: "/blogs/tags/{tag.slug}",
                                            rel: "tag",
                                            "{tag.label}"
                                            span {
                                                class: "simurgh-tags__count",
                                                "{tag.count}"
                                                span { class: "simurgh-sr-only", " نوشته" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    }
                }

                section {
                    class: "simurgh-related",
                    "aria-labelledby": "simurgh-related-title",

                    h2 {
                        class: "simurgh-section-title",
                        id: "simurgh-related-title",

                        "نوشته‌های مرتبط"
                    }

                    ul {
                        class: "simurgh-related__list",

                        for (blog, cat) in related_it {
                            li {
                                class: "simurgh-related__item",
                                BlogCard { cat: cat, blog: blog, }
                            }
                        }
                    }
                }
            }
        }

    }
    .render();

    Ok(Json(BlogSsrResult { blog, category, html }))
}

// main {
//     class: "simurgh--blog-fnd",
//
//     if let Some(t) = &blog.thumbnail {
//         img {
//             class: "simurgh--blog-thumbnail",
//             src: "/simurgh-record/bt-{blog.id}-{t}"
//         }
//     }
//
//     section {
//         class: "simurgh--blog-options",
//
//         div {
//             class: "simurgh--blog-option",
//             div { ReadtimeIcon {} "زمان مطالعه:" }
//             span { ReadTime { value: blog.read_time } }
//         }
//
//         div {
//             class: "simurgh--blog-option",
//             div { CalendarDaysIcon {} "تاریخ انتشار:" }
//             span { DateTime { value: pubdate } }
//         }
//
//         div {
//             class: "simurgh--blog-option",
//             div { CalendarUpdateIcon {} "تاریخ به روز رسانی:" }
//             span { DateTime { value: blog.updated_at } }
//         }
//     }
//
//     header { span { "{blog.title}" } }
//
//     article {
//         class: "simurgh--blog-preview",
//         r"{blog.html}"
//     }
//
//     related
// }
