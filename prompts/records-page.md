i want you to design me a page for my records/files each record is a file and i want to see a list of record cards that would display each record we have currently 3 kinds of records photo, video, audio
i want a search bar and a kind filter also i want pagination each page is 32 items and pages start of 0 if items are less than 32 there is no next page

this is my types

export type Record = { created_at:(number),duration:(number),external_usage:(number),has_m3u8:(boolean),height:(number),id:(number),kind:RecordKind,project:(number),salt:(string),size:(number),tag:(string),usage_count:(number),width:(number), };
export type RecordKind = "photo"|"video"|"audio";

make no logic at all just the pure jsx + style ill do all the state and what not my self

when i click on a record i want to show a popup of that record and then get the record usage record usages is like this

get records usages is a function that you get from me and it will return a promis to

export type RecordUsages = { blogs:(((number)[])),contents:(((number)[])), };

this is ids of blogs that use this record and ids of contents that use this record each have thier own respective url so show usges like list of button or links then i change the link the link is like this /projects/{record.project}/blogs/{blogid} same gose for content but instead of blogs its contents

also put a delete button on the card its self

i also can update the record tag and external usage

export type RecordUpdateBody = { external_usage:(boolean),tag:(string), };
this is the record update body.

also add a button for adding new records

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
and kind null is show all

if kind is image show the image and ill only provide you a function to turing a record into a url
if video show a video etc etc
