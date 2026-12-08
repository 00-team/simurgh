i want you to design me one of my custom blog editors blocks
the block is a image block

this is the full blocks type

export type ContentBlock = ({ align:ContentAlign,content:(string),dir:ContentDirection,kind:("heading"),level:(number), })|({ align:ContentAlign,dir:ContentDirection,groups:((ContentTextGroup[])),kind:("text"), })|({ align:ContentAlign,alt:(string),kind:("image"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("audio"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("video"),record_id?:(((number) | null)),url:(string), })|({ align:ContentAlign,kind:("map"),latitude:(number),longitude:(number), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentListItem[])),kind:("list"),ordered:(boolean), })|({ align:ContentAlign,dir:ContentDirection,items:((ContentCheckListItem[])),kind:("check_list"),ordered:(boolean), })|({ align:ContentAlign,kind:("i_frame"),src:(string), })|({ kind:("break"), })|({ kind:("empty"), });
export type ContentAlign = "left"|"center"|"right";

and i want you to design my only the image block components in solid js make it simple and dark theme also in فارسی

so you basically get this type
{ align:ContentAlign,alt:(string),kind:("image"),record_id?:(((number) | null)),url:(string), }

like this

this is the base of it

type BlogImage = Extract<a.ContentBlock, { kind: 'image' }>

type Props = {
idx: number
block: BlogImage
}
export const EditorImageBlock: Component<Props> = P => {

start from here

i want a simple align changer
i want a input for alt i want a button called pick a file but in farsi ofcourse

here is the deal images can have optianlly a record. a record is a uploaded file in my server but you can also have a image block with only a url (from an external source ofc)

so users can set a url without picking a record thus if the url is custom so i also need a url input but there is no need to edit record_id directly as any input you can optianlly show it tho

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
dark theme. simple
