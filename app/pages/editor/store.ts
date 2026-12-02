import * as a from 'abi'
import { PilcrowLeftIcon, PilcrowRightIcon } from 'icons'
import { JSXElement } from 'solid-js'

export const pre_save = new CustomEvent('editor_pre_save')

export const DIR_ICON: Record<a.ContentDirection, () => JSXElement> = {
    ltr: PilcrowRightIcon,
    rtl: PilcrowLeftIcon,
}

// export function make_set_attr<B extends a.ContentBlock>(idx: number) {
//     // type B = Extract<a.ContentBlock, { kind: K }>
//     return function(cb: (b: B) => Partial<Omit<B, 'kind'>>) {
//         setStore(
//             produce(s => {
//                 let b = s.data[idx] as B
//                 if (!b) return
//                 let v = cb(b)
//                 for (let [k, vv] of Object.entries<any>(v)) {
//                     // @ts-ignore
//                     s.data[idx][k] = vv
//                 }
//             })
//         )
//     }
// }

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
