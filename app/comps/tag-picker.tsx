import { Component, createEffect, createMemo, For, on, Show } from 'solid-js'
import './style/tag-picker.scss'

import * as a from 'abi'
import { Fanel } from './fanel'
import { createStore, produce } from 'solid-js/store'
import { A, useParams } from '@solidjs/router'
import { ExternalLinkIcon } from 'icons'

type Props = {
    open: boolean
    onClose(): void
    onSave(): void
    blog_id: number
}

export const TagPicker: Component<Props> = P => {
    type State = {
        tags: a.BlogTag[]
        page: number
        label: string
        selected: number[]
        already: a.BlogTag[]
    }
    const [state, setState] = createStore<State>({
        tags: [],
        already: [],
        page: 0,
        label: '',
        selected: [],
    })

    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))

    function select(id: number) {
        setState(
            produce(s => {
                let idx = s.selected.indexOf(id)
                if (idx == -1) {
                    s.selected.push(id)
                    return
                }
                s.selected.splice(idx, 1)
            })
        )
    }

    createEffect(
        on(
            () => [P.blog_id, pidm(), P.open],
            () => {
                load()
            },
            { defer: false }
        )
    )

    createEffect(
        on(
            () => [state.page, pidm(), state.label],
            () => {
                fetch_items()
            },
            { defer: false }
        )
    )

    async function load() {
        if (P.blog_id == 0) return
        let r = await a.api_projects_blogs_tags_list(
            {
                bid: P.blog_id,
                pid: pidm(),
            },
            { exclude_status: [404] }
        )
        if (r.err()) return

        setState(
            produce(s => {
                s.page = 0
                s.label = ''
                s.already = r.body
                s.selected = r.body.map(t => t.id)
            })
        )
    }

    async function fetch_items() {
        let label = state.label
        if (label) label = '%' + label + '%'
        let r = await a.api_projects_blog_tags_list({
            pid: pidm(),
            page: state.page,
            label: label || void 0,
        })
        if (r.err()) return
        setState({ tags: r.body })
    }

    async function save() {
        let r = await a.api_projects_blogs_tags_put(
            { pid: pidm(), bid: P.blog_id },
            { tags: state.selected }
        )
        if (r.err()) return
        P.onSave()
        P.onClose()
    }

    return (
        <Fanel shell open={P.open} onClose={P.onClose}>
            <TagPickerInner
                on_close={P.onClose}
                on_confirm={save}
                already={state.already}
                tags={state.tags}
                page={state.page}
                search={state.label}
                on_page={page => setState('page', page)}
                on_search={label => setState('label', label)}
                on_pick={i => select(i.id)}
                selected_ids={state.selected}
            />
        </Fanel>
    )
}

const PAGE_SIZE = 32
const FIRST_PAGE = 0

type TagPickerProps = {
    tags: a.BlogTag[]
    already: a.BlogTag[]
    page: number
    search: string
    selected_ids: number[]
    on_search: (value: string) => void
    on_page: (page: number) => void
    on_pick: (tag: a.BlogTag) => void
    on_close: () => void
    on_confirm(): void
}

const TagPickerInner: Component<TagPickerProps> = P => {
    const already_ids = createMemo(() => new Set(P.already.map(t => t.id)))

    return (
        <div class='tag-picker' dir='rtl' onClick={() => P.on_close()}>
            <div
                class='tag-picker__dialog'
                role='dialog'
                aria-modal='true'
                aria-label='انتخاب برچسب'
                onClick={event => event.stopPropagation()}
            >
                <div class='tag-picker__header'>
                    <h2 class='tag-picker__title'>انتخاب برچسب</h2>
                    <div class='tag-picker__row'>
                        <button
                            type='button'
                            class='tag-picker__close'
                            onClick={() => P.on_close()}
                        >
                            بستن
                        </button>
                        <button
                            type='button'
                            class='tag-picker__confirm'
                            onClick={() => P.on_confirm()}
                        >
                            تایید
                        </button>
                    </div>
                </div>

                <div class='tag-picker__toolbar'>
                    <input
                        class='tag-picker__search'
                        type='search'
                        placeholder='جستجو'
                        aria-label='جستجوی برچسب'
                        value={P.search}
                        onInput={event =>
                            P.on_search(event.currentTarget.value)
                        }
                    />

                    <div class='tag-picker__pager'>
                        <button
                            type='button'
                            class='tag-picker__pager-button'
                            disabled={P.page === FIRST_PAGE}
                            onClick={() => P.on_page(P.page - 1)}
                        >
                            قبلی
                        </button>
                        <span class='tag-picker__pager-page'>
                            صفحه {P.page.toLocaleString('fa-IR')}
                        </span>
                        <button
                            type='button'
                            class='tag-picker__pager-button'
                            disabled={P.tags.length < PAGE_SIZE}
                            onClick={() => P.on_page(P.page + 1)}
                        >
                            بعدی
                        </button>
                    </div>
                </div>

                <ul class='tag-picker__list'>
                    <For each={P.already}>
                        {tag => (
                            <TagDpy
                                tag={tag}
                                selected={P.selected_ids.includes(tag.id)}
                                page={P.page}
                                search={P.search}
                                toggle={() => P.on_pick(tag)}
                            />
                        )}
                    </For>

                    <For
                        each={P.tags}
                        fallback={
                            <li class='tag-picker__empty'>برچسبی پیدا نشد</li>
                        }
                    >
                        {tag => (
                            <Show when={!already_ids().has(tag.id)}>
                                <TagDpy
                                    tag={tag}
                                    selected={P.selected_ids.includes(tag.id)}
                                    page={P.page}
                                    search={P.search}
                                    toggle={() => P.on_pick(tag)}
                                />
                            </Show>
                        )}
                    </For>
                </ul>
            </div>
        </div>
    )
}

type TagDpyProps = {
    tag: a.BlogTag
    search: string
    page: number
    selected: boolean
    toggle(): void
}
const TagDpy: Component<TagDpyProps> = P => {
    return (
        <li class='tag-picker__row'>
            <button
                type='button'
                class='tag-picker__item'
                classList={{
                    'tag-picker__item--selected': P.selected,
                }}
                aria-pressed={P.selected}
                onClick={P.toggle}
            >
                <span class='tag-picker__item-mark' />
                <span class='tag-picker__item-text'>
                    <span class='tag-picker__item-label'>{P.tag.label}</span>
                    <span class='tag-picker__item-detail'>{P.tag.detail}</span>
                </span>
                <span class='tag-picker__item-count'>
                    {P.tag.count.toLocaleString('fa-IR')} نوشته
                </span>
                <A
                    href={`/projects/${P.tag.project}/blogs-tags/?id=${P.tag.id}&label=${P.search}&page=${P.page}`}
                >
                    <ExternalLinkIcon />
                </A>
            </button>
        </li>
    )
}
