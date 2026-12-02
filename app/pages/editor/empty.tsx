import {
    AudioIcon,
    HeadingIcon,
    ImageIcon,
    LineIcon,
    MapIcon,
    TextIcon,
    VideoIcon,
} from 'icons'

import { Component, JSXElement } from 'solid-js'
import { produce } from 'solid-js/store'
import { setStore } from './store'

import * as a from 'abi'

import './style/empty.scss'
import { DEFAULT_BLOCKS } from 'shared/def'

type BlogEmpty = Extract<a.ContentBlock, { kind: 'empty' }>

type Props = {
    idx: number
    block: BlogEmpty
}
export const EditorEmptyBlock: Component<Props> = P => {
    function update(kind: a.ContentBlock['kind']) {
        setStore(
            produce(s => {
                s.data[P.idx] = { ...DEFAULT_BLOCKS[kind] }
            })
        )
    }

    const BLOCKS: {
        [k in Exclude<a.ContentBlock['kind'], 'empty'>]?: {
            Icon: () => JSXElement
            label: string
        }
    } = {
        // i_frame: { Icon: () => 'todo', label: 'امبد' },
        // check_list: { Icon: () => 'todo', label: 'چک لیست' },
        // list: { Icon: () => 'todo', label: 'لیست' },
        heading: { Icon: HeadingIcon, label: 'عنوان' },
        text: { Icon: TextIcon, label: 'متن' },
        image: { Icon: ImageIcon, label: 'عکس' },
        audio: { Icon: AudioIcon, label: 'صوت' },
        video: { Icon: VideoIcon, label: 'ویدیو' },
        map: { Icon: MapIcon, label: 'نقشه' },
        break: { Icon: LineIcon, label: 'خط افقی' },
    }

    return (
        <div class='block-empty'>
            <div class='row'>
                {Object.entries(BLOCKS)
                    .splice(0, 3)
                    .map(([k, V]) => (
                        <button
                            class='cta title_smaller'
                            onClick={() => update(k as a.ContentBlock['kind'])}
                        >
                            <V.Icon />
                            {V.label}
                        </button>
                    ))}
            </div>
            <div class='row'>
                {Object.entries(BLOCKS)
                    .splice(3, 7)
                    .map(([k, V]) => (
                        <button
                            class='cta title_smaller'
                            onClick={() => update(k as a.ContentBlock['kind'])}
                        >
                            <V.Icon />
                            {V.label}
                        </button>
                    ))}
            </div>
            <div class='row'>
                {Object.entries(BLOCKS)
                    .splice(7, 11)
                    .map(([k, V]) => (
                        <button
                            class='cta title_smaller'
                            onClick={() => update(k as a.ContentBlock['kind'])}
                        >
                            <V.Icon />
                            {V.label}
                        </button>
                    ))}
            </div>
        </div>
    )
}
