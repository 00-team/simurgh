// import { createEffect, createRoot } from 'solid-js'
import { createStore, produce } from 'solid-js/store'

import * as a from 'abi'

export const pre_save = new CustomEvent('editor_pre_save')

export type Store = {
    // blog: a.Blog
    data: a.ContentBlock[]
    og_data: a.ContentBlock[]
    blog_id: number
    pid: number
    active: number
    block: a.ContentBlock | undefined
    tg: number // text group active index
    tgroup: a.ContentTextGroup | undefined
    show_groups: boolean
    show_raw: boolean
}
export const [store, setStore] = createStore<Store>({
    // blog: { ...a.BLOG_DEF },
    data: [],
    og_data: [],
    blog_id: 0,
    pid: 0,
    active: -1,
    tg: -1,
    show_groups: false,
    show_raw: false,
    get block() {
        return this.data[this.active]
    },
    get tgroup() {
        if (!this.block || this.block.kind != 'text') return
        return this.block.groups[this.tg]
    },
})

export function make_set_attr<B extends a.ContentBlock>(idx: number) {
    // type B = Extract<a.ContentBlock, { kind: K }>
    return function(cb: (b: B) => Partial<Omit<B, 'kind'>>) {
        setStore(
            produce(s => {
                let b = s.data[idx] as B
                if (!b) return
                let v = cb(b)
                for (let [k, vv] of Object.entries<any>(v)) {
                    // @ts-ignore
                    s.data[idx][k] = vv
                }
            })
        )
    }
}

export function unwrap_rec<T>(value: T): T {
    if (typeof value == 'object') {
        if (value == null || value == undefined) return value

        if (Array.isArray(value)) {
            return value.map(t => unwrap_rec(t)) as T
        } else {
            return Object.entries(value)
                .map(([k, v]) => [k, unwrap_rec(v)])
                .reduce((obj, v) => {
                    obj[v[0]] = v[1]
                    return obj
                }, {} as any) as T
        }
    }
    return value
}

// createRoot(() => {
//     createEffect(() => {
//         setStore({ data: unwrap_rec(store.blog.data) })
//     })
// })
