// Use the same installed interpreter for the CLI and its subprocesses.
export const pythonExecutable = process.env.AXURE_PYTHON || (process.platform === 'win32' ? 'python.exe' : 'python3');
