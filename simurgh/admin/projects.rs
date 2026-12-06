use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, get, patch, post};
use nest::utils::random_string;
use utoipa::OpenApi;

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::blog::{Blog, blog_get_toc};
use crate::models::content::Content;
use crate::models::content::render::content_render;
use crate::models::project::Project;
use crate::models::user::Admin;
use crate::models::{Horp, Jorp, JsonStr, ListInput};
use crate::state::SimurghDb;

#[derive(OpenApi)]
#[openapi(
    tags((name = "admin::projects")),
    paths(r_list, r_add, r_update, r_task_rerender_all),
    servers((url = "/projects")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[utoipa::path(
    get,
    params(ListInput),
    responses((status = 200, body = Vec<Project>))
)]
/// List
#[get("/")]
async fn r_list(
    _: Admin, q: Query<ListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<Project>> {
    let offset = q.page * 32;
    let result = sqlx::query_as! {
        Project,
        "select * from projects order by id desc limit 32 offset ?",
        offset
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct AdminProjectAddBody {
    owner: Option<i64>,
}

#[utoipa::path(
    post,
    request_body = AdminProjectAddBody,
    responses((status = 200, body = Project))
)]
/// Add
#[post("/")]
async fn r_add(
    _: Admin, body: Json<AdminProjectAddBody>, db: Data<SimurghDb>,
) -> Jorp<Project> {
    let api_key = random_string(Config::API_KEY_ABC, 40);

    let now = nest::sys_now() as i64;
    let project = sqlx::query_as! {
        Project,
        "insert into projects(owner, name, created_at, api_key)
            values(?,'new project',?,?) returning *",
        body.owner, now, api_key
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(project))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct AdminProjectUpdateBody {
    owner: Option<i64>,
    storage_limit_mg: i64,
    subscription_until: i64,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path)),
    request_body = AdminProjectUpdateBody,
    responses((status = 200, body = Project))
)]
/// Update
#[patch("/{pid}/")]
async fn r_update(
    _: Admin, project: Project, body: Json<AdminProjectUpdateBody>,
    db: Data<SimurghDb>,
) -> Jorp<Project> {
    let now = nest::sys_now() as i64;
    let np = sqlx::query_as! {
        Project,
        "update projects set owner = ?, updated_at = ?, storage_limit_mg = ?,
            subscription_until = ?
            where id = ? returning *",
        body.owner, now, body.storage_limit_mg, body.subscription_until,
        project.id,
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(np))
}

#[utoipa::path(post, responses((status = 200)))]
/// Task Rerender All
#[post("/task-rerender-all/")]
async fn r_task_rerender_all(_: Admin, db: Data<SimurghDb>) -> Horp {
    let mut blogs = sqlx::query_as! {Blog, "select * from blogs"}
        .fetch_all(&db.sql)
        .await?;

    for b in blogs.iter_mut() {
        let html = content_render(&b.data, 0);
        let toc = JsonStr(blog_get_toc(&mut b.data));
        let data = JsonStr(&b.data);

        sqlx::query! {
            "update blogs set html = ?, data = ?, table_of_content = ?
                where id = ?",
            html, data, toc, b.id
        }
        .execute(&db.sql)
        .await?;
    }

    let contents = sqlx::query_as! {Content, "select * from contents"}
        .fetch_all(&db.sql)
        .await?;

    for b in contents {
        let html = content_render(&b.data, 0);

        sqlx::query! {
            "update contents set html = ? where id = ?",
            html, b.id
        }
        .execute(&db.sql)
        .await?;
    }

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/projects")
        .service(r_list)
        .service(r_add)
        .service(r_update)
        .service(r_task_rerender_all)
}
