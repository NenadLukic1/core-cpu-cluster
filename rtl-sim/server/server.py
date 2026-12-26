#!/usr/bin/env python3
"""Runs code from the guide for people who have an access key, on a server. See README.md in this folder.

  python3 server.py add NAME      makes an access key for a person and prints it once (only its hash is stored)
  python3 server.py remove NAME
  python3 server.py list
  python3 server.py check         runs a small program in the sandbox on every simulator found
  python3 server.py run           starts the server on 127.0.0.1; a web server such as Caddy adds HTTPS in front of it

Every run waits in a queue and gets its own sandbox. The code is deleted when the run ends,
and the result one hour later. The log of the server has names and times, never code."""
import argparse, collections, hashlib, hmac, json, os, re, secrets, signal, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
sys.dont_write_bytecode = True
SIM = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, SIM)
import emus
MAX_CODE = 200_000
LIMITS = {'runs': (1, 50, 8, 'Runs'), 'size': (1, 65536, 512, 'Size'), 'cycles': (1000, 100_000, 50_000, 'Cycle limit')}
FILES = ('run.sh', 'konata.py', 'emus.py', 'v3check.py', 'wrap.S', 'l.ld')      # all that a run can see of this folder
MAX_LOG = 30_000_000
KEEP = 3600                      # seconds that a result is kept
PER_PERSON, QUEUE = 3, 20        # waiting or running at once
ARGS = None
LOCK = threading.Condition()
JOBS, WAITING = {}, collections.deque()


# ---------- access keys ----------
def read_keys():
    try:
        with open(ARGS.keys) as f: return json.load(f)
    except FileNotFoundError: return {}


def write_keys(keys):
    tmp = ARGS.keys + '.new'
    with open(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o640), 'w') as f: json.dump(keys, f, indent=1)
    if os.path.exists(ARGS.keys):           # the service reads this file through its group
        old = os.stat(ARGS.keys)
        os.chmod(tmp, old.st_mode & 0o777)
        if os.getuid() == 0: os.chown(tmp, old.st_uid, old.st_gid)
    os.replace(tmp, ARGS.keys)


def digest(key): return hashlib.sha256(key.encode()).hexdigest()      # enough for a random key of 160 bits


def person(header):
    """The name that belongs to an Authorization header, or None. The file is read each time, so a removed key stops at once."""
    if not (header or '').startswith('Bearer '): return None
    h, name = digest(header[7:].strip()), None
    for n, k in read_keys().items():
        if hmac.compare_digest(h, k): name = n
    return name


# ---------- one run, in a sandbox ----------
def sandbox(work, emu, cmd):
    """No network, no other processes, no environment, no files of the server except /usr and the scripts; only /work can be written.
    The compiler never sees emu, because .incbin could copy it into the program."""
    a = ['bwrap', '--unshare-all', '--die-with-parent', '--new-session', '--clearenv', '--setenv', 'PATH', '/usr/bin:/bin', '--setenv', 'LC_ALL', 'C.UTF-8',
         '--ro-bind', '/usr', '/usr', '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp', '--dir', '/sim', '--bind', work, '/work', '--chdir', '/work']
    for d in ('bin', 'lib', 'lib64', 'sbin'):
        if os.path.islink('/' + d): a += ['--symlink', os.readlink('/' + d), '/' + d]
        elif os.path.isdir('/' + d): a += ['--ro-bind', '/' + d, '/' + d]
    if os.path.isdir('/etc/alternatives'): a += ['--ro-bind', '/etc/alternatives', '/etc/alternatives']      # only links: some systems find python3 through it
    for f in FILES: a += ['--ro-bind', os.path.join(SIM, f), '/sim/' + f]
    if emu: a += ['--ro-bind', emu, '/emu']
    return a + ['--'] + cmd


def step(job, work, emu, limits, args, seconds):
    cmd = ['prlimit', *limits, '--core=0', '--nofile=256', '--', 'nice', '-n', '10', 'bash', '/sim/run.sh', '--design', job['design'], '-o', '/work/out', *args, '/work/mycode.S']
    with open(os.path.join(work, 'said'), 'wb') as said:
        p = subprocess.Popen(sandbox(work, emu, cmd), stdin=subprocess.DEVNULL, stdout=said, stderr=subprocess.STDOUT, start_new_session=True,
                             env={'PATH': '/usr/bin:/bin'})     # /proc/1 in the sandbox shows this environment
        with LOCK:
            job['proc'] = p
            if job['stop']: kill(p)
        late = False
        try: p.wait(seconds)
        except subprocess.TimeoutExpired:
            late = True
            kill(p)
            p.wait()
        with LOCK: job['proc'] = None
    with open(os.path.join(work, 'said'), errors='replace') as f: return p.returncode, f.read(20_000), late


def kill(p):
    try: os.killpg(p.pid, signal.SIGKILL)
    except ProcessLookupError: pass


def simulate(job):
    o = job.pop('opt')
    code = job.pop('code')
    with tempfile.TemporaryDirectory(prefix='xs-server-') as d:
        with open(os.path.join(d, 'mycode.S'), 'w') as f: f.write(code if code.endswith('\n') else code + '\n')
        args = ['-n', str(o['runs']), '--size', str(o['size']), '--max-cycles', str(o['cycles'])]
        rc, text, late = step(job, d, None, ['--as=2000000000', '--fsize=100000000', '--cpu=60'], ['--stage', 'compile', *args], 90)
        if job['stop']: return {'state': 'stopped'}
        if late or rc: return {'state': 'error', 'message': clean(text) or 'The compiler ran out of time, memory or disk. Is there a very large .rept or .space in the code?'}
        rc, text, late = step(job, d, find_emu(job['design']), ['--fsize=1000000000'], ['--stage', 'simulate', '--emu', '/emu', *args], ARGS.minutes * 60)
        if job['stop']: return {'state': 'stopped'}
        if late: return {'state': 'error', 'message': f'The run was stopped after {ARGS.minutes} minutes. Use fewer runs or a smaller size.'}
        logs = {}
        for k in ('cold', 'warm'):
            f = os.path.join(d, 'out', f'mycode-{k}.log')
            if rc == 0 and os.path.isfile(f) and not os.path.islink(f):
                if os.path.getsize(f) > MAX_LOG: return {'state': 'error', 'message': 'The result is too large. Use a smaller size.'}
                with open(f) as g: logs[k] = g.read()
        return {'state': 'done', 'logs': logs} if logs else {'state': 'error', 'message': clean(text) or 'The run failed without a message.'}


def tidy(text, folder):
    """Compiler messages without the temporary path: 'Line 3: unrecognized opcode ...'"""
    src = re.escape(os.path.join(folder, 'mycode.S'))
    out = []
    for l in text.splitlines():
        l = re.sub(src + r':(\d+)(:\d+)?: (Error: |error: |fatal error: )?', r'Line \1: ', l)
        if not l.strip() or 'Assembler messages' in l or l.startswith(('compilation terminated', 'collect2:', 'Simulating ')): continue
        l = re.sub(r'^(Error: )', '', l)
        l = re.sub(r' ?(Addresses are in|Full output:) \S+', '', l)
        out.append(l.replace(folder + '/', '').replace('--max-cycles', 'cycle limit').replace('smaller -n', 'smaller number of runs'))
    return '\n'.join(out[:20])


def clean(text): return re.sub(r'/work/out/|/work/|/sim/', '', tidy(text, '/work'))


def find_emu(design): return emus.find(design, ARGS.emu)


def worker():
    while True:
        with LOCK:
            while not WAITING: LOCK.wait()
            job = JOBS[WAITING.popleft()]
            job.update(state='running', start=time.time())
        try: res = simulate(job)
        except Exception as e:
            say(f'{job["name"]}: {type(e).__name__}: {e}')
            res = {'state': 'error', 'message': 'The server had a problem. Try again later.'}
        with LOCK: job.update(res, end=time.time())
        say(f'{job["name"]}: {job["design"]} {job["state"]} after {job["end"] - job["start"]:.0f} s')


def forget():
    """Call with LOCK held: drops results that are older than an hour"""
    for i in [i for i, j in JOBS.items() if 'end' in j and time.time() - j['end'] > KEEP]: del JOBS[i]


def cleaner():
    while True:
        time.sleep(60)
        with LOCK: forget()


def say(text): print(text, flush=True)


# ---------- the web side ----------
class Handler(BaseHTTPRequestHandler):
    timeout = 20                 # seconds without data from the other side
    server_version, sys_version = 'xs', ''

    def log_message(self, *a): pass

    def reply(self, status, data=None):
        b = b'' if data is None else json.dumps(data).encode()
        self.send_response(status)
        o = self.headers.get('Origin')
        if o in ARGS.origins:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Access-Control-Allow-Methods', 'GET, POST')
            self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-XS-Guide')
            self.send_header('Access-Control-Max-Age', '600')
        self.send_header('Vary', 'Origin')
        self.send_header('Content-Type', 'application/json')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self): self.reply(204 if self.headers.get('Origin') in ARGS.origins else 403)

    def who(self):
        n = person(self.headers.get('Authorization'))
        if not n: self.reply(401, {'message': 'The access key is missing or wrong.'})
        return n

    def do_GET(self):
        name = self.who()
        if not name: return
        if self.path == '/api/status':
            with LOCK: n = len(WAITING)
            return self.reply(200, {'helper': 2, 'server': 1, 'designs': [d for d in emus.DESIGNS if find_emu(d)], 'waiting': n})
        if self.path.startswith('/api/job/'):
            with LOCK:
                forget()
                j = JOBS.get(self.path[9:])
                if not j or j['name'] != name: return self.reply(404, {'message': 'This run is no longer known to the server.'})
                r = {k: j[k] for k in ('id', 'state', 'message', 'logs') if k in j}
                r['seconds'] = round(j.get('end', time.time()) - j.get('start', j['asked']))
                if j['state'] == 'queued': r['ahead'] = WAITING.index(j['id'])
            return self.reply(200, r)
        self.reply(404, {'message': 'not found'})

    def do_POST(self):
        name = self.who()
        if not name: return
        try: n = int(self.headers.get('Content-Length', ''))
        except ValueError: return self.reply(411, {'message': 'no length'})
        if not 0 <= n <= MAX_CODE * 2: return self.reply(413, {'message': 'The code is too long.'})
        body = self.rfile.read(n)
        if self.path.startswith('/api/stop/'):
            with LOCK:
                j = JOBS.get(self.path[10:])
                if j and j['name'] == name and 'end' not in j:
                    j['stop'] = True
                    if j['state'] == 'queued':
                        WAITING.remove(j['id'])
                        j.update(state='stopped', end=time.time())
                    elif j.get('proc'): kill(j['proc'])
            return self.reply(200, {})
        if self.path != '/api/run': return self.reply(404, {'message': 'not found'})
        try:
            d = json.loads(body)
            code, design, opt = d['code'], d.get('design', 'v2'), {}
            if not isinstance(code, str) or not code.strip(): return self.reply(400, {'message': 'There is no code to run.'})
            if len(code) > MAX_CODE: return self.reply(413, {'message': 'The code is too long.'})
            code.encode()
            if design not in emus.DESIGNS: return self.reply(400, {'message': 'Unknown design.'})
            for k, (lo, hi, std, label) in LIMITS.items():
                opt[k] = int(d.get(k, std))
                if not lo <= opt[k] <= hi: return self.reply(400, {'message': f'{label} must be between {lo:,} and {hi:,} on this server.'})
        except (ValueError, KeyError, TypeError, AttributeError, OverflowError, RecursionError): return self.reply(400, {'message': 'The request could not be read.'})
        if not find_emu(design): return self.reply(503, {'message': f'This server has no {design.upper()} simulator.'})
        with LOCK:
            forget()
            if sum(j['name'] == name and 'end' not in j for j in JOBS.values()) >= PER_PERSON: return self.reply(429, {'message': f'You already have {PER_PERSON} runs waiting or running. Wait for one, or stop it.'})
            if len(WAITING) >= QUEUE: return self.reply(429, {'message': 'The server is busy. Try again in a few minutes.'})
            i = secrets.token_hex(16)
            JOBS[i] = {'id': i, 'name': name, 'design': design, 'state': 'queued', 'asked': time.time(), 'stop': False, 'code': code, 'opt': opt}
            WAITING.append(i)
            LOCK.notify()
        self.reply(200, {'id': i})


def check():
    """A small program on every simulator, the way a real run does it"""
    have = [d for d in emus.DESIGNS if find_emu(d)]
    if not have: sys.exit('No simulator found. Put the unpacked emu files into ' + SIM + ' and make them executable.')
    bad = 0
    for d in have:
        t = time.time()
        r = simulate({'design': d, 'stop': False, 'code': 'add a0, a1, a2\nret\n', 'opt': {'runs': 1, 'size': 64, 'cycles': 20_000}})
        ok = r['state'] == 'done'
        bad += not ok
        say(f"{d}: {'works' if ok else r['message']} ({time.time() - t:.0f} s)")
    sys.exit(1 if bad else 0)


def main():
    global ARGS
    p = argparse.ArgumentParser(description='Runs code from the guide for people with an access key.')
    p.add_argument('command', choices=['run', 'add', 'remove', 'list', 'check'])
    p.add_argument('name', nargs='?')
    p.add_argument('--keys', default='/etc/xs-server/keys.json', help='the file with the hashes of the access keys')
    p.add_argument('--emu', action='append', default=[], help='a simulator, V2 or V3; may be given twice (default: ../emu*)')
    p.add_argument('--port', type=int, default=8760)
    p.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2) - 1), help='runs at the same time (default: one less than the CPU cores)')
    p.add_argument('--minutes', type=int, default=20, help='time limit of one run')
    p.add_argument('--origin', action='append', default=[], help='one more site that may use this server')
    ARGS = p.parse_args()
    ARGS.origins = {'https://nenadlukic1.github.io', *ARGS.origin}
    if ARGS.command in ('add', 'remove') and not re.fullmatch(r'[\w.-]{1,40}', ARGS.name or ''): p.error('give a name: letters, digits, dot, dash or underscore')
    if ARGS.command == 'list': return print('\n'.join(read_keys()) or 'No keys yet.')
    if ARGS.command == 'check': return check()
    if ARGS.command == 'add':
        keys, key = read_keys(), secrets.token_urlsafe(20)
        new = ARGS.name not in keys
        keys[ARGS.name] = digest(key)
        write_keys(keys)
        return print(f"{'Access key' if new else 'New access key'} for {ARGS.name}, shown only now:\n{key}")
    if ARGS.command == 'remove':
        keys = read_keys()
        if not keys.pop(ARGS.name, None): sys.exit('There is no key for that name.')
        write_keys(keys)
        return print('Removed.')
    for _ in range(ARGS.workers): threading.Thread(target=worker, daemon=True).start()
    threading.Thread(target=cleaner, daemon=True).start()
    s = ThreadingHTTPServer(('127.0.0.1', ARGS.port), Handler)
    s.daemon_threads = True
    say(f"Ready on 127.0.0.1:{ARGS.port}: {', '.join(d.upper() for d in emus.DESIGNS if find_emu(d)) or 'no simulator found'}, {ARGS.workers} at a time, {len(read_keys())} keys")
    def quit(*_): raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, quit)
    try: s.serve_forever()
    except KeyboardInterrupt: pass
    with LOCK:
        for j in JOBS.values():
            j['stop'] = True
            if j.get('proc'): kill(j['proc'])
    for _ in range(50):          # the workers delete the code of these runs
        with LOCK:
            if not any(j['state'] == 'running' for j in JOBS.values()): break
        time.sleep(0.2)


if __name__ == '__main__': main()
