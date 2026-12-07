use actix_web::http::header::ContentType;
use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, delete, get, patch, post, put};
use chrono::TimeZone;
use nest::utils::random_string;
use serde::Deserialize;
use utoipa::{OpenApi, ToSchema};

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::blog::{
    Blog, BlogCategory, BlogItem, BlogTag, blog_get_toc,
};
use crate::models::content::render::content_render;
use crate::models::content::{ContentBlock, content_usages};
use crate::models::project::Project;
use crate::models::record::RecordKind;
use crate::models::user::User;
use crate::models::{Horp, Jorp, JsonStr};
use crate::state::SimurghDb;
use crate::utils::CutOff;
use crate::{dar, utils};

use cercis::prelude::*;

pub mod ssr;
pub mod tags;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::blogs")),
    paths(
        r_list, r_add, r_get, r_delete, r_update, r_set_data, r_sitemap,
        tags::r_list, tags::r_set, tags::r_delete, ssr::r_list, ssr::r_get
    ),
    servers((url = "/projects/{pid}/blogs")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[derive(serde::Deserialize, utoipa::IntoParams)]
pub struct BlogListInput {
    #[param(example = 0)]
    pub page: u32,
    pub title: Option<String>,
    pub tag: Option<i64>,
    pub category: Option<i64>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), BlogListInput),
    responses((status = 200, body = Vec<BlogItem>))
)]
/// List
#[get("/")]
async fn r_list(
    project: Project, q: Query<BlogListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<BlogItem>> {
    let offset = q.page * 32;
    let result = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where project = ?1
            and (?3 is null or title like ?3)
            and (?4 is null or category like ?4)
            and (?5 is null or id in (select blog from blog_tag where tag = ?5))
            order by id desc limit 32 offset ?2",
        project.id, offset, q.title, q.category, q.tag
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct BlogAddBody {
    category: i64,
}

#[utoipa::path(
    post,
    params(("pid" = i64, Path)),
    request_body = BlogAddBody,
    responses((status = 200, body = Blog))
)]
/// Add
#[post("/")]
async fn r_add(
    project: Project, user: User, body: Json<BlogAddBody>, db: Data<SimurghDb>,
) -> Jorp<Blog> {
    project.check_subscription()?;

    let mut tries = 0;
    let blog = loop {
        let now = nest::sys_now() as i64;
        let slug = format!(
            "{}-{}",
            project.blog_count,
            random_string(Config::SLUG_ABC, 16)
        );
        let blog = sqlx::query_as! {
            Blog,
            "insert into blogs(slug, project, category, author, created_at)
                values(?,?,?,?,?) returning *",
            slug, project.id, body.category, user.id, now
        }
        .fetch_one(&db.sql)
        .await;

        if let Ok(blog) = blog {
            break blog;
        }

        tries += 1;
        if tries > 30 {
            return nest::err!(ServerError);
        }
    };

    Ok(Json(blog))
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct BlogInfo {
    blog: Blog,
    tags: Vec<BlogTag>,
    category: Option<BlogCategory>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    responses((status = 200, body = BlogInfo))
)]
/// Get
#[get("/{bid}/")]
async fn r_get(blog: Blog, db: Data<SimurghDb>) -> Jorp<BlogInfo> {
    let tags = sqlx::query_as! {
        BlogTag,
        "select * from blog_tags where project = ? and
            id IN (select tag from blog_tag where blog = ?)",
        blog.project, blog.id
    }
    .fetch_all(&db.sql)
    .await?;

    let category = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where id = ?",
        blog.category
    }
    .fetch_optional(&db.sql)
    .await?;

    Ok(Json(BlogInfo { blog, tags, category }))
}

#[derive(Deserialize, ToSchema)]
struct BlogUpdateBody {
    slug: String,
    publish_at: Option<i64>,
    title: String,
    detail: String,
    read_time: i64,
    category: i64,
    thumbnail: Option<i64>,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    request_body = BlogUpdateBody,
    responses((status = 200, body = Blog))
)]
/// Update
#[patch("/{bid}/")]
async fn r_update(
    project: Project, mut blog: Blog, mut body: Json<BlogUpdateBody>,
    db: Data<SimurghDb>,
) -> Jorp<Blog> {
    project.check_subscription()?;

    utils::verify_slug(&body.slug)?;

    if let Some(rid) = body.thumbnail {
        if body.thumbnail != blog.thumbnail {
            let record = dar::record_get(&db.sql, rid).await?;
            if record.kind != RecordKind::Photo {
                return nest::err!(
                    BadRequest,
                    "cannot set a non photo as thumbnail"
                );
            }
            blog.thumbnail_url = Some(record.as_path().as_url());
        }
    } else {
        blog.thumbnail_url = None;
    }

    body.title.cut_off(255);
    body.detail.cut_off(2047);

    let now = nest::sys_now() as i64;

    let blog = sqlx::query_as! {
        Blog,
        "update blogs set
            slug = ?, updated_at = ?, title = ?, detail = ?,
            read_time = ?, category = ?, publish_at = ?,
            thumbnail = ?, thumbnail_url = ?
            where id = ? returning *
        ",
        body.slug, now, body.title, body.detail,
        body.read_time, body.category, body.publish_at,
        body.thumbnail, blog.thumbnail_url,
        blog.id
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(blog))
}

#[utoipa::path(
    put,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    request_body = Vec<ContentBlock>,
    responses((status = 200, body = Blog))
)]
/// Update Data
#[put("/{bid}/data/")]
async fn r_set_data(
    project: Project, blog: Blog, body: Json<Vec<ContentBlock>>,
    db: Data<SimurghDb>,
) -> Jorp<Blog> {
    project.check_subscription()?;
    let mut data = body.0;

    let old_rc = content_usages(&blog.data);
    let new_rc = content_usages(&data);

    let new_uc = JsonStr(new_rc.difference(&old_rc).collect::<Vec<_>>());
    let old_uc = JsonStr(old_rc.difference(&new_rc).collect::<Vec<_>>());

    let _ = sqlx::query!(
        "INSERT OR IGNORE INTO record_blog_usage (record, blog)
            SELECT r.id, ?2 FROM records AS r
            WHERE r.id IN (SELECT value FROM json_each(?1)) and r.project = ?3",
        new_uc,
        blog.id,
        blog.project
    )
    .execute(&db.sql)
    .await;

    let _ = sqlx::query!(
        "delete from record_blog_usage where blog = ? and record in 
            (SELECT value FROM json_each(?))",
        blog.id,
        old_uc,
    )
    .execute(&db.sql)
    .await;

    let toc = JsonStr(blog_get_toc(&mut data));
    let now = nest::sys_now() as i64;
    let html = content_render(&data, 0);
    let data = JsonStr(data);

    let blog = sqlx::query_as! {
        Blog,
        "update blogs set updated_at = ?, html = ?, data = ?,
            table_of_content = ?
            where id = ? returning *",
        now, html, data, toc, blog.id
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(blog))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    responses((status = 200))
)]
/// Delete
#[delete("/{bid}/")]
async fn r_delete(project: Project, blog: Blog, db: Data<SimurghDb>) -> Horp {
    project.check_subscription()?;

    sqlx::query!("delete from blogs where id = ?", blog.id)
        .execute(&db.sql)
        .await?;

    Ok(HttpResponse::Ok().finish())
}

#[derive(serde::Deserialize, utoipa::IntoParams)]
struct SitemapQuery {
    base_url: String,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), SitemapQuery),
    responses((status = 200, body = String, content_type = "text/xml"))
)]
/// Sitemap
#[get("/sitemap/")]
async fn r_sitemap(
    project: Project, q: Query<SitemapQuery>, db: Data<SimurghDb>,
) -> HttpResponse {
    let now = nest::sys_now() as i64;
    let blogs = sqlx::query! {
        "select slug, publish_at, updated_at from blogs
        where project = ? AND publish_at < ?",
        project.id, now
    }
    .fetch_all(&db.sql)
    .await
    .unwrap_or_default();

    let cats = sqlx::query! {
        "select slug from blog_categories where project = ?",
        project.id
    }
    .fetch_all(&db.sql)
    .await
    .unwrap_or_default();

    let tags = sqlx::query! {
        "select slug from blog_tags where project = ?",
        project.id
    }
    .fetch_all(&db.sql)
    .await
    .unwrap_or_default();

    let pubdate = blogs
        .iter()
        .map(|b| b.publish_at.unwrap_or(0).max(b.updated_at))
        .max()
        .and_then(|ts| {
            chrono::Local.timestamp_opt(ts, 0).latest().map(|v| v.to_rfc3339())
        });

    // TODO: the max size of a sitemap is 50MG.
    // in this function generate the sitemap and the split it into
    // 50MG chunks and put it into files under /record/sitemap/{pid}/...
    // and return the download url of the sitemap + hash

    let blogs = blogs.iter().map(|r| {
        let ts = r.publish_at.unwrap_or(0).max(r.updated_at);
        let dt =
            chrono::Local.timestamp_opt(ts, 0).latest().map(|v| v.to_rfc3339());
        (r.slug.clone(), dt)
    });

    let result = rsx! {
        urlset {
            xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9",

            for c in cats {
                url {
                    loc { r"{q.base_url}/categories/{c.slug}" }
                    if let Some(ts) = &pubdate { lastmod { "{ts}" } }
                }
            }

            for tag in tags {
                url {
                    loc { r"{q.base_url}/tags/{tag.slug}" }
                    if let Some(ts) = &pubdate { lastmod { "{ts}" } }
                }
            }

            for (slug, ts) in blogs {
                url {
                    loc { r"{q.base_url}/{slug}" }
                    if let Some(ts) = ts { lastmod { "{ts}" } }
                }
            }
        }
    }
    .render();

    HttpResponse::Ok()
        .content_type(ContentType::xml())
        .body(r#"<?xml version="1.0" encoding="UTF-8"?>"#.to_string() + &result)
}

pub fn router() -> Scope {
    Scope::new("/{pid}/blogs")
        .service(r_add)
        .service(r_list)
        .service(r_sitemap)
        .service(ssr::r_list)
        .service(ssr::r_get)
        .service(r_get)
        .service(r_update)
        .service(r_set_data)
        .service(r_delete)
        .service(tags::r_list)
        .service(tags::r_set)
        .service(tags::r_delete)
}
