i have made a blog content system 

this is my blog type


pub struct Blog {
    pub id: i64,
    pub slug: String,
    // pub status: BlogStatus,
    pub author: Option<i64>,
    pub project: i64,
    pub category: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
    pub publish_at: Option<i64>,
    pub title: String,
    pub detail: String,
    pub content_html: String,
    pub read_time: i64,
    pub thumbnail: Option<i64>,
    pub thumbnail_url: Option<String>,
}

each blog has category and a list of tags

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

and what i want you to do is to give me an html and scss output for showing the blog in its own page

the navbar and footer are not to be generated so what i want is the meat of the page no navbar no footer nothing that just the main content 

i want to show the blog thumbnail. how log to read. publish and update date
i want a list of table of content. like list of <a> tags 

put some sample data i fill it my self only give me the html structure i have to rewire it again in rust anyway. so give me just html and scss styling
use the simurgh— prefix for all classes to you use
use only css variables because this is a sass website other ppl can change the color schema of their blogs basically use use css variabels that other devs can change however they like but also have some good defaults for a light theme
all labels must be in فارسی and remember THIS IS FOR SEO so all the aria- attribites and use the correct html elements. its very important 
also this must be responsive.

/unslop


so in short here is what you have to design

the blogs headear + bread crumbles
show thumnbail. title. description in header
show how long to read. aka read time.
have some sort of main secion that i can inser the blog html in
have a table of content at the side which is sticking in desktop
have a list of tags at the end of the blog content
have a list of related blog cards at the end as well
each blog card has a thumbnail
a link to category
blog title and description also publish time
