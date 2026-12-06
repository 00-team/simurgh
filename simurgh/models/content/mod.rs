use crate::models::JsonStr;

pub mod render;
mod utils;
pub use utils::*;

#[derive(Debug, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ColorKind {
    Red,
    Blue,
    Green,
    Purple,
    Yellow,
    Cyan,
    Pink,
    Orange,
    Gray,
}

impl ColorKind {
    pub fn as_css_var(&self) -> &'static str {
        match self {
            Self::Red => "var(--simurgh-red)",
            Self::Blue => "var(--simurgh-blue)",
            Self::Green => "var(--simurgh-green)",
            Self::Purple => "var(--simurgh-purple)",
            Self::Yellow => "var(--simurgh-yellow)",
            Self::Cyan => "var(--simurgh-cyan)",
            Self::Pink => "var(--simurgh-pink)",
            Self::Orange => "var(--simurgh-orange)",
            Self::Gray => "var(--simurgh-gray)",
        }
    }
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct ContentStyle {
    #[serde(default)]
    #[schema(required)]
    pub color_kind: Option<ColorKind>,
    pub bold: bool,
    pub italic: bool,
    pub underline: bool,
    pub code: bool,
    pub mark: bool,
    pub font_size: u16,
    pub font_family: Option<String>,
}

impl ContentStyle {
    pub fn css(&self) -> String {
        let mut style = String::with_capacity(10 * 1024);

        macro_rules! rule {
            ($key:literal, $($val:expr),*) => {
                style.push_str(concat!($key, ": "));
                $(style.push_str($val);)*
                style.push(';');
            };
        }

        rule!("font-size", &self.font_size.to_string(), "px");

        if let Some(color) = &self.color_kind {
            rule!("color", color.as_css_var());
        }

        if let Some(ff) = &self.font_family {
            rule!("font-family", ff);
        }

        if self.underline {
            rule!("text-decoration", "underline");
        }

        style
    }
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ContentDirection {
    #[default]
    Ltr,
    Rtl,
}

impl std::fmt::Display for ContentDirection {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let out = match self {
            ContentDirection::Ltr => "ltr",
            ContentDirection::Rtl => "rtl",
        };
        f.write_str(out)
    }
}

// #[derive(Debug, Default, Clone)]
// #[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
// #[serde(rename_all = "snake_case")]
// pub enum FlexDirection {
//     #[default]
//     Row,
//     RowReverse,
//     Column,
//     ColumnReverse,
// }
//
// impl std::fmt::Display for FlexDirection {
//     fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
//         let out = match self {
//             FlexDirection::Row => "row",
//             FlexDirection::RowReverse => "row-reverse",
//             FlexDirection::Column => "column",
//             FlexDirection::ColumnReverse => "column-reverse",
//         };
//         f.write_str(out)
//     }
// }

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ContentAlign {
    #[default]
    Left,
    Center,
    Right,
}

impl std::fmt::Display for ContentAlign {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let out = match self {
            ContentAlign::Left => "left",
            ContentAlign::Center => "center",
            ContentAlign::Right => "right",
        };
        f.write_str(out)
    }
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct ContentTextGroup {
    pub content: Vec<String>,
    pub url: Option<String>,
    pub style: ContentStyle,
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct ContentListItem {
    pub text: String,
    #[schema(no_recursion, example = json!([]))]
    pub children: Option<Vec<Self>>,
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct ContentCheckListItem {
    pub checked: bool,
    pub text: String,
    #[schema(no_recursion, example = json!([]))]
    pub children: Option<Vec<Self>>,
}

#[derive(Debug, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case", tag = "kind")]
pub enum ContentBlock {
    Heading {
        level: u8,
        content: String,
        dir: ContentDirection,
        align: ContentAlign,
        #[serde(default)]
        #[schema(required)]
        id: String,
    },
    Text {
        dir: ContentDirection,
        align: ContentAlign,
        groups: Vec<ContentTextGroup>,
    },
    Image {
        record_id: Option<i64>,
        url: String,
        align: ContentAlign,
        alt: String,
    },
    Audio {
        record_id: Option<i64>,
        url: String,
        align: ContentAlign,
    },
    Video {
        record_id: Option<i64>,
        url: String,
        align: ContentAlign,
    },
    Map {
        latitude: f64,
        longitude: f64,
        align: ContentAlign,
    },
    List {
        ordered: bool,
        items: Vec<ContentListItem>,
        align: ContentAlign,
        dir: ContentDirection,
    },
    CheckList {
        ordered: bool,
        items: Vec<ContentCheckListItem>,
        align: ContentAlign,
        dir: ContentDirection,
    },
    Iframe {
        align: ContentAlign,
        src: String,
        title: String,
        allow_fullscreen: bool,
    },
    LayoutFlex {
        flex_wrap: String,
        flex_direction: String,
        align_items: String,
        justify_content: String,
        gap: String,
        #[schema(no_recursion)]
        children: Vec<Self>,
    },
    Break,
    #[default]
    Empty,
}

#[derive(Debug, sqlx::FromRow, Default, Clone)]
#[derive(serde::Serialize, serde::Deserialize, utoipa::ToSchema)]
pub struct Content {
    pub id: i64,
    pub project: i64,
    pub item_id: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub html: String,
    #[schema(value_type = Vec<ContentBlock>)]
    pub data: JsonStr<Vec<ContentBlock>>,
}

super::from_request_under_project!(Content, "contents");
