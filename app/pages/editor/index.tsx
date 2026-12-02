import { useNavigate, useParams } from '@solidjs/router'
import { addAlert, Fanel } from 'comps'
import {
    ArrowLeftIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    EraseIcon,
    EyeIcon,
    EyeOffIcon,
    PlusIcon,
    RotateCcwIcon,
    SaveIcon,
    TrashIcon,
} from 'icons'

import { Component, createEffect, createMemo, Show } from 'solid-js'
import { createStore, produce } from 'solid-js/store'
import { setPopup } from 'store/popup'
import { EditorAudioBlock } from './audio'
import { EditorEmptyBlock } from './empty'
import { EditorHeadingBlock } from './heading'
import { EditorImageBlock } from './image'
import { EditorMapBlock } from './map'
import { pre_save } from './store'
import './style/index.scss'
import { EditorTextBlock } from './text'
import { EditorVideoBlock } from './video'

import * as a from 'abi'
import { EditorIframeBlock } from './iframe'
import { EditorLayFlexBlock } from './flex'

type Store = {
    // blog: a.Blog
    data: a.ContentBlock[]
    og_data: a.ContentBlock[]
    blog_id: number
    pid: number
    active: number
    // block: a.ContentBlock | undefined
    // tg: number // text group active index
    // tgroup: a.ContentTextGroup | undefined
    show_groups: boolean
    show_raw: boolean
}
const [store, setStore] = createStore<Store>({
    // blog: { ...a.BLOG_DEF },
    data: [],
    og_data: [],
    blog_id: 0,
    pid: 0,
    active: -1,
    // tg: -1,
    show_groups: false,
    show_raw: false,
    // get block() {
    //     return this.data[this.active]
    // },
    // get tgroup() {
    //     if (!this.block || this.block.kind != 'text') return
    //     return this.block.groups[this.tg]
    // },
})

export default () => {
    const nav = useNavigate()
    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))
    const bidm = createMemo(() => Number(params.bid))

    createEffect(() => {
        a.api_projects_blogs_get(
            { pid: pidm(), bid: bidm() },
            { exclude_status: [404] }
        ).then(r => {
            if (r.err()) return nav('/projects/')
            setStore({
                data: r.body.data,
                og_data: r.body.data,
                blog_id: r.body.id,
                pid: r.body.project,
            })
        })
    })

    async function blog_update_data() {
        if (!store.blog_id) return

        let r = await a.api_projects_blogs_data_put(
            {
                pid: store.pid,
                bid: store.blog_id,
            },
            store.data
        )

        if (r.err()) return

        addAlert({
            subject: 'موفق',
            content: 'بلاگ شما با موفقیت ذخیره شد.',
            type: 'success',
            timeout: 3,
        })
        setStore({ data: r.body.data, og_data: r.body.data })
    }

    let taraw!: HTMLTextAreaElement
    function save_raw() {
        setStore({ data: JSON.parse(taraw.value) })
    }

    return (
        <div class='editor-fnd'>
            <Fanel
                open={store.show_raw}
                onClose={() => setStore({ show_raw: false })}
            >
                <div class='raw-data'>
                    <textarea
                        ref={taraw}
                        class='styled'
                        value={JSON.stringify(store.data, null, 4)}
                    />
                    <button class='styled' onclick={save_raw}>
                        save
                    </button>
                </div>
            </Fanel>
            <div class='go-back'>
                <button
                    class='go-back-btn icon'
                    onClick={() => nav(`/projects/${pidm()}/blogs/${bidm()}/`)}
                >
                    <ArrowLeftIcon />
                </button>
            </div>
            <div class='editor-container'>
                <div class='actions'>
                    <div class='ctas left'>
                        <button
                            class='cta title_smaller'
                            onclick={() => {
                                document.dispatchEvent(pre_save)
                                blog_update_data()
                            }}
                        >
                            <div class='holder'>ذخیره</div>
                            <div class='icon'>
                                <SaveIcon />
                            </div>
                        </button>
                        <button
                            class='cta title_smaller erase'
                            onClick={() => {
                                setPopup({
                                    show: true,
                                    Icon: EraseIcon,
                                    title: 'پاک کردن',
                                    type: 'warning',
                                    onSubmit: () => setStore({ data: [] }),
                                    content: 'مطمعن به پاک کردن هستید؟',
                                })
                            }}
                        >
                            <div class='holder'>پاک کردن</div>
                            <div class='icon'>
                                <EraseIcon />
                            </div>
                        </button>
                        <button
                            class='cta title_smaller reset'
                            onClick={() => {
                                setPopup({
                                    show: true,
                                    Icon: RotateCcwIcon,
                                    title: 'ریست کردن',
                                    type: 'error',
                                    onSubmit: () => {
                                        setStore(s => ({
                                            data: JSON.parse(
                                                JSON.stringify(s.og_data)
                                            ),
                                        }))
                                    },
                                    content: 'مطمعن به ریست کردن هستید؟',
                                })
                            }}
                        >
                            <div class='holder'> ریست </div>
                            <div class='icon'>
                                <RotateCcwIcon />
                            </div>
                        </button>
                    </div>
                    <div class='ctas right'>
                        <button
                            class='cta title_smaller see'
                            onclick={() => setStore({ show_raw: true })}
                        >
                            raw
                        </button>
                        <button
                            class='cta title_smaller see'
                            onclick={() =>
                                setStore(s => ({ show_groups: !s.show_groups }))
                            }
                        >
                            <div class='holder'>
                                {' '}
                                {store.show_groups
                                    ? 'مخفی کردن گروه ها'
                                    : 'نشان دادن گروه ها'}{' '}
                            </div>
                            <div class='icon'>
                                <Show
                                    when={store.show_groups}
                                    fallback={<EyeIcon />}
                                >
                                    <EyeOffIcon />
                                </Show>
                            </div>
                        </button>
                        <button
                            class='cta title_smaller add'
                            onClick={() => {
                                setStore(
                                    produce(s => {
                                        s.data.push({ kind: 'empty' })
                                    })
                                )

                                let editor =
                                    document.querySelector<HTMLElement>(
                                        '.editor-wrapper'
                                    )!

                                editor.scrollTo({
                                    top: editor.scrollHeight,
                                    behavior: 'smooth',
                                })
                            }}
                        >
                            <div class='holder'>اضافه بلاک</div>
                            <div class='icon'>
                                <PlusIcon />
                            </div>
                        </button>
                    </div>
                </div>
                <div class='editor-wrapper'>
                    <div class='editor'>
                        <Show when={store.data.length == 0}>
                            <div class='message add-block'>
                                <button
                                    class='add-cta title'
                                    onClick={() =>
                                        setStore(
                                            produce(s => {
                                                s.data.push({ kind: 'empty' })
                                            })
                                        )
                                    }
                                >
                                    بلاک اضافه کنید
                                </button>
                            </div>
                        </Show>
                        {store.data.map((block, i, _) => (
                            <>
                                <EditorBlock
                                    block={block}
                                    idx={i}
                                    active={store.active == i}
                                    make_active={() => {
                                        if (store.active != i) {
                                            setStore({ active: i })
                                        }
                                    }}
                                    full_edit={v =>
                                        setStore(
                                            produce(s => {
                                                s.data[i] = v
                                            })
                                        )
                                    }
                                    update={cb => {
                                        setStore(
                                            produce(s => {
                                                cb(s.data[i])
                                            })
                                        )
                                    }}
                                />
                                {/* {i != a.length - 1 && <div class='line' />} */}
                            </>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export type EditorBlockProps<T extends a.ContentBlock> = {
    idx: number
    make_active(): void
    update(cb: (mut: Omit<T, 'kind'>) => void): void
    full_edit(block: a.ContentBlock): void
    block: T
    active: boolean
}

export const EDITOR_BLOCKS: {
    [T in a.ContentBlock as T['kind']]: Component<EditorBlockProps<T>>
} = {
    iframe: EditorIframeBlock,
    layout_flex: EditorLayFlexBlock,
    check_list: () => 'todo',
    list: () => 'todo',
    heading: EditorHeadingBlock,
    text: EditorTextBlock,
    image: EditorImageBlock,
    empty: EditorEmptyBlock,
    break: () => (
        <div class='block-break title_small'>
            خط افقی
            <hr />
        </div>
    ),
    audio: EditorAudioBlock,
    video: EditorVideoBlock,
    map: EditorMapBlock,
}

const EditorBlock: Component<EditorBlockProps<a.ContentBlock>> = P => {
    return (
        <div
            class='block'
            classList={{
                last: P.idx == store.data.length - 1,
                active: P.active,
            }}
            onMouseDown={P.make_active}
        >
            <div class='content'>
                {EDITOR_BLOCKS[P.block.kind](
                    // @ts-ignore
                    P
                )}
            </div>
            <div class='block-actions'>
                <button
                    class='block-action icon'
                    disabled={P.idx == 0}
                    onClick={e => {
                        e.stopPropagation()
                        e.preventDefault()
                        setStore(
                            produce(s => {
                                let [b] = s.data.splice(P.idx, 1)
                                s.data.splice(P.idx - 1, 0, b)
                                s.active = P.idx - 1
                            })
                        )
                    }}
                >
                    <ChevronUpIcon />
                </button>
                <button
                    class='block-action icon delete'
                    onclick={() => {
                        setPopup({
                            show: true,
                            content: 'از حذف کردن بلاک مطمعنید؟',
                            Icon: TrashIcon,
                            onSubmit: () => {
                                setStore(
                                    produce(s => {
                                        s.data.splice(P.idx, 1)
                                    })
                                )
                            },
                            title: 'حذف بلاک',
                            type: 'error',
                        })
                    }}
                >
                    <TrashIcon />
                </button>
                <button
                    class='block-action icon'
                    disabled={P.idx == store.data.length - 1}
                    onClick={e => {
                        e.preventDefault()
                        e.stopPropagation()
                        setStore(
                            produce(s => {
                                let [b] = s.data.splice(P.idx, 1)
                                s.data.splice(P.idx + 1, 0, b)
                                s.active = P.idx + 1
                            })
                        )
                    }}
                >
                    <ChevronDownIcon />
                </button>
            </div>
        </div>
    )
}
