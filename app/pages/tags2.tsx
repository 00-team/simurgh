import { createEffect, createMemo, For, on, onMount, Show } from 'solid-js'
import './style/tags2.scss'

import * as a from 'abi'
import { createStore, produce } from 'solid-js/store'
import { useNavigate, useParams, useSearchParams } from '@solidjs/router'
import { ChevronRightIcon } from 'icons'

export default () => {
    type State = {
        tags: a.BlogTag[]
        page: number
        editing: TagDraft | null
        label: string
        deleting: a.BlogTag | null
        focus: number | null
    }
    const [state, setState] = createStore<State>({
        tags: [],
        page: 0,
        editing: null,
        label: '',
        deleting: null,
        focus: null,
    })
    const params = useParams()
    const [search, setSearch] = useSearchParams()
    const pidm = createMemo(() => Number(params.pid))

    async function fetch_tags() {
        let label = state.label
        if (label) label = '%' + label + '%'
        let r = await a.api_projects_blog_tags_list({
            page: state.page,
            pid: pidm(),
            label: label || void 0,
        })
        if (r.err()) return
        setState(
            produce(s => {
                s.tags = r.body
                let f = s.tags.find(t => t.id == s.focus)
                if (f) {
                    s.editing = {
                        id: f.id,
                        label: f.label,
                        detail: f.detail,
                        slug: f.slug,
                    }
                }
            })
        )
        setSearch({ page: state.page, label: label || void 0 })
    }

    createEffect(
        on(
            () => [pidm(), state.page, state.label],
            () => {
                fetch_tags()
            },
            { defer: false }
        )
    )

    onMount(() => {
        let page = parseInt(search.page || '0') || 0
        let focus = parseInt(search.id || 'x') || null
        setState(
            produce(s => {
                s.page = page
                s.label = search.label || ''
                s.focus = focus
            })
        )
    })

    async function tag_update() {
        if (!state.editing) return

        let r = await a.api_projects_blog_tags_patch(
            { btid: state.editing.id, pid: pidm() },
            state.editing
        )
        setState('editing', null)
        if (r.err()) return
        setState(
            produce(s => {
                let idx = s.tags.findIndex(t => t.id == r.body.id)
                if (idx == -1) return
                s.tags[idx] = r.body
            })
        )
    }

    async function tag_add() {
        let r = await a.api_projects_blog_tags_post({ pid: pidm() })
        if (r.err()) return

        setState(
            produce(s => {
                s.tags.unshift(r.body)
            })
        )
    }

    async function tag_delete() {
        if (!state.deleting) return

        let id = state.deleting.id
        let r = await a.api_projects_blog_tags_del({
            btid: id,
            pid: pidm(),
        })
        setState('deleting', null)
        if (r.err()) return
        setState(
            produce(s => {
                let idx = s.tags.findIndex(t => t.id == id)
                if (idx == -1) return
                s.tags.splice(idx, 1)
            })
        )
    }

    return (
        <TagsPageInner
            page={state.page}
            deleting={state.deleting}
            on_delete={b => setState('deleting', b)}
            on_cancel_delete={() => setState('deleting', null)}
            on_cancel_edit={() => setState('editing', null)}
            on_page_change={page => setState('page', page)}
            on_confirm_delete={tag_delete}

            tags={state.tags}
            editing={state.editing}
            on_edit={t =>
                setState('editing', {
                    id: t.id,
                    detail: t.detail,
                    label: t.label,
                    slug: t.slug,
                })
            }
            on_draft_change={(a, b) => setState('editing', a, b)}
            on_save={tag_update}
            on_add={tag_add}
            search={state.label}
            on_search={label => setState('label', label)}
        />
    )
}

type TagDraft = a.BlogTagUpdateBody & { id: number }
export type TagDraftField = 'label' | 'slug' | 'detail'

export type TagsPageProps = {
    tags: a.BlogTag[]
    page: number // starts from 0
    search: string
    editing: TagDraft | null // null = editor closed, no id = new tag
    deleting: a.BlogTag | null // null = confirm closed
    on_search: (value: string) => void
    on_page_change: (page: number) => void
    on_add: () => void
    on_edit: (tag: a.BlogTag) => void
    on_delete: (tag: a.BlogTag) => void
    on_draft_change: (field: TagDraftField, value: string) => void
    on_save: () => void
    on_cancel_edit: () => void
    on_confirm_delete: () => void
    on_cancel_delete: () => void
}

export const PAGE_SIZE = 32
const NUMBER_LOCALE = 'fa-IR'

const to_fa = (value: number) => value.toLocaleString(NUMBER_LOCALE)

const get_blogs_url = (tag: a.BlogTag) =>
    `/projects/${tag.project}/blogs/?tag=${tag.id}`

const icon_search = () => (
    <svg
        class='tags-page__icon'
        viewBox='0 0 16 16'
        fill='none'
        stroke='currentColor'
        stroke-width='1.5'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-hidden='true'
    >
        <circle cx='7' cy='7' r='4.5' />
        <path d='M10.5 10.5 14 14' />
    </svg>
)

const icon_plus = () => (
    <svg
        class='tags-page__icon'
        viewBox='0 0 16 16'
        fill='none'
        stroke='currentColor'
        stroke-width='1.5'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-hidden='true'
    >
        <path d='M8 3v10M3 8h10' />
    </svg>
)

// in rtl "previous" sits on the right and points right
const icon_prev = () => (
    <svg
        class='tags-page__icon'
        viewBox='0 0 16 16'
        fill='none'
        stroke='currentColor'
        stroke-width='1.5'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-hidden='true'
    >
        <path d='m6 3 5 5-5 5' />
    </svg>
)

const icon_next = () => (
    <svg
        class='tags-page__icon'
        viewBox='0 0 16 16'
        fill='none'
        stroke='currentColor'
        stroke-width='1.5'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-hidden='true'
    >
        <path d='m10 3-5 5 5 5' />
    </svg>
)

function TagsPageInner(props: TagsPageProps) {
    const has_prev = () => props.page > 0
    const has_next = () => props.tags.length >= PAGE_SIZE
    const nav = useNavigate()
    const params = useParams()

    const render_pagination = () => (
        <nav class='tags-page__pagination' aria-label='صفحه‌بندی'>
            <button
                type='button'
                class='tags-page__button'
                disabled={!has_prev()}
                onClick={() => props.on_page_change(props.page - 1)}
            >
                {icon_prev()}
                قبلی
            </button>
            <span class='tags-page__page'>صفحه {to_fa(props.page + 1)}</span>
            <button
                type='button'
                class='tags-page__button'
                disabled={!has_next()}
                onClick={() => props.on_page_change(props.page + 1)}
            >
                بعدی
                {icon_next()}
            </button>
        </nav>
    )

    const render_card = (tag: a.BlogTag) => (
        <li class='tags-page__card'>
            <div class='tags-page__card-head'>
                <div class='tags-page__card-title'>
                    <h2 class='tags-page__card-label'>{tag.label}</h2>
                    <span class='tags-page__card-slug' dir='ltr'>
                        {tag.slug}
                    </span>
                </div>
                <span class='tags-page__card-count'>
                    {to_fa(tag.count)} بلاگ
                </span>
            </div>

            <p class='tags-page__card-detail'>
                {tag.detail.split('\n').map(line => (
                    <>
                        {line}
                        <br />
                    </>
                ))}
            </p>

            <div class='tags-page__card-actions'>
                <a
                    class='tags-page__button tags-page__button--grow'
                    href={get_blogs_url(tag)}
                >
                    مشاهده بلاگ‌ها
                </a>
                <button
                    type='button'
                    class='tags-page__button'
                    onClick={() => props.on_edit(tag)}
                >
                    ویرایش
                </button>
                <button
                    type='button'
                    class='tags-page__button tags-page__button--danger'
                    onClick={() => props.on_delete(tag)}
                >
                    حذف
                </button>
            </div>
        </li>
    )

    return (
        <div class='tags-page' dir='rtl'>
            <header class='tags-page__header'>
                <h1 class='tags-page__title'>برچسب‌ها</h1>
                <div class='tags-page__head_group'>
                    <button
                        type='button'
                        class='tags-page__button'
                        onClick={() => nav('/projects/' + params.pid)}
                    >
                        <ChevronRightIcon />
                        <span>پروژه</span>
                    </button>
                    <button
                        type='button'
                        class='tags-page__button tags-page__button--primary'
                        onClick={() => props.on_add()}
                    >
                        {icon_plus()}
                        برچسب جدید
                    </button>
                </div>
            </header>

            <div class='tags-page__toolbar'>
                <label class='tags-page__search'>
                    {icon_search()}
                    <input
                        class='tags-page__search-input'
                        type='text'
                        placeholder='جستجو'
                        aria-label='جستجو'
                        value={props.search}
                        onInput={event =>
                            props.on_search(event.currentTarget.value)
                        }
                    />
                </label>
                {render_pagination()}
            </div>

            <Show
                when={props.tags.length > 0}
                fallback={<p class='tags-page__empty'>برچسبی پیدا نشد</p>}
            >
                <ul class='tags-page__grid'>
                    <For each={props.tags}>{tag => render_card(tag)}</For>
                </ul>
            </Show>

            {/* <div class='tags-page__footer'>{render_pagination()}</div> */}

            <Show when={props.editing}>
                {draft => (
                    <div
                        class='tags-page__overlay'
                        onClick={() => props.on_cancel_edit()}
                    >
                        <div
                            class='tags-page__dialog'
                            role='dialog'
                            aria-modal='true'
                            onClick={event => event.stopPropagation()}
                        >
                            <h2 class='tags-page__dialog-title'>
                                {draft().id === undefined
                                    ? 'برچسب جدید'
                                    : 'ویرایش برچسب'}
                            </h2>

                            <label class='tags-page__field'>
                                <span class='tags-page__field-label'>نام</span>
                                <input
                                    class='tags-page__input'
                                    type='text'
                                    value={draft().label}
                                    onInput={event =>
                                        props.on_draft_change(
                                            'label',
                                            event.currentTarget.value
                                        )
                                    }
                                />
                            </label>

                            <label class='tags-page__field'>
                                <span class='tags-page__field-label'>
                                    اسلاگ
                                </span>
                                <input
                                    class='tags-page__input tags-page__input--ltr'
                                    type='text'
                                    dir='ltr'
                                    value={draft().slug}
                                    onInput={event =>
                                        props.on_draft_change(
                                            'slug',
                                            event.currentTarget.value
                                        )
                                    }
                                />
                            </label>

                            <label class='tags-page__field'>
                                <span class='tags-page__field-label'>
                                    توضیحات
                                </span>
                                <textarea
                                    class='tags-page__input tags-page__textarea'
                                    rows={4}
                                    value={draft().detail}
                                    onInput={event =>
                                        props.on_draft_change(
                                            'detail',
                                            event.currentTarget.value
                                        )
                                    }
                                />
                            </label>

                            <div class='tags-page__dialog-actions'>
                                <button
                                    type='button'
                                    class='tags-page__button'
                                    onClick={() => props.on_cancel_edit()}
                                >
                                    انصراف
                                </button>
                                <button
                                    type='button'
                                    class='tags-page__button tags-page__button--primary'
                                    onClick={() => props.on_save()}
                                >
                                    ذخیره
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Show>

            <Show when={props.deleting}>
                {tag => (
                    <div
                        class='tags-page__overlay'
                        onClick={() => props.on_cancel_delete()}
                    >
                        <div
                            class='tags-page__dialog tags-page__dialog--small'
                            role='alertdialog'
                            aria-modal='true'
                            onClick={event => event.stopPropagation()}
                        >
                            <h2 class='tags-page__dialog-title'>
                                حذف برچسب «{tag().label}»
                            </h2>
                            <p class='tags-page__dialog-text'>
                                این کار قابل بازگشت نیست
                            </p>
                            <div class='tags-page__dialog-actions'>
                                <button
                                    type='button'
                                    class='tags-page__button'
                                    onClick={() => props.on_cancel_delete()}
                                >
                                    انصراف
                                </button>
                                <button
                                    type='button'
                                    class='tags-page__button tags-page__button--danger-solid'
                                    onClick={() => props.on_confirm_delete()}
                                >
                                    حذف
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Show>
        </div>
    )
}
