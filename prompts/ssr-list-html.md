i have made a blog content system 

this is my blog types

```rust
pub struct BlogItem {
    pub id: i64,
    pub slug: String,
    pub author: Option<i64>,
    pub project: i64,
    pub category: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
    pub publish_at: Option<i64>,
    pub title: String,
// description 
    pub detail: String,
    pub read_time: i64,
    pub thumbnail: Option<i64>,
    pub thumbnail_url: Option<String>,
}

// each blog has category and a list of tags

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
/// label is title
    pub label: String,
// detail is description
    pub detail: String,
    pub count: i64,
}

```

and what i want you to do is to give me an html and scss output for showing the blogs list page i want a generic blog page with showing list of blog cards i already have a design for each blog card so no need to include that put a place holder for blog cards i want pagination that shows prev pages and next pages 

```rust
let mut pages = 0u32;
    let mut pvec = Vec::<u32>::with_capacity(5);

    if blogs.len() >= 32 {
        let count = ... total count ...;

        pages = (count.count / 32) as u32;
        if q.page > 2 {
            pvec.push(q.page - 2)
        }
        if q.page > 1 {
            pvec.push(q.page - 1)
        }
        if pages > 0 {
            pvec.push(q.page);
        }
        if q.page + 1 < pages {
            pvec.push(q.page + 1)
        }
        if q.page + 2 < pages {
            pvec.push(q.page + 2)
        }
    }
```

the navbar and footer are not to be generated so what i want is the meat of the page no navbar no footer nothing that just the main content 

i want you to show a tag header and a category header put both of these in the html output i pick based on lets say if its /blogs/tags/{tag-slug} if its in this page i show the tag header if in another page i show the category header. in the category and tag header show the title. and show the detail/description

i also want you to show a list of all categories as a links  in the html all categoreis are about 10 or 20 so not a big problem 

put some sample data i fill it my self only give me the html structure i have to rewire it again in rust anyway. so give me just html and scss styling
use the simurgh- prefix for all classes to you use
use only css variables because this is a sass website other ppl can change the color schema of their blogs basically use use css variabels that other devs can change however they like but also have some good defaults for a light theme
all labels must be in فارسی and remember THIS IS FOR SEO so all the aria- attribites and use the correct html elements. its very important 
also this must be responsive.

/unslop


this is my current common style for blog cards and also all of css varabiels for the blog page i already have the blog page so just for your reference this is the variables and blog card style
