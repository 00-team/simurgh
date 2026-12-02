import * as a from 'abi'

export const DEFAULT_BLOCKS: { [T in a.ContentBlock as T['kind']]: T } = {
    iframe: {
        kind: 'iframe',
        allow_fullscreen: true,
        title: '',
        align: a.CONTENT_ALIGN_DEF,
        src: '',
    },
    layout_flex: {
        flex_direction: 'row',
        flex_wrap: 'wrap',
        gap: '1rem',
        kind: 'layout_flex',
        align_items: 'unset',
        children: [],
        justify_content: 'unset',
    },
    check_list: {
        kind: 'check_list',
        dir: 'rtl',
        align: 'right',
        ordered: true,
        items: [{ text: 'ایتم...', checked: false }],
    },
    list: {
        kind: 'list',
        dir: 'rtl',
        align: 'right',
        ordered: true,
        items: [{ text: 'ایتم', children: [{ text: 'ایتم' }] }],
    },
    empty: { kind: 'empty' },
    break: { kind: 'break' },
    heading: {
        kind: 'heading',
        level: 1,
        content: '',
        dir: 'rtl',
        align: 'right',
    },
    text: {
        kind: 'text',
        dir: 'rtl',
        align: 'right',
        groups: [],
    },
    image: {
        kind: 'image',
        record_id: 0,
        url: '',
        align: 'center',
        alt: '',
    },
    audio: {
        align: 'center',
        kind: 'audio',
        record_id: 0,
        url: '',
    },
    map: {
        align: 'center',
        kind: 'map',
        latitude: 35.6997005458638,
        longitude: 51.337867620465936,
    },
    video: {
        align: 'center',
        kind: 'video',
        record_id: 0,
        url: '',
    },
}
