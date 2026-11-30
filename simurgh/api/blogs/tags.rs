use actix_web::web::{Data, Json, Path};
use actix_web::{HttpResponse, delete, get, post};

use crate::models::blog::{Blog, BlogTag};
use crate::models::{Horp, Jorp, ProjectItemId};
use crate::state::SimurghDb;

#[utoipa::path(
    get,
    params(ProjectItemId),
    responses((status = 200, body = Vec<BlogTag>))
)]
/// Tag List
#[get("/{id}/tags/")]
async fn r_list(blog: Blog, db: Data<SimurghDb>) -> Jorp<Vec<BlogTag>> {
    let result = sqlx::query_as! {
        BlogTag,
        "select * from blog_tags where id in
            (select tag from blog_tag where blog = ?)",
        blog.id
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct BlogTagAddBody {
    tag: i64,
}

#[utoipa::path(
    post,
    params(ProjectItemId),
    responses((status = 200))
)]
/// Tag Add
#[post("/{id}/tags/")]
async fn r_add(
    blog: Blog, body: Json<BlogTagAddBody>, db: Data<SimurghDb>,
) -> Horp {
    sqlx::query! {
        "insert into blog_tag(blog, tag) values(?, ?)",
        blog.id, body.tag
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}

#[utoipa::path(
    delete,
    params(ProjectItemId, ("tag_id" = i64, Path)),
    responses((status = 200))
)]
/// Tag Remove
#[delete("/{id}/tags/{tag_id}/")]
async fn r_delete(
    blog: Blog, path: Path<(i64, i64, i64)>, db: Data<SimurghDb>,
) -> Horp {
    sqlx::query! {
        "delete from blog_tag where blog = ? AND tag = ?",
        blog.id, path.2
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}
