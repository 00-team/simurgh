import { For, type Component } from 'solid-js'
import * as a from 'abi'
import './style/flex.scss'
import { EDITOR_BLOCKS, EditorBlockProps } from '.'
import { DEFAULT_BLOCKS } from 'shared'

type BlogLayoutFlex = Extract<a.ContentBlock, { kind: 'layout_flex' }>

type FlexKey =
    'flex_direction' | 'flex_wrap' | 'justify_content' | 'align_items'
type FlexOption = { value: string; label: string }
type FlexField = { key: FlexKey; label: string; options: FlexOption[] }

const GAP_PRESETS = ['0', '4px', '8px', '16px', '24px', '32px']

const FLEX_FIELDS: FlexField[] = [
    {
        key: 'flex_direction',
        label: 'جهت',
        options: [
            { value: 'row', label: 'ردیفی' },
            { value: 'row-reverse', label: 'ردیفی معکوس' },
            { value: 'column', label: 'ستونی' },
            { value: 'column-reverse', label: 'ستونی معکوس' },
        ],
    },
    {
        key: 'flex_wrap',
        label: 'شکستن خط',
        options: [
            { value: 'nowrap', label: 'بدون شکستن' },
            { value: 'wrap', label: 'شکستن' },
            { value: 'wrap-reverse', label: 'شکستن معکوس' },
        ],
    },
    {
        key: 'justify_content',
        label: 'چینش در محور اصلی',
        options: [
            { value: 'flex-start', label: 'ابتدا' },
            { value: 'center', label: 'وسط' },
            { value: 'flex-end', label: 'انتها' },
            { value: 'space-between', label: 'فاصله بین' },
            { value: 'space-around', label: 'فاصله پیرامون' },
            { value: 'space-evenly', label: 'فاصله مساوی' },
        ],
    },
    {
        key: 'align_items',
        label: 'چینش در محور فرعی',
        options: [
            { value: 'stretch', label: 'کشیده' },
            { value: 'flex-start', label: 'ابتدا' },
            { value: 'center', label: 'وسط' },
            { value: 'flex-end', label: 'انتها' },
            { value: 'baseline', label: 'خط پایه' },
        ],
    },
]

export const EditorLayFlexBlock: Component<
    EditorBlockProps<BlogLayoutFlex>
> = P => {
    const to_fa = (n: number) => n.toLocaleString('fa-IR')

    const on_gap_change = (e: Event & { currentTarget: HTMLInputElement }) => {
        P.update(b => (b.gap = e.currentTarget.value))
    }

    const on_gap_key = (
        e: KeyboardEvent & { currentTarget: HTMLInputElement }
    ) => {
        if (e.key === 'Enter') e.currentTarget.blur()
    }

    return (
        <div class='lay-flex' dir='rtl'>
            <div class='lay-flex-head'>
                <span class='lay-flex-title'>چیدمان انعطاف‌پذیر</span>
                {/* <span class='lay-flex-index'>{to_fa(P.idx + 1)}</span> */}
            </div>

            <div class='lay-flex-props'>
                <For each={FLEX_FIELDS}>
                    {field => (
                        <div class='lay-flex-row'>
                            <span class='lay-flex-label'>{field.label}</span>
                            <div
                                class='lay-flex-seg'
                                role='group'
                                aria-label={field.label}
                            >
                                <For each={field.options}>
                                    {opt => (
                                        <button
                                            type='button'
                                            class='lay-flex-seg-btn'
                                            classList={{
                                                'lay-flex-seg-btn-on':
                                                    P.block[field.key] ===
                                                    opt.value,
                                            }}
                                            aria-pressed={
                                                P.block[field.key] === opt.value
                                            }
                                            onClick={() => {
                                                P.update(
                                                    b =>
                                                        (b[field.key] =
                                                            opt.value)
                                                )
                                            }}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                    )}
                </For>

                <div class='lay-flex-row'>
                    <span class='lay-flex-label'>فاصله</span>
                    <div class='lay-flex-gap'>
                        <input
                            type='text'
                            class='lay-flex-gap-input'
                            dir='ltr'
                            value={P.block.gap}
                            placeholder='16px'
                            onChange={on_gap_change}
                            onKeyDown={on_gap_key}
                        />
                        <div
                            class='lay-flex-seg'
                            role='group'
                            aria-label='فاصله آماده'
                        >
                            <For each={GAP_PRESETS}>
                                {preset => (
                                    <button
                                        type='button'
                                        class='lay-flex-seg-btn'
                                        classList={{
                                            'lay-flex-seg-btn-on':
                                                P.block.gap === preset,
                                        }}
                                        aria-pressed={P.block.gap === preset}
                                        onClick={() =>
                                            P.update(b => (b.gap = preset))
                                        }
                                    >
                                        {to_fa(parseInt(preset, 10))}
                                    </button>
                                )}
                            </For>
                        </div>
                    </div>
                </div>
            </div>

            <div class='lay-flex-children-head'>
                <div class='lay-flex-label'>
                    <span>فرزندان</span>

                    <button
                        onClick={() =>
                            P.update(b => {
                                b.children.push({ kind: 'empty' })
                            })
                        }
                    >
                        new
                    </button>
                </div>
                <span class='lay-flex-count'>
                    {to_fa(P.block.children.length)}
                </span>
            </div>

            <div
                class='lay-flex-children'
                style={{
                    'flex-direction': P.block.flex_direction as any,
                    'flex-wrap': P.block.flex_wrap as any,
                    'justify-content': P.block.justify_content,
                    'align-items': P.block.align_items,
                    gap: P.block.gap,
                }}
            >
                <For
                    each={P.block.children}
                    fallback={<button class='lay-flex-empty'>بلاک جدید</button>}
                >
                    {
                        (child, i) =>
                            EDITOR_BLOCKS[child.kind]({
                                block: child as never,
                                update(cb) {
                                    P.update(b => {
                                        cb(b.children[i()] as any)
                                    })
                                },
                                active: P.active,
                                make_active: P.make_active,
                                full_edit(new_child) {
                                    P.update(b => {
                                        b.children[i()] = new_child
                                    })
                                },
                                idx: i(),
                            })

                        /*                  <div class='lay-flex-child'> 
                                                render the child block here 
                                                <span class='lay-flex-child-name'> 
                                                    بلوک {to_fa(i() + 1)} 
                                                </span> 
                                                <span class='lay-flex-child-kind'> 
                                                    {child.kind} 
                                                </span> 
                                            </div> */
                    }
                </For>
            </div>
        </div>
    )
}
