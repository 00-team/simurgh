import { Component, createEffect, createMemo, For, on } from 'solid-js'
import './style/cat-picker.scss'

import * as a from 'abi'
import { Fanel } from './fanel'
import { createStore, produce } from 'solid-js/store'
import { A, useParams } from '@solidjs/router'
import { ExternalLinkIcon } from 'icons'

type Props = {
    open: boolean
    onSelect(cat: a.BlogCategory | null): void
    selected: number | null
}

export const CategoryPicker: Component<Props> = P => {
    type State = {
        cats: a.BlogCategory[]
        page: number
        label: string
    }
    const [state, setState] = createStore<State>({
        cats: [],
        page: 0,
        label: '',
    })

    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))

    createEffect(
        on(
            () => [pidm(), P.open],
            () => {
                init()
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

    function init() {
        setState(
            produce(s => {
                s.page = 0
                s.label = ''
            })
        )
    }

    async function fetch_items() {
        let label = state.label
        if (label) label = '%' + label + '%'
        let r = await a.api_projects_blog_categories_list({
            pid: pidm(),
            page: state.page,
            label: label || void 0,
        })
        if (r.err()) return
        setState({ cats: r.body })
    }

    return (
        <Fanel shell open={P.open} onClose={() => P.onSelect(null)}>
            <CategoryPickerInner
                on_close={() => P.onSelect(null)}
                cats={state.cats}
                page={state.page}
                search={state.label}
                on_page={page => setState('page', page)}
                on_search={label => setState('label', label)}
                on_pick={i => P.onSelect(i)}
                selected_id={P.selected}
            />
        </Fanel>
    )
}

const PAGE_SIZE = 32
const FIRST_PAGE = 0

type CategoryPickerProps = {
    cats: a.BlogCategory[]
    page: number
    search: string
    selected_id: number | null
    on_search: (value: string) => void
    on_page: (page: number) => void
    on_pick: (cat: a.BlogCategory) => void
    on_close: () => void
}

const CategoryPickerInner: Component<CategoryPickerProps> = P => {
    return (
        <div class='cat-picker' dir='rtl' onClick={() => P.on_close()}>
            <div
                class='cat-picker__dialog'
                role='dialog'
                aria-modal='true'
                aria-label='انتخاب دسته‌بندی'
                onClick={event => event.stopPropagation()}
            >
                <div class='cat-picker__header'>
                    <h2 class='cat-picker__title'>انتخاب دسته‌بندی</h2>
                    <div class='cat-picker__row'>
                        <button
                            type='button'
                            class='cat-picker__close'
                            onClick={() => P.on_close()}
                        >
                            بستن
                        </button>
                    </div>
                </div>

                <div class='cat-picker__toolbar'>
                    <input
                        class='cat-picker__search'
                        type='search'
                        placeholder='جستجو'
                        aria-label='جستجوی دسته‌بندی'
                        value={P.search}
                        onInput={event =>
                            P.on_search(event.currentTarget.value)
                        }
                    />

                    <div class='cat-picker__pager'>
                        <button
                            type='button'
                            class='cat-picker__pager-button'
                            disabled={P.page === FIRST_PAGE}
                            onClick={() => P.on_page(P.page - 1)}
                        >
                            قبلی
                        </button>
                        <span class='cat-picker__pager-page'>
                            صفحه {P.page.toLocaleString('fa-IR')}
                        </span>
                        <button
                            type='button'
                            class='cat-picker__pager-button'
                            disabled={P.cats.length < PAGE_SIZE}
                            onClick={() => P.on_page(P.page + 1)}
                        >
                            بعدی
                        </button>
                    </div>
                </div>

                <ul class='cat-picker__list'>
                    <For
                        each={P.cats}
                        fallback={
                            <li class='cat-picker__empty'>
                                دسته‌بندی‌ای پیدا نشد
                            </li>
                        }
                    >
                        {cat => (
                            <CategoryDpy
                                cat={cat}
                                selected={P.selected_id == cat.id}
                                page={P.page}
                                search={P.search}
                                toggle={() => P.on_pick(cat)}
                            />
                        )}
                    </For>
                </ul>
            </div>
        </div>
    )
}

type CategoryDpyProps = {
    cat: a.BlogCategory
    search: string
    page: number
    selected: boolean
    toggle(): void
}
const CategoryDpy: Component<CategoryDpyProps> = P => {
    return (
        <li class='cat-picker__row'>
            <button
                type='button'
                class='cat-picker__item'
                classList={{
                    'cat-picker__item--selected': P.selected,
                }}
                aria-pressed={P.selected}
                onClick={P.toggle}
            >
                <span class='cat-picker__item-mark' />
                <span class='cat-picker__item-text'>
                    <span class='cat-picker__item-label'>{P.cat.label}</span>
                    <span class='cat-picker__item-detail'>{P.cat.detail}</span>
                </span>
                <span class='cat-picker__item-count'>
                    {P.cat.count.toLocaleString('fa-IR')} نوشته
                </span>
                <A
                    href={`/projects/${P.cat.project}/blogs-cats/?id=${P.cat.id}&label=${P.search}&page=${P.page}`}
                >
                    <ExternalLinkIcon />
                </A>
            </button>
        </li>
    )
}
