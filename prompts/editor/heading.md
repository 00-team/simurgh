i want you to design me one of my custom blog editors blocks
the block is a checklist block

this is the full blocks type

export type ContentBlock = ({ align:ContentAlign,content:(string),dir:ContentDirection,kind:("heading"),level:(number), })|({ align:ContentAlign,dir:ContentDirection,groups:((ContentTextGroup[])),kind:("text"), })|({ align:ContentAlign,alt:(string),kind:("image"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("audio"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("video"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("map"),latitude:(number),longitude:(number), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentListItem[])),kind:("list"),ordered:(boolean), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentCheckListItem[])),kind:("check_list"),ordered:(boolean), })|({ align:ContentAlign,allow_fullscreen:(boolean),kind:("iframe"),src:(string),title:(string), })|({ align_items:(string),children:((ContentBlock[])),flex_direction:(string),flex_wrap:(string),gap:(string),justify_content:(string),kind:("layout_flex"), })|({ kind:("break"), })|({ kind:("empty"), });

export type ContentAlign = "left"|"center"|"right";
export type ContentDirection = "ltr"|"rtl";


and i want you to design my only the heading block component in solid js make it simple and dark theme also in فارسی

so you basically get this these types


the block type:
{ align:ContentAlign,content:(string),dir:ContentDirection,kind:("heading"),level:(number), }

and 


like this

this is the base of it

import * as a from 'abi'
type BlogHeading = Extract<a.ContentBlock, { kind: 'heading' }>

export const EditorHeadingBlock: Component<
    EditorBlockProps<BlogHeading>
> = P => {


export type EditorBlockProps<T extends a.ContentBlock> = {
    update(cb: (mut: Omit<T, 'kind'>) => void): void
    block: T
}



start from here

i want a simple heading editor that i can edit the content which is text inside h1 or h2 or h3 and also edit the id  which is the html id attr also a level picker which is not a number editor and also align and dir 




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
dark theme. simple use simple ash and white color schema no blue or random color accents
