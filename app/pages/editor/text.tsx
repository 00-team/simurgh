import { Component, createSignal, onCleanup, onMount, Show } from 'solid-js'

import { ColorPicker } from 'comps/color-picker'
import {
    AArrowDownIcon,
    AArrowUpIcon,
    AlignCenterIcon,
    AlignLeftIcon,
    AlignRightIcon,
    BoldIcon,
    CodeXmlIcon,
    HighlighterIcon,
    ItalicIcon,
    LinkIcon,
    PaletteIcon,
    PilcrowLeftIcon,
    PilcrowRightIcon,
    RotateCcwIcon,
    SplitIcon,
    TypeIcon,
    UnderlineIcon,
} from 'icons'
import { createStore, produce } from 'solid-js/store'
import { make_set_attr, setStore, store, unwrap_rec } from './store'
import './style/text.scss'

import * as a from 'abi'
type BlogText = Extract<a.ContentBlock, { kind: 'text' }>

const BLOG_TEXT_GROUP_DEF: a.ContentTextGroup = {
    style: {
        bold: false,
        italic: false,
        underline: false,
        code: false,
        font_size: 16,
        mark: false,
    },
    content: [],
}

function group_data(
    span: HTMLSpanElement
): Omit<a.ContentTextGroup, 'content'> {
    return {
        style: {
            color: span.style.color,
            bold: span.classList.contains('bold'),
            italic: span.classList.contains('italic'),
            underline: span.classList.contains('underline'),
            code: span.classList.contains('code'),
            mark: span.classList.contains('mark'),
            font_size: parseInt(span.style.fontSize.slice(0, -2)),
            font_family: span.style.fontFamily,
        },
        url: span.dataset.url,
    }
}

type Props = {
    idx: number
    block: BlogText
}
export const EditorTextBlock: Component<Props> = P => {
    type State = {
        placeholder: boolean
        ag: number
        group?: a.ContentTextGroup
        changed: boolean
    }
    const [state, setState] = createStore<State>({
        placeholder:
            P.block.groups.length == 0 ||
            !P.block.groups.find(g => g.content.length),
        ag: 0,
        get group() {
            return P.block.groups[this.ag]
        },
        changed: false,
    })

    let p!: HTMLParagraphElement

    function pre_save() {
        let groups: a.ContentTextGroup[] = []
        let texts = ''
        p.childNodes.forEach(n => {
            if (n.nodeType == Node.TEXT_NODE) {
                texts += n.textContent
            } else if (n instanceof HTMLSpanElement) {
                if (texts) {
                    groups.push({
                        ...BLOG_TEXT_GROUP_DEF,
                        content: texts.split('\n'),
                    })
                    texts = ''
                }

                groups.push({
                    ...group_data(n),
                    content: n.innerText.split('\n'),
                })
            } else {
                texts += n.textContent || ''
            }
        })

        if (texts) {
            groups.push({
                ...BLOG_TEXT_GROUP_DEF,
                content: texts.split('\n'),
            })
            texts = ''
        }

        setState({ changed: false })
        setStore(
            produce(s => {
                let b = s.data[P.idx] as BlogText
                b.groups = unwrap_rec(groups)
            })
        )
    }

    onMount(() => document.addEventListener('editor_pre_save', pre_save))
    onCleanup(() => {
        if (state.changed) {
            pre_save()
        }
        document.removeEventListener('editor_pre_save', pre_save)
    })

    return (
        <div class='block-text'>
            <Actions
                idx={P.idx}
                block={P.block}
                group={state.group}
                ag={state.ag}
                onNewGroup={() => setState({ changed: false })}
            />
            <div class='text-section'>
                <Show when={state.placeholder}>
                    <span class='placeholder title_small'>
                        متن خود را وارد کنید ...
                    </span>
                </Show>
                <p
                    ref={p}
                    class='text-content'
                    classList={{ show_groups: store.show_groups }}
                    style={{
                        direction: P.block.dir,
                        'text-align': P.block.align,
                    }}
                    id={`block_paragraph_${P.idx}`}
                    onMouseDown={() => setState({ ag: -1 })}
                    onInput={e => {
                        if (store.active != P.idx) {
                            setStore({ active: P.idx })
                        }
                        setState({
                            placeholder: !e.currentTarget.innerText.trim(),
                            changed: true,
                        })
                    }}
                    onFocus={() => setStore({ active: P.idx })}
                    // contenteditable={'plaintext-only'}
                    contenteditable={
                        // @ts-ignore
                        typeof InstallTrigger !== 'undefined'
                            ? true
                            : 'plaintext-only'
                    }
                >
                    {P.block.groups.map((g, i) => (
                        <span
                            data-url={g.url}
                            style={{
                                color: g.style.color || void 0,
                                'font-size':
                                    g.style.font_size &&
                                    g.style.font_size + 'px',
                                'font-family': g.style.font_family || void 0,
                                '--bc': 'var(--c' + (i % 3) + ')',
                            }}
                            classList={{
                                active: store.active == P.idx && state.ag == i,
                                show_border: store.show_groups,
                                bold: g.style.bold,
                                italic: g.style.italic,
                                underline: g.style.underline,
                                code: g.style.code,
                                mark: g.style.mark,
                            }}
                            onMouseDown={e => {
                                e.stopPropagation()
                                setState({ ag: i })
                            }}
                        >
                            {g.content.map((line, li, a) => (
                                <>
                                    {line}
                                    {li != a.length - 1 && <br />}
                                </>
                            ))}
                        </span>
                    ))}
                </p>
            </div>
        </div>
    )
}

type ActionsProps = Props & {
    group?: a.ContentTextGroup
    ag: number
    onNewGroup(): void
}
const Actions: Component<ActionsProps> = P => {
    type State = {
        spliter: boolean
    }
    const [state, setState] = createStore<State>({ spliter: false })

    function selection_change() {
        let show = false
        let selection = document.getSelection()!
        let p = document.getElementById('block_paragraph_' + P.idx)

        if (p && !selection.isCollapsed && selection.rangeCount) {
            let range = selection.getRangeAt(0)
            let sc = range.startContainer
            let ec = range.endContainer
            if ((sc == p || p.contains(sc)) && (ec == p || p.contains(ec))) {
                show = true
            }
        }

        setState({ spliter: show })
    }

    onMount(() => {
        document.addEventListener('selectionchange', selection_change)
    })

    onCleanup(() => {
        document.removeEventListener('selectionchange', selection_change)
    })

    function new_group(with_style?: Partial<a.ContentStyle>) {
        setState({ spliter: false })
        let selection = document.getSelection()!
        let p = document.getElementById('block_paragraph_' + P.idx)
        if (!p || selection.rangeCount == 0) return

        let range = selection.getRangeAt(0)
        if (range.collapsed) return

        let sc = range.startContainer
        let ec = range.endContainer

        let soff = range.startOffset
        let eoff = range.endOffset

        if (sc.childNodes.length > soff) {
            sc = sc.childNodes[soff]
            soff = 0
        }
        if (ec.childNodes.length > eoff) {
            ec = ec.childNodes[eoff]
            eoff = 0
        }

        let content = ''
        let groups: number[] = []
        let data: Map<number, a.ContentTextGroup> = new Map()
        let outrange = -1
        let sel_start = -1 // NEW: content offset where the selected group begins

        for (let n of p.childNodes) {
            if (n == sc) {
                sel_start = content.length + soff // NEW
                groups.push(content.length + soff)
                outrange = 0
            }

            if (!outrange && n == ec) {
                groups.push(content.length + eoff)
                outrange = 1
            }

            if (n.nodeType == Node.TEXT_NODE) {
                content += n.textContent
            } else if (n.nodeName == 'BR') {
                content += '\n'
            } else if (n instanceof HTMLSpanElement) {
                let tgd: a.ContentTextGroup = { content: [], ...group_data(n) }
                if (outrange) {
                    groups.push(content.length)
                    data.set(content.length, tgd)
                }

                for (let e of n.childNodes) {
                    if (e == sc) {
                        sel_start = content.length + soff // NEW
                        groups.push(content.length + soff)
                        data.set(content.length + soff, tgd)
                        outrange = 0
                    }

                    if (!outrange && e == ec) {
                        groups.push(content.length + eoff)
                        data.set(content.length + eoff, tgd)
                        outrange = 1
                    }

                    if (e.nodeType == Node.TEXT_NODE) {
                        content += e.textContent
                    } else if (e.nodeName == 'BR') {
                        content += '\n'
                    } else {
                        content += e.textContent
                    }
                }
                if (outrange) groups.push(content.length)
            } else {
                content += n.textContent
            }
        }

        let grouped_content: a.ContentTextGroup[] = []

        // NEW: small helper replaces the duplicated slice logic
        let push_group = (from: number, to?: number) => {
            let cstr = content.slice(from, to)
            if (!cstr) return
            let d = data.get(from) || BLOG_TEXT_GROUP_DEF
            let extra = from === sel_start ? with_style : undefined
            grouped_content.push({
                ...d,
                style: {
                    ...d.style,
                    ...extra,
                },
                content: cstr.split('\n'),
            })
        }

        let last_g = 0
        for (let g of groups) {
            push_group(last_g, g)
            last_g = g
        }
        push_group(last_g) // trailing remainder

        p.innerHTML = ''
        P.onNewGroup()
        setStore(
            produce(s => {
                let b = s.data[P.idx] as BlogText
                b.groups = [...grouped_content]
            })
        )
    }

    function set_style(v: Partial<a.ContentStyle>) {
        if (state.spliter) {
            new_group(v)
            return
        }
        setStore(
            produce(s => {
                let g = (s.data[P.idx] as BlogText).groups[P.ag]
                for (let [k, sv] of Object.entries(v)) {
                    // @ts-ignore
                    g.style[k] = sv
                }
            })
        )
    }

    function reset() {
        setStore(
            produce(s => {
                let b = s.data[P.idx] as BlogText
                let g = b.groups[P.ag]
                b.groups[P.ag] = {
                    ...BLOG_TEXT_GROUP_DEF,
                    content: [...g.content],
                }
            })
        )
    }

    const set_attr = make_set_attr<Props['block']>(P.idx)

    return (
        <div class='text-actions'>
            <div class='actions-row'>
                <div
                    class='actions-wrapper '
                    // classList={{ disable: !state.spliter }}
                >
                    <button
                        class='action icon title_small flex active'
                        onClick={() => new_group()}
                    >
                        گروه جدید
                        <SplitIcon />
                    </button>
                </div>
                <div class='actions-wrapper'>
                    <button
                        class='action icon'
                        onClick={() => set_attr(_ => ({ align: 'left' }))}
                        classList={{ active: P.block.align === 'left' }}
                    >
                        <AlignLeftIcon />
                    </button>
                    <button
                        class='action icon'
                        onClick={() => set_attr(_ => ({ align: 'center' }))}
                        classList={{ active: P.block.align === 'center' }}
                    >
                        <AlignCenterIcon />
                    </button>
                    <button
                        class='action icon'
                        onClick={() => set_attr(_ => ({ align: 'right' }))}
                        classList={{ active: P.block.align === 'right' }}
                    >
                        <AlignRightIcon />
                    </button>
                </div>
                <div class='actions-wrapper directions'>
                    <button
                        classList={{ active: P.block.dir === 'ltr' }}
                        class='action icon'
                        onClick={() => set_attr(_ => ({ dir: 'ltr' }))}
                    >
                        <PilcrowRightIcon />
                    </button>
                    <button
                        classList={{ active: P.block.dir === 'rtl' }}
                        class='action icon'
                        onClick={() => set_attr(_ => ({ dir: 'rtl' }))}
                    >
                        <PilcrowLeftIcon />
                    </button>
                </div>
            </div>

            <Show when={P.group} fallback={<DefaultActions />}>
                <div class='actions-row'>
                    <div class='actions-wrapper no-overflow'>
                        <ColorButton
                            color={P.group!.style.color || void 0}
                            setColor={color => set_style({ color })}
                        />
                        <FontSizeButton idx={P.idx} ag={P.ag} dir={1} />
                        <FontSizeButton idx={P.idx} ag={P.ag} dir={-1} />
                    </div>
                    {/* <Action
                        color={P.group.style.color}
                        icon={PaletteIcon}
                        title='رنگ'
                        onAct={() => {
                            let el = document.createElement('input')
                            el.setAttribute('type', 'color')
                            el.setAttribute('value', P.group.style.color)
                            el.oninput = () => set_style({ color: el.value })
                            el.click()
                        }}
                    /> */}
                    <div class='actions-wrapper'>
                        <button
                            class='action icon title_smaller '
                            // style={{ color: P.group.style.color }}
                            classList={{ active: P.group!.style.bold }}
                            onclick={() =>
                                set_style({ bold: !P.group!.style.bold })
                            }
                        >
                            <BoldIcon />
                        </button>
                        <button
                            class='action icon title_smaller '
                            // style={{ color: P.group.style.color }}
                            classList={{ active: P.group!.style.italic }}
                            onclick={() =>
                                set_style({ italic: !P.group!.style.italic })
                            }
                        >
                            <ItalicIcon />
                        </button>
                        <button
                            class='action icon title_smaller '
                            // style={{ color: P.group.style.color }}
                            classList={{ active: P.group!.style.underline }}
                            onclick={() =>
                                set_style({
                                    underline: !P.group!.style.underline,
                                })
                            }
                        >
                            <UnderlineIcon />
                        </button>
                    </div>

                    <div class='actions-wrapper no-overflow'>
                        <button
                            class='action icon'
                            classList={{ active: P.group!.style.code }}
                            onclick={() =>
                                set_style({ code: !P.group!.style.code })
                            }
                        >
                            <CodeXmlIcon />
                        </button>

                        <button
                            class='action icon'
                            classList={{ active: P.group!.style.mark }}
                            onclick={() =>
                                set_style({ mark: !P.group!.style.mark })
                            }
                        >
                            <HighlighterIcon />
                        </button>

                        <LinkButton idx={P.idx} ag={P.ag} group={P.group!} />

                        <button
                            class='action flex title_smaller'
                            onclick={() =>
                                alert('selecting custom font\ncoming soon...')
                            }
                        >
                            <TypeIcon />
                        </button>
                        <button
                            class='action flex title_smaller'
                            onclick={reset}
                            style={{ color: 'var(--yellow)' }}
                        >
                            <RotateCcwIcon />
                        </button>
                    </div>
                </div>
            </Show>
        </div>
    )
}

const DefaultActions: Component = () => {
    return (
        <div class='actions-row'>
            <div class='actions-wrapper disable'>
                <button
                    class='action title_smaller flex'
                    // style={{ color: P.group.style.color }}
                >
                    <PaletteIcon />
                </button>
                <button
                    class='action icon title_smaller '
                    // style={{ color: P.group.style.color }}
                >
                    <AArrowUpIcon />
                </button>
                <button
                    class='action icon title_smaller '
                    // style={{ color: P.group.style.color }}
                >
                    <AArrowDownIcon />
                </button>
            </div>
            <div class='actions-wrapper disable'>
                <button class='action icon title_smaller '>
                    <BoldIcon />
                </button>
                <button class='action icon title_smaller '>
                    <ItalicIcon />
                </button>
                <button class='action icon title_smaller '>
                    <UnderlineIcon />
                </button>
            </div>

            <div class='actions-wrapper disable'>
                <button class='action icon'>
                    <CodeXmlIcon />
                </button>

                <button class='action icon'>
                    <HighlighterIcon />
                </button>

                <button class='action icon'>
                    <LinkIcon />
                </button>
                <button class='action icon flex title_smaller'>
                    <TypeIcon />
                </button>
                <button
                    class='action flex title_smaller'
                    style={{ color: 'var(--yellow)' }}
                >
                    <RotateCcwIcon />
                </button>
            </div>
        </div>
    )
}

type FontSizeButtonProps = {
    dir: -1 | 1
    ag: number
    idx: number
}
const FontSizeButton: Component<FontSizeButtonProps> = P => {
    let timer: number

    function add_size() {
        setStore(
            produce(s => {
                let g = (s.data[P.idx] as BlogText).groups[P.ag]
                let fs = g.style.font_size + P.dir
                if (fs < 1) fs = 1
                if (fs > 1024) fs = 1024
                g.style = { ...g.style, font_size: fs }
            })
        )
    }

    function clear() {
        clearInterval(timer)
    }

    onMount(() => document.addEventListener('mouseup', clear))
    onCleanup(() => document.removeEventListener('mouseup', clear))

    return (
        <button
            class='action icon hover'
            onClick={add_size}
            onMouseDown={() => {
                timer = setInterval(add_size, 100)
            }}
        >
            <Show when={P.dir == 1} fallback={<AArrowDownIcon />}>
                <AArrowUpIcon />
            </Show>
        </button>
    )
}

type LinkButtonProps = {
    idx: number
    group: a.ContentTextGroup
    ag: number
}
const LinkButton: Component<LinkButtonProps> = P => {
    type State = {
        show: boolean
    }
    const [state, setState] = createStore<State>({
        show: false,
    })

    function set_url(url: string) {
        setStore(
            produce(s => {
                let g = (s.data[P.idx] as BlogText).groups[P.ag]
                g.url = url || null
            })
        )
    }

    return (
        <div class='text-link'>
            <button
                class='action icon'
                classList={{
                    active: state.show,
                    linked: !!(P.group.url && P.group.url.length >= 1),
                }}
                onclick={() => setState(s => ({ show: !s.show }))}
            >
                <LinkIcon />
            </button>
            <div class='link-input' classList={{ show: state.show }}>
                <input
                    class=' url title_smaller'
                    placeholder='e.g. https://00-team.org'
                    value={P.group.url || ''}
                    onInput={e => set_url(e.currentTarget.value)}
                    onChange={() => setState({ show: false })}
                />
            </div>
        </div>
    )
}

type ColorButtonProps = {
    color?: string
    setColor(color?: string): void
}
const ColorButton: Component<ColorButtonProps> = P => {
    const [show, setShow] = createSignal(false)

    return (
        <div class='color-btn'>
            <button
                onClick={() => setShow(s => !s)}
                class='action icon color-action'
                classList={{
                    active: show(),
                }}
            >
                <PaletteIcon />
            </button>
            <ColorPicker
                show={show()}
                onChange={P.setColor}
                default={P.color}
            />
        </div>
    )
}
