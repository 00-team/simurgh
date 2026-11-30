use actix_web::web::{Data, Json, Query};
use actix_web::{Scope, get, patch, post};
use nest::utils::random_string;
use utoipa::OpenApi;

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::project::Project;
use crate::models::user::Admin;
use crate::models::{Jorp, ListInput};
use crate::state::SimurghDb;

#[derive(OpenApi)]
#[openapi(
    tags((name = "admin::projects")),
    paths(r_list, r_add, r_update),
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

pub fn router() -> Scope {
    Scope::new("/projects").service(r_list).service(r_add).service(r_update)
}
