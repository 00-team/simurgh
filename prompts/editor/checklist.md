i want you to design me one of my custom blog editors blocks
the block is a checklist block

this is the full blocks type

export type ContentBlock = ({ align:ContentAlign,content:(string),dir:ContentDirection,kind:("heading"),level:(number), })|({ align:ContentAlign,dir:ContentDirection,groups:((ContentTextGroup[])),kind:("text"), })|({ align:ContentAlign,alt:(string),kind:("image"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("audio"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("video"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("map"),latitude:(number),longitude:(number), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentListItem[])),kind:("list"),ordered:(boolean), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentCheckListItem[])),kind:("check_list"),ordered:(boolean), })|({ align:ContentAlign,allow_fullscreen:(boolean),kind:("iframe"),src:(string),title:(string), })|({ align_items:(string),children:((ContentBlock[])),flex_direction:(string),flex_wrap:(string),gap:(string),justify_content:(string),kind:("layout_flex"), })|({ kind:("break"), })|({ kind:("empty"), });

export type ContentAlign = "left"|"center"|"right";


and i want you to design my only the checklist block components in solid js make it simple and dark theme also in فارسی

so you basically get this these types


the block type:
{ align:ContentAlign,dir:ContentDirection,items:((ContentCheckListItem[])),kind:("check_list"),ordered:(boolean), }

and 

export type ContentCheckListItem = { checked:(boolean),children?:((((ContentCheckListItem[])) | null)),text:(string), };

like this

this is the base of it

import * as a from 'abi'
type BlogChecklist = Extract<a.ContentBlock, { kind: 'check_list' }>

export type EditorBlockProps<T extends a.ContentBlock> = {
    update(cb: (mut: Omit<T, 'kind'>) => void): void
    block: T
}

export const EditorChecklistBlockInner: Component<
    EditorBlockProps<BlogChecklist>
> = P => {

start from here

i want a simple check list editor that i can also update item checks




solidjs + typescript + scss use nested styling rules. use class prefixes do 
not use camelCase . variabels and function name all snake_case. types are PascalCase 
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
