use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, delete, get, patch, post};
use nest::utils::random_string;
use serde::Deserialize;
use utoipa::{OpenApi, ToSchema};

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::blog::BlogCategory;
use crate::models::project::Project;
use crate::models::{Horp, Jorp};
use crate::state::SimurghDb;
use crate::utils;
use crate::utils::CutOff;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::blog-categories")),
    paths(r_list, r_add, r_get, r_update, r_delete),
    servers((url = "/projects/{pid}/blog-categories")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[derive(serde::Deserialize, utoipa::IntoParams)]
pub struct BlogCategoryListInput {
    #[param(example = 0)]
    pub page: u32,
    pub label: Option<String>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), BlogCategoryListInput),
    responses((status = 200, body = Vec<BlogCategory>))
)]
/// List
#[get("/")]
async fn r_list(
    project: Project, q: Query<BlogCategoryListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<BlogCategory>> {
    let offset = q.page * 32;
    let result = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where project = ?1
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
    params(("pid" = i64, Path)),
    responses((status = 200, body = BlogCategory))
)]
/// Add
#[post("/")]
async fn r_add(project: Project, db: Data<SimurghDb>) -> Jorp<BlogCategory> {
    project.check_subscription()?;

    let mut tries = 0;
    let cat = loop {
        let slug = format!(
            "{}-{}",
            project.blog_category_count,
            random_string(Config::SLUG_ABC, 16)
        );
        let result = sqlx::query_as! {
            BlogCategory,
            "insert into blog_categories(slug, project, label)
                values(?,?,'') returning *",
            slug, project.id
        }
        .fetch_one(&db.sql)
        .await;

        if let Ok(result) = result {
            break result;
        }

        tries += 1;
        if tries > 30 {
            return nest::err!(ServerError);
        }
    };

    Ok(Json(cat))
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("bcid" = i64, Path)),
    responses((status = 200, body = BlogCategory))
)]
/// Get
#[get("/{bcid}/")]
async fn r_get(category: BlogCategory) -> Jorp<BlogCategory> {
    Ok(Json(category))
}

#[derive(Deserialize, ToSchema)]
struct BlogCategoryUpdateBody {
    slug: String,
    label: String,
    detail: String,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path), ("bcid" = i64, Path)),
    request_body = BlogCategoryUpdateBody,
    responses((status = 200, body = BlogCategory))
)]
/// Update
#[patch("/{bcid}/")]
async fn r_update(
    project: Project, category: BlogCategory,
    body: Json<BlogCategoryUpdateBody>, db: Data<SimurghDb>,
) -> Jorp<BlogCategory> {
    project.check_subscription()?;
    let mut category = category;

    utils::verify_slug(&body.slug)?;

    category.slug = body.slug.clone();
    category.slug.cut_off(255);
    category.label = body.label.clone();
    category.label.cut_off(255);
    category.detail = body.detail.clone();
    category.detail.cut_off(2047);

    sqlx::query! {
        "update blog_categories set slug = ?, label = ?, detail = ? where id = ?",
        category.slug, category.label, category.detail, category.id
    }
    .execute(&db.sql)
    .await?;

    Ok(Json(category))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path), ("bcid" = i64, Path)),
    responses((status = 200))
)]
/// Delete
#[delete("/{bcid}/")]
async fn r_delete(
    project: Project, category: BlogCategory, db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;
    sqlx::query!("delete from blog_categories where id = ?", category.id,)
        .execute(&db.sql)
        .await?;

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/{pid}/blog-categories")
        .service(r_add)
        .service(r_list)
        .service(r_get)
        .service(r_update)
        .service(r_delete)
}
