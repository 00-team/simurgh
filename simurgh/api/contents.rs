use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, delete, get, post, put};
use utoipa::OpenApi;

use crate::docs::UpdatePaths;
use crate::models::content::render::content_render;
use crate::models::content::{Content, ContentBlock, content_usages};
use crate::models::project::Project;
use crate::models::{Horp, Jorp, JsonStr, ListInput, Response};
use crate::state::SimurghDb;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::contents")),
    paths(r_list, r_get, r_set_data, r_add, r_delete),
    servers((url = "/projects/{pid}/contents")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[utoipa::path(
    get,
    params(("pid" = i64, Path, example = 1), ListInput),
    responses((status = 200, body = Vec<Content>))
)]
/// List
#[get("/")]
async fn r_list(
    project: Project, q: Query<ListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<Content>> {
    let offset = q.offset();
    let result = sqlx::query_as! {
        Content,
        "select * from contents where
            project = ? order by id desc limit 32 offset ?",
        project.id, offset
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub struct ContentAddBody {
    item_id: i64,
}

#[utoipa::path(
    post,
    params(("pid" = i64, Path, example = 1)),
    request_body = ContentAddBody,
    responses((status = 200, body = Content))
)]
/// Add
#[post("/")]
async fn r_add(
    project: Project, body: Json<ContentAddBody>, db: Data<SimurghDb>,
) -> Jorp<Content> {
    project.check_subscription()?;

    let now = nest::sys_now() as i64;
    let content = sqlx::query_as! {
        Content,
        "insert into contents(project, item_id, created_at)
        values(?,?,?) returning *",
        project.id, body.item_id, now
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(content))
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("cid" = i64, Path)),
    responses((status = 200, body = Content))
)]
/// Get
#[get("/{cid}/")]
async fn r_get(content: Content) -> Response<Content> {
    Ok(Json(content))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct ContentSetDataBody {
    data: Vec<ContentBlock>,
}

#[utoipa::path(
    put,
    params(("pid" = i64, Path), ("cid" = i64, Path)),
    request_body = ContentSetDataBody,
    responses((status = 200, body = Content))
)]
/// Set Data
#[put("/{cid}/data/")]
async fn r_set_data(
    project: Project, content: Content, body: Json<ContentSetDataBody>,
    db: Data<SimurghDb>,
) -> Jorp<Content> {
    project.check_subscription()?;

    let mut data = body.0.data;

    let old_rc = content_usages(&content.data);
    let new_rc = content_usages(&data);

    let new_uc = JsonStr(new_rc.difference(&old_rc).collect::<Vec<_>>());
    let old_uc = JsonStr(old_rc.difference(&new_rc).collect::<Vec<_>>());

    let _ = sqlx::query!(
        "INSERT OR IGNORE INTO record_content_usage (record, content)
            SELECT r.id, ?2 FROM records AS r
            WHERE r.id IN (SELECT value FROM json_each(?1)) and r.project = ?3",
        new_uc,
        content.id,
        content.project
    )
    .execute(&db.sql)
    .await;

    let _ = sqlx::query!(
        "delete from record_content_usage where content = ? and record in 
            (SELECT value FROM json_each(?))",
        content.id,
        old_uc,
    )
    .execute(&db.sql)
    .await;

    for bd in data.iter_mut() {
        if let ContentBlock::Heading { level, .. } = bd {
            *level = (*level).clamp(1, 6);
        }
    }

    let now = nest::sys_now() as i64;
    let html = content_render(&data, 0);
    let data = JsonStr(data);

    let cnew = sqlx::query_as! {
        Content,
        "update contents set updated_at = ?, html = ?, data = ?
            where id = ? returning *",
        now, html, data, content.id
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(cnew))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path), ("cid" = i64, Path)),
    responses((status = 200))
)]
/// Delete
#[delete("/{cid}/")]
async fn r_delete(
    project: Project, content: Content, db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;

    sqlx::query!("delete from contents where id = ?", content.id)
        .execute(&db.sql)
        .await?;

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/{pid}/contents")
        .service(r_add)
        .service(r_list)
        .service(r_get)
        .service(r_set_data)
        .service(r_delete)
}
