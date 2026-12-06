use super::JsonStr;
use crate::models::content::ContentBlock;

// #[potk::enum_int(i64)]
// #[derive(PartialEq, Eq, Default, Clone, Copy, Debug)]
// #[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
// #[serde(rename_all = "snake_case")]
// pub enum BlogStatus {
//     #[default]
//     Draft,
//     Published,
// }
//
// crate::sql_enum!(BlogStatus);

#[derive(Debug, sqlx::FromRow, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct BlogCategory {
    pub id: i64,
    pub slug: String,
    pub project: i64,
    pub label: String,
    pub detail: String,
    pub count: i64,
}

#[derive(Debug, sqlx::FromRow, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct BlogTag {
    pub id: i64,
    pub slug: String,
    pub project: i64,
    pub label: String,
    pub detail: String,
    pub count: i64,
}

#[derive(Debug, sqlx::FromRow, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct Blog {
    pub id: i64,
    pub slug: String,
    // pub status: BlogStatus,
    pub author: Option<i64>,
    pub project: i64,
    pub category: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub publish_at: Option<i64>,
    pub title: String,
    pub detail: String,
    pub html: String,
    #[schema(value_type = Vec<ContentBlock>)]
    pub data: JsonStr<Vec<ContentBlock>>,
    pub read_time: i64,
    pub thumbnail: Option<i64>,
    pub thumbnail_url: Option<String>,
}

#[derive(Debug, sqlx::FromRow, Default, Clone)]
#[derive(serde::Serialize, utoipa::ToSchema)]
pub struct BlogItem {
    pub id: i64,
    pub slug: String,
    pub author: Option<i64>,
    pub project: i64,
    pub category: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub publish_at: Option<i64>,
    pub title: String,
    pub detail: String,
    pub read_time: i64,
    pub thumbnail: Option<i64>,
    pub thumbnail_url: Option<String>,
    // pub category_label: String,
    // pub category_slug: String,
    // pub category_detail: String,
}

super::from_request_under_project!(Blog, "blogs");
super::from_request_under_project!(BlogCategory, "blog_categories");
super::from_request_under_project!(BlogTag, "blog_tags");
