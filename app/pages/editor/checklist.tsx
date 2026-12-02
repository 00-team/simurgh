import { Component, Index, For, Show } from 'solid-js'
import './style/checklist.scss'
import * as a from 'abi'
import { EditorBlockProps } from '.'

type BlogChecklist = Extract<a.ContentBlock, { kind: 'check_list' }>

type ChecklistItem = a.ContentCheckListItem
type ItemPath = number[]

type ChecklistActions = {
    toggle(path: ItemPath): void
    set_text(path: ItemPath, text: string): void
    add_after(path: ItemPath): void
    add_child(path: ItemPath): void
    remove(path: ItemPath): void
}

type ChecklistListProps = {
    items: ChecklistItem[]
    parent_path: ItemPath
    ordered: boolean
    actions: ChecklistActions
}

type AlignOption = { value: a.ContentAlign; label: string }

const FA_NUMBER = new Intl.NumberFormat('fa-IR')

const LABELS = {
    toolbar: 'ابزار فهرست',
    ordered: 'شماره‌دار',
    direction_rtl: 'راست‌به‌چپ',
    direction_ltr: 'چپ‌به‌راست',
    align: 'تراز',
    placeholder: 'متن مورد',
    toggle: 'انجام شد',
    add_child: 'افزودن زیرمورد',
    remove: 'حذف مورد',
    add_item: 'افزودن مورد',
    empty: 'هنوز موردی نیست',
    progress: 'انجام شد',
    of: 'از',
} as const

const ALIGN_OPTIONS: AlignOption[] = [
    { value: 'right', label: 'راست' },
    { value: 'center', label: 'وسط' },
    { value: 'left', label: 'چپ' },
]

const to_fa = (value: number) => FA_NUMBER.format(value)

const make_item = (): ChecklistItem => ({ checked: false, text: '' })

const path_key = (path: ItemPath) => path.join('.')

const get_siblings = (
    root: ChecklistItem[],
    path: ItemPath
): ChecklistItem[] => {
    let list = root
    for (const index of path.slice(0, -1)) {
        list = list[index].children ?? []
    }
    return list
}

const get_item = (root: ChecklistItem[], path: ItemPath): ChecklistItem =>
    get_siblings(root, path)[path[path.length - 1]]

const count_items = (
    items: ChecklistItem[] | null | undefined
): { total: number; done: number } => {
    let total = 0
    let done = 0
    for (const item of items ?? []) {
        const inner = count_items(item.children)
        total += 1 + inner.total
        done += (item.checked ? 1 : 0) + inner.done
    }
    return { total, done }
}

const ChecklistList: Component<ChecklistListProps> = P => (
    <ul class='checklist-list'>
        <Index each={P.items}>
            {(item, index) => {
                const path = () => [...P.parent_path, index]
                return (
                    <li class='checklist-entry'>
                        <div
                            class='checklist-row'
                            classList={{ 'checklist-checked': item().checked }}
                        >
                            <Show when={P.ordered}>
                                <span class='checklist-number'>
                                    {to_fa(index + 1)}.
                                </span>
                            </Show>

                            <button
                                type='button'
                                class='checklist-box'
                                role='checkbox'
                                aria-checked={item().checked}
                                aria-label={LABELS.toggle}
                                onClick={() => P.actions.toggle(path())}
                            />

                            <input
                                type='text'
                                class='checklist-text'
                                data-path={path_key(path())}
                                placeholder={LABELS.placeholder}
                                value={item().text}
                                onInput={e =>
                                    P.actions.set_text(
                                        path(),
                                        e.currentTarget.value
                                    )
                                }
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        P.actions.add_after(path())
                                    } else if (
                                        e.key === 'Backspace' &&
                                        item().text === ''
                                    ) {
                                        e.preventDefault()
                                        P.actions.remove(path())
                                    }
                                }}
                            />

                            <div class='checklist-actions'>
                                <button
                                    type='button'
                                    class='checklist-mini'
                                    title={LABELS.add_child}
                                    aria-label={LABELS.add_child}
                                    onClick={() => P.actions.add_child(path())}
                                >
                                    +
                                </button>
                                <button
                                    type='button'
                                    class='checklist-mini'
                                    title={LABELS.remove}
                                    aria-label={LABELS.remove}
                                    onClick={() => P.actions.remove(path())}
                                >
                                    ×
                                </button>
                            </div>
                        </div>

                        <Show when={item().children?.length}>
                            <div class='checklist-children'>
                                <ChecklistList
                                    items={item().children ?? []}
                                    parent_path={path()}
                                    ordered={P.ordered}
                                    actions={P.actions}
                                />
                            </div>
                        </Show>
                    </li>
                )
            }}
        </Index>
    </ul>
)

export const EditorChecklistBlock: Component<
    EditorBlockProps<BlogChecklist>
> = P => {
    let root_ref: HTMLDivElement | undefined

    const edit_items = (cb: (items: ChecklistItem[]) => void) => {
        P.update(mut => cb(mut.items))
    }

    const focus_item = (path: ItemPath) => {
        setTimeout(() => {
            root_ref
                ?.querySelector<HTMLInputElement>(
                    `[data-path="${path_key(path)}"]`
                )
                ?.focus()
        }, 0)
    }

    const actions: ChecklistActions = {
        toggle: path =>
            edit_items(items => {
                const item = get_item(items, path)
                item.checked = !item.checked
            }),

        set_text: (path, text) =>
            edit_items(items => {
                get_item(items, path).text = text
            }),

        add_after: path => {
            const next = [...path.slice(0, -1), path[path.length - 1] + 1]
            edit_items(items => {
                get_siblings(items, path).splice(
                    next[next.length - 1],
                    0,
                    make_item()
                )
            })
            focus_item(next)
        },

        add_child: path => {
            let next_index = 0
            edit_items(items => {
                const item = get_item(items, path)
                const children = item.children ?? []
                next_index = children.length
                item.children = [...children, make_item()]
            })
            focus_item([...path, next_index])
        },

        remove: path => {
            const index = path[path.length - 1]
            edit_items(items => {
                get_siblings(items, path).splice(index, 1)
            })
            focus_item(
                index > 0
                    ? [...path.slice(0, -1), index - 1]
                    : path.slice(0, -1)
            )
        },
    }

    const add_root_item = () => {
        const next_index = P.block.items.length
        edit_items(items => {
            items.push(make_item())
        })
        focus_item([next_index])
    }

    const progress = () => count_items(P.block.items)

    return (
        <div
            class='checklist-block'
            ref={root_ref}
            style={{ '--dir': P.block.dir }}
            data-align={P.block.align}
        >
            <div
                class='checklist-toolbar'
                role='toolbar'
                aria-label={LABELS.toolbar}
            >
                <button
                    type='button'
                    class='checklist-tool'
                    classList={{ 'checklist-active': P.block.ordered }}
                    aria-pressed={P.block.ordered}
                    onClick={() =>
                        P.update(mut => {
                            mut.ordered = !mut.ordered
                        })
                    }
                >
                    {LABELS.ordered}
                </button>

                <button
                    type='button'
                    class='checklist-tool'
                    onClick={() =>
                        P.update(mut => {
                            mut.dir = mut.dir === 'rtl' ? 'ltr' : 'rtl'
                        })
                    }
                >
                    {P.block.dir === 'rtl'
                        ? LABELS.direction_ltr
                        : LABELS.direction_rtl}
                </button>

                <div
                    class='checklist-group'
                    role='group'
                    aria-label={LABELS.align}
                >
                    <For each={ALIGN_OPTIONS}>
                        {option => (
                            <button
                                type='button'
                                class='checklist-tool'
                                classList={{
                                    'checklist-active':
                                        P.block.align === option.value,
                                }}
                                aria-pressed={P.block.align === option.value}
                                onClick={() =>
                                    P.update(mut => {
                                        mut.align = option.value
                                    })
                                }
                            >
                                {option.label}
                            </button>
                        )}
                    </For>
                </div>

                <Show when={progress().total > 0}>
                    <span class='checklist-progress'>
                        {to_fa(progress().done)} {LABELS.of}{' '}
                        {to_fa(progress().total)} {LABELS.progress}
                    </span>
                </Show>
            </div>

            <Show
                when={P.block.items.length > 0}
                fallback={<p class='checklist-empty'>{LABELS.empty}</p>}
            >
                <ChecklistList
                    items={P.block.items}
                    parent_path={[]}
                    ordered={P.block.ordered}
                    actions={actions}
                />
            </Show>

            <button type='button' class='checklist-add' onClick={add_root_item}>
                <span class='checklist-add-sign'>+</span>
                {LABELS.add_item}
            </button>
        </div>
    )
}
