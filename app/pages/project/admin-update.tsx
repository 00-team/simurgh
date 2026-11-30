import { Component, Show, createEffect, createMemo } from 'solid-js'
import './style/admin-update.scss'

import * as a from 'abi'
import { createStore } from 'solid-js/store'
import { local_now } from 'shared'
type UserInfo = Pick<a.User, 'name' | 'id'>

type Props = {
    owner: UserInfo | null
    storage_limit_mg: number
    subscription_until: number
    // resolves true if updated
    onUpdate: (body: a.AdminProjectUpdateBody) => Promise<boolean>
}

// const SECONDS_PER_DAY = 86400

const ts_to_date_string = (ts: number): string => {
    const date = new Date(ts * 1000)
    return Number.isFinite(date.getTime())
        ? date.toISOString().slice(0, 10)
        : ''
}

// keeps the original time of day, so an untouched date never changes the timestamp
// const date_string_to_ts = (
//     date_string: string,
//     original_ts: number
// ): number => {
//     const day_start = Date.parse(`${date_string}T00:00:00Z`) / 1000
//     const time_of_day =
//         ((original_ts % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY
//     return day_start + time_of_day
// }
//
// const parse_owner = (text: string): number | null | undefined => {
//     const trimmed = text.trim()
//     if (trimmed === '') return null
//     const value = Number(trimmed)
//     return Number.isInteger(value) && value >= 0 ? value : undefined // undefined = invalid
// }
//
// const parse_storage = (text: string): number | undefined => {
//     const trimmed = text.trim()
//     if (trimmed === '') return undefined
//     const value = Number(trimmed)
//     return Number.isFinite(value) && value >= 0 ? value : undefined
// }

export const ProjectAdminForm: Component<Props> = P => {
    type State = {
        owner: number | null
        storage_limit_mg: number
        subscription_until: number
        saving: boolean
    }
    const [state, setState] = createStore<State>({
        subscription_until: P.subscription_until,
        storage_limit_mg: P.storage_limit_mg,
        owner: P.owner ? P.owner.id : null,
        saving: false,
    })

    createEffect(() => {
        setState({
            subscription_until: P.subscription_until,
            storage_limit_mg: P.storage_limit_mg,
            owner: P.owner ? P.owner.id : null,
        })
    })

    function reset() {
        setState({
            subscription_until: P.subscription_until,
            storage_limit_mg: P.storage_limit_mg,
            owner: P.owner ? P.owner.id : null,
        })
    }

    const is_changed = createMemo(() => {
        return (
            P.subscription_until != state.subscription_until ||
            P.storage_limit_mg != state.storage_limit_mg ||
            P.owner?.id != state.owner
        )
    })

    const save = async (event: Event) => {
        event.preventDefault()
        if (state.saving) return

        setState('saving', true)
        try {
            await P.onUpdate({
                storage_limit_mg: state.storage_limit_mg,
                subscription_until: state.subscription_until,
                owner: state.owner,
            })
        } finally {
            setState('saving', false)
        }
    }

    return (
        <div class='project-form' dir='rtl'>
            <label class='project-form-field'>
                <span class='project-form-label'>
                    مالک:
                    <Show when={P.owner}>
                        <span class='project-form-hint'>{P.owner!.name}</span>
                    </Show>
                </span>
                <input
                    class='project-form-input'
                    classList={
                        {
                            // 'project-form-invalid': owner_value() === undefined,
                        }
                    }
                    type='text'
                    inputmode='numeric'
                    dir='ltr'
                    placeholder='بدون مالک'
                    value={state.owner || ''}
                    onInput={e => {
                        let id = parseInt(e.currentTarget.value)
                        if (isNaN(id)) return
                        setState('owner', id)
                    }}
                />
            </label>

            <label class='project-form-field'>
                <span class='project-form-label'>محدودیت فضا (مگابایت)</span>
                <input
                    class='project-form-input'
                    classList={
                        {
                            // 'project-form-invalid': storage_value() === undefined,
                        }
                    }
                    type='number'
                    min='0'
                    step='any'
                    dir='ltr'
                    value={state.storage_limit_mg}
                    onInput={e =>
                        setState(
                            'storage_limit_mg',
                            e.currentTarget.valueAsNumber || 0
                        )
                    }
                />
            </label>

            <label class='project-form-field'>
                <span class='project-form-label'>پایان اشتراک</span>
                <div class='project-form-row'>
                    <input
                        class='project-form-input'
                        // classList={{ 'project-form-invalid': !date_valid() }}
                        type='date'
                        dir='ltr'
                        value={ts_to_date_string(state.subscription_until)}
                        onInput={e => {
                            let d = e.currentTarget.valueAsDate
                            if (!d) return
                            setState(
                                'subscription_until',
                                Math.floor(d.getTime() / 1e3)
                            )
                        }}
                    />
                    <button
                        class='project-form-button p30d'
                        onClick={() => {
                            setState({ subscription_until: local_now() })
                        }}
                    >
                        now
                    </button>
                    <button
                        class='project-form-button p30d'
                        onClick={() => {
                            setState(s => ({
                                subscription_until:
                                    s.subscription_until + 30 * 86400,
                            }))
                        }}
                    >
                        +30 days
                    </button>
                </div>
            </label>

            <div class='project-form-actions'>
                <button
                    class='project-form-button project-form-save'
                    type='submit'
                    disabled={state.saving || !is_changed()}
                    onClick={save}
                >
                    {state.saving ? 'در حال ذخیره…' : 'ذخیره'}
                </button>
                <button
                    class='project-form-button project-form-cancel'
                    type='button'
                    disabled={state.saving || !is_changed()}
                    onClick={reset}
                >
                    انصراف
                </button>
            </div>
        </div>
    )
}
