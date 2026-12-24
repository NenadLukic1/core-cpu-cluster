#!/usr/bin/env python3
"""Helper for the "Run your own code" box in the guide. Start it with:  python3 serve.py

The guide sends assembly code to this program, which runs run.sh (and so emu) on this computer and sends the Konata logs back.
It listens on this computer only (127.0.0.1) and answers only the guide's own site and the local copy of the guide that it serves.
The code and the results are kept in a temporary folder that is deleted when the run ends."""
import argparse, json, os, re, shutil, signal, subprocess, sys, tempfile, threading, time, uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import emus
SITE = os.path.dirname(HERE)
MAX_CODE = 200_000
LIMITS = {'runs': (1, 50, 8), 'size': (1, 65536, 512), 'cycles': (1000, 5_000_000, 50_000)}
ARGS = None
LOCK = threading.Lock()
JOB = {}          # the current or last run


def find_emu(design):
    return emus.find(design, ARGS.emu)


def designs():
    return [d for d in emus.DESIGNS if find_emu(d)]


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


def work(job, code, opt):
    with tempfile.TemporaryDirectory(prefix='xs-guide-') as d:
        src, out = os.path.join(d, 'mycode.S'), os.path.join(d, 'out')
        with open(src, 'w') as f: f.write(code)
        cmd = ['bash', os.path.join(HERE, 'run.sh'), '--design', job['design'], '--emu', job['emu'], '-o', out, '-n', str(opt['runs']), '--size', str(opt['size']), '--max-cycles', str(opt['cycles']), src]
        try:
            p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace', start_new_session=True)
            with LOCK:
                job['proc'] = p
                if job['stop']: os.killpg(p.pid, signal.SIGKILL)
            text = p.communicate()[0]
            logs = {}
            for k in ('cold', 'warm'):
                f = os.path.join(out, f'mycode-{k}.log')
                if p.returncode == 0 and os.path.isfile(f): logs[k] = open(f).read()
            if job['stop']: res = {'state': 'stopped'}
            elif logs: res = {'state': 'done', 'logs': logs}
            else: res = {'state': 'error', 'message': tidy(text, d) or 'The run failed without a message.'}
        except Exception as e:
            res = {'state': 'error', 'message': f'The helper could not run the script: {e}'}
    with LOCK:
        job.update(res, end=time.time(), proc=None)
    print(f"Run {job['state']} after {job['end'] - job['start']:.0f} s", flush=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=SITE, **k)
    def log_message(self, *a): pass

    def hosts(self): return {f'localhost:{ARGS.port}', f'127.0.0.1:{ARGS.port}'}

    def allowed(self):
        """Only the guide: a known site (Origin), or a page served by this helper. The Host check stops other names that point here."""
        if self.headers.get('Host') not in self.hosts(): return False
        o = self.headers.get('Origin')
        return o in ARGS.origins if o else self.headers.get('X-XS-Guide') == '1'

    def end_headers(self):
        o = self.headers.get('Origin') if self.headers else None
        if o in ARGS.origins:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def reply(self, status, data):
        b = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        if not self.headers.get('Origin') or not self.allowed(): return self.reply(403, {'message': 'not allowed'})
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods', 'GET, POST')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-XS-Guide')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if not path.startswith('/api/'):
            if self.headers.get('Host') not in self.hosts(): return self.reply(403, {'message': 'not allowed'})
            # the local copy of the guide; not the simulator folder and not hidden files such as .git
            if path.startswith('/rtl-sim') or any(p.startswith('.') for p in path.split('/')): return self.send_error(404)
            return super().do_GET()
        if not self.allowed(): return self.reply(403, {'message': 'not allowed'})
        if path == '/api/status':
            with LOCK: busy = JOB.get('state') == 'running'
            return self.reply(200, {'helper': 2, 'designs': designs(), 'compiler': bool(shutil.which('riscv64-linux-gnu-gcc')), 'busy': busy})
        if path.startswith('/api/job/'):
            with LOCK:
                if JOB.get('id') != path[9:]: return self.reply(404, {'message': 'This run is no longer known to the helper.'})
                r = {k: JOB[k] for k in ('id', 'state', 'message', 'logs') if k in JOB}
                r['seconds'] = round(JOB.get('end', time.time()) - JOB['start'])
            return self.reply(200, r)
        self.reply(404, {'message': 'not found'})

    def do_HEAD(self): self.send_error(405)

    def do_POST(self):
        global JOB
        if not self.allowed(): return self.reply(403, {'message': 'not allowed'})
        try: n = int(self.headers.get('Content-Length', ''))
        except ValueError: return self.reply(411, {'message': 'no length'})
        if n > MAX_CODE * 2: return self.reply(413, {'message': 'The code is too long.'})
        body = self.rfile.read(n)
        if self.path.startswith('/api/stop/'):
            with LOCK:
                if JOB.get('id') == self.path[10:] and JOB['state'] == 'running':
                    JOB['stop'] = True
                    if JOB.get('proc'): os.killpg(JOB['proc'].pid, signal.SIGKILL)
            return self.reply(200, {})
        if self.path != '/api/run': return self.reply(404, {'message': 'not found'})
        try:
            d = json.loads(body)
            code, opt, design = d['code'], {}, d.get('design', 'v2')
            if design not in emus.DESIGNS: return self.reply(400, {'message': 'Unknown design.'})
            if not isinstance(code, str) or not code.strip(): return self.reply(400, {'message': 'There is no code to run.'})
            if len(code) > MAX_CODE: return self.reply(413, {'message': 'The code is too long.'})
            for k, (lo, hi, std) in LIMITS.items():
                opt[k] = int(d.get(k, std))
                if not lo <= opt[k] <= hi: return self.reply(400, {'message': f"{ {'runs': 'Runs', 'size': 'Size', 'cycles': 'Cycle limit'}[k]} must be between {lo:,} and {hi:,}."})
        except (ValueError, KeyError, TypeError): return self.reply(400, {'message': 'The request could not be read.'})
        emu = find_emu(design)
        if not emu: return self.reply(503, {'message': f'The helper is running, but it cannot find the {design.upper()} simulator (emu). It must be unpacked and executable.'})
        with LOCK:
            if JOB.get('state') == 'running': return self.reply(409, {'message': f"Another run is still going, on {JOB['design'].upper()}. Wait for it, or stop it.", 'id': JOB['id']})
            JOB = job = {'id': uuid.uuid4().hex, 'state': 'running', 'start': time.time(), 'stop': False, 'emu': emu, 'design': design}
        print(f"Run started on {design.upper()}: {opt['runs']} runs, a2 = {opt['size']}", flush=True)
        job['thread'] = threading.Thread(target=work, args=(job, code if code.endswith('\n') else code + '\n', opt), daemon=True)
        job['thread'].start()
        self.reply(200, {'id': job['id']})


def main():
    global ARGS
    p = argparse.ArgumentParser(description='Runs code from the guide on this computer.')
    p.add_argument('--emu', action='append', default=[], help='a simulator, V2 or V3; give it twice for both (default: $EMU, ./emu*, ~/xs-v2/v2/build/verilator-compile/emu)')
    p.add_argument('--port', type=int, default=8750)
    p.add_argument('--origin', action='append', default=[], help='one more site that may use this helper, for example http://localhost:8000')
    ARGS = p.parse_args()
    ARGS.origins = {'https://nenadlukic1.github.io', f'http://localhost:{ARGS.port}', f'http://127.0.0.1:{ARGS.port}', *ARGS.origin}
    for e in ARGS.emu:
        if not emus.runs(e): sys.exit(f'Error: {e} is not a program that can be run. Unpack it first (xz -d), then chmod +x.')
        if not emus.design_of_commit(emus.commit_of(e) or '-'): sys.exit(f'Error: {e} is not a V2 or V3 simulator of the versions in README.md.')
    have = designs()
    if have: print('Simulators found: ' + ', '.join(f'{d.upper()} ({find_emu(d)})' for d in have))
    else: print('Warning: no simulator found. Unpack one into this folder, pass --emu FILE, or build it with build.sh.')
    if not shutil.which('riscv64-linux-gnu-gcc'): print('Warning: the RISC-V compiler is missing. On Ubuntu: sudo apt install gcc-riscv64-linux-gnu')
    try: s = ThreadingHTTPServer(('127.0.0.1', ARGS.port), Handler)
    except OSError as e: sys.exit(f'Error: port {ARGS.port} cannot be used ({e.strerror}). Is the helper already running?')
    print(f'The helper is running. Leave this window open, and stop it with Ctrl+C.\nOpen the Instruction Pipeline Diagram page of the guide:\n' +
          '\n'.join(f'  {d.upper()}: https://nenadlukic1.github.io/core-cpu-cluster/{p}pipeline-chart/\n      http://127.0.0.1:{ARGS.port}/{p}pipeline-chart/   (local copy)'
                      for d, p in (('v2', ''), ('v3', 'v3/')) if d in have or not have), flush=True)
    def quit(*_): raise KeyboardInterrupt
    for n in (signal.SIGTERM, signal.SIGHUP): signal.signal(n, quit)      # closing the window also cleans up
    try: s.serve_forever()
    except KeyboardInterrupt: pass
    with LOCK:
        JOB['stop'] = True
        if JOB.get('proc'): os.killpg(JOB['proc'].pid, signal.SIGKILL)
    if JOB.get('thread'): JOB['thread'].join(5)      # so that the temporary folder is deleted


if __name__ == '__main__': main()
