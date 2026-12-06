import { For, type Component, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import * as a from 'abi'
import './style/heading.scss'
import { EditorBlockProps } from '.'

type BlogHeading = Extract<a.ContentBlock, { kind: 'heading' }>

type SegmentOption<T> = {
    value: T
    label: string
}

type SegmentedProps<T> = {
    label: string
    options: SegmentOption<T>[]
    value: T
    on_pick(value: T): void
}

const MIN_LEVEL = 1
const MAX_LEVEL = 6

const LEVEL_OPTIONS: SegmentOption<number>[] = [
    { value: 1, label: 'تیتر ۱' },
    { value: 2, label: 'تیتر ۲' },
    { value: 3, label: 'تیتر ۳' },
    { value: 4, label: 'تیتر ۴' },
    { value: 5, label: 'تیتر ۵' },
    { value: 6, label: 'تیتر ۶' },
]

const ALIGN_OPTIONS: SegmentOption<a.ContentAlign>[] = [
    { value: 'right', label: 'راست' },
    { value: 'center', label: 'وسط' },
    { value: 'left', label: 'چپ' },
]

const DIR_OPTIONS: SegmentOption<a.ContentDirection>[] = [
    { value: 'rtl', label: 'راست‌به‌چپ' },
    { value: 'ltr', label: 'چپ‌به‌راست' },
]

const clamp_level = (level: number) =>
    Math.min(Math.max(Math.round(level) || MIN_LEVEL, MIN_LEVEL), MAX_LEVEL)

// plaintext-only keeps pasted html out, older browsers fall back to true
const make_editable = (el: HTMLElement) => {
    el.contentEditable = 'plaintext-only'
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'
}

function Segmented<T extends string | number>(
    props: SegmentedProps<T>
): JSX.Element {
    return (
        <div class='heading-editor-field'>
            <span class='heading-editor-label'>{props.label}</span>
            <div
                class='heading-editor-segmented'
                role='group'
                aria-label={props.label}
            >
                <For each={props.options}>
                    {option => (
                        <button
                            type='button'
                            class='heading-editor-segment'
                            classList={{
                                'is-active': props.value === option.value,
                            }}
                            aria-pressed={props.value === option.value}
                            onClick={() => props.on_pick(option.value)}
                        >
                            {option.label}
                        </button>
                    )}
                </For>
            </div>
        </div>
    )
}

export const EditorHeadingBlock: Component<
    EditorBlockProps<BlogHeading>
> = P => {
    const tag = () => `h${clamp_level(P.block.level)}`

    // the element is replaced when the level changes, so the text is set
    // once per mount and never rebound, which keeps the caret in place
    const setup_title = (el: HTMLElement) => {
        make_editable(el)
        el.textContent = P.block.content
    }

    const on_title_input: JSX.EventHandler<HTMLElement, InputEvent> = e => {
        const text = (e.currentTarget.textContent ?? '').replace(/\n/g, ' ')
        P.update(mut => {
            mut.content = text
        })
    }

    const on_title_keydown: JSX.EventHandler<
        HTMLElement,
        KeyboardEvent
    > = e => {
        if (e.key === 'Enter') e.preventDefault()
    }

    const on_id_input: JSX.EventHandler<HTMLInputElement, InputEvent> = e => {
        const id = e.currentTarget.value.replace(/\s+/g, '-')
        P.update(mut => {
            mut.id = id
        })
    }

    return (
        <div class='heading-editor' dir='rtl'>
            <Dynamic
                component={tag()}
                ref={setup_title}
                class='heading-editor-title'
                data-level={clamp_level(P.block.level)}
                data-placeholder='عنوان را بنویسید'
                dir={P.block.dir}
                style={{ 'text-align': P.block.align }}
                onInput={on_title_input}
                onKeyDown={on_title_keydown}
            />

            <div class='heading-editor-toolbar'>
                <Segmented
                    label='سطح'
                    options={LEVEL_OPTIONS}
                    value={clamp_level(P.block.level)}
                    on_pick={level =>
                        P.update(mut => {
                            mut.level = level
                        })
                    }
                />
                <Segmented
                    label='چینش'
                    options={ALIGN_OPTIONS}
                    value={P.block.align}
                    on_pick={align =>
                        P.update(mut => {
                            mut.align = align
                        })
                    }
                />
                <Segmented
                    label='جهت'
                    options={DIR_OPTIONS}
                    value={P.block.dir}
                    on_pick={dir =>
                        P.update(mut => {
                            mut.dir = dir
                        })
                    }
                />

                <div class='heading-editor-field'>
                    <label class='heading-editor-label' for='heading-editor-id'>
                        شناسه
                    </label>
                    <div class='heading-editor-id'>
                        <span class='heading-editor-id-hash'>#</span>
                        <input
                            id='heading-editor-id'
                            class='heading-editor-id-input'
                            type='text'
                            dir='ltr'
                            spellcheck={false}
                            autocomplete='off'
                            placeholder='intro'
                            value={P.block.id ?? ''}
                            onInput={on_id_input}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

// import { Component, JSX } from 'solid-js'
// import { PilcrowLeftIcon, PilcrowRightIcon } from 'icons'
// import './style/heading.scss'
//
// import * as a from 'abi'
// import { LOCALE } from 'locale'
// import { EditorBlockProps } from '.'
//
// const HEADERS = [
//     'عنوان',
//     'سر صفحه',
//     'عنوان فرعی',
//     'عنوان بند',
//     'عنوان کوچک',
//     'عنوان کوچک تر',
// ]
//
// type BlogHeading = Extract<a.ContentBlock, { kind: 'heading' }>
//
// export const EditorHeadingBlock: Component<
//     EditorBlockProps<BlogHeading>
// > = P => {
//     const HEADING: Component<{ children: JSX.Element }>[] = [
//         P => <h1 class='section_title'>{P.children}</h1>,
//         P => <h2 class='title_hero'>{P.children}</h2>,
//         P => <h3 class='title'>{P.children}</h3>,
//         P => <h4 class='title'>{P.children}</h4>,
//         P => <h5 class='title'>{P.children}</h5>,
//         P => <h6 class='title'>{P.children}</h6>,
//     ]
//
//     return (
//         <div class='block-heading'>
//             <div class='heading-actions'>
//                 <div class='actions-wrapper headings'>
//                     {HEADERS.map((t, i) => (
//                         <button
//                             class='action title_smaller'
//                             classList={{ active: P.block.level === i + 1 }}
//                             onClick={() => P.update(b => (b.level = i + 1))}
//                         >
//                             {t}
//                         </button>
//                     ))}
//                 </div>
//
//                 <div class='actions-row'>
//                     <div class='actions-wrapper directions'>
//                         {a.CONTENT_DIRECTION.map((dir, i) => (
//                             <button
//                                 classList={{ active: P.block.dir === dir }}
//                                 class='action icon'
//                                 onClick={() => P.update(b => (b.dir = dir))}
//                             >
//                                 {[<PilcrowRightIcon />, <PilcrowLeftIcon />][i]}
//                             </button>
//                         ))}
//                     </div>
//                     <div class='actions-wrapper aligns'>
//                         {a.CONTENT_ALIGN.map(align => (
//                             <button
//                                 class='action icon'
//                                 onClick={() => {
//                                     P.update(b => (b.align = align))
//                                 }}
//                                 classList={{ active: P.block.align === align }}
//                             >
//                                 {LOCALE.blog_align(align)}
//                             </button>
//                         ))}
//                     </div>
//                 </div>
//             </div>
//             <div
//                 class='heading'
//                 style={{
//                     'text-align': P.block.align,
//                     direction: P.block.dir,
//                 }}
//             >
//                 <input
//                     class='styled title_small'
//                     value={P.block.content}
//                     style={{
//                         'text-align': P.block.align,
//                         direction: P.block.dir,
//                     }}
//                     onInput={e =>
//                         P.update(b => (b.content = e.currentTarget.value))
//                     }
//                 />
//                 {HEADING[P.block.level - 1]({ children: P.block.content })}
//             </div>
//         </div>
//     )
// }
