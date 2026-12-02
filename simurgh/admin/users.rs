use crate::docs::UpdatePaths;
use crate::models::user::{Admin, User};
use crate::models::{Jorp, ListInput};
use crate::state::SimurghDb;
use actix_web::web::{Data, Json, Path, Query};
use actix_web::{Scope, get};
use utoipa::OpenApi;

#[derive(OpenApi)]
#[openapi(
    tags((name = "admin::users")),
    paths(r_list, r_get),
    servers((url = "/users")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[utoipa::path(
    get,
    params(ListInput),
    responses((status = 200, body = Vec<User>))
)]
/// List
#[get("/")]
async fn r_list(
    _: Admin, q: Query<ListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<User>> {
    let offset = q.offset();
    let users = sqlx::query_as! {
        User, "select * from users limit 32 offset ?", offset
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(users))
}

#[utoipa::path(
    get,
    params(("id" = i64, Path)),
    responses((status = 200, body = User))
)]
/// Get
#[get("/{id}/")]
async fn r_get(
    _: Admin, path: Path<(i64,)>, db: Data<SimurghDb>,
) -> Jorp<User> {
    let user = sqlx::query_as! {
        User, "select * from users where id = ?", path.0
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(user))
}

pub fn router() -> Scope {
    Scope::new("/users").service(r_list).service(r_get)
}
