import {
    Component,
    Show,
    createEffect,
    createMemo,
    createSignal,
    on,
} from 'solid-js'
import './style/admin-update.scss'

import * as a from 'abi'
type UserInfo = Pick<a.User, 'name' | 'id'>

type Props = {
    owner: UserInfo | null
    storage_limit_mg: number
    subscription_until: number
    // resolves true if updated
    onUpdate: (body: a.AdminProjectUpdateBody) => Promise<boolean>
}

const SECONDS_PER_DAY = 86400

const ts_to_date_string = (ts: number): string => {
    const date = new Date(ts * 1000)
    return Number.isFinite(date.getTime())
        ? date.toISOString().slice(0, 10)
        : ''
}

// keeps the original time of day, so an untouched date never changes the timestamp
const date_string_to_ts = (
    date_string: string,
    original_ts: number
): number => {
    const day_start = Date.parse(`${date_string}T00:00:00Z`) / 1000
    const time_of_day =
        ((original_ts % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY
    return day_start + time_of_day
}

const parse_owner = (text: string): number | null | undefined => {
    const trimmed = text.trim()
    if (trimmed === '') return null
    const value = Number(trimmed)
    return Number.isInteger(value) && value >= 0 ? value : undefined // undefined = invalid
}

const parse_storage = (text: string): number | undefined => {
    const trimmed = text.trim()
    if (trimmed === '') return undefined
    const value = Number(trimmed)
    return Number.isFinite(value) && value >= 0 ? value : undefined
}

export const ProjectAdminForm: Component<Props> = props => {
    const get_initial = (): a.AdminProjectUpdateBody => ({
        owner: props.owner ? props.owner.id : null,
        storage_limit_mg: props.storage_limit_mg,
        subscription_until: props.subscription_until,
    })

    // the last known saved values, changes are compared against this
    const [base, set_base] =
        createSignal<a.AdminProjectUpdateBody>(get_initial())

    const [owner_text, set_owner_text] = createSignal(
        props.owner ? String(props.owner.id) : ''
    )
    const [storage_text, set_storage_text] = createSignal(
        String(props.storage_limit_mg)
    )
    const [date_text, set_date_text] = createSignal(
        ts_to_date_string(props.subscription_until)
    )
    const [saving, set_saving] = createSignal(false)

    const apply = (body: a.AdminProjectUpdateBody) => {
        set_base(body)
        set_owner_text(body.owner == null ? '' : String(body.owner))
        set_storage_text(String(body.storage_limit_mg))
        set_date_text(ts_to_date_string(body.subscription_until))
    }

    // when the parent sends new props, reset everything to them
    createEffect(
        on(
            () => [
                props.owner?.id ?? null,
                props.storage_limit_mg,
                props.subscription_until,
            ],
            () => apply(get_initial()),
            { defer: true }
        )
    )

    const owner_value = createMemo(() => parse_owner(owner_text()))
    const storage_value = createMemo(() => parse_storage(storage_text()))
    const date_valid = createMemo(
        () => !Number.isNaN(Date.parse(`${date_text()}T00:00:00Z`))
    )

    const is_valid = createMemo(
        () =>
            owner_value() !== undefined &&
            storage_value() !== undefined &&
            date_valid()
    )

    const current_body = (): a.AdminProjectUpdateBody => {
        const original = base()
        const date_changed =
            date_text() !== ts_to_date_string(original.subscription_until)
        return {
            owner: owner_value() as number | null,
            storage_limit_mg: storage_value() as number,
            subscription_until: date_changed
                ? date_string_to_ts(date_text(), original.subscription_until)
                : original.subscription_until,
        }
    }

    const is_changed = createMemo(() => {
        const original = base()
        return (
            owner_text().trim() !==
            (original.owner == null ? '' : String(original.owner)) ||
            storage_text().trim() !== String(original.storage_limit_mg) ||
            date_text() !== ts_to_date_string(original.subscription_until)
        )
    })

    const save = async (event: Event) => {
        event.preventDefault()
        if (!is_changed() || !is_valid() || saving()) return
        const body = current_body()
        set_saving(true)
        try {
            const ok = await props.onUpdate(body)
            if (ok) apply(body)
        } finally {
            set_saving(false)
        }
    }

    return (
        <form class='project-form' dir='rtl' onSubmit={save}>
            <label class='project-form-field'>
                <span class='project-form-label'>
                    مالک:
                    <Show when={props.owner}>
                        <span class='project-form-hint'>
                            {props.owner!.name}
                        </span>
                    </Show>
                </span>
                <input
                    class='project-form-input'
                    classList={{
                        'project-form-invalid': owner_value() === undefined,
                    }}
                    type='text'
                    inputmode='numeric'
                    dir='ltr'
                    placeholder='بدون مالک'
                    value={owner_text()}
                    onInput={e => set_owner_text(e.currentTarget.value)}
                />
            </label>

            <label class='project-form-field'>
                <span class='project-form-label'>محدودیت فضا (مگابایت)</span>
                <input
                    class='project-form-input'
                    classList={{
                        'project-form-invalid': storage_value() === undefined,
                    }}
                    type='number'
                    min='0'
                    step='any'
                    dir='ltr'
                    value={storage_text()}
                    onInput={e => set_storage_text(e.currentTarget.value)}
                />
            </label>

            <label class='project-form-field'>
                <span class='project-form-label'>پایان اشتراک</span>
                <input
                    class='project-form-input'
                    classList={{ 'project-form-invalid': !date_valid() }}
                    type='date'
                    dir='ltr'
                    value={date_text()}
                    onInput={e => set_date_text(e.currentTarget.value)}
                />
            </label>

            <div class='project-form-actions'>
                <button
                    class='project-form-button project-form-save'
                    type='submit'
                    disabled={!is_valid() || saving() || !is_changed()}
                >
                    {saving() ? 'در حال ذخیره…' : 'ذخیره'}
                </button>
                <button
                    class='project-form-button project-form-cancel'
                    type='button'
                    disabled={saving() || !is_changed()}
                    onClick={() => apply(base())}
                >
                    انصراف
                </button>
            </div>
        </form>
    )
}
