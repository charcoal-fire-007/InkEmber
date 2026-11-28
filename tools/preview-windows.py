"""Own one Axure RP 11 preview window per Windows user, without desktop plugins.

Send F5 to a specific HWND, not to the foreground app. Close gracefully; a
modal/save prompt deliberately blocks the next launch. Never kill a process.
"""
import argparse
from contextlib import contextmanager
import ctypes as C
from ctypes import wintypes as W
import hashlib
import http.client
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time


class PreviewError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def fail(code, message):
    raise PreviewError(code, message)


def same_path(a, b):
    return os.path.normcase(a) == os.path.normcase(b)


def wait_for(probe, seconds):
    end = time.monotonic() + seconds
    while True:
        result = probe()
        if result or time.monotonic() >= end:
            return result
        time.sleep(0.2)


def read_rp(path):
    try:
        with path.open('rb') as f:
            if f.read(4) != b'\xac\xef\x0b\x00' or path.suffix.lower() != '.rp':
                fail('E_NOT_RP11', 'Preview accepts only a native Axure RP 11 .rp file.')
            f.seek(0)
            return hashlib.file_digest(f, 'sha256').hexdigest()
    except OSError as exc:
        fail('E_RP_FILE', f'Cannot read prototype: {exc}')


class Win:
    def __init__(self):
        user = C.WinDLL('user32', use_last_error=True)
        kernel = C.WinDLL('kernel32', use_last_error=True)
        ip = C.WinDLL('iphlpapi', use_last_error=True)

        def bind(lib, name, result, *args):
            fn = getattr(lib, name)
            fn.argtypes, fn.restype = args, result
            return fn

        self.callback = C.WINFUNCTYPE(W.BOOL, W.HWND, W.LPARAM)
        self.enum = bind(user, 'EnumWindows', W.BOOL, self.callback, W.LPARAM)
        self.window_pid = bind(user, 'GetWindowThreadProcessId', W.DWORD, W.HWND, C.POINTER(W.DWORD))
        self.owner = bind(user, 'GetWindow', W.HWND, W.HWND, W.UINT)
        self.visible = bind(user, 'IsWindowVisible', W.BOOL, W.HWND)
        self.enabled = bind(user, 'IsWindowEnabled', W.BOOL, W.HWND)
        self.title = bind(user, 'GetWindowTextW', C.c_int, W.HWND, W.LPWSTR, C.c_int)
        self.post = bind(user, 'PostMessageW', W.BOOL, W.HWND, W.UINT, W.WPARAM, W.LPARAM)
        self.get_gui = bind(user, 'GetGUIThreadInfo', W.BOOL, W.DWORD, C.c_void_p)
        self.is_child = bind(user, 'IsChild', W.BOOL, W.HWND, W.HWND)
        self.open_process = bind(kernel, 'OpenProcess', W.HANDLE, W.DWORD, W.BOOL, W.DWORD)
        self.close_handle = bind(kernel, 'CloseHandle', W.BOOL, W.HANDLE)
        self.exit_code = bind(kernel, 'GetExitCodeProcess', W.BOOL, W.HANDLE, C.POINTER(W.DWORD))
        self.times = bind(kernel, 'GetProcessTimes', W.BOOL, W.HANDLE, *([C.POINTER(W.FILETIME)] * 4))
        self.exe = bind(kernel, 'QueryFullProcessImageNameW', W.BOOL, W.HANDLE, W.DWORD, W.LPWSTR, C.POINTER(W.DWORD))
        self.session_of = bind(kernel, 'ProcessIdToSessionId', W.BOOL, W.DWORD, C.POINTER(W.DWORD))
        self.tcp = bind(ip, 'GetExtendedTcpTable', W.DWORD, C.c_void_p, C.POINTER(W.DWORD), W.BOOL, W.ULONG, W.ULONG, W.ULONG)
        self.session = W.DWORD()
        if not self.session_of(os.getpid(), C.byref(self.session)) or not self.session.value:
            fail('E_DESKTOP_SESSION', 'Use a command runner in the signed-in Windows desktop, not a service or remote cloud runner.')

    def identity(self, pid):
        handle = self.open_process(0x1000, False, pid)  # QUERY_LIMITED_INFORMATION
        if not handle:
            if C.get_last_error() == 87:  # no process with this PID
                return None
            fail('E_PROCESS_IDENTITY', f'Cannot verify process {pid}; no window was closed.')
        try:
            code = W.DWORD()
            if not self.exit_code(handle, C.byref(code)):
                fail('E_PROCESS_IDENTITY', f'Cannot read process status for {pid}.')
            if code.value != 259:
                return None
            created, exited, kernel, user = [W.FILETIME() for _ in range(4)]
            size = W.DWORD(32768)
            name = C.create_unicode_buffer(size.value)
            session = W.DWORD()
            if (not self.times(handle, *(C.byref(t) for t in (created, exited, kernel, user)))
                    or not self.exe(handle, 0, name, C.byref(size))
                    or not self.session_of(pid, C.byref(session))):
                fail('E_PROCESS_IDENTITY', f'Cannot verify executable, start time and session for {pid}.')
            if session.value != self.session.value:
                fail('E_DESKTOP_SESSION', 'Managed Axure is in another desktop session; nothing was closed.')
            return {'pid': pid, 'started': (created.dwHighDateTime << 32) | created.dwLowDateTime,
                    'exe': str(Path(name.value).resolve()), 'session': session.value}
        finally:
            self.close_handle(handle)

    def windows(self, pid):
        matched = []
        @self.callback
        def visit(hwnd, _):
            process = W.DWORD()
            self.window_pid(hwnd, C.byref(process))
            if process.value == pid and self.visible(hwnd):
                title = C.create_unicode_buffer(2048)
                self.title(hwnd, title, len(title))
                matched.append((hwnd, title.value, self.owner(hwnd, 4), bool(self.enabled(hwnd))))  # GW_OWNER
            return True
        self.enum(visit, 0)
        return matched

    def window(self, state):
        windows = self.windows(state['identity']['pid'])
        main = [w for w in windows if not w[2] and w[1]]
        expected = Path(state['file']).stem
        titles = {expected, expected + '*', expected + ' *', '*' + expected, '* ' + expected}
        if len(main) != 1 or main[0][1] not in titles:
            return None
        hwnd, title, _, enabled = main[0]
        if state.get('hwnd') not in (None, hwnd):
            return None
        return {'hwnd': hwnd, 'title': title, 'blocked': not enabled or any(w[2] and w[1] for w in windows)}

    def send(self, state, message, key=0, flags=0, *, hwnd=None):
        root = state['hwnd']
        hwnd = hwnd or root
        process = W.DWORD()
        self.window_pid(hwnd, C.byref(process))
        if ((hwnd != root and not self.is_child(root, hwnd)) or process.value != state['identity']['pid']
                or self.identity(process.value) != state['identity']):
            fail('E_WINDOW_CHANGED', 'Window ownership changed; no message was sent.')
        if not self.post(hwnd, message, key, flags):
            fail('E_WINDOW_MESSAGE', f'Cannot send message to managed Axure: {C.WinError(C.get_last_error())}')

    def preview(self, state):
        class GUI(C.Structure):
            _fields_ = [('size', W.DWORD), ('flags', W.DWORD)] + [
                (key, W.HWND) for key in ('active', 'focus', 'capture', 'menu', 'move', 'caret')
            ] + [('rect', W.RECT)]

        root = state['hwnd']
        info = GUI()
        info.size = C.sizeof(info)
        tid = self.window_pid(root, None)
        target = info.focus if self.get_gui(tid, C.byref(info)) and self.is_child(root, info.focus) else root
        self.send(state, 0x100, 0x74, 0x003f0001, hwnd=target)  # WM_KEYDOWN, F5
        self.send(state, 0x101, 0x74, 0xc03f0001, hwnd=target)  # WM_KEYUP, F5

    def ports(self, pid):
        # TCP_TABLE_OWNER_PID_LISTENER, IPv4; Axure RP 11 preview binds to 127.0.0.1.
        size = W.DWORD(0)
        for _ in range(4):
            buf = C.create_string_buffer(size.value)
            code = self.tcp(buf if size.value else None, C.byref(size), False, socket.AF_INET, 3, 0)
            if code == 122:
                continue
            if code:
                fail('E_PREVIEW_LISTENER', f'Cannot list local TCP listeners: Windows error {code}.')
            n = W.DWORD.from_buffer(buf).value
            rows = ((W.DWORD * 6) * n).from_buffer(buf, 4)
            return sorted({socket.ntohs(r[2] & 0xffff) for r in rows if r[0] == 2 and r[1] == 0x0100007f and r[5] == pid})
        fail('E_PREVIEW_LISTENER', 'TCP listener table kept changing; retry preview.')


class ManagedPreview:
    def __init__(self, win, directory):
        self.win = win
        self.directory = directory
        self.state_path = directory / 'window.json'

    @contextmanager
    def lock(self):
        import msvcrt
        self.directory.mkdir(parents=True, exist_ok=True)
        with (self.directory / 'window.lock').open('a+b') as fh:
            def acquire():
                fh.seek(0)
                try:
                    msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
                    return True
                except OSError:
                    return False
            if not wait_for(acquire, 60):
                fail('E_PREVIEW_BUSY', 'Another preview command is running; try again.')
            try:
                yield
            finally:
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)

    def save(self, state):
        temp = self.state_path.with_suffix('.tmp')
        temp.write_text(json.dumps(state, ensure_ascii=False) + '\n', encoding='utf-8')
        os.replace(temp, self.state_path)

    def clear(self):
        self.state_path.unlink(missing_ok=True)

    def load(self):
        if not self.state_path.exists():
            return None
        try:
            state = json.loads(self.state_path.read_text(encoding='utf-8'))
            ident = state['identity']
            if (state['schema'] != 1 or ident['pid'] <= 0 or Path(ident['exe']).name.lower() != 'axurerp11.exe'
                    or not Path(state['file']).is_absolute() or not isinstance(state['fingerprint'], str)
                    or (state.get('hwnd') is not None and not isinstance(state['hwnd'], int))):
                raise ValueError('invalid ownership data')
        except (ValueError, TypeError, KeyError, OSError, AttributeError) as exc:
            fail('E_PREVIEW_STATE', f'Cannot trust {self.state_path}: {exc}. No window was closed.')
        if self.win.identity(ident['pid']) != ident:
            self.clear()  # exited, or PID now refers to a different process
            return None
        return state

    def require_window(self, state):
        window = self.win.window(state)
        if window is None or window['blocked']:
            fail('E_WINDOW_BLOCKED', 'Managed Axure has a dialog, different document, or unexpected window. Resolve it in Axure and retry; nothing was force-closed.')
        if state.get('hwnd') is None:
            state['hwnd'] = window['hwnd']
            self.save(state)
        return window

    def summary(self, state):
        window = self.win.window(state)
        pid = state['identity']['pid']
        return {'managed': True, 'file': state['file'], 'pid': pid,
                'blocked': window is None or window['blocked'], 'url': preview_url(self.win.ports(pid))}

    def status(self):
        state = self.load()
        return {'ok': True, **(self.summary(state) if state else {'managed': False})}

    def close(self, state):
        self.require_window(state)
        self.win.send(state, 0x0010)  # WM_CLOSE: Axure keeps its own Save/Don't Save prompt.
        ident = state['identity']
        if not wait_for(lambda: self.win.identity(ident['pid']) != ident, 7):
            fail('E_CLOSE_PENDING', 'Axure has not closed. Save, cancel, or close the managed window yourself, then retry. No new Axure was opened.')
        self.clear()

    def show(self, path, exe, refresh):
        fingerprint = read_rp(path)
        if exe.name.lower() != 'axurerp11.exe' or not exe.is_file():
            fail('E_RP11_INSTALL', 'Cannot find Axure RP 11. Set AXURE_APP_RP11 to the directory containing AxureRP11.exe.')
        state = self.load()
        if state and same_path(state['file'], str(path)) and state['fingerprint'] == fingerprint:
            self.require_window(state)
            result = self.summary(state)
            if result['url'] and not refresh:
                return {'ok': True, 'action': 'reused', **result}
            action = 'refreshed'
        else:
            action = 'replaced' if state else 'opened'
            if state:
                self.close(state)
            # A separate process means a manually opened document is never adopted.
            child = subprocess.Popen([str(exe), str(path)], stdin=subprocess.DEVNULL,
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            identity = self.win.identity(child.pid)
            if not identity or not same_path(identity['exe'], str(exe)):
                fail('E_AXURE_LAUNCH', 'Axure did not keep a new matching process. An existing window was not adopted.')
            state = {'schema': 1, 'identity': identity, 'file': str(path), 'fingerprint': fingerprint, 'hwnd': None}
            self.save(state)
            def ready():
                if child.poll() is not None:
                    self.clear()
                    fail('E_AXURE_EXITED', 'Axure exited before the prototype opened. If the same file is already open outside the toolkit, close it yourself or preview a new versioned file.')
                win = self.win.window(state)
                return win and not win['blocked']
            if not wait_for(ready, 40):
                fail('E_OPEN_TIMEOUT', 'No ready Axure window for this prototype. Check the desktop for an Axure dialog; no other window was closed.')
            self.require_window(state)
        pid = state['identity']['pid']
        old = dict(preview_endpoints(self.win.ports(pid)))
        self.win.preview(state)
        def generated():
            window = self.win.window(state)
            if window and window['blocked']:
                fail('E_WINDOW_BLOCKED', 'Axure opened a dialog while starting Preview. Resolve it in Axure and retry; the window was not force-closed.')
            return next((url for url, tag in preview_endpoints(self.win.ports(pid)) if url not in old or tag != old[url]), None)
        url = wait_for(generated, 30)
        if not url:
            fail('E_PREVIEW_TIMEOUT', 'Axure opened, but its local preview did not respond. Check for an Axure dialog, then retry with --refresh.')
        return {'ok': True, 'action': action, 'managed': True, 'file': str(path), 'pid': pid, 'blocked': False, 'url': url}


def preview_endpoints(ports):
    for port in ports:
        client = http.client.HTTPConnection('127.0.0.1', port, timeout=0.5)
        try:
            client.request('GET', '/data/document.js')
            response = client.getresponse()
            if response.status == 200 and b'$axure.loadDocument(' in response.read(4096):
                yield f'http://127.0.0.1:{port}/start.html', response.getheader('ETag') or response.getheader('Last-Modified')
        except (OSError, http.client.HTTPException):
            pass
        finally:
            client.close()


def preview_url(ports):
    return next((url for url, _ in preview_endpoints(ports)), None)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest='command', required=True)
    show = subs.add_parser('show')
    show.add_argument('file', type=Path)
    show.add_argument('--exe', required=True, type=Path)
    show.add_argument('--refresh', action='store_true')
    for command in ('status', 'close'):
        subs.add_parser(command)
    args = parser.parse_args()
    state = None
    try:
        if os.name != 'nt' or not os.environ.get('LOCALAPPDATA'):
            fail('E_WINDOWS_ONLY', 'Axure desktop preview requires a signed-in Windows user.')
        manager = ManagedPreview(Win(), Path(os.environ['LOCALAPPDATA']) / 'AxureToolkit' / 'preview-rp11')
        with manager.lock():
            if args.command == 'show':
                result = manager.show(args.file.resolve(), args.exe.resolve(), args.refresh)
            elif args.command == 'status':
                result = manager.status()
            else:
                state = manager.load()
                if state:
                    manager.close(state)
                result = {'ok': True, 'managed': False, 'closed': bool(state)}
    except (PreviewError, OSError) as exc:
        print(json.dumps({'ok': False, 'code': getattr(exc, 'code', 'E_PREVIEW_IO'), 'message': str(exc)}, ensure_ascii=False))
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
