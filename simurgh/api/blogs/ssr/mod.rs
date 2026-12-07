use actix_web::get;
use actix_web::web::{Data, Json, Path, Query};
use sqlx::SqlitePool;
use std::collections::{HashMap, HashSet};

use crate::models::blog::{Blog, BlogCategory, BlogItem, BlogTag};
use crate::models::project::Project;
use crate::models::{AppErr, Jorp, JsonStr};
use crate::state::SimurghDb;

mod render;
mod utils;

use utils::*;

#[derive(serde::Deserialize, utoipa::IntoParams)]
struct BlogSsrListInput {
    #[param(example = 0)]
    page: u32,
    tag: Option<String>,
    category: Option<String>,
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
    body: String,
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

    let all_cats = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where project = ?",
        project.id
    }
    .fetch_all(&db.sql)
    .await?;

    let category = if let Some(slug) = &q.category {
        let Some(v) = all_cats.iter().find(|c| &c.slug == slug) else {
            return nest::err!(NotFound);
        };
        Some(v)
    } else {
        None
    };

    let tag = if let Some(slug) = &q.tag {
        Some(
            sqlx::query_as! {
                BlogTag,
                "select * from blog_tags where project = ? and slug = ?",
                project.id, slug
            }
            .fetch_one(&db.sql)
            .await?,
        )
    } else {
        None
    };

    let cat_id = category.as_ref().map(|c| c.id);
    let tag_id = tag.as_ref().map(|c| c.id);

    let offset = q.page * 32;
    let blogs = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where project = ?1 AND publish_at < ?2
            and (?4 is null or category like ?4)
            and (?5 is null or id in (select blog from blog_tag where tag = ?5))
            order by id desc limit 32 offset ?3",
        project.id, now, offset, cat_id, tag_id
    }
    .fetch_all(&db.sql)
    .await?;

    let mut cats = HashMap::with_capacity(all_cats.len());
    for c in all_cats.iter() {
        cats.insert(c.id, c);
    }

    let blogs_it =
        blogs.iter().filter_map(|b| cats.get(&b.category).map(|c| (b, *c)));

    let mut pages = 0u32;
    let mut pvec = Vec::<u32>::with_capacity(5);

    if blogs.len() >= 32 {
        let count = sqlx::query! {
            r#"select COUNT(*) as "count!: i64" from blogs where
                project = ?1 AND publish_at < ?2
                and (?3 is null or category = ?3)
                and (?4 is null or id in (select blog from blog_tag where tag = ?4))"#,
            project.id, now, cat_id, tag_id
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

    let body = render::render_blogs(
        blogs_it.clone(),
        q.page,
        &pvec,
        pages,
        category,
        &tag,
        &all_cats,
    );

    let blogs = blogs_it
        .map(|(b, c)| BlogItemCat { blog: b.clone(), category: c.clone() })
        .collect();

    Ok(Json(BlogSsrListResult {
        blogs,
        category: category.cloned(),
        tag,
        body,
    }))
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct BlogSsrResult {
    blog: Blog,
    category: BlogCategory,
    body: String,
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

    let body = render::render_blog(&blog, &category, &tags, &related, &cats);

    Ok(Json(BlogSsrResult { blog, category, body }))
}
