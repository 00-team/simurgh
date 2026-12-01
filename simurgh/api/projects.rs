use actix_web::web::{Data, Json, Path, Query};
use actix_web::{HttpResponse, Scope, delete, get, patch, post};
use media::{RecordPath, RecordPathKind};
use nest::utils::random_string;
use serde::Deserialize;
use utoipa::{OpenApi, ToSchema};

use crate::config::Config;
use crate::docs::UpdatePaths;
use crate::models::project::{Project, ProjectMaster};
use crate::models::record::{Record, RecordKind};
use crate::models::user::{User, UserProfile};
use crate::models::{Horp, Jorp, ListInput};
use crate::state::SimurghDb;
use crate::utils::CutOff;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::projects")),
    paths(
        r_list, r_get, r_update, r_delete,
        r_member_list, r_member_add, r_member_del
    ),
    // components(schemas(Project, ProjectAddBody, ProjectUpdateBody)),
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
    user: User, q: Query<ListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<Project>> {
    let offset = q.offset();
    let result = sqlx::query_as! {
        Project,
        "select p.* from projects p where p.owner = ?1
            or exists (select 1 from project_members pm where pm.project = p.id and pm.user = ?1)
            order by id desc limit 32 offset ?2",
        user.id, offset
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path, example = 1)),
    responses((status = 200, body = Project))
)]
/// Get
#[get("/{pid}/")]
async fn r_get(project: Project) -> Jorp<Project> {
    Ok(Json(project))
}

#[derive(Deserialize, ToSchema)]
struct ProjectUpdateBody {
    name: String,
    api_key: Option<bool>,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path, example = 1)),
    request_body = ProjectUpdateBody,
    responses((status = 200, body = Project))
)]
/// Update
#[patch("/{pid}/")]
async fn r_update(
    project: Project, mut body: Json<ProjectUpdateBody>, db: Data<SimurghDb>,
) -> Jorp<Project> {
    project.check_subscription()?;

    body.name.cut_off(255);
    let now = nest::sys_now() as i64;

    let api_key = if let Some(ak) = body.api_key {
        if ak { Some(random_string(Config::API_KEY_ABC, 42)) } else { None }
    } else {
        project.api_key
    };

    let project = sqlx::query_as! {
        Project,
        "update projects set name = ?, updated_at = ?, api_key = ?
            where id = ? returning *",
        body.name, now, api_key, project.id,
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(project))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path,)),
    responses((status = 200))
)]
/// Delete
#[delete("/{pid}/")]
async fn r_delete(project: ProjectMaster, db: Data<SimurghDb>) -> Horp {
    {
        let records = sqlx::query_as! {
            Record,
            "select * from records where project = ?",
            project.id,
        }
        .fetch_all(&db.sql)
        .await?;

        for r in records {
            use RecordPathKind::*;
            let pid = project.id;
            match r.kind {
                RecordKind::Video => {
                    RecordPath::new(r.id, r.salt.clone(), Mp4, pid).delete();
                    RecordPath::new(r.id, r.salt, M3u8, pid).delete();
                }
                RecordKind::Photo => {
                    RecordPath::new(r.id, r.salt, Webp, pid).delete();
                }
                RecordKind::Audio => {
                    RecordPath::new(r.id, r.salt, Opus, pid).delete();
                }
            };
        }
    }

    sqlx::query! {
        "delete from projects where id = ?",
        project.id,
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path)),
    responses((status = 200, body = Vec<UserProfile>))
)]
/// Members List
#[get("/{pid}/members/")]
async fn r_member_list(
    project: ProjectMaster, db: Data<SimurghDb>,
) -> Jorp<Vec<UserProfile>> {
    let users = sqlx::query_as! {
        UserProfile,
        "select u.id, u.name from project_members pm
            join users u on u.id = pm.user
            where pm.project = ?",
        project.id
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(users))
}

#[utoipa::path(
    post,
    params(("pid" = i64, Path), ("uid" = i64, Path)),
    responses((status = 200))
)]
/// Members Add
#[post("/{pid}/members/{uid}/")]
async fn r_member_add(
    project: ProjectMaster, path: Path<(i64, i64)>, db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;

    if Some(path.1) == project.owner {
        return nest::err!(BadRequest, "cannot make the owner a member");
    }

    sqlx::query! {
        "insert into project_members(project, user) values(?,?)",
        project.id, path.1
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path), ("uid" = i64, Path)),
    responses((status = 200))
)]
/// Members Del
#[delete("/{pid}/members/{uid}/")]
async fn r_member_del(
    project: ProjectMaster, path: Path<(i64, i64)>, db: Data<SimurghDb>,
) -> Horp {
    sqlx::query! {
        "delete from project_members where project = ? and user = ?",
        project.id, path.1
    }
    .execute(&db.sql)
    .await?;

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/projects")
        .service(r_list)
        .service(r_get)
        .service(r_update)
        .service(r_delete)
        .service(r_member_list)
        .service(r_member_add)
        .service(r_member_del)
        .service(super::blogs::router())
        .service(super::blog_categories::router())
        .service(super::blog_tags::router())
        .service(super::records::router())
        .service(super::contents::router())
}
