use crate::docs::UpdatePaths;
use crate::models::Jorp;
use crate::models::user::{Admin, User};
use crate::state::SimurghDb;
use actix_web::web::{Data, Json, Path};
use actix_web::{Scope, get};
use utoipa::OpenApi;

#[derive(OpenApi)]
#[openapi(
    tags((name = "admin::users")),
    paths(r_get),
    servers((url = "/users")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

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
    Scope::new("/users").service(r_get)
}
