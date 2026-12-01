import * as a from 'abi'
import { Record, RecordKind, RecordUsages } from 'abi'
import { on } from 'solid-js'
import { A, useNavigate, useParams, useSearchParams } from '@solidjs/router'
import {
    For,
    Match,
    Show,
    Switch,
    batch,
    createMemo,
    createResource,
    createSignal,
} from 'solid-js'
// import { addAlert } from 'comps'
// import {
//     ArrowLeftIcon,
//     ChevronLeftIcon,
//     ChevronRightIcon,
//     FileIcon,
//     PlusIcon,
//     TrashIcon,
// } from 'icons'
// import { fmt_bytes, fmt_datetime, record_url } from 'shared'
import { createEffect } from 'solid-js'
import { createStore, produce } from 'solid-js/store'
// import { setPopup } from 'store/popup'
import './style/records.scss'
import { record_url } from 'shared'
import { ChevronRightIcon } from 'icons'
import { addAlert } from 'comps'

export default () => {
    type State = {
        records: a.Record[]
        page: number
        tag: string
        edit_name: boolean
        kind: a.RecordKind | null
    }
    const [search, setSearch] = useSearchParams()
    const [state, setState] = createStore<State>({
        records: [],
        kind: null,
        tag: '',
        page: parseInt(search.page || '0') || 0,
        edit_name: false,
    })
    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))

    createEffect(() => {
        // record_list()
        setSearch({ page: state.page })
        // setState({ page })
    })

    createEffect(
        on(
            () => [state.page, state.tag, state.kind, pidm()],
            () => record_list(),
            { defer: false }
        )
    )

    async function record_list() {
        let tag = state.tag
        if (tag) tag = '%' + tag + '%'

        let r = await a.api_projects_records_list({
            pid: pidm(),
            page: state.page,
            kind: state.kind,
            tag: tag || null,
        })
        if (r.err()) return
        setState({ records: r.body })
    }

    async function on_update(record: a.Record, body: a.RecordUpdateBody) {
        let r = await a.api_projects_records_patch(
            { pid: record.project, rid: record.id },
            body
        )
        if (r.err()) return

        setState(
            produce(s => {
                let idx = s.records.findIndex(rr => rr.id == r.body.id)
                if (idx == -1) {
                    s.records.unshift(r.body)
                    return
                }

                s.records[idx] = r.body
            })
        )
    }

    async function on_delete(rr: a.Record) {
        let r = await a.api_projects_records_del({
            pid: rr.project,
            rid: rr.id,
        })
        if (r.err()) return

        setState(
            produce(s => {
                let idx = s.records.findIndex(rx => rx.id == rr.id)
                if (idx == -1) return

                s.records.splice(idx, 1)
            })
        )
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
            })
            return
        }

        let rs = await Promise.all(proms)
        for (let r of rs) {
            if (r.err()) continue
            if (state.kind && r.body.kind != state.kind) continue
            setState(produce(s => s.records.unshift(r.body)))
        }
    }

    function add_record() {
        let el = document.createElement('input')
        el.setAttribute('type', 'file')

        let accept = 'image/*,video/mp4,audio/*'

        el.setAttribute('accept', accept)
        el.setAttribute('multiple', 'true')
        el.onchange = () => {
            if (!el.files) return
            upload_files(el.files)
        }
        el.click()
    }

    return (
        <RecordsPage
            on_drop={upload_files}
            kind={state.kind}
            records={state.records}
            page={state.page}
            on_kind={kind => setState({ kind, page: 0, tag: '' })}
            on_page={p => setState('page', p)}
            on_add={add_record}
            on_update={on_update}
            get_record_usages={async rid => {
                let r = await a.api_projects_records_usages_get({
                    pid: pidm(),
                    rid,
                })
                if (r.err()) return null
                return r.body
            }}
            search={state.tag}
            on_delete={on_delete}
            on_search={tag => setState('tag', tag)}
        />
    )
}

const PAGE_SIZE = 32

// change these if your api uses other units
const CREATED_AT_TO_MS = 1000 // created_at is unix seconds
const DURATION_TO_SECONDS = 1 // duration is seconds

// change the usage links here
const get_blog_url = (record: Record, blog_id: number) =>
    `/projects/${record.project}/blogs/${blog_id}`
const get_content_url = (record: Record, content_id: number) =>
    `/projects/${record.project}/contents/${content_id}`

const KIND_LABELS: { [kind in RecordKind]: string } = {
    photo: 'عکس',
    video: 'ویدیو',
    audio: 'صدا',
}

const KIND_FILTERS: { value: RecordKind | null; label: string }[] = [
    { value: null, label: 'همه' },
    { value: 'photo', label: KIND_LABELS.photo },
    { value: 'video', label: KIND_LABELS.video },
    { value: 'audio', label: KIND_LABELS.audio },
]

const SIZE_UNITS = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت']

const ICON_PATHS = {
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3',
    close: 'M6 6l12 12M18 6 6 18',
    chevron_right: 'm9 6 6 6-6 6',
    chevron_left: 'm15 6-6 6 6 6',
    music: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm10-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
} as const

type IconName = keyof typeof ICON_PATHS

type RecordsPageProps = {
    records: Record[]
    page: number // starts at 0
    search: string
    kind: RecordKind | null // null shows all
    on_drop(files: FileList): void
    on_search: (value: string) => void
    on_kind: (kind: RecordKind | null) => void
    on_page: (page: number) => void
    on_add: () => void
    on_delete: (record: Record) => void
    on_update: (record: Record, body: a.RecordUpdateBody) => Promise<void>
    get_record_usages: (record_id: number) => Promise<RecordUsages | null>
}

const format_number = (value: number) => value.toLocaleString('fa-IR')

const format_size = (bytes: number) => {
    let value = bytes
    let unit = 0
    while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
        value /= 1024
        unit += 1
    }
    const digits = unit === 0 ? 0 : 1
    return `${value.toLocaleString('fa-IR', { maximumFractionDigits: digits })} ${SIZE_UNITS[unit]}`
}

const format_duration = (duration: number) => {
    const total = Math.round(duration / DURATION_TO_SECONDS)
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    const pad = (value: number) => format_number(value).padStart(2, '۰')
    return hours > 0
        ? `${format_number(hours)}:${pad(minutes)}:${pad(seconds)}`
        : `${format_number(minutes)}:${pad(seconds)}`
}

const format_date = (created_at: number) =>
    new Date(created_at * CREATED_AT_TO_MS).toLocaleDateString('fa-IR')

// the component is PascalCase only because jsx needs it, everything else is snake_case
function RecordsPage(props: RecordsPageProps) {
    const [selected_id, set_selected_id] = createSignal<number | null>(null)
    const [draft_tag, set_draft_tag] = createSignal('')
    const [draft_external_usage, set_draft_external_usage] = createSignal(false)
    const [saving, set_saving] = createSignal(false)
    const [confirm_delete_id, set_confirm_delete_id] = createSignal<
        number | null
    >(null)

    const nav = useNavigate()
    const params = useParams()

    // the popup always reads the fresh record from the list, if it is gone the popup closes
    const selected = createMemo(() => {
        const id = selected_id()
        return id === null
            ? undefined
            : props.records.find(record => record.id === id)
    })

    const is_last_page = () => props.records.length < PAGE_SIZE

    const is_dirty = () => {
        const record = selected()
        return (
            record !== undefined &&
            (draft_tag() !== record.tag ||
                draft_external_usage() !== record.external_usage)
        )
    }

    const [usages] = createResource(
        () => {
            const id = selected_id()
            return id === null ? false : { id }
        },
        source => props.get_record_usages(source.id)
    )

    const open_record = (record: Record) => {
        batch(() => {
            set_selected_id(record.id)
            set_draft_tag(record.tag)
            set_draft_external_usage(record.external_usage)
        })
    }

    const close_record = () => set_selected_id(null)

    const on_overlay_click = (event: MouseEvent) => {
        if (event.target === event.currentTarget) close_record()
    }

    const save_record = async (record: Record) => {
        set_saving(true)
        try {
            await props.on_update(record, {
                tag: draft_tag(),
                external_usage: draft_external_usage(),
            })
        } finally {
            set_saving(false)
        }
    }

    const delete_record = (record: Record) => {
        set_confirm_delete_id(null)
        props.on_delete(record)
    }

    const render_icon = (name: IconName) => (
        <svg
            class='rec-icon'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            stroke-width='1.5'
            stroke-linecap='round'
            stroke-linejoin='round'
            aria-hidden='true'
        >
            <path d={ICON_PATHS[name]} />
        </svg>
    )

    const render_media = (record: Record, is_large: boolean) => (
        <Switch>
            <Match when={record.kind === 'photo'}>
                <img
                    class='rec-media-image'
                    src={record_url(record)}
                    alt={record.tag}
                    loading='lazy'
                />
            </Match>
            <Match when={record.kind === 'video'}>
                <video
                    class='rec-media-video'
                    src={record_url(record)}
                    controls={is_large}
                    muted={!is_large}
                    preload='metadata'
                    playsinline
                />
            </Match>
            <Match when={record.kind === 'audio'}>
                <Show
                    when={is_large}
                    fallback={
                        <span class='rec-media-audio'>
                            {render_icon('music')}
                        </span>
                    }
                >
                    <audio
                        class='rec-media-player'
                        src={record_url(record)}
                        controls
                        preload='metadata'
                    />
                </Show>
            </Match>
        </Switch>
    )

    const render_pagination = () => (
        <nav class='rec-pagination' aria-label='صفحه‌بندی'>
            <button
                type='button'
                class='rec-button'
                disabled={props.page <= 0}
                onClick={() => props.on_page(props.page - 1)}
            >
                {render_icon('chevron_right')}
                <span>قبلی</span>
            </button>
            <span class='rec-pagination-label'>
                صفحه {format_number(props.page + 1)}
            </span>
            <button
                type='button'
                class='rec-button'
                disabled={is_last_page()}
                onClick={() => props.on_page(props.page + 1)}
            >
                <span>بعدی</span>
                {render_icon('chevron_left')}
            </button>
        </nav>
    )

    const render_card = (record: Record) => (
        <li class='rec-card' data-kind={record.kind}>
            <button
                type='button'
                class='rec-card-open'
                onClick={() => open_record(record)}
            >
                <span class='rec-card-media'>
                    {render_media(record, false)}
                    <span class='rec-card-chip rec-card-chip-kind'>
                        {KIND_LABELS[record.kind]}
                    </span>
                    <Show when={record.kind !== 'photo'}>
                        <span class='rec-card-chip rec-card-chip-duration'>
                            {format_duration(record.duration)}
                        </span>
                    </Show>
                </span>
                <span class='rec-card-body'>
                    <span class='rec-card-tag' data-empty={record.tag === ''}>
                        {record.tag === '' ? 'بدون برچسب' : record.tag}
                    </span>
                    <span class='rec-card-meta'>
                        <span>{format_size(record.size)}</span>
                        <span>{format_number(record.usage_count)} استفاده</span>
                        <Show when={record.external_usage}>
                            <span>خارجی</span>
                        </Show>
                    </span>
                </span>
            </button>
            <div class='rec-card-footer'>
                <Show
                    when={confirm_delete_id() === record.id}
                    fallback={
                        <button
                            type='button'
                            class='rec-button rec-button-small rec-button-danger'
                            onClick={() => set_confirm_delete_id(record.id)}
                        >
                            {render_icon('trash')}
                            <span>حذف</span>
                        </button>
                    }
                >
                    <span class='rec-card-confirm'>حذف شود؟</span>
                    <button
                        type='button'
                        class='rec-button rec-button-small rec-button-danger-solid'
                        onClick={() => delete_record(record)}
                    >
                        بله، حذف
                    </button>
                    <button
                        type='button'
                        class='rec-button rec-button-small rec-button-quiet'
                        onClick={() => set_confirm_delete_id(null)}
                    >
                        انصراف
                    </button>
                </Show>
            </div>
        </li>
    )

    const render_usage_group = (
        title: string,
        item_label: string,
        ids: number[],
        get_url: (id: number) => string
    ) => (
        <div class='rec-usage'>
            <h4 class='rec-usage-title'>
                {title}
                <span class='rec-usage-count'>{format_number(ids.length)}</span>
            </h4>
            <Show
                when={ids.length > 0}
                fallback={<p class='rec-note'>بدون کاربرد</p>}
            >
                <ul class='rec-usage-list'>
                    <For each={ids}>
                        {id => (
                            <li>
                                <A class='rec-usage-link' href={get_url(id)}>
                                    {item_label} {format_number(id)}
                                </A>
                            </li>
                        )}
                    </For>
                </ul>
            </Show>
        </div>
    )

    return (
        <div
            class='rec'
            dir='rtl'
            onDrop={e => {
                e.preventDefault()
                if (!e.dataTransfer) return
                const files = e.dataTransfer.files
                props.on_drop(files)
            }}
        >
            <div class='rec-inner'>
                <header class='rec-header'>
                    <h1 class='rec-title'>رکوردها</h1>
                    <div class='rec-btn-row'>
                        <button
                            type='button'
                            class='rec-button'
                            onClick={() => nav('/projects/' + params.pid)}
                        >
                            <ChevronRightIcon />
                            <span>پروژه</span>
                        </button>
                        <button
                            type='button'
                            class='rec-button rec-button-primary'
                            onClick={() => props.on_add()}
                        >
                            {render_icon('plus')}
                            <span>افزودن رکورد</span>
                        </button>
                    </div>
                </header>

                <div class='rec-toolbar'>
                    <div class='rec-search'>
                        <span class='rec-search-icon'>
                            {render_icon('search')}
                        </span>
                        <input
                            class='rec-search-input'
                            type='search'
                            placeholder='جستجو'
                            aria-label='جستجو'
                            value={props.search}
                            onInput={event =>
                                props.on_search(event.currentTarget.value)
                            }
                        />
                    </div>
                    <div class='rec-filter' role='group' aria-label='نوع رکورد'>
                        <For each={KIND_FILTERS}>
                            {filter => (
                                <button
                                    type='button'
                                    class='rec-filter-button'
                                    aria-pressed={props.kind === filter.value}
                                    onClick={() => props.on_kind(filter.value)}
                                >
                                    {filter.label}
                                </button>
                            )}
                        </For>
                    </div>
                    {render_pagination()}
                </div>

                <Show
                    when={props.records.length > 0}
                    fallback={<p class='rec-empty'>رکوردی پیدا نشد</p>}
                >
                    <ul class='rec-grid'>
                        <For each={props.records}>
                            {record => render_card(record)}
                        </For>
                    </ul>
                </Show>

                <div class='rec-footer'>{render_pagination()}</div>
            </div>

            <Show when={selected()}>
                {record => (
                    <div class='rec-overlay' onClick={on_overlay_click}>
                        <div
                            class='rec-dialog'
                            role='dialog'
                            aria-modal='true'
                            aria-label='جزئیات رکورد'
                        >
                            <button
                                type='button'
                                class='rec-icon-button rec-dialog-close'
                                aria-label='بستن'
                                onClick={close_record}
                            >
                                {render_icon('close')}
                            </button>

                            <div class='rec-dialog-preview'>
                                {render_media(record(), true)}
                            </div>

                            <div class='rec-dialog-side'>
                                <h2 class='rec-dialog-title'>
                                    {record().tag === ''
                                        ? 'بدون برچسب'
                                        : record().tag}
                                </h2>

                                <dl class='rec-details'>
                                    <dt>شناسه</dt>
                                    <dd>{format_number(record().id)}</dd>
                                    <dt>نوع</dt>
                                    <dd>{KIND_LABELS[record().kind]}</dd>
                                    <dt>حجم</dt>
                                    <dd>{format_size(record().size)}</dd>
                                    <Show when={record().kind !== 'audio'}>
                                        <dt>ابعاد</dt>
                                        <dd dir='ltr' class='rec-details-ltr'>
                                            {format_number(record().width)} ×{' '}
                                            {format_number(record().height)}
                                        </dd>
                                    </Show>
                                    <Show when={record().kind !== 'photo'}>
                                        <dt>مدت</dt>
                                        <dd dir='ltr' class='rec-details-ltr'>
                                            {format_duration(record().duration)}
                                        </dd>
                                    </Show>
                                    <dt>تاریخ ایجاد</dt>
                                    <dd>{format_date(record().created_at)}</dd>
                                    <dt>تعداد استفاده</dt>
                                    <dd>
                                        {format_number(record().usage_count)}
                                    </dd>
                                    <Show when={record().kind == 'video'}>
                                        <dt>m3u8</dt>
                                        <dd>
                                            {record().has_m3u8
                                                ? 'دارد'
                                                : 'ندارد'}
                                        </dd>
                                    </Show>
                                </dl>

                                <a
                                    class='rec-url'
                                    href={record_url(record())}
                                    target='_blank'
                                >
                                    {record_url(record())}
                                </a>

                                <section class='rec-section'>
                                    <h3 class='rec-section-title'>ویرایش</h3>
                                    <label class='rec-field'>
                                        <span class='rec-field-label'>
                                            برچسب
                                        </span>
                                        <input
                                            class='rec-input'
                                            type='text'
                                            value={draft_tag()}
                                            onInput={event =>
                                                set_draft_tag(
                                                    event.currentTarget.value
                                                )
                                            }
                                        />
                                    </label>
                                    <label class='rec-check'>
                                        <input
                                            type='checkbox'
                                            checked={draft_external_usage()}
                                            onChange={event =>
                                                set_draft_external_usage(
                                                    event.currentTarget.checked
                                                )
                                            }
                                        />
                                        <span>استفاده خارجی</span>
                                    </label>
                                    <button
                                        type='button'
                                        class='rec-button rec-button-primary rec-section-save'
                                        disabled={!is_dirty() || saving()}
                                        onClick={() => save_record(record())}
                                    >
                                        {saving() ? 'در حال ذخیره' : 'ذخیره'}
                                    </button>
                                </section>

                                <section class='rec-section'>
                                    <h3 class='rec-section-title'>کاربردها</h3>
                                    <Show
                                        when={!usages.loading}
                                        fallback={
                                            <p class='rec-note'>
                                                در حال بارگذاری
                                            </p>
                                        }
                                    >
                                        <Show
                                            when={!usages.error}
                                            fallback={
                                                <p class='rec-note'>
                                                    خطا در دریافت کاربردها
                                                </p>
                                            }
                                        >
                                            <Show when={usages()}>
                                                {data => (
                                                    <div class='rec-usage-groups'>
                                                        {render_usage_group(
                                                            'بلاگ‌ها',
                                                            'بلاگ',
                                                            data().blogs,
                                                            id =>
                                                                get_blog_url(
                                                                    record(),
                                                                    id
                                                                )
                                                        )}
                                                        {render_usage_group(
                                                            'محتواها',
                                                            'محتوا',
                                                            data().contents,
                                                            id =>
                                                                get_content_url(
                                                                    record(),
                                                                    id
                                                                )
                                                        )}
                                                    </div>
                                                )}
                                            </Show>
                                        </Show>
                                    </Show>
                                </section>
                            </div>
                        </div>
                    </div>
                )}
            </Show>
        </div>
    )
}
