
import glob

paths = filter(
    lambda p: p.endswith('.rs'),
    glob.glob('simurgh/**', recursive=True)
)


def main():
    for path in paths:
        # if path in {'seed/mcp.rs'}:
        #     continue

        with open(path, 'r') as f:
            data = f.read()

        data = remove_sl_comments(data)

        out = find_api(path, data)
        if out is not None:
            print(f'\x1b[31m{path}\x1b[m', *out)


def find_api(path: str, s: str) -> tuple:
    idx = s.find('#[utoipa::path')
    if idx == -1:
        return None

    s = s[idx:]

    utoipa_path = s[s.find('(')+1:s.find(')]\n')].strip()
    s = s[s.find(')]\n')+3:]

    actix_path = s[s.find('#[')+2:s.find('")]\n')]
    method, path_url = actix_path.split('("')
    s = s[s.find(')]\n')+3:]

    utoipa_path = parse_utoipa_path(utoipa_path)
    if method != 'route' and method != utoipa_path['method']:
        return ('method mismatch', method, utoipa_path)

    opp = s.find('(')
    clo = find_closing(s[opp+1:], '(', ')')

    fn_args = s[opp+1:opp+1+clo].strip()
    s = s[opp+2+clo:]

    result = s[s.find('-> ')+3:s.find(' {')]
    s = s[s.find(' {')+2:]

    ures = utoipa_path['response']
    ureq = utoipa_path['request']

    if (
        ((result == 'Horp' and ures and ures != 'String') or
         (result != 'Horp' and ures not in result)) and
        'ConcurrentTask' not in ures and 'HashSet' not in result
    ):
        return ('mismatch response', result, ures)

    if ureq not in fn_args:
        return ('mismatch request', ureq, '\x1b[92mnot in\x1b[m', fn_args)

    # print(utoipa_path)
    # print(f'\x1b[31m{path}:{idx}\x1b[m\n\n{s[:300]}')
    # return True
    return find_api(path, s)


def parse_utoipa_path(s: str) -> dict:
    out = dict(
        method='',
        response='',
        request='',
        params=''
    )

    mdx = s.find(',')
    if mdx == -1:
        out['method'] = s.strip()
        return out

    out['method'] = s[:mdx].strip()
    s = s[mdx+1:].strip()

    while len(s) > 0:
        # print(f'\x1b[92m{s}\x1b[m')
        s = s.strip()
        if s.startswith('//'):
            if s.find('\n') == -1:
                s = s[2:]
                continue
            s = s[s.find('\n')+1:]
            continue

        if s.startswith('responses(('):
            res = s[11:s.find('))')]
            s = s[s.find('))')+2:]
            if 'body' not in res:
                continue
            out['response'] = res[res.find('body = ')+7:].strip()
            continue

        if s.startswith('request_body'):
            if s[12] == '(':
                rqb = s[13:s.find('),')+2].split('content = ')[1].split(',')[0]
                out['request'] = rqb
                s = s[s.find('),')+2:].strip()
                continue

            res = s[:s.find('\n')]
            s = s[s.find('\n')+1:]
            comma = res.rfind(',')
            if comma == -1:
                out['request'] = res[15:].strip()
                s = ''
                continue

            out['request'] = res[15:comma].strip()
            continue

        if s.startswith('params'):
            cdx = find_closing(s[7:], '(', ')')
            if cdx == -1:
                raise ValueError('invalid rust code')

            # p = s[7:7+cdx]
            s = s[9+cdx:].strip()
            continue

        print('unknown path:', s)
        raise Exception('hi')

    return out


def find_closing(s: str, open: str, close: str) -> int:
    idx = 0
    opened = 0
    for c in s:
        if c == open:
            opened += 1

        if c == close:
            if opened == 0:
                return idx
            opened -= 1

        idx += 1

    return -1


def remove_sl_comments(s: str) -> str:
    out = ''

    while True:
        sdx = s.find('//')
        if sdx == -1:
            out += s
            break

        ndx = sdx + s[sdx:].find('\n')
        if ndx == -1:
            break

        out += s[:sdx]
        s = s[ndx+1:]

    return out


main()
