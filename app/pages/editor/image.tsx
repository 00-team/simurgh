import { Component, createSignal, Show } from 'solid-js'

// import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, XIcon } from 'icons'
// import { produce } from 'solid-js/store'
// import { setStore } from './store'
import './style/image.scss'

import * as a from 'abi'
// import { DEFAULT_BLOCKS } from 'shared/def'
// import { RecordPicker } from 'comps/record-picker'
// import { record_url } from 'shared'

import { createEffect } from 'solid-js'
import { make_set_attr } from './store'
import { createStore } from 'solid-js/store'
import { record_url } from 'shared'
import { RecordPicker } from 'comps/record-picker'

// import './editor-image-block.scss'

type BlogImage = Extract<a.ContentBlock, { kind: 'image' }>

type InnerProps = {
    block: BlogImage
    on_change: (patch: Partial<BlogImage>) => void
    on_pick_file: () => void
}

type Props = {
    idx: number
    block: BlogImage
}

type AlignOption = { value: a.ContentAlign; label: string }

const ALIGN_OPTIONS: AlignOption[] = [
    { value: 'left', label: 'چپ' },
    { value: 'center', label: 'وسط' },
    { value: 'right', label: 'راست' },
]

const LABEL_ALIGN = 'چینش'
const LABEL_ALT = 'متن جایگزین'
const LABEL_URL = 'نشانی تصویر'
const LABEL_PICK_FILE = 'انتخاب فایل'
const LABEL_DETACH = 'جدا کردن فایل'
const LABEL_RECORD = 'فایل بارگذاری‌شده'
const TEXT_EMPTY = 'هنوز تصویری انتخاب نشده'
const TEXT_FAILED = 'تصویر بارگذاری نشد'
const HINT_ALT = 'برای کاربران نابینا و زمانی که تصویر بالا نمی‌آید'
const HINT_URL_LOCKED = 'برای ویرایش نشانی، ابتدا فایل را جدا کنید'
const PLACEHOLDER_URL = 'https://'

export const EditorImageBlock: Component<Props> = P => {
    type State = {
        picking: boolean
    }
    const [state, setState] = createStore<State>({
        picking: false,
    })

    const set_attr = make_set_attr<Props['block']>(P.idx)

    return (
        <>
            <RecordPicker
                kind='photo'
                open={state.picking}
                onSelect={r => {
                    setState('picking', false)
                    if (!r) return
                    set_attr(_ => ({ url: record_url(r), record_id: r.id }))
                }}
            />
            <EditorImageBlockInner
                block={P.block}
                on_change={b => set_attr(() => b)}
                on_pick_file={() => setState('picking', true)}
            />
        </>
    )
}

const EditorImageBlockInner: Component<InnerProps> = P => {
    const [is_failed, set_is_failed] = createSignal(false)

    createEffect(() => {
        void P.block.url
        set_is_failed(false)
    })

    const has_record = () => P.block.record_id != null
    const has_url = () => P.block.url.trim().length > 0

    const record_label = () => {
        const id = P.block.record_id
        return id == null
            ? ''
            : id.toLocaleString('fa-IR', { useGrouping: false })
    }

    const patch = (next: Partial<BlogImage>) => P.on_change(next)

    const on_alt_input = (
        e: InputEvent & { currentTarget: HTMLInputElement }
    ) => {
        patch({ alt: e.currentTarget.value })
    }

    const on_url_input = (
        e: InputEvent & { currentTarget: HTMLInputElement }
    ) => {
        patch({ url: e.currentTarget.value, record_id: null })
    }

    const detach_record = () => patch({ record_id: null })

    return (
        <div class='editor-image-block' dir='rtl'>
            <div class='eib-preview' data-align={P.block.align}>
                <Show
                    when={has_url()}
                    fallback={
                        <span class='eib-preview-note'>{TEXT_EMPTY}</span>
                    }
                >
                    <Show
                        when={!is_failed()}
                        fallback={
                            <span class='eib-preview-note'>{TEXT_FAILED}</span>
                        }
                    >
                        <img
                            class='eib-preview-img'
                            src={P.block.url}
                            alt={P.block.alt}
                            onError={() => set_is_failed(true)}
                        />
                    </Show>
                </Show>
            </div>

            <div class='eib-row'>
                <span class='eib-label'>{LABEL_ALIGN}</span>
                <div class='eib-align' role='group' aria-label={LABEL_ALIGN}>
                    {ALIGN_OPTIONS.map(opt => (
                        <button
                            type='button'
                            class='eib-align-btn'
                            aria-pressed={P.block.align === opt.value}
                            onClick={() => patch({ align: opt.value })}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            <label class='eib-field'>
                <span class='eib-label'>{LABEL_ALT}</span>
                <input
                    class='eib-input'
                    type='text'
                    value={P.block.alt}
                    onInput={on_alt_input}
                />
                <span class='eib-hint'>{HINT_ALT}</span>
            </label>

            <div class='eib-field'>
                <span class='eib-label'>{LABEL_URL}</span>
                <input
                    class='eib-input'
                    type='url'
                    dir='ltr'
                    placeholder={PLACEHOLDER_URL}
                    value={P.block.url}
                    disabled={has_record()}
                    onInput={on_url_input}
                />
                <Show when={has_record()}>
                    <span class='eib-hint'>{HINT_URL_LOCKED}</span>
                </Show>
            </div>

            <div class='eib-actions'>
                <button
                    type='button'
                    class='eib-btn eib-btn-primary'
                    onClick={() => P.on_pick_file()}
                >
                    {LABEL_PICK_FILE}
                </button>

                <Show when={has_record()}>
                    <div class='eib-record'>
                        <span class='eib-record-text'>
                            {LABEL_RECORD} · {record_label()}
                        </span>
                        <button
                            type='button'
                            class='eib-btn'
                            onClick={detach_record}
                        >
                            {LABEL_DETACH}
                        </button>
                    </div>
                </Show>
            </div>
        </div>
    )
}

// type BlogImage = Extract<a.ContentBlock, { kind: 'image' }>
//
// type Props = {
//     idx: number
//     block: BlogImage
// }
// export const EditorImageBlock: Component<Props> = P => {
//     const [picking, setPicking] = createSignal(false)
//

//
//     return (
//         <div class='block-image'>
//
//             <Show when={P.block.url}>
//                 <div class='image-actions'>
//                     <div class='actions-wrapper'>
//                         <button
//                             class='action icon'
//                             onClick={() => {
//                                 set_attr(_ => ({ align: 'left' }))
//                             }}
//                             classList={{ active: P.block.align === 'left' }}
//                         >
//                             <AlignLeftIcon />
//                         </button>
//                         <button
//                             class='action icon'
//                             onClick={() => {
//                                 set_attr(_ => ({ align: 'center' }))
//                             }}
//                             classList={{ active: P.block.align === 'center' }}
//                         >
//                             <AlignCenterIcon />
//                         </button>
//                         <button
//                             class='action icon'
//                             onClick={() => {
//                                 set_attr(_ => ({ align: 'right' }))
//                             }}
//                             classList={{ active: P.block.align === 'right' }}
//                         >
//                             <AlignRightIcon />
//                         </button>
//                     </div>
//                     <button
//                         class='delete-image title_smaller'
//                         onclick={() => {
//                             setStore(
//                                 produce(s => {
//                                     s.data[P.idx] = { ...DEFAULT_BLOCKS.image }
//                                 })
//                             )
//                         }}
//                     >
//                         حذف عکس
//                         <XIcon />
//                     </button>
//                 </div>
//                 <div
//                     class='image-section'
//                     style={{ 'text-align': P.block.align }}
//                 >
//                     <input
//                         type='text'
//                         placeholder='alt...'
//                         class='title_smaller'
//                         value={P.block.alt}
//                         onchange={e => set_attr(_ => ({ alt: e.target.value }))}
//                     />
//                     <img draggable={false} src={P.block.url} />
//                 </div>
//             </Show>
//             <button class='cta' onClick={() => setPicking(true)}>
//                 set image
//             </button>
//         </div>
//     )
// }
