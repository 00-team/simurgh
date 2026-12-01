import * as a from 'abi'
import { For, Show, Component, createMemo, createEffect, on } from 'solid-js'
import './style/record-picker.scss'
import { createStore, produce } from 'solid-js/store'
import { useParams } from '@solidjs/router'
import { record_url } from 'shared'
import { Fanel } from './fanel'
import { addAlert } from './alert'

type Rpr = {
    open: boolean
    onSelect(record: a.Record | null): void
    kind?: a.RecordKind
}
export const RecordPicker: Component<Rpr> = P => {
    type State = {
        records: a.Record[]
        tag: string
        kind: a.RecordKind | undefined
        page: number
        loading: boolean
    }
    const [state, setState] = createStore<State>({
        records: [],
        tag: '',
        kind: P.kind,
        page: 0,
        loading: false,
    })

    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))

    // onMount(() => {
    //     fetch_records()
    // })

    createEffect(
        on(
            () => [P.open, P.kind],
            () => {
                if (P.open) setState({ tag: '', kind: P.kind, page: 0 })
            }
        )
    )

    createEffect(
        on(
            () => [state.page, state.tag, state.kind, pidm()],
            () => {
                fetch_records()
            },
            { defer: false }
        )
    )

    async function fetch_records() {
        let tag = state.tag
        if (tag) tag = '%' + tag + '%'
        let r = await a.api_projects_records_list({
            pid: pidm(),
            page: state.page,
            tag: tag || null,
            kind: state.kind,
        })
        if (r.err()) return
        setState('records', r.body)
    }

    async function upload_files(files: FileList) {
        let proms = []
        for (let f of files) {
            if (f.type == 'image/svg+xml') continue

            if (f.type.startsWith('image/')) {
                proms.push(
                    a.api_projects_records_photo_post(
                        { pid: pidm() },
                        { record: f }
                    )
                )

                continue
            }

            addAlert({
                type: 'error',
                subject: 'این فایل ساپورتی نداره',
                timeout: 7,
                content: f.type,
            })
            break
        }

        if (proms.length == 0) {
            addAlert({
                type: 'error',
                subject: 'این فایل ساپورتی نداره',
                timeout: 7,
                content: '',
            })
            return
        }

        setState({ loading: true })

        let rs = await Promise.all(proms)
        for (let r of rs) {
            if (r.err()) continue
            if (state.kind && r.body.kind != state.kind) continue
            setState(produce(s => s.records.unshift(r.body)))
        }
        setState({ loading: false })
    }

    function add_record() {
        let el = document.createElement('input')
        el.setAttribute('type', 'file')

        let accept = 'image/*,video/mp4,audio/*'
        if (P.kind == 'photo') accept = 'image/*'
        else if (P.kind == 'video') accept = 'video/mp4'
        else if (P.kind == 'audio') accept = 'audio/*'

        el.setAttribute('accept', accept)
        el.setAttribute('multiple', 'true')
        el.onchange = () => {
            if (!el.files) return
            upload_files(el.files)
        }
        el.click()
    }

    return (
        <Fanel shell onClose={() => P.onSelect(null)} open={P.open}>
            <RecordPickerInner
                on_add={add_record}
                on_search={tag => setState('tag', tag)}
                on_drop={upload_files}
                records={state.records}
                loading={state.loading}
                force_kind={P.kind}
                active_kind={state.kind || null}
                selected_id={null}
                search_value={state.tag}
                on_page_change={page => setState('page', page)}
                on_kind_change={kind => setState('kind', kind)}
                // get_record_url={record_url}
                get_media_url={record_url}
                page={state.page}
                on_close={() => P.onSelect(null)}
                on_select={P.onSelect}
            />
        </Fanel>
    )
}

type RecordPickerProps = {
    records: a.Record[]
    search_value: string
    active_kind: a.RecordKind | null
    force_kind?: a.RecordKind
    page: number
    loading: boolean
    selected_id: number | null
    get_media_url: (record: a.Record) => string
    on_search: (value: string) => void
    on_kind_change: (kind: a.RecordKind) => void
    on_select: (record: a.Record) => void
    on_page_change: (page: number) => void
    on_add: () => void
    on_close: () => void
    on_drop(files: FileList): void
}

const PAGE_SIZE = 32
const KIND_ORDER: a.RecordKind[] = ['audio', 'video', 'photo']
const KIND_LABELS: { [key in a.RecordKind]: string } = {
    audio: 'صدا',
    video: 'ویدیو',
    photo: 'عکس',
}
const NUMBER_FORMAT = new Intl.NumberFormat('fa-IR')

const format_duration = (seconds: number): string => {
    const total = Math.round(seconds)
    const minutes = Math.floor(total / 60)
    const rest = total % 60
    return `${NUMBER_FORMAT.format(minutes)}:${NUMBER_FORMAT.format(rest).padStart(2, '۰')}`
}

const format_size = (bytes: number): string => {
    if (bytes >= 1024 * 1024)
        return `${NUMBER_FORMAT.format(Math.round((bytes / (1024 * 1024)) * 10) / 10)} مگابایت`
    return `${NUMBER_FORMAT.format(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`
}

const RecordPickerInner: Component<RecordPickerProps> = P => {
    const has_prev = () => P.page > 0
    const has_next = () => P.records.length >= PAGE_SIZE

    return (
        <div
            class='rp-root'
            dir='rtl'
            role='dialog'
            aria-modal='true'
            aria-label='انتخاب فایل'
            classList={{ loading: P.loading }}
            onDrop={e => {
                e.preventDefault()
                if (!e.dataTransfer) return
                const files = e.dataTransfer.files
                P.on_drop(files)
            }}
        >
            <header class='rp-header'>
                <h2 class='rp-title'>انتخاب فایل</h2>
                <button
                    type='button'
                    class='rp-btn rp-btn-ghost'
                    onClick={() => P.on_close()}
                >
                    بستن
                </button>
            </header>

            <div class='rp-toolbar'>
                <input
                    type='search'
                    class='rp-search'
                    placeholder='جستجو بر اساس برچسب'
                    value={P.search_value}
                    onInput={e => P.on_search(e.currentTarget.value)}
                />
                <div class='rp-filters'>
                    <For each={KIND_ORDER}>
                        {kind => (
                            <button
                                disabled={P.force_kind != void 0}
                                type='button'
                                class='rp-filter'
                                classList={{
                                    'rp-filter-active': P.active_kind === kind,
                                }}
                                aria-pressed={P.active_kind === kind}
                                onClick={() => P.on_kind_change(kind)}
                            >
                                {KIND_LABELS[kind]}
                            </button>
                        )}
                    </For>
                </div>
            </div>

            <main class='rp-body'>
                <Show when={P.loading}>
                    <span class='loading-msg'>در حال بارگزاری فایل ها</span>
                </Show>
                <Show
                    when={P.records.length > 0}
                    fallback={<p class='rp-empty'>موردی پیدا نشد</p>}
                >
                    <ul class='rp-grid'>
                        <For each={P.records}>
                            {record => (
                                <li>
                                    <button
                                        type='button'
                                        class='rp-card'
                                        classList={{
                                            'rp-card-selected':
                                                P.selected_id === record.id,
                                        }}
                                        aria-pressed={
                                            P.selected_id === record.id
                                        }
                                        onClick={() => P.on_select(record)}
                                    >
                                        <div class='rp-media'>
                                            <Show
                                                when={record.kind === 'photo'}
                                            >
                                                <img
                                                    class='rp-media-fill'
                                                    src={P.get_media_url(
                                                        record
                                                    )}
                                                    alt={record.tag}
                                                    loading='lazy'
                                                />
                                            </Show>
                                            <Show
                                                when={record.kind === 'video'}
                                            >
                                                <video
                                                    class='rp-media-fill'
                                                    src={`${P.get_media_url(record)}#t=0.1`}
                                                    preload='metadata'
                                                    muted
                                                    playsinline
                                                />
                                            </Show>
                                            <Show
                                                when={record.kind === 'audio'}
                                            >
                                                <span class='rp-media-audio'>
                                                    {KIND_LABELS.audio}
                                                </span>
                                            </Show>
                                            <Show
                                                when={record.kind !== 'photo'}
                                            >
                                                <span class='rp-duration'>
                                                    {format_duration(
                                                        record.duration
                                                    )}
                                                </span>
                                            </Show>
                                        </div>
                                        <div class='rp-info'>
                                            <span class='rp-tag'>
                                                {record.tag}
                                            </span>
                                            <span class='rp-meta'>
                                                {KIND_LABELS[record.kind]} ·{' '}
                                                {format_size(record.size)}
                                            </span>
                                        </div>
                                    </button>
                                </li>
                            )}
                        </For>
                    </ul>
                </Show>
            </main>

            <footer class='rp-footer'>
                <button
                    type='button'
                    class='rp-btn rp-btn-primary'
                    onClick={() => P.on_add()}
                >
                    افزودن فایل جدید
                </button>
                <nav class='rp-pager' aria-label='صفحه‌بندی'>
                    <button
                        type='button'
                        class='rp-btn'
                        disabled={!has_prev()}
                        onClick={() => P.on_page_change(P.page - 1)}
                    >
                        قبلی
                    </button>
                    <span class='rp-page'>
                        صفحه {NUMBER_FORMAT.format(P.page + 1)}
                    </span>
                    <button
                        type='button'
                        class='rp-btn'
                        disabled={!has_next()}
                        onClick={() => P.on_page_change(P.page + 1)}
                    >
                        بعدی
                    </button>
                </nav>
            </footer>
        </div>
    )
}
