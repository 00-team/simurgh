use crate::models::blog::{Blog, BlogCategory, BlogItem, BlogTag};
use cercis::html::VContent;
use cercis::prelude::*;
use chrono::TimeZone;
use std::collections::HashMap;

pub fn render_blog(
    blog: &Blog, category: &BlogCategory, tags: &[BlogTag],
    related: &[BlogItem], cats: &HashMap<i64, BlogCategory>,
) -> String {
    let pubdate = blog.publish_at.unwrap_or(blog.created_at);
    let related_it =
        related.iter().filter_map(|b| cats.get(&b.category).map(|c| (b, c)));
    let read_timem = blog.read_time / 60;
    let tags_keyword =
        tags.iter().map(|t| t.label.clone()).collect::<Vec<_>>().join(",");

    rsx! {
        main {
            class: "simurgh-blog",
            id: "main-content",
            lang: "fa",
            dir: "rtl",

            div {
                class: "simurgh-blog__container",

                nav {
                    class: "simurgh-breadcrumb",
                    "aria-label": "مسیر صفحه",

                    ol {
                        class: "simurgh-breadcrumb__list",
                        itemscope: true,
                        itemtype: "https://schema.org/BreadcrumbList",

                        BreadcrumbItem { name: "خانه", url: "/", pos: "1" }
                        BreadcrumbItem { name: "مقالات", url: "/blogs", pos: "2" }
                        BreadcrumbItem {
                            name: &category.label,
                            url: &format!("/blogs/categories/{}", category.slug),
                            pos: "3"
                        }
                    }
                }

                article {
                    class: "simurgh-article",
                    itemscope: true,
                    itemtype: "https://schema.org/BlogPosting",

                    meta { itemprop: "inLanguage", content: "fa" }
                    meta { itemprop: "timeRequired", content: "PT{read_timem}M" }
                    if !tags_keyword.is_empty() {
                        meta { itemprop: "keywords", content: "{tags_keyword}" }
                    }

                    header {
                        class: "simurgh-article-header",
                        a {
                            class: "simurgh-article-header__category",
                            href: "/blogs/categories/{category.slug}",
                            span { itemprop: "articleSection", "{category.label}" }
                        }

                        h1 {
                            class: "simurgh-article-header__title",
                            itemprop: "headline",
                            "{blog.title}"
                        }


                        p {
                            class: "simurgh-article-header__description",
                            itemprop: "description",
                            Multiline { value: &blog.detail }
                        }

                        dl {
                            class: "simurgh-meta",

                            MetaItem {
                                label: "تاریخ انتشار",
                                DateTime { value: pubdate, itemprop: "datePublished" }
                            }

                            MetaItem {
                                label: "آخرین به‌روزرسانی",
                                DateTime { value: pubdate, itemprop: "dateModified" }
                            }

                            MetaItem {
                                label: "زمان مطالعه",
                                "{read_timem} دقیقه"
                            }
                        }

                        if let Some(tu) = &blog.thumbnail_url {
                            figure {
                                class: "simurgh-article-header__figure",
                                img {
                                    class: "simurgh-article-header__image",
                                    src: "{tu}",
                                    alt: "{blog.title}",
                                    width: "1280",
                                    height: "720",
                                    fetchpriority: "high",
                                    decoding: "async",
                                    itemprop: "image",
                                }
                            }
                        }
                    }


                    div {
                        class: "simurgh-article-body",

                        nav {
                            class: "simurgh-toc",
                            "aria-labelledby": "simurgh-toc-title",

                            h2 {
                                class: "simurgh-toc__title",
                                id: "simurgh-toc-title",
                                "فهرست مطالب"
                            }
                            ol {
                                class: "simurgh-toc__list",
                                for item in blog.table_of_content.iter() {
                                li {
                                    class: "simurgh-toc__item",
                                    a {
                                        class: "simurgh-toc__link",
                                        href: "#{item.id}",
                                        "{item.label}"
                                    }

                                    if !item.children.is_empty() {
                                    ol {
                                        class: "simurgh-toc__sublist",
                                        for child in item.children.iter() {
                                        li {
                                            class: "simurgh-toc__item",
                                            a {
                                                class: "simurgh-toc__link simurgh-toc__link--sub",
                                                href: "#{child.id}",
                                                "{child.label}"
                                            }
                                        }
                                    }
                                    }
                                }
                                }
                                }
                            }
                        }

                        div {
                            class: "simurgh-prose",
                            itemprop: "articleBody",

                            r"{blog.html}"
                        }
                    }

                    if !tags.is_empty() {
                    footer {
                        class: "simurgh-article-footer",
                        section {
                            class: "simurgh-tags",
                            "aria-labelledby": "simurgh-tags-title",
                            h2 {
                                class: "simurgh-section-title",
                                id: "simurgh-tags-title",
                                "برچسب‌ها"
                            }
                            ul {
                                class: "simurgh-tags__list",
                                for tag in tags {
                                    li {
                                        class: "simurgh-tags__item",
                                        a {
                                            class: "simurgh-tags__link",
                                            href: "/blogs/tags/{tag.slug}",
                                            rel: "tag",
                                            "{tag.label}"
                                            span {
                                                class: "simurgh-tags__count",
                                                "{tag.count}"
                                                span { class: "simurgh-sr-only", " نوشته" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    }
                }

                section {
                    class: "simurgh-related",
                    "aria-labelledby": "simurgh-related-title",

                    h2 {
                        class: "simurgh-section-title",
                        id: "simurgh-related-title",

                        "نوشته‌های مرتبط"
                    }

                    ul {
                        class: "simurgh-related__list",

                        for (blog, cat) in related_it {
                            li {
                                class: "simurgh-related__item",
                                BlogCard { cat: cat, blog: blog, }
                            }
                        }
                    }
                }
            }
        }
    }
    .render()
}

#[component]
fn BreadcrumbItem<'a>(url: &'a str, name: &'a str, pos: &'a str) -> Element {
    rsx! {
        li {
            class: "simurgh-breadcrumb__item",
            itemprop: "itemListElement",
            itemscope: true,
            itemtype: "https://schema.org/ListItem",

            a {
                class: "simurgh-breadcrumb__link",
                href: "{url}",
                itemprop: "item",

                span { itemprop: "name", name }
            }
            meta { itemprop: "position", content: "{pos}" }
        }
    }
}

#[component]
fn MetaItem<'a>(label: &'a str, children: Element<'a>) -> Element {
    rsx! {
        div {
            class: "simurgh-meta__item",
            dt {
                class: "simurgh-meta__label",
                "{label}"
            }
            dd {
                class: "simurgh-meta__value",
                children
            }
        }
    }
}

#[component]
fn DateTime<'a>(value: i64, itemprop: &'a str) -> Element {
    let dt =
        chrono::Local.timestamp_opt(*value, 0).latest().unwrap_or_default();
    // .map(|v| v.format("%F").to_string())
    // .unwrap_or("---".to_string());

    let iso = dt.format("%Y-%m-%dT%H:%M:%S%:z").to_string();
    let fmt = dt.format("%F").to_string();

    rsx! {
        time {
            datetime: "{iso}",
            itemprop: "{itemprop}",
            "{fmt}"
        }
    }
}

#[component]
fn Multiline<'a>(value: &'a str) -> Element {
    let value = value.split('\n').collect::<Vec<_>>();
    let it = value.iter().enumerate().map(|(i, v)| {
        let line = v.to_string();
        rsx! {
            line
            if i != value.len() -1 {
                br {}
            }
        }
    });

    rsx! { for item in it { item } }
}

#[component]
pub fn BlogCard<'a>(blog: &'a BlogItem, cat: &'a BlogCategory) -> Element {
    let ts = blog.publish_at.unwrap_or(blog.created_at).max(blog.updated_at);

    rsx! {
        article {
            class: "simurgh-card",
            if let Some(t) = &blog.thumbnail_url {
                img {
                    class: "simurgh-card__image",
                    src: "{t}",
                    alt: "{blog.title}",
                    width: "640", height: "400",
                    loading: "lazy", decoding: "async",
                }
            }
            div {
                class: "simurgh-card__body",
                a {
                    class: "simurgh-card__category",
                    href: "/blogs/categories/{cat.slug}",
                    "{cat.label}"
                }
                h3 {
                    class: "simurgh-card__title",
                    a {
                        class: "simurgh-card__link",
                        href: "/blogs/{blog.slug}",
                        "{blog.title}"
                    }
                }
                p {
                    class: "simurgh-card__description",
                    Multiline { value: &blog.detail }
                }
                p {
                    class: "simurgh-card__meta",
                    DateTime { value: ts, itemprop: "" }
                }
            }
        }
    }
}

macro_rules! icon {
    ($name:ident, $path:literal) => {
        #[component]
        pub fn $name() -> Element {
            let svg = VContent::new(std::include_str!(std::concat!(
                "icons/", $path, ".svg"
            )))
            .raw(true);
            rsx!(svg)
        }
    };
}

icon!(ReadtimeIcon, "reading-time");
icon!(CalendarDaysIcon, "calendar");
icon!(CalendarUpdateIcon, "calendar-update");
icon!(PastIcon, "past");
icon!(NextIcon, "next");

#[component]
pub fn ReadTime(value: i64) -> Element {
    let rt = *value;
    let hours = rt / 3600;
    let rt = rt % 3600;
    let minutes = rt / 60;
    let seconds = rt % 60;

    let values = [(hours, "ساعت"), (minutes, "دقیقه"), (seconds, "ثانیه")]
        .iter()
        .filter(|(a, _)| *a > 0)
        .map(|(a, b)| format!("{a} {b}"))
        .collect::<Vec<_>>()
        .join(" و ");

    rsx! { "{values}" }
}

pub fn render_blogs<'a>(
    blogs_it: impl Iterator<Item = (&'a BlogItem, &'a BlogCategory)>,
    page: u32, pvec: &[u32], pages: u32, icat: Option<&BlogCategory>,
    tag: &Option<BlogTag>, all_cats: &[BlogCategory],
) -> String {
    let tag = tag.as_ref().map(|t| (format!("/blogs/tags/{}", &t.slug), t));
    let cat =
        icat.as_ref().map(|t| (format!("/blogs/categories/{}", &t.slug), t));
    let ccat = icat.as_ref().map(|c| c.id);

    let base_url = if let Some((url, _)) = &cat {
        url.as_str()
    } else if let Some((url, _)) = &tag {
        url.as_str()
    } else {
        "/blogs"
    };

    rsx! {
        main {
            id: "main-content",
            class: "simurgh-blogs",
            "aria-labelledby": "simurgh-archive-title",
            itemscope: true,
            itemtype: "https://schema.org/CollectionPage",

            div {
                class: "simurgh-blogs__container",

                nav {
                    class: "simurgh-breadcrumb",
                    "aria-label": "مسیر صفحه",

                    ol {
                        class: "simurgh-breadcrumb__list",
                        itemscope: true,
                        itemtype: "https://schema.org/BreadcrumbList",

                        BreadcrumbItem { name: "خانه", url: "/", pos: "1" }
                        BreadcrumbItem { name: "مقالات", url: "/blogs", pos: "2" }
                        if let Some((url , cat)) = &cat {
                            BreadcrumbItem { name: &cat.label, url: url, pos: "3" }
                        } else if let Some((url, tag)) = &tag {
                            BreadcrumbItem { name: &tag.label, url: url, pos: "3" }
                        }
                    }
                }

                if let Some((_, tag)) = tag {
                    header {
                        class: "simurgh-archive-header simurgh-archive-header--tag",

                        p {
                            class: "simurgh-archive-header__eyebrow",
                            span { "aria-hidden": true, "#"}
                            "برچسب"
                        }

                        h1 {
                            class: "simurgh-archive-header__title",
                            id: "simurgh-archive-title",
                            itemprop: "name",
                            "{tag.label}"
                        }

                        p {
                            class: "simurgh-archive-header__detail",
                            itemprop: "description",
                            Multiline { value: &tag.detail }
                        }

                        p {
                            class: "simurgh-archive-header__count",
                            "{tag.count} نوشته"
                        }
                    }
                }

                if let Some((_, cat)) = cat {
                    header {
                        class: "simurgh-archive-header simurgh-archive-header--category",
                        p { class: "simurgh-archive-header__eyebrow", "دسته‌بندی" }

                        h1 {
                            class: "simurgh-archive-header__title",
                            id: "simurgh-archive-title",
                            itemprop: "name",
                            "{cat.label}"
                        }

                        p {
                            class: "simurgh-archive-header__detail",
                            itemprop: "description",
                            Multiline { value: &cat.detail }
                        }

                        p {
                            class: "simurgh-archive-header__count",
                            "{cat.count} نوشته"
                        }
                    }
                }


                nav {
                    class: "simurgh-category-nav",
                    "aria-labelledby": "simurgh-category-nav-title",

                    h2 {
                        class: "simurgh-category-nav__title",
                        id: "simurgh-category-nav-title",
                        "دسته‌بندی‌ها"
                    }
                    ul {
                        class: "simurgh-category-nav__list",
                        role: "list",
                        li {
                            class: "simurgh-category-nav__item",
                            a {
                                class: "simurgh-category-nav__link",
                                href: "/blogs",
                                "همه نوشته‌ها"
                            }
                        }

                        for cat in all_cats {
                            li {
                                class: "simurgh-category-nav__item",
                                if Some(cat.id) == ccat {
                                    a {
                                        class: "simurgh-category-nav__link",
                                        href: "/blogs/categories/{cat.slug}",
                                        "aria-current": "page",

                                        "{cat.label}"
                                        span { class: "simurgh-category-nav__count", "{cat.count}" }
                                    }
                                } else {
                                    a {
                                        class: "simurgh-category-nav__link",
                                        href: "/blogs/categories/{cat.slug}",
                                        "{cat.label}"
                                        span { class: "simurgh-category-nav__count", "{cat.count}" }
                                    }
                                }
                            }
                        }
                    }
                }

                section {
                    class: "simurgh-blogs__section",
                    "aria-labelledby": "simurgh-blogs-list-title",

                    h2 {
                        class: "simurgh-visually-hidden",
                        id: "simurgh-blogs-list-title",
                        "فهرست نوشته‌ها"
                    }

                    ul {
                        class: "simurgh-blogs__list", role: "list",

                        for (blog, cat) in blogs_it {
                            li {
                                class: "simurgh-blogs__item",
                                BlogCard { cat: cat, blog: blog }
                            }
                        }
                    }

                    nav {
                        class: "simurgh-pagination",
                        "aria-label": "صفحه‌بندی نوشته‌ها",

                        ul {
                            class: "simurgh-pagination__list",
                            role: "list",
                            if page > 0 {
                                li {
                                    a {
                                        class: "simurgh-pagination__link simurgh-pagination__link--prev",
                                        href: "{base_url}?page={page - 1}",
                                        rel: "prev",
                                        "aria-label": "صفحه قبلی",

                                        svg {
                                            class: "simurgh-pagination__icon",
                                            viewBox: "0 0 16 16",
                                            "aria-hidden": "true",
                                            focusable: "false",

                                            path { d: "M6 3l5 5-5 5" }
                                        }
                                        span { class: "simurgh-pagination__label", "قبلی"}
                                    }
                                }
                            }
                            for p in pvec {
                                li {
                                    a {
                                        class: "simurgh-pagination__link",
                                        href: "{base_url}?page={p}",
                                        "aria-label": "صفحه {p+1}",
                                        "{p + 1}"
                                    }
                                }
                            }
                            
                            if page < pages {
                                li {
                                    a {
                                        class: "simurgh-pagination__link simurgh-pagination__link--next",
                                        href: "{base_url}?page={page + 1}",
                                        rel: "next",
                                        "aria-label": "صفحه بعدی",

                                        span { class: "simurgh-pagination__label", "بعدی" }
                                        svg {
                                            class: "simurgh-pagination__icon",
                                            viewBox: "0 0 16 16",
                                            "aria-hidden": "true",
                                            focusable: "false",

                                            path { d: "M10 3L5 8l5 5" }
                                        }
                                    }
                                }
                            }
                        }
                        p { class: "simurgh-pagination__status", "صفحه {page+1} از {pages+1}" }
                    }
                }
            }
        }
    }
    .render()
}
