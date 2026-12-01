use crate::models::{JsonStr, blog::Blog, content::content_usages};
use sqlx::SqlitePool;

pub async fn blog_add_record_usages(blog: &Blog, pool: &SqlitePool) {
    let mut usages = content_usages(&blog.data);
    if let Some(rid) = blog.thumbnail {
        usages.insert(rid);
    }
    let usages = JsonStr(usages);

    let _ = sqlx::query!(
        "INSERT OR IGNORE INTO record_blog_usage (record, blog)
            SELECT r.id, ?2 FROM records AS r
            WHERE r.id IN (SELECT value FROM json_each(?1)) and r.project = ?3",
        usages,
        blog.id,
        blog.project
    )
    .execute(pool)
    .await;
}
