import { Component, createSignal, Show } from 'solid-js'

import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, XIcon } from 'icons'
import { produce } from 'solid-js/store'
import { setStore } from './store'
import './style/image.scss'

import * as a from 'abi'
import { DEFAULT_BLOCKS } from 'shared/def'
import { RecordPicker } from 'comps/record-picker'
import { record_url } from 'shared'

type BlogImage = Extract<a.ContentBlock, { kind: 'image' }>

type Props = {
    idx: number
    block: BlogImage
}
export const EditorImageBlock: Component<Props> = P => {
    const [picking, setPicking] = createSignal(false)

    function set_attr(cb: (b: BlogImage) => Partial<Omit<BlogImage, 'kind'>>) {
        setStore(
            produce(s => {
                let b = s.data[P.idx] as BlogImage
                let v = cb(b)
                s.data[P.idx] = { ...b, ...v }
            })
        )
    }

    return (
        <div class='block-image'>
            <RecordPicker
                kind='photo'
                open={picking()}
                onSelect={r => {
                    setPicking(false)
                    if (!r) return
                    set_attr(_ => ({ url: record_url(r), record_id: r.id }))
                }}
            />
            <Show when={P.block.url}>
                <div class='image-actions'>
                    <div class='actions-wrapper'>
                        <button
                            class='action icon'
                            onClick={() => {
                                set_attr(_ => ({ align: 'left' }))
                            }}
                            classList={{ active: P.block.align === 'left' }}
                        >
                            <AlignLeftIcon />
                        </button>
                        <button
                            class='action icon'
                            onClick={() => {
                                set_attr(_ => ({ align: 'center' }))
                            }}
                            classList={{ active: P.block.align === 'center' }}
                        >
                            <AlignCenterIcon />
                        </button>
                        <button
                            class='action icon'
                            onClick={() => {
                                set_attr(_ => ({ align: 'right' }))
                            }}
                            classList={{ active: P.block.align === 'right' }}
                        >
                            <AlignRightIcon />
                        </button>
                    </div>
                    <button
                        class='delete-image title_smaller'
                        onclick={() => {
                            setStore(
                                produce(s => {
                                    s.data[P.idx] = { ...DEFAULT_BLOCKS.image }
                                })
                            )
                        }}
                    >
                        حذف عکس
                        <XIcon />
                    </button>
                </div>
                <div
                    class='image-section'
                    style={{ 'text-align': P.block.align }}
                >
                    <input
                        type='text'
                        placeholder='alt...'
                        class='title_smaller'
                        value={P.block.alt}
                        onchange={e => set_attr(_ => ({ alt: e.target.value }))}
                    />
                    <img draggable={false} src={P.block.url} />
                </div>
            </Show>
            <button class='cta' onClick={() => setPicking(true)}>
                set image
            </button>
        </div>
    )
}
