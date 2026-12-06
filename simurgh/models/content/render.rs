use cercis::prelude::*;

use crate::models::content::{
    ContentBlock, ContentCheckListItem, ContentListItem, ContentTextGroup,
};

pub fn content_render(data: &[ContentBlock], lvl: u32) -> String {
    if lvl > 5 {
        return "to manny nested elements".to_string();
    }

    let elements = data.iter().map(|b| match b {
        ContentBlock::Text { dir, align, groups } => {
            rsx! {
                p {
                    style: "direction: {dir};text-align: {align}",
                    for g in groups { Group { group: g } }
                }
            }
        }
        ContentBlock::Heading { dir, align, level, content, id } => {
            let style = format!("direction: {dir};text-align: {align}");
            match level {
                1 => rsx! { h1 { id: "{id}", style: "{style}", "{content}" } },
                2 => rsx! { h2 { id: "{id}", style: "{style}", "{content}" } },
                3 => rsx! { h3 { id: "{id}", style: "{style}", "{content}" } },
                4 => rsx! { h4 { id: "{id}", style: "{style}", "{content}" } },
                5 => rsx! { h5 { id: "{id}", style: "{style}", "{content}" } },
                6 => rsx! { h6 { id: "{id}", style: "{style}", "{content}" } },
                _ => rsx! { h2 { id: "{id}", style: "{style}", "{content}" } },
            }
        }
        ContentBlock::Image { url, alt, align, .. } => {
            if url.is_empty() {
                return rsx!();
            }

            rsx! {
                div {
                    style: "text-align: {align}",

                    img {
                        src: "{url}",
                        alt: "{alt}",
                        loading: "lazy",
                        decode: "async",
                        draggable: false,
                    }
                }
            }
        }
        ContentBlock::Break => rsx! { hr {} },
        ContentBlock::Empty => rsx!(),
        ContentBlock::Map { latitude, longitude, align } => {
            let src = format!("https://www.google.com/maps/embed/v1/place?q={latitude},{longitude}&key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8");
            rsx! {
                div {
                    style: "text-align: {align}",
                    iframe {
                        class: "map",
                        frameborder: "0",
                        title: "Map",
                        src: r"{src}"
                    }
                }
            }
        },
        ContentBlock::Iframe { src, align, title, allow_fullscreen } => {
            let mut allow = String::new();
            let allow_fullscreen = *allow_fullscreen;
            if allow_fullscreen {
                allow.push_str("fullscreen ");
            }

            rsx! {
                div {
                    style: "text-align: {align}",
                    iframe {
                        frameborder: "0",
                        title: "{title}",
                        src: r"{src}",
                        allow: "{allow}",
                    }
                }
            }
        },
        ContentBlock::LayoutFlex { 
            flex_wrap, flex_direction,
            align_items, justify_content, gap, children
        } => {
            let chs = content_render(&children, lvl+1);

            rsx! {
                div {
                    class: "layout-flex",
                    style: "display: flex;
                           flex-wrap: {flex_wrap};
                           flex-direction: {flex_direction};
                           align-items: {align_items};
                           justify-content: {justify_content};
                           gap: {gap};",

                    r"{chs}"
                }
            }
        }

        ContentBlock::Audio { url, align, .. } => {
            if url.is_empty() {
                return rsx!();
            }

            rsx! {
                div {
                    style: "text-align: {align}",
                    audio {
                        src: "{url}",
                        controls: true,
                    }
                }
            }
        },
        ContentBlock::Video { url, align, .. } => {
            if url.is_empty() {
                return rsx!();
            }

            rsx! {
                div {
                    style: "text-align: {align}",
                    video {
                        src: "{url}",
                        controls: true,
                    }
                }
            }
        },
        ContentBlock::List { ordered, dir, align, items } => {
            let style = format!("direction: {dir};text-align: {align}");
            rsx! {
                ListOrder {
                    ordered: ordered, style: style,
                    for item in items {
                        ListItem { ordered: ordered, item: item }
                    }
                }
            }
        },
        ContentBlock::CheckList { ordered, items, align, dir } => {
            let style = format!("direction: {dir};text-align: {align}");
            rsx! {
                ListOrder {
                    ordered: ordered, style: style,
                    for item in items {
                        CheckListItem { ordered: ordered, item: item }
                    }
                }
            }
        },
    });

    rsx! { for e in elements { e } }.render()
}

#[component]
fn Group<'a>(group: &'a ContentTextGroup) -> Element {
    let mut el = rsx! {
        span {
            style: "{group.style.css()}",
            for (idx, line) in group.content.iter().enumerate() {
                "{line}"
                if idx != group.content.len() - 1 {
                    br {}
                }
            }
        }
    };

    if group.style.bold {
        el = rsx! { b { el } };
    }

    if group.style.italic {
        el = rsx! { i { el } };
    }

    if group.style.code {
        el = rsx! { code { el } };
    }

    if group.style.mark {
        el = rsx! { mark { el } };
    }

    if let Some(url) = &group.url {
        el = rsx! { a { href: "{url}", el } };
    }

    el
}

#[component]
fn ListOrder<'a>(
    ordered: &'a bool, style: Option<String>, children: Element<'a>,
) -> Element {
    if let Some(style) = style {
        return if **ordered {
            rsx! {ol { style: "{style}", children }}
        } else {
            rsx! {ul { style: "{style}", children }}
        };
    }

    rsx! { if **ordered { ol { children } } else { ul { children } } }
}

#[component]
fn ListItem<'a>(ordered: &'a bool, item: &'a ContentListItem) -> Element {
    let children = match &item.children {
        Some(c) if !c.is_empty() => Some(c),
        _ => None,
    };

    rsx! {
        li {
            "{item.text}"
            if let Some(children) = children {
                ListOrder {
                    ordered: ordered,
                    for child in children {
                        ListItem { ordered: ordered, item: child }
                    }
                }
            }
        }
    }
}

#[component]
fn CheckListItem<'a>(
    ordered: &'a bool, item: &'a ContentCheckListItem,
) -> Element {
    let children = match &item.children {
        Some(c) if !c.is_empty() => Some(c),
        _ => None,
    };

    rsx! {
        li {
            label {
                if item.checked {
                    input { "type": "checkbox", checked: "true" }
                } else {
                    input { "type": "checkbox" }
                }
                "{item.text}"
            }
            if let Some(children) = children {
                ListOrder {
                    ordered: ordered,
                    for item in children {
                        CheckListItem { ordered: ordered, item: item }
                    }
                }
            }
        }
    }
}
