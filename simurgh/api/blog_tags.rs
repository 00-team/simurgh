use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, delete, get, patch, post};
use nest::utils::random_string;
use serde::Deserialize;
use utoipa::{OpenApi, ToSchema};

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::blog::BlogTag;
use crate::models::project::Project;
use crate::models::{Horp, Jorp};
use crate::state::SimurghDb;
use crate::utils;
use crate::utils::CutOff;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::blog-tags")),
    paths(r_list, r_add, r_get, r_update, r_delete),
    servers((url = "/projects/{pid}/blog-tags")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[derive(serde::Deserialize, utoipa::IntoParams)]
pub struct BlogTagListInput {
    #[param(example = 0)]
    pub page: u32,
    pub label: Option<String>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), BlogTagListInput),
    responses((status = 200, body = Vec<BlogTag>))
)]
/// List
#[get("/")]
async fn r_list(
    project: Project, q: Query<BlogTagListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<BlogTag>> {
    let offset = q.page * 32;
    let result = sqlx::query_as! {
        BlogTag,
        "select * from blog_tags where project = ?1
            and (?3 is null or label like ?3)
            order by id desc limit 32 offset ?2",
        project.id, offset, q.label
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[utoipa::path(
    post,
    params(("pid" = i64, Path, example = 1)),
    responses((status = 200, body = BlogTag))
)]
/// Add
#[post("/")]
async fn r_add(project: Project, db: Data<SimurghDb>) -> Jorp<BlogTag> {
    project.check_subscription()?;

    let mut tries = 0;
    let (id, slug) = loop {
        let slug = format!(
            "{}-{}",
            project.blog_tag_count,
            random_string(Config::SLUG_ABC, 16)
        );
        let result = sqlx::query! {
            "insert into blog_tags(slug, project, label) values(?,?,'')",
            slug, project.id
        }
        .execute(&db.sql)
        .await;

        if let Ok(result) = result {
            break (result.last_insert_rowid(), slug);
        }

        tries += 1;
        if tries > 30 {
            return nest::err!(ServerError);
        }
    };

    Ok(Json(BlogTag { id, slug, project: project.id, ..Default::default() }))
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("btid" = i64, Path)),
    responses((status = 200, body = BlogTag))
)]
/// Get
#[get("/{btid}/")]
async fn r_get(tag: BlogTag) -> Jorp<BlogTag> {
    Ok(Json(tag))
}

#[derive(Deserialize, ToSchema)]
struct BlogTagUpdateBody {
    slug: String,
    label: String,
    detail: String,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path, example = 1), ("btid" = i64, Path, example = 1)),
    request_body = BlogTagUpdateBody,
    responses((status = 200, body = BlogTag))
)]
/// Update
#[patch("/{btid}/")]
async fn r_update(
    project: Project, tag: BlogTag, mut body: Json<BlogTagUpdateBody>,
    db: Data<SimurghDb>,
) -> Jorp<BlogTag> {
    project.check_subscription()?;

    utils::verify_slug(&body.slug)?;

    body.slug.cut_off(255);
    body.label.cut_off(255);
    body.detail.cut_off(2047);

    let tag = sqlx::query_as! {
        BlogTag,
        "update blog_tags set slug = ?, label = ?, detail = ?
            where id = ? returning *",
        body.slug, body.label, body.detail, tag.id
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(tag))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path, example = 1), ("btid" = i64, Path, example = 1)),
    responses((status = 200))
)]
/// Delete
#[delete("/{btid}/")]
async fn r_delete(project: Project, tag: BlogTag, db: Data<SimurghDb>) -> Horp {
    project.check_subscription()?;

    sqlx::query!("delete from blog_tags where id = ?", tag.id,)
        .execute(&db.sql)
        .await?;

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/{pid}/blog-tags")
        .service(r_add)
        .service(r_list)
        .service(r_get)
        .service(r_update)
        .service(r_delete)
}
