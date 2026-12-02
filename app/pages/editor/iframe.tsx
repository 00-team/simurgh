import type { Component } from 'solid-js'
import { Show } from 'solid-js'
import * as a from 'abi'
import './style/iframe.scss'
import { EditorBlockProps } from '.'

type BlogIframe = Extract<a.ContentBlock, { kind: 'iframe' }>

export const : Component<EditorBlockProps<BlogIframe>> = P => {
    return (
        <Editor
            block={P.block}
            idx={P.idx}
            on_change={b => set_attr(() => b)}
        />
    )
}

type InnerProps = {
    idx: number
    block: BlogIframe
    on_change(block: Partial<BlogIframe>): void
}

export const EditorIframeBlock: Component<InnerProps> = P => {
    const update_block = (patch: Partial<BlogIframe>) => {
        P.on_change(patch)
    }

    const set_align = (align: a.ContentAlign) => {
        update_block({ align })
    }

    function parse_textarea(e: Event & { currentTarget: HTMLTextAreaElement }) {
        const html = e.currentTarget.value.trim()
        if (!html) return

        const doc = new DOMParser().parseFromString(html, 'text/html')
        const iframe = doc.querySelector('iframe')
        if (!iframe) return

        const src = iframe.getAttribute('src')
        if (!src) return

        // Resolve protocol-relative URLs like //www.youtube.com/embed/...
        let url: URL
        try {
            url = new URL(src, 'https://example.invalid')
            if (url.hostname === 'example.invalid') return
        } catch {
            return
        }

        // Only allow http(s) to avoid javascript: / data: URLs
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return

        let allow_fullscreen =
            iframe.hasAttribute('allowfullscreen') ||
            (iframe.allow ?? '')
                .split(';')
                .some(p => p.trim().startsWith('fullscreen'))

        update_block({
            src: url.href,
            title: iframe.title || P.block.title,
            allow_fullscreen,
        })
    }

    return (
        <div class='editor-iframe' dir='rtl'>
            <div class='editor-iframe-preview'>
                <div class='editor-iframe-frame' data-align={P.block.align}>
                    <Show
                        when={P.block.src}
                        fallback={
                            <div class='editor-iframe-empty'>
                                آدرس صفحه را وارد کنید
                            </div>
                        }
                    >
                        <iframe
                            class='editor-iframe-view'
                            src={P.block.src}
                            title={P.block.title}
                            allowfullscreen={P.block.allow_fullscreen}
                            loading='lazy'
                            // referrerpolicy='strict-origin-when-cross-origin'
                            // allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                            /* <iframe width="560" height="315" src="https://www.youtube.com/embed/IHDvQO9HAV8?si=rZFBGpQeoYVVFkZr" 
        title="YouTube video player" 
    frameborder="0"
    
     allowfullscreen
    ></iframe> */
                        />
                    </Show>
                </div>
            </div>

            <div class='editor-iframe-options'>
                <div class='editor-iframe-field'>
                    <span class='editor-iframe-label'>چینش</span>
                    <div class='editor-iframe-segments'>
                        <button
                            type='button'
                            class='editor-iframe-segment'
                            aria-pressed={P.block.align === 'right'}
                            onClick={() => set_align('right')}
                        >
                            راست
                        </button>
                        <button
                            type='button'
                            class='editor-iframe-segment'
                            aria-pressed={P.block.align === 'center'}
                            onClick={() => set_align('center')}
                        >
                            وسط
                        </button>
                        <button
                            type='button'
                            class='editor-iframe-segment'
                            aria-pressed={P.block.align === 'left'}
                            onClick={() => set_align('left')}
                        >
                            چپ
                        </button>
                    </div>
                </div>

                <label class='editor-iframe-field'>
                    <span class='editor-iframe-label'>عنوان</span>
                    <input
                        class='editor-iframe-input'
                        type='text'
                        value={P.block.title}
                        placeholder='مثلاً: ویدیوی معرفی'
                        onInput={e =>
                            update_block({ title: e.currentTarget.value })
                        }
                    />
                </label>

                <label class='editor-iframe-field'>
                    <span class='editor-iframe-label'>آدرس</span>
                    <input
                        class='editor-iframe-input'
                        data-ltr
                        type='url'
                        dir='ltr'
                        value={P.block.src}
                        placeholder='https://'
                        onChange={e =>
                            update_block({ src: e.currentTarget.value.trim() })
                        }
                    />
                </label>

                <div class='editor-iframe-checks'>
                    <label class='editor-iframe-check'>
                        <input
                            type='checkbox'
                            checked={P.block.allow_fullscreen}
                            onChange={e =>
                                update_block({
                                    allow_fullscreen: e.currentTarget.checked,
                                })
                            }
                        />
                        <span>اجازه تمام‌صفحه</span>
                    </label>
                </div>

                <label class='editor-iframe-field'>
                    <span>امبد</span>
                    <textarea
                        class='editor-iframe-input'
                        placeholder='<iframe src="..." />'
                        onInput={parse_textarea}
                    />
                </label>
            </div>
        </div>
    )
}
