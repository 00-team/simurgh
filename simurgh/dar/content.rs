use sqlx::SqlitePool;

use crate::models::{
    JsonStr,
    content::{Content, content_usages},
};

pub async fn content_add_record_usages(content: &Content, pool: &SqlitePool) {
    let usages = JsonStr(content_usages(&content.data));

    let _ = sqlx::query!(
        "INSERT OR IGNORE INTO record_content_usage (record, content)
            SELECT r.id, ?2 FROM records AS r
            WHERE r.id IN (SELECT value FROM json_each(?1)) and r.project = ?3",
        usages,
        content.id,
        content.project
    )
    .execute(pool)
    .await;
}
