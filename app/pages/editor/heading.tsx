import { Component, JSX } from 'solid-js'
import { PilcrowLeftIcon, PilcrowRightIcon } from 'icons'
import './style/heading.scss'

import * as a from 'abi'
import { LOCALE } from 'locale'
import { EditorBlockProps } from '.'

const HEADERS = [
    'عنوان',
    'سر صفحه',
    'عنوان فرعی',
    'عنوان بند',
    'عنوان کوچک',
    'عنوان کوچک تر',
]

type BlogHeading = Extract<a.ContentBlock, { kind: 'heading' }>

export const EditorHeadingBlock: Component<
    EditorBlockProps<BlogHeading>
> = P => {
    const HEADING: Component<{ children: JSX.Element }>[] = [
        P => <h1 class='section_title'>{P.children}</h1>,
        P => <h2 class='title_hero'>{P.children}</h2>,
        P => <h3 class='title'>{P.children}</h3>,
        P => <h4 class='title'>{P.children}</h4>,
        P => <h5 class='title'>{P.children}</h5>,
        P => <h6 class='title'>{P.children}</h6>,
    ]

    return (
        <div class='block-heading'>
            <div class='heading-actions'>
                <div class='actions-wrapper headings'>
                    {HEADERS.map((t, i) => (
                        <button
                            class='action title_smaller'
                            classList={{ active: P.block.level === i + 1 }}
                            onClick={() => P.update(b => (b.level = i + 1))}
                        >
                            {t}
                        </button>
                    ))}
                </div>

                <div class='actions-row'>
                    <div class='actions-wrapper directions'>
                        {a.CONTENT_DIRECTION.map((dir, i) => (
                            <button
                                classList={{ active: P.block.dir === dir }}
                                class='action icon'
                                onClick={() => P.update(b => (b.dir = dir))}
                            >
                                {[<PilcrowRightIcon />, <PilcrowLeftIcon />][i]}
                            </button>
                        ))}
                    </div>
                    <div class='actions-wrapper aligns'>
                        {a.CONTENT_ALIGN.map(align => (
                            <button
                                class='action icon'
                                onClick={() => {
                                    P.update(b => (b.align = align))
                                }}
                                classList={{ active: P.block.align === align }}
                            >
                                {LOCALE.blog_align(align)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            <div
                class='heading'
                style={{
                    'text-align': P.block.align,
                    direction: P.block.dir,
                }}
            >
                <input
                    class='styled title_small'
                    value={P.block.content}
                    style={{
                        'text-align': P.block.align,
                        direction: P.block.dir,
                    }}
                    onInput={e =>
                        P.update(b => (b.content = e.currentTarget.value))
                    }
                />
                {HEADING[P.block.level - 1]({ children: P.block.content })}
            </div>
        </div>
    )
}
