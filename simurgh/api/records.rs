use actix_multipart::form::MultipartForm;
use actix_multipart::form::tempfile::TempFile;
use actix_web::web::{Data, Json, Query};
use actix_web::{HttpResponse, Scope, delete, get, patch, post};
use media::MediaPhoto;
use nest::utils::random_salt;
use utoipa::{OpenApi, ToSchema};

use crate::docs::UpdatePaths;
use crate::models::project::Project;
use crate::models::record::{Record, RecordKind, RecordUsage};
use crate::models::{Horp, Jorp, Response};
use crate::state::SimurghDb;

#[derive(OpenApi)]
#[openapi(
    tags((name = "api::records")),
    paths(
        r_list, r_get, r_get_usages, r_update, r_photo_add, r_delete,
    ),
    components(schemas(Record, RecordUpload, RecordUpdateBody, RecordUsage)),
    servers((url = "/projects/{pid}/records")),
    modifiers(&UpdatePaths)
)]
pub struct ApiDoc;

#[derive(serde::Deserialize, utoipa::IntoParams)]
pub struct RecordListInput {
    #[param(example = 0)]
    pub page: u32,
    pub kind: Option<RecordKind>,
    pub tag: Option<String>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), RecordListInput),
    responses((status = 200, body = Vec<Record>))
)]
/// List
#[get("/")]
async fn r_list(
    project: Project, q: Query<RecordListInput>, db: Data<SimurghDb>,
) -> Jorp<Vec<Record>> {
    let offset = q.page * 32;
    let result = sqlx::query_as! {
        Record,
        "select * from records where project = ?1
            and (?3 is null OR kind = ?3)
            and (?4 is null OR tag like ?4)
        order by id desc limit 32 offset ?2",
        project.id, offset, q.kind, q.tag
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(result))
}

#[derive(Debug, MultipartForm, ToSchema)]
pub struct RecordUpload {
    #[schema(value_type = String, format = Binary)]
    #[multipart(limit = "200MB")]
    pub record: TempFile,
    // #[schema(value_type = Vec<RecordUsage>)]
    // pub usages: MPJson<Vec<RecordUsage>>,
}

#[utoipa::path(
    post,
    params(("pid" = i64, Path, example = 1)),
    request_body(content = RecordUpload, content_type = "multipart/form-data"),
    responses((status = 200, body = Record))
)]
/// Add Photo
#[post("/photo/")]
async fn r_photo_add(
    project: Project, form: MultipartForm<RecordUpload>, db: Data<SimurghDb>,
) -> Jorp<Record> {
    project.check_subscription()?;

    let now = nest::sys_now() as i64;
    let salt = random_salt();

    let pp = form.record.file.path();
    let (temp, info) = MediaPhoto::new(pp, form.record.file_name.clone())?
        .resize(2048, 2048)
        .encode()?;

    let record = sqlx::query_as! {
        Record,
        "insert into records(
            project, salt, created_at, kind,
            size, width, height
        )
        values(?,?,?,?,?,?,?) returning *",
        project.id, salt, now, RecordKind::Photo,
        info.size, info.width, info.height
    }
    .fetch_one(&db.sql)
    .await?;

    temp.save(project.id, record.id, record.salt.clone())?;

    Ok(Json(record))
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path, example = 1), ("rid" = i64, Path, example = 1)),
    responses((status = 200, body = Record))
)]
/// Get
#[get("/{rid}/")]
async fn r_get(record: Record) -> Response<Record> {
    Ok(Json(record))
}

#[derive(serde::Serialize, utoipa::ToSchema)]
struct RecordUsages {
    contents: Vec<i64>,
    blogs: Vec<i64>,
}

#[utoipa::path(
    get,
    params(("pid" = i64, Path), ("rid" = i64, Path)),
    responses((status = 200, body = RecordUsages))
)]
/// Get
#[get("/{rid}/usages/")]
async fn r_get_usages(
    record: Record, db: Data<SimurghDb>,
) -> Jorp<RecordUsages> {
    let contents = sqlx::query_scalar! {
        "select content from record_content_usage where record = ?",
        record.id
    }
    .fetch_all(&db.sql)
    .await?;

    let blogs = sqlx::query_scalar! {
        "select blog from record_blog_usage where record = ?",
        record.id
    }
    .fetch_all(&db.sql)
    .await?;

    Ok(Json(RecordUsages { contents, blogs }))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
struct RecordUpdateBody {
    tag: String,
    external_usage: bool,
}

#[utoipa::path(
    patch,
    params(("pid" = i64, Path, example = 1), ("rid" = i64, Path, example = 1)),
    request_body = RecordUpdateBody,
    responses((status = 200, body = Record))
)]
/// Update
#[patch("/{rid}/")]
async fn r_update(
    project: Project, record: Record, body: Json<RecordUpdateBody>,
    db: Data<SimurghDb>,
) -> Jorp<Record> {
    project.check_subscription()?;

    let rnew = sqlx::query_as! {
        Record,
        "update records set tag = ?, external_usage = ?
            where id = ? returning *",
        body.tag, body.external_usage, record.id
    }
    .fetch_one(&db.sql)
    .await?;

    Ok(Json(rnew))
}

#[utoipa::path(
    delete,
    params(("pid" = i64, Path, example = 1), ("rid" = i64, Path, example = 1)),
    responses((status = 200))
)]
/// Delete
#[delete("/{rid}/")]
async fn r_delete(
    project: Project, record: Record, db: Data<SimurghDb>,
) -> Horp {
    project.check_subscription()?;
    record.as_path().delete();

    sqlx::query!("delete from records where id = ?", record.id)
        .execute(&db.sql)
        .await?;

    Ok(HttpResponse::Ok().finish())
}

pub fn router() -> Scope {
    Scope::new("/{pid}/records")
        .service(r_photo_add)
        .service(r_list)
        .service(r_get_usages)
        .service(r_get)
        .service(r_update)
        .service(r_delete)
}
