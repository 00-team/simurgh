i want to you deisgn me a solid js component for a record / file picker
in dark theme and farsi labels. make it simple

i want a component that has a search bar and has a 3 button for filters the record kind ( audio, video, photo)

this is my record type

export type RecordKind = "photo"|"video"|"audio";
export type Record = { created_at:(number),duration:(number),has_m3u8:(boolean),height:(number),id:(number),kind:RecordKind,project:(number),salt:(string),size:(number),tag:(string),usage_count:(number),width:(number), };

so show a list of records with their respective tags and the photo or video or audio that they have as like record cards that i can select make no logic at all just the pure jsx + style ill do all the state and what not my self

i also want to be able to add a record/file if i didnt want to chose any so this is like a popup thing make the width and height 100%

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
