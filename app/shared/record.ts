import * as a from 'abi'
import { addAlert } from 'comps'

export function record_upload_files(
    pid: number,
    files: FileList
): Promise<a.Result<a.Record>>[] {
    let proms = []
    for (let f of files) {
        if (f.type == 'image/svg+xml') continue

        if (f.type.startsWith('image/')) {
            proms.push(
                a.api_projects_records_photo_post({ pid }, { record: f })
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
        return []
    }

    return proms
    // setState({ loading: true })
    //
    // let rs = await Promise.all(proms)
    // for (let r of rs) {
    //     if (r.err()) continue
    //     if (state.kind && r.body.kind != state.kind) continue
    //     setState(produce(s => s.records.unshift(r.body)))
    // }
    // setState({ loading: false })
}

export function record_input_files(
    cb: (ff: FileList) => void,
    kind?: a.RecordKind
) {
    let el = document.createElement('input')
    el.setAttribute('type', 'file')

    let accept = 'image/*,video/mp4,audio/*'
    if (kind == 'photo') accept = 'image/*'
    else if (kind == 'video') accept = 'video/mp4'
    else if (kind == 'audio') accept = 'audio/*'

    el.setAttribute('accept', accept)
    el.setAttribute('multiple', 'true')
    el.onchange = () => {
        if (!el.files) return
        cb(el.files)
    }
    el.click()
}
