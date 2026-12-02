use crate::dar;
use crate::docs::UpdatePaths;
use crate::models::Horp;
use crate::models::blog::Blog;
use crate::models::content::ContentBlock;
use crate::models::content::render::content_render;
use crate::models::user::Admin;
use crate::state::SimurghDb;
use actix_web::web::Data;
use actix_web::{HttpResponse, Scope, post};
use utoipa::OpenApi;

#[derive(OpenApi)]
#[openapi(
    tags((name = "admin::records")),
    paths(r_task_update_usage),
    components(schemas()),
    servers((url = "/records")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[utoipa::path(post, responses((status = 200)))]
/// Task Update Usage
#[post("/task-update-usage/")]
async fn r_task_update_usage(_: Admin, db: Data<SimurghDb>) -> Horp {
    let blogs = sqlx::query_as! {Blog, "select * from blogs"}
        .fetch_all(&db.sql)
        .await?;

    for mut b in blogs {
        dar::blog_add_record_usages(&b, &db.sql).await;
        let pid = b.project;

        for d in b.data.iter_mut() {
            match d {
                ContentBlock::Image { record_id, url, .. } => {
                    let Some(rid) = record_id else { continue };

                    if !url.starts_with("/simurgh-record/r-") {
                        continue;
                    }

                    let mut it = url[18..].splitn(2, '-');
                    let ridn = it.next().unwrap().parse::<i64>().unwrap();
                    let salt = it.next().unwrap();
                    assert_eq!(ridn, *rid);

                    let h2 = &salt[..2];
                    url.clone_from(&format!(
                        "/simurgh-record/{pid}/{h2}/{rid}-{salt}.webp"
                    ));
                }
                ContentBlock::Video { record_id, url, .. } => {
                    let Some(rid) = record_id else { continue };

                    if !url.starts_with("/simurgh-record/r-") {
                        continue;
                    }

                    let mut it = url[18..].splitn(2, '-');
                    let ridn = it.next().unwrap().parse::<i64>().unwrap();
                    let salt = it.next().unwrap();
                    assert_eq!(ridn, *rid);

                    let h2 = &salt[..2];
                    url.clone_from(&format!(
                        "/simurgh-record/{pid}/{h2}/{rid}-{salt}.mp4"
                    ));
                }
                ContentBlock::Audio { .. } => unreachable!(),
                _ => {}
            }
        }

        let html = content_render(&b.data, 0);

        sqlx::query!(
            "update blogs set data = ?, html = ? where id = ?",
            b.data,
            html,
            b.id
        )
        .execute(&db.sql)
        .await?;
    }

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/records").service(r_task_update_usage)
}
