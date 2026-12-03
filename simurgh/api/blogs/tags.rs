use std::collections::HashSet;

use actix_web::web::{Data, Json, Path};
use actix_web::{HttpResponse, delete, get, put};

use crate::models::blog::{Blog, BlogTag};
use crate::models::project::Project;
use crate::models::{Horp, Jorp, JsonStr};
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
struct BlogTagSetBody {
    tags: HashSet<i64>,
}

#[utoipa::path(
    put,
    params(("pid" = i64, Path), ("bid" = i64, Path)),
    responses((status = 200))
)]
/// Tag Sets
#[put("/{bid}/tags/")]
async fn r_set(
    project: Project, blog: Blog, body: Json<BlogTagSetBody>,
    db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;

    sqlx::query! {
        "delete from blog_tag where blog = ?",
        blog.id
    }
    .execute(&db.sql)
    .await?;

    let tags = JsonStr(body.0.tags);
    sqlx::query! {
        "insert or ignore into blog_tag(blog, tag)
            select ?, t.id from json_each(?) j
            join blog_tags t on t.id = j.value",
        blog.id, tags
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
