"""Lifecycle tests with fake Win32 handles; no Axure or running desktop needed."""
import json
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import Mock


tool = runpy.run_path(str(Path(__file__).with_name('preview-windows.py')))


class PreviewTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        directory = Path(self.temp.name)
        self.exe = directory / 'AxureRP11.exe'
        self.exe.touch()
        self.file = directory / 'prototype.rp'
        self.file.write_bytes(b'\xac\xef\x0b\x00test')
        self.win = Mock()
        self.manager = tool['ManagedPreview'](self.win, directory)
        self.state = dict(schema=1, file=str(self.file), hwnd=56,
                          identity=dict(pid=123456, started=99, session=2, exe=str(self.exe)),
                          fingerprint=tool['read_rp'](self.file))
        self.win.identity.return_value = self.state['identity']
        self.win.window.return_value = dict(hwnd=56, blocked=False)
        self.win.ports.return_value = []
        self.manager.save(self.state)

    def test_no_owned_window_means_no_action(self):
        self.manager.clear()
        self.assertEqual(self.manager.status(), {'ok': True, 'managed': False})
        self.win.send.assert_not_called()

    def test_stale_pid_is_not_adopted_or_closed(self):
        self.win.identity.return_value = {**self.state['identity'], 'started': 100}
        self.assertIsNone(self.manager.load())
        self.win.send.assert_not_called()
        self.assertFalse(self.manager.state_path.exists())

    def test_same_file_reuses_existing_preview(self):
        self.manager.summary = Mock(return_value={'url': 'http://127.0.0.1:12345/start.html'})
        result = self.manager.show(self.file, self.exe, False)
        self.assertEqual(result['action'], 'reused')
        self.win.preview.assert_not_called()
        self.win.send.assert_not_called()

    def test_dialog_blocks_close_and_replacement(self):
        self.win.window.return_value = dict(hwnd=56, blocked=True)
        self.file.write_bytes(b'\xac\xef\x0b\x00new')
        with self.assertRaises(tool['PreviewError']) as error:
            self.manager.show(self.file, self.exe, False)
        self.assertEqual(error.exception.code, 'E_WINDOW_BLOCKED')
        self.win.send.assert_not_called()
        self.assertEqual(json.loads(self.manager.state_path.read_text()), self.state)

    def test_normal_close_is_only_sent_to_owned_state(self):
        self.win.identity.return_value = None
        self.manager.close(self.state)
        self.win.send.assert_called_once_with(self.state, 0x0010)
        self.assertFalse(self.manager.state_path.exists())

    def test_rp9_never_closes_current_preview(self):
        self.file.write_bytes(b'\xac\xef\x09\x00 test')
        with self.assertRaises(tool['PreviewError']) as error:
            self.manager.show(self.file, self.exe, False)
        self.assertEqual(error.exception.code, 'E_NOT_RP11')
        self.win.send.assert_not_called()


if __name__ == '__main__':
    unittest.main()
