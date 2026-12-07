use super::*;

pub async fn get_cats(
    pid: i64, cats: impl Iterator<Item = i64>, pool: &SqlitePool,
) -> HashMap<i64, BlogCategory> {
    let cat_ids = HashSet::<i64>::from_iter(cats);
    if cat_ids.is_empty() {
        return Default::default();
    }

    let cat_ids = JsonStr(cat_ids);
    let cats = sqlx::query_as! {
        BlogCategory,
        "select * from blog_categories where project = ? and id IN
            (SELECT value FROM json_each(?))",
        pid, cat_ids
    }
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    let mut out = HashMap::with_capacity(cats.len());
    for c in cats {
        out.insert(c.id, c);
    }
    out
}

pub async fn get_related(
    blog: &Blog, db: &SimurghDb, now: i64,
) -> Result<Vec<BlogItem>, AppErr> {
    let next = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where
        project = ? AND id > ? AND publish_at < ?
        order by id asc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let past = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where
        project = ? AND id < ? AND publish_at < ?
        order by id desc limit 1",
        blog.project, blog.id, now
    }
    .fetch_optional(&db.sql)
    .await?;

    let mut related = sqlx::query_as! {
        BlogItem,
        "select * from blog_items where project = ?1 and publish_at < ?2 and id != ?3 and (
            id IN (select blog from blog_tag where tag in (
                select tag from blog_tag where blog = ?3)
            ) OR category = ?4
        ) limit 4",
        blog.project, now, blog.id, blog.category
    }
    .fetch_all(&db.sql)
    .await?;

    if let Some(blog) = past {
        related.push(blog);
    }
    if let Some(blog) = next {
        related.push(blog);
    }

    Ok(related)
}
