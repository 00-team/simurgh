i want you to design me my blog tags pages
so i have made a custom cms for blogs and each blog has some tags you can make a list of tags in your project and assign multiple of these tags per blog . but i want you to just design me a page to manage these tags. add a tag. delete a tag edit a tag. see
i want a tag card with name, detail , blog count , edit , delete
each page is 32 and pages start from 0 if the items are less than 32 there is no next page make the ui in farsi rtl. make it simple and dark themed ash color + white
i also want a search bar

each tag also has a button or url that would to to this url
/projects/{tag.project}/blogs/?tag={tag.id}
this is my types and functions

export type BlogTag = { count:(number),detail:(string),id:(number),label:(string),project:(number),slug:(string), };

solidjs + typescript + scss use nested styling rules. use class prefixes do not use camelCase . variabels and function name all snake_case. types are PascalCase
and constatnts are all uppercase with underline
only output two files one .tsx and one .scss
make it dark theme
dont use sass variabels only css variables
no crazy ass javascript animation no npm packages only solidjs
no javascript animations at all only css animation if needed
in general i like simple things
i also hate html form tag do not ever use that
/unslop

make the ui labels in فارسی
put the pagination at the top as well

make no logic at all just the pure jsx + style ill do all the state and what not my self
put have some logic like a page state and just give me the onPageChange or onSearch
