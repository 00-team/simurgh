import { useNavigate, useParams } from '@solidjs/router'
import {
    ArrowLeftIcon,
    ArrowUpLeftIcon,
    CalculatorIcon,
    ImageIcon,
    RotateCcwIcon,
    SaveIcon,
    TextCursorIcon,
    TrashIcon,
    WrenchIcon,
    XIcon,
} from 'icons'
import { createEffect, createMemo, on, Show } from 'solid-js'
import { createStore, produce } from 'solid-js/store'

import { addAlert } from 'comps'
import { fmt_date_input, fmt_datetime, fmt_hms, record_url } from 'shared'
import { setPopup } from 'store/popup'
import './style/blog.scss'

import * as a from 'abi'
import { RecordPicker } from 'comps/record-picker'
import { TagPicker } from 'comps/tag-picker'
import { CategoryPicker } from 'comps/category-picker'

const WORD_PRE_SECONDS = 2.69

export default () => {
    type State = {
        blog: a.Blog
        editing: boolean
        edit: a.BlogUpdateBody
        edit_thumbnail_url?: string
        select_thumbnail: boolean
        pick_tags: boolean
        pick_cat: boolean
        tags: a.BlogTag[]
        category: a.BlogCategory | null
    }
    const [state, setState] = createStore<State>({
        blog: { ...a.BLOG_DEF },
        tags: [],
        select_thumbnail: false,
        category: null,
        pick_tags: false,
        pick_cat: false,
        editing: false,
        edit: { ...a.BLOG_UPDATE_BODY_DEF },
    })
    const nav = useNavigate()
    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))
    const bid = createMemo(() => Number(params.bid))

    let preview!: HTMLDivElement
    createEffect(() => {
        preview.innerHTML = state.blog.html
    })

    createEffect(
        on(
            () => {
                state.blog
            },
            () => {
                setState(
                    produce(s => {
                        s.edit = {
                            thumbnail: s.blog.thumbnail,
                            slug: s.blog.slug,
                            detail: s.blog.detail,
                            read_time: s.blog.read_time,
                            title: s.blog.title,
                            category: s.blog.category,
                            publish_at: s.blog.publish_at,
                        }
                    })
                )
            },
            { defer: true }
        )
    )

    const changed = createMemo(
        () =>
            state.blog.slug != state.edit.slug ||
            state.blog.title != state.edit.title ||
            state.blog.detail != state.edit.detail ||
            state.blog.read_time != state.edit.read_time ||
            state.blog.publish_at != state.edit.publish_at ||
            state.blog.thumbnail != state.edit.thumbnail ||
            state.blog.category != state.edit.category
    )

    createEffect(() => {
        a.api_projects_blogs_get(
            { pid: pidm(), bid: bid() },
            { exclude_status: [404] }
        ).then(r => {
            if (r.err()) return nav('/projects/')
            setState({
                blog: r.body.blog,
                tags: r.body.tags,
                category: r.body.category,
            })
        })
    })

    async function blog_delete() {
        if (!state.blog.id) return

        let pid = state.blog.project
        let r = await a.api_projects_blogs_del({ pid, bid: state.blog.id })
        if (r.err()) return
        nav(`/projects/${pid}/blogs/`)
    }

    async function fetch_tags() {
        if (!state.blog.id) return

        let r = await a.api_projects_blogs_tags_list({
            pid: state.blog.project,
            bid: state.blog.id,
        })
        if (r.err()) return
        setState({ tags: r.body })
    }

    async function blog_update() {
        if (!state.blog.id) return

        let r = await a.api_projects_blogs_patch(
            {
                pid: state.blog.project,
                bid: state.blog.id,
            },
            state.edit
        )
        if (r.err()) return
        setState({ blog: r.body, editing: false })
    }

    function reset() {
        setState(
            produce(s => {
                s.edit = { ...s.blog }
            })
        )
    }

    function calculate_read_time() {
        let total_words = 0
        for (let block of state.blog.data) {
            if (block.kind == 'text') {
                for (let g of block.groups) {
                    for (let line of g.content) {
                        total_words += line.trim().split(/\s+/).length
                    }
                }
            } else if (block.kind == 'heading') {
                total_words += block.content.trim().split(/\s+/).length
            }
        }
        setState(
            produce(s => {
                s.edit.read_time = ~~(total_words / WORD_PRE_SECONDS)
                // s.edit.read_time = total_words
            })
        )
    }

    // const STATUS_DPY: { [k in BlogStatus]: [string, string] } = {
    //     draft: ['پیش نویس', 'var(--yellow)'],
    //     published: ['منتشر شده', 'var(--green)'],
    // }

    return (
        <div class='blog-fnd'>
            <TagPicker
                open={state.pick_tags}
                blog_id={state.blog.id}
                onClose={() => setState('pick_tags', false)}
                onSave={fetch_tags}
            />
            <CategoryPicker
                open={state.pick_cat}
                onSelect={cat => {
                    setState(
                        produce(s => {
                            s.pick_cat = false
                            if (cat) {
                                s.edit.category = cat.id
                                s.category = cat
                            }
                        })
                    )
                }}
                selected={state.edit.category || null}
            />
            <RecordPicker
                open={state.select_thumbnail}
                kind='photo'
                onSelect={r => {
                    setState(
                        produce(s => {
                            s.select_thumbnail = false
                            if (r) {
                                s.edit.thumbnail = r.id
                                s.edit_thumbnail_url = record_url(r)
                            }
                        })
                    )
                }}
            />

            <div class='actions'>
                <div class='ctas'>
                    <button
                        class='go-back icon'
                        style={{ '--color': 'var(--blue)' }}
                        onClick={() => nav(`/projects/${pidm()}/`)}
                    >
                        <ArrowUpLeftIcon />
                    </button>
                    <button
                        class='go-back icon'
                        style={{ '--color': 'var(--blue)' }}
                        onClick={() => nav(`/projects/${pidm()}/blogs/`)}
                    >
                        <ArrowLeftIcon />
                    </button>
                </div>
                <div class='ctas'>
                    <Show when={!state.editing}>
                        <button
                            class='cta title_smaller editor'
                            classList={{ active: state.editing }}
                            onClick={() =>
                                nav(
                                    `/projects/${pidm()}/blogs/${state.blog.id}/editor/`
                                )
                            }
                        >
                            باز کردن ادیتور
                            <TextCursorIcon />
                        </button>
                        <button
                            class='cta title_smaller edit'
                            classList={{ active: state.editing }}
                            onClick={() => {
                                setState({ editing: true })
                            }}
                        >
                            ویرایش مقاله
                            <WrenchIcon />
                        </button>
                        <button
                            class='cta title_smaller delete '
                            classList={{ active: state.editing }}
                            onClick={() =>
                                setPopup({
                                    show: true,
                                    content: 'از حذف مقاله مطمعنید؟',
                                    Icon: TrashIcon,
                                    onSubmit: () => blog_delete(),
                                    type: 'error',
                                    title: 'حذف مقاله',
                                })
                            }
                        >
                            حذف مقاله
                            <TrashIcon />
                        </button>
                    </Show>
                    <Show when={state.editing}>
                        <button
                            class='cta title_smaller delete'
                            onClick={() => {
                                if (changed())
                                    return setPopup({
                                        show: true,
                                        type: 'warning',
                                        title: 'دذخیره نکردید!',
                                        content: 'از بستن بدون ذخیره مطمعنید؟',
                                        Icon: RotateCcwIcon,
                                        onSubmit: () => {
                                            reset()
                                            setState(
                                                produce(
                                                    s => (s.editing = false)
                                                )
                                            )
                                        },
                                    })
                                setState(produce(s => (s.editing = false)))
                            }}
                        >
                            بستن
                            <XIcon />
                        </button>
                        <button
                            class='cta title_smaller save'
                            classList={{ disable: !changed() }}
                            onClick={() => {
                                if (!changed())
                                    return addAlert({
                                        type: 'error',
                                        subject: ' خطا!',
                                        content: 'مطلبی رو عوض نکردید!',
                                        timeout: 300,
                                    })

                                blog_update()
                            }}
                        >
                            ذخیره
                            <SaveIcon />
                        </button>
                    </Show>
                </div>
            </div>
            <div class='blog-body'>
                <div class='info title_small'>
                    <div class='row'>
                        <span>شناسه:</span>
                        <span class='n'>{state.blog.id}</span>
                    </div>
                    <div class='row'>
                        <span>نشانه:</span>
                        <Show
                            when={state.editing}
                            fallback={<span dir='auto'>{state.blog.slug}</span>}
                        >
                            <input
                                maxLength={255}
                                dir='auto'
                                value={state.edit.slug}
                                class='styled title_small'
                                placeholder='نشانه در لینک'
                                onInput={e =>
                                    setState(
                                        produce(s => {
                                            s.edit.slug = e.currentTarget.value
                                        })
                                    )
                                }
                            />
                        </Show>
                    </div>

                    <div class='row'>
                        <span>دسته بندی:</span>
                        <Show when={state.category}>
                            <span>{state.category!.label}</span>
                        </Show>
                        <Show when={state.editing}>
                            <button
                                class='styled'
                                onClick={() => setState('pick_cat', true)}
                            >
                                ویرایش دسته بندی
                            </button>
                        </Show>
                    </div>

                    <div class='row'>
                        <span>منتشر در تاریخ:</span>
                        <input
                            disabled={!state.editing}
                            type='date'
                            value={
                                state.edit.publish_at
                                    ? fmt_date_input(
                                          new Date(state.edit.publish_at * 1e3)
                                      )
                                    : void 0
                            }

                            onChange={e => {
                                let v = e.currentTarget.value
                                let t = new Date(v).getTime() / 1e3
                                setState(produce(s => (s.edit.publish_at = t)))
                            }}
                        />
                        <button
                            onClick={() => {
                                setState(
                                    produce(s => (s.edit.publish_at = null))
                                )
                            }}
                        >
                            X
                        </button>
                    </div>

                    <div class='row'>
                        <span>عنوان:</span>
                        <Show
                            when={state.editing}
                            fallback={
                                <span class='project-name' dir='auto'>
                                    {state.blog.title || '---'}
                                </span>
                            }
                        >
                            <input
                                maxLength={255}
                                dir='auto'
                                value={state.edit.title}
                                class='styled title_small'
                                placeholder='عنوان...'
                                onInput={e =>
                                    setState(
                                        produce(s => {
                                            s.edit.title = e.currentTarget.value
                                        })
                                    )
                                }
                            />
                        </Show>
                    </div>

                    <div class='row'>
                        <span>توصیف:</span>
                        <Show
                            when={state.editing}
                            fallback={
                                <p
                                    class='project-desc title_smaller'
                                    dir='auto'
                                >
                                    {state.blog.detail
                                        .split('\n')
                                        .map((l, i, a) => (
                                            <>
                                                {l}
                                                {i < a.length - 1 && <br />}
                                            </>
                                        ))}
                                </p>
                            }
                        >
                            <textarea
                                dir='auto'
                                class=' title_smaller'
                                placeholder='توصیف'
                                value={state.edit.detail}
                                rows={
                                    state.edit.detail.split('\n').length + 1 <
                                    10
                                        ? 10
                                        : state.edit.detail.split('\n').length +
                                          1
                                }
                                maxLength={2047}
                                cols={50}
                                onInput={e => {
                                    setState(
                                        produce(s => {
                                            s.edit.detail =
                                                e.currentTarget.value
                                        })
                                    )
                                }}
                            ></textarea>
                        </Show>
                    </div>

                    <div class='row'>
                        <span>زمان مطالعه:</span>
                        <Show
                            when={state.editing}
                            fallback={
                                <div class='read-time'>
                                    {fmt_hms(state.blog.read_time)}
                                </div>
                            }
                        >
                            <div class='read-time-input'>
                                <input
                                    class='styled title_small'
                                    type='number'
                                    inputMode='numeric'
                                    value={state.edit.read_time}
                                    onInput={e => {
                                        setState(
                                            produce(s => {
                                                s.edit.read_time =
                                                    parseInt(
                                                        e.currentTarget.value
                                                    ) || 0
                                            })
                                        )
                                    }}
                                />
                                <button
                                    class='styled icon'
                                    onclick={calculate_read_time}
                                >
                                    <CalculatorIcon />
                                </button>
                            </div>
                        </Show>
                    </div>

                    <div class='row'>
                        <span>تاریخ آعاز:</span>
                        <span class='n'>
                            {fmt_datetime(state.blog.created_at)}
                        </span>
                    </div>

                    <div class='row'>
                        <span>تاریخ بروزرسانی:</span>
                        <span class='n'>
                            {fmt_datetime(state.blog.updated_at)}
                        </span>
                    </div>
                    <div class='row'>
                        <span>بنر:</span>
                        <div
                            class='thumbnail'
                            onClick={() => {
                                if (state.editing) {
                                    setState({ select_thumbnail: true })
                                }
                            }}
                        >
                            <Show
                                when={
                                    (state.blog.thumbnail ||
                                        state.edit_thumbnail_url) &&
                                    state.edit.thumbnail != null
                                }
                                fallback={<ImageIcon />}
                            >
                                <img
                                    draggable={false}
                                    loading='lazy'
                                    decoding='async'
                                    // src={`/simurgh-record/bt-${state.blog.id}-${state.blog.thumbnail}`}
                                    src={
                                        state.edit_thumbnail_url ||
                                        state.blog.thumbnail_url!
                                    }
                                />
                                <Show when={state.editing}>
                                    <button
                                        class='del-btn styled icon'
                                        onClick={e => {
                                            e.stopPropagation()
                                            e.preventDefault()
                                            setState('edit', 'thumbnail', null)
                                        }}
                                    >
                                        <XIcon />
                                    </button>
                                </Show>
                            </Show>
                        </div>
                    </div>
                    <div class='row'>
                        <span>تگ ها</span>
                        <div class='tags'>
                            {state.tags.map(t => (
                                <div class='tag'>
                                    <span>#{t.label}</span>
                                </div>
                            ))}
                        </div>
                        <Show when={state.editing}>
                            <button
                                class='styled'
                                onClick={() => setState('pick_tags', true)}
                            >
                                ویرایش تگ ها
                            </button>
                        </Show>
                    </div>
                </div>

                <div class='preview-container'>
                    <h2 class='section_title'>پیش نمایش مقاله</h2>
                    {preview && preview.childElementCount <= 0 && (
                        <div class='preview-default'>
                            <h4 class='title_small'>
                                پیش نمایش در اینجا میاید.
                            </h4>
                        </div>
                    )}
                    <div class='preview' ref={preview}></div>
                </div>
            </div>
        </div>
    )
}
