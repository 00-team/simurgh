import { Component, createEffect, createMemo, For, on } from 'solid-js'
import './style/tag-picker.scss'

import * as a from 'abi'
import { Fanel } from './fanel'
import { createStore } from 'solid-js/store'
import { useParams } from '@solidjs/router'

type Props = {
    open: boolean
    onSelect(id: number | null): void
}

export const TagPicker: Component<Props> = P => {
    type State = {
        tags: a.BlogTag[]
        page: number
        label: string
    }
    const [state, setState] = createStore<State>({
        tags: [],
        page: 0,
        label: '',
    })

    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))

    createEffect(
        on(
            () => [state.page, pidm(), state.label],
            () => {
                fetch_items()
            },
            { defer: false }
        )
    )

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

    return (
        <Fanel shell open={P.open} onClose={() => P.onSelect(null)}>
            <TagPickerInner
                on_close={() => P.onSelect(null)}
                tags={state.tags}
                page={state.page}
                search={state.label}
                on_page={page => setState('page', page)}
                on_search={label => setState('label', label)}
                on_pick={i => P.onSelect(i.id)}
                selected_ids={[]}
            />
        </Fanel>
    )
}

const PAGE_SIZE = 32
const FIRST_PAGE = 0

type TagPickerProps = {
    tags: a.BlogTag[]
    page: number
    search: string
    selected_ids: number[]
    on_search: (value: string) => void
    on_page: (page: number) => void
    on_pick: (tag: a.BlogTag) => void
    on_close: () => void
}

const TagPickerInner: Component<TagPickerProps> = props => {
    return (
        <div class='tag-picker' dir='rtl' onClick={() => props.on_close()}>
            <div
                class='tag-picker__dialog'
                role='dialog'
                aria-modal='true'
                aria-label='انتخاب برچسب'
                onClick={event => event.stopPropagation()}
            >
                <div class='tag-picker__header'>
                    <h2 class='tag-picker__title'>انتخاب برچسب</h2>
                    <button
                        type='button'
                        class='tag-picker__close'
                        onClick={() => props.on_close()}
                    >
                        بستن
                    </button>
                </div>

                <div class='tag-picker__toolbar'>
                    <input
                        class='tag-picker__search'
                        type='search'
                        placeholder='جستجو'
                        aria-label='جستجوی برچسب'
                        value={props.search}
                        onInput={event =>
                            props.on_search(event.currentTarget.value)
                        }
                    />

                    <div class='tag-picker__pager'>
                        <button
                            type='button'
                            class='tag-picker__pager-button'
                            disabled={props.page === FIRST_PAGE}
                            onClick={() => props.on_page(props.page - 1)}
                        >
                            قبلی
                        </button>
                        <span class='tag-picker__pager-page'>
                            صفحه {props.page.toLocaleString('fa-IR')}
                        </span>
                        <button
                            type='button'
                            class='tag-picker__pager-button'
                            disabled={props.tags.length < PAGE_SIZE}
                            onClick={() => props.on_page(props.page + 1)}
                        >
                            بعدی
                        </button>
                    </div>
                </div>

                <ul class='tag-picker__list'>
                    <For
                        each={props.tags}
                        fallback={
                            <li class='tag-picker__empty'>برچسبی پیدا نشد</li>
                        }
                    >
                        {tag => (
                            <li class='tag-picker__row'>
                                <button
                                    type='button'
                                    class='tag-picker__item'
                                    classList={{
                                        'tag-picker__item--selected':
                                            props.selected_ids.includes(tag.id),
                                    }}
                                    aria-pressed={props.selected_ids.includes(
                                        tag.id
                                    )}
                                    onClick={() => props.on_pick(tag)}
                                >
                                    <span class='tag-picker__item-mark' />
                                    <span class='tag-picker__item-text'>
                                        <span class='tag-picker__item-label'>
                                            {tag.label}
                                        </span>
                                        <span class='tag-picker__item-detail'>
                                            {tag.detail}
                                        </span>
                                    </span>
                                    <span class='tag-picker__item-count'>
                                        {tag.count.toLocaleString('fa-IR')}{' '}
                                        نوشته
                                    </span>
                                </button>
                            </li>
                        )}
                    </For>
                </ul>
            </div>
        </div>
    )
}
