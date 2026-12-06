use std::collections::HashSet;

use nest::utils::random_string;

use super::JsonStr;
use crate::{config::Config, models::content::ContentBlock};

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

#[derive(Debug, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct TocChild {
    pub label: String,
    pub id: String,
}

#[derive(Debug, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct TocList {
    pub label: String,
    pub id: String,
    pub children: Vec<TocChild>,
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
    #[schema(value_type = Vec<TocList>)]
    pub table_of_content: JsonStr<Vec<TocList>>,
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

pub fn blog_get_toc(data: &mut Vec<ContentBlock>) -> Vec<TocList> {
    let mut toc = Vec::with_capacity(data.len());
    let mut last_head: Option<TocList> = None;
    let mut used_head_ids = HashSet::with_capacity(data.len());

    for bd in data.iter_mut() {
        let ContentBlock::Heading { level, content, id, .. } = bd else {
            continue;
        };

        loop {
            if !id.is_empty() && !used_head_ids.contains(id) {
                used_head_ids.insert(id.clone());
                break;
            }

            id.clone_from(&random_string(Config::SLUG_ABC, 8));
        }

        *level = (*level).clamp(2, 6);
        if *level == 2 {
            if let Some(last_head) = last_head {
                toc.push(last_head);
            }
            last_head = Some(TocList {
                children: Vec::new(),
                label: content.clone(),
                id: id.clone(),
            });
        }
        if *level == 3
            && let Some(last) = &mut last_head
        {
            last.children
                .push(TocChild { label: content.clone(), id: id.clone() });
        }
    }
    if let Some(last_head) = last_head {
        toc.push(last_head);
    }

    toc
}
