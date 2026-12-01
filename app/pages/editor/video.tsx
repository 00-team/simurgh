import { Component, createSignal, Show } from 'solid-js'

import './style/video.scss'

import * as a from 'abi'

import { createEffect } from 'solid-js'
import { make_set_attr } from './store'
import { createStore } from 'solid-js/store'
import { record_url } from 'shared'
import { RecordPicker } from 'comps/record-picker'

type BlogVideo = Extract<a.ContentBlock, { kind: 'video' }>

type InnerProps = {
    block: BlogVideo
    on_change: (patch: Partial<BlogVideo>) => void
    on_pick_file: () => void
}

type Props = {
    idx: number
    block: BlogVideo
}

type AlignOption = { value: a.ContentAlign; label: string }

const ALIGN_OPTIONS: AlignOption[] = [
    { value: 'left', label: 'چپ' },
    { value: 'center', label: 'وسط' },
    { value: 'right', label: 'راست' },
]

const LABEL_ALIGN = 'چینش'

const LABEL_URL = 'نشانی ویدیو'
const LABEL_PICK_FILE = 'انتخاب فایل'
const LABEL_DETACH = 'جدا کردن فایل'
const LABEL_RECORD = 'فایل بارگذاری‌شده'
const TEXT_EMPTY = 'هنوز ویدیوی انتخاب نشده'
const TEXT_FAILED = 'ویدیو بارگذاری نشد'

const HINT_URL_LOCKED = 'برای ویرایش نشانی، ابتدا فایل را جدا کنید'
const PLACEHOLDER_URL = 'https://'

export const EditorVideoBlock: Component<Props> = P => {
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
                kind='video'
                open={state.picking}
                onSelect={r => {
                    setState('picking', false)
                    if (!r) return
                    set_attr(_ => ({ url: record_url(r), record_id: r.id }))
                }}
            />
            <EditorVideoBlockInner
                block={P.block}
                on_change={b => set_attr(() => b)}
                on_pick_file={() => setState('picking', true)}
            />
        </>
    )
}

const EditorVideoBlockInner: Component<InnerProps> = P => {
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

    const patch = (next: Partial<BlogVideo>) => P.on_change(next)

    // const on_alt_input = (
    //     e: InputEvent & { currentTarget: HTMLInputElement }
    // ) => {
    //     patch({ alt: e.currentTarget.value })
    // }

    const on_url_input = (
        e: InputEvent & { currentTarget: HTMLInputElement }
    ) => {
        patch({ url: e.currentTarget.value, record_id: null })
    }

    const detach_record = () => patch({ record_id: null })

    return (
        <div class='editor-video-block' dir='rtl'>
            <div class='evb-preview' data-align={P.block.align}>
                <Show
                    when={has_url()}
                    fallback={
                        <span class='evb-preview-note'>{TEXT_EMPTY}</span>
                    }
                >
                    <Show
                        when={!is_failed()}
                        fallback={
                            <span class='evb-preview-note'>{TEXT_FAILED}</span>
                        }
                    >
                        <video
                            class='evb-preview-vid'
                            src={P.block.url}
                            controls
                            onError={() => set_is_failed(true)}
                        />
                    </Show>
                </Show>
            </div>

            <div class='evb-left'>
                <div class='evb-row'>
                    <span class='evb-label'>{LABEL_ALIGN}</span>
                    <div
                        class='evb-align'
                        role='group'
                        aria-label={LABEL_ALIGN}
                    >
                        {ALIGN_OPTIONS.map(opt => (
                            <button
                                type='button'
                                class='evb-align-btn'
                                aria-pressed={P.block.align === opt.value}
                                onClick={() => patch({ align: opt.value })}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div class='evb-field'>
                    <span class='evb-label'>{LABEL_URL}</span>
                    <input
                        class='evb-input'
                        type='url'
                        dir='ltr'
                        placeholder={PLACEHOLDER_URL}
                        value={P.block.url}
                        disabled={has_record()}
                        onInput={on_url_input}
                    />
                    <Show when={has_record()}>
                        <span class='evb-hint'>{HINT_URL_LOCKED}</span>
                    </Show>
                </div>

                <div class='evb-actions'>
                    <button
                        type='button'
                        class='evb-btn evb-btn-primary'
                        onClick={() => P.on_pick_file()}
                    >
                        {LABEL_PICK_FILE}
                    </button>

                    <Show when={has_record()}>
                        <div class='evb-record'>
                            <span class='evb-record-text'>
                                {LABEL_RECORD} · {record_label()}
                            </span>
                            <button
                                type='button'
                                class='evb-btn'
                                onClick={detach_record}
                            >
                                {LABEL_DETACH}
                            </button>
                        </div>
                    </Show>
                </div>
            </div>
        </div>
    )
}
