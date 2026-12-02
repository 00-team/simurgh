import {
    AudioIcon,
    HeadingIcon,
    ImageIcon,
    LineIcon,
    MapIcon,
    TextIcon,
    VideoIcon,
} from 'icons'

import { Component, JSXElement, Show } from 'solid-js'

import * as a from 'abi'

import './style/empty.scss'
import { DEFAULT_BLOCKS } from 'shared/def'
import { EditorBlockProps } from '.'
import { unwrap_rec } from './store'

type BlogEmpty = Extract<a.ContentBlock, { kind: 'empty' }>

const IframeIcon = () => (
    <svg
        xmlns='http://www.w3.org/2000/svg'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        stroke-width='2'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-hidden='true'
    >
        <rect x='2' y='4' width='20' height='16' rx='2' />
        <path d='M2 9h20' />
        <path d='M 10 12 l -2.5 2.5 L 10 17' />
        <path d='M 14 12 l 2.5 2.5 L 14 17' />
    </svg>
)

const LayoutFlexIcon = () => (
    <svg
        xmlns='http://www.w3.org/2000/svg'
        viewBox='0 0 24 24'
        fill='currentColor'
        stroke='currentColor'
        stroke-width='1.5'
        stroke-linecap='round'
        stroke-linejoin='round'
        aria-label='Flex layout'
        role='img'
    >
        <rect
            fill='none'
            x='2'
            y='4'
            width='20'
            height='16'
            rx='2'
            stroke-dasharray='3 2.5'
        />
        <rect x='5' y='8' width='3' height='8' rx='0.75' />
        <rect x='10' y='10' width='4' height='4' rx='0.75' />
        <rect x='16' y='7' width='3' height='10' rx='0.75' />
    </svg>
)

export const EditorEmptyBlock: Component<EditorBlockProps<BlogEmpty>> = P => {
    function update(kind: a.ContentBlock['kind']) {
        P.full_edit(unwrap_rec(DEFAULT_BLOCKS[kind]))
    }

    const BLOCKS: {
        [k in Exclude<a.ContentBlock['kind'], 'empty'>]?: {
            Icon: () => JSXElement
            label: string
        }
    } = {
        iframe: { Icon: IframeIcon, label: 'امبد' },
        check_list: { Icon: LineIcon, label: 'چک لیست' },
        list: { Icon: LineIcon, label: 'لیست' },
        heading: { Icon: HeadingIcon, label: 'عنوان' },
        layout_flex: { Icon: LayoutFlexIcon, label: 'چیدمان انعطاف‌پذیر' },
        text: { Icon: TextIcon, label: 'متن' },
        image: { Icon: ImageIcon, label: 'عکس' },
        audio: { Icon: AudioIcon, label: 'صوت' },
        video: { Icon: VideoIcon, label: 'ویدیو' },
        map: { Icon: MapIcon, label: 'نقشه' },
        break: { Icon: LineIcon, label: 'خط افقی' },
    }

    return (
        <div class='block-empty'>
            <div class='blocks'>
                {Object.entries(BLOCKS).map(([k, V]) => (
                    <Show when={!['layout_flex'].includes(k) || P.level < 2}>
                        <button
                            class='cta title_smaller'
                            onClick={() => update(k as a.ContentBlock['kind'])}
                        >
                            <V.Icon />
                            {V.label}
                        </button>
                    </Show>
                ))}
            </div>
        </div>
    )
}
