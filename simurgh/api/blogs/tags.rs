use actix_web::web::{Data, Json, Path};
use actix_web::{HttpResponse, delete, get, post};

use crate::models::blog::{Blog, BlogTag};
use crate::models::project::Project;
use crate::models::{Horp, Jorp};
use crate::state::SimurghDb;

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    responses((status = 200, body = Vec<BlogTag>))
)]
/// Tag List
#[get("/{bid}/tags/")]
async fn r_list(blog: Blog, db: Data<SimurghDb>) -> Jorp<Vec<BlogTag>> {
    let result = sqlx::query_as! {
        BlogTag,
        "select * from blog_tags where project = ? and id IN
            (select tag from blog_tag where blog = ?)",
        blog.project, blog.id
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
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    responses((status = 200))
)]
/// Tag Add
#[post("/{bid}/tags/")]
async fn r_add(
    project: Project, blog: Blog, body: Json<BlogTagAddBody>,
    db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;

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
    params(("pid" = i64, Path), ("bid" = i64, Path), ("tag_id" = i64, Path)),
    responses((status = 200))
)]
/// Tag Remove
#[delete("/{bid}/tags/{tag_id}/")]
async fn r_delete(
    project: Project, blog: Blog, path: Path<(i64, i64, i64)>,
    db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;

    sqlx::query! {
        "delete from blog_tag where blog = ? AND tag = ?",
        blog.id, path.2
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}
