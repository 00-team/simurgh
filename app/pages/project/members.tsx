import * as a from 'abi'
import {
    Component,
    createMemo,
    createResource,
    createSignal,
    For,
    Show,
} from 'solid-js'
import './style/members.scss'
import { useNavigate, useParams } from '@solidjs/router'

export const Members = () => {
    const params = useParams()
    const pidm = createMemo(() => Number(params.pid))
    const nav = useNavigate()

    return (
        <MembersDpy
            list={async () => {
                let r = await a.api_projects_members_list({ pid: pidm() })
                if (r.err()) {
                    nav('/projects/' + pidm())
                    return []
                }

                return r.body
            }}
            add={async uid => {
                let r = await a.api_projects_members_post({ pid: pidm(), uid })
                if (r.err()) return
            }}
            remove={async uid => {
                let r = await a.api_projects_members_del({ pid: pidm(), uid })
                if (r.err()) return
            }}
        />
    )
}

type UserProfile = { id: number; name: string }

type Props = {
    list: () => Promise<UserProfile[]>
    add: (user_id: number) => Promise<void>
    remove: (user_id: number) => Promise<void>
}

const LABELS = {
    title: 'اعضای پروژه',
    placeholder: 'شناسه کاربر',
    add: 'افزودن',
    remove: 'حذف از پروژه',
    empty: 'هنوز عضوی اضافه نشده است.',
    loading: 'در حال بارگذاری…',
    load_failed: 'دریافت فهرست اعضا ناموفق بود.',
    action_failed: 'انجام عملیات ناموفق بود.',
    invalid_id: 'شناسه باید یک عدد صحیح مثبت باشد.',
    retry: 'تلاش دوباره',
} as const

const PERSIAN_ZERO_CODE = 1776
const ARABIC_ZERO_CODE = 1632
const ZERO_CODE = 48

function to_latin_digits(value: string): string {
    return value
        .replace(/[۰-۹]/g, char =>
            String.fromCharCode(
                char.charCodeAt(0) - PERSIAN_ZERO_CODE + ZERO_CODE
            )
        )
        .replace(/[٠-٩]/g, char =>
            String.fromCharCode(
                char.charCodeAt(0) - ARABIC_ZERO_CODE + ZERO_CODE
            )
        )
}

function format_count(count: number): string {
    return count.toLocaleString('fa-IR')
}

const MembersDpy: Component<Props> = (props: Props) => {
    const [members, { refetch }] = createResource(() => props.list())
    const [input_value, set_input_value] = createSignal('')
    const [error_text, set_error_text] = createSignal('')
    const [busy, set_busy] = createSignal(false)

    const run_action = async (action: () => Promise<void>) => {
        set_busy(true)
        set_error_text('')
        try {
            await action()
            await refetch()
        } catch {
            set_error_text(LABELS.action_failed)
        } finally {
            set_busy(false)
        }
    }

    const on_submit = async (event: SubmitEvent) => {
        event.preventDefault()
        const user_id = Number(to_latin_digits(input_value().trim()))

        if (!Number.isInteger(user_id) || user_id <= 0) {
            set_error_text(LABELS.invalid_id)
            return
        }

        await run_action(() => props.add(user_id))
        if (!error_text()) set_input_value('')
    }

    const on_remove = (user_id: number) =>
        run_action(() => props.remove(user_id))

    return (
        <section class='members' dir='rtl' lang='fa'>
            <header class='members-header'>
                <h2 class='members-title'>{LABELS.title}</h2>
                <Show when={members.latest}>
                    {list => (
                        <span class='members-count'>
                            {format_count(list().length)}
                        </span>
                    )}
                </Show>
            </header>

            <form class='members-form' onSubmit={on_submit}>
                <input
                    class='members-input'
                    type='text'
                    inputmode='numeric'
                    autocomplete='off'
                    placeholder={LABELS.placeholder}
                    aria-label={LABELS.placeholder}
                    value={input_value()}
                    onInput={event =>
                        set_input_value(event.currentTarget.value)
                    }
                />
                <button class='members-add' type='submit' disabled={busy()}>
                    {LABELS.add}
                </button>
            </form>

            <Show when={error_text()}>
                <p class='members-error' role='alert'>
                    {error_text()}
                </p>
            </Show>

            <Show
                when={!members.error}
                fallback={
                    <div class='members-state'>
                        <p class='members-error'>{LABELS.load_failed}</p>
                        <button
                            class='members-retry'
                            type='button'
                            onClick={() => refetch()}
                        >
                            {LABELS.retry}
                        </button>
                    </div>
                }
            >
                <Show
                    when={members.latest}
                    fallback={
                        <p class='members-state members-loading'>
                            {LABELS.loading}
                        </p>
                    }
                >
                    {list => (
                        <Show
                            when={list().length > 0}
                            fallback={
                                <p class='members-state'>{LABELS.empty}</p>
                            }
                        >
                            <ul class='members-list'>
                                <For each={list()}>
                                    {user => (
                                        <li class='members-item'>
                                            <span class='members-name'>
                                                {user.name}
                                            </span>
                                            <button
                                                class='members-remove'
                                                type='button'
                                                title={LABELS.remove}
                                                aria-label={`${LABELS.remove}: ${user.name}`}
                                                disabled={busy()}
                                                onClick={() =>
                                                    on_remove(user.id)
                                                }
                                            >
                                                <svg
                                                    viewBox='0 0 24 24'
                                                    width='18'
                                                    height='18'
                                                    aria-hidden='true'
                                                >
                                                    <path
                                                        d='M6 6l12 12M18 6L6 18'
                                                        fill='none'
                                                        stroke='currentColor'
                                                        stroke-width='2'
                                                        stroke-linecap='round'
                                                    />
                                                </svg>
                                            </button>
                                        </li>
                                    )}
                                </For>
                            </ul>
                        </Show>
                    )}
                </Show>
            </Show>
        </section>
    )
}
