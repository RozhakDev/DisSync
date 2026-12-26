import koffi from 'koffi';
import { toErrorMessage } from '../../../shared/errors.js';
import type { ILogger } from '../../domain/ports.js';

export const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
export const DESKTOP_SWITCHDESKTOP = 0x0100;
export const MAX_PATH_CHARS = 1024;

export interface Win32Bindings {
  getForegroundWindow: () => unknown;
  getWindowThreadProcessId: (hwnd: unknown, lpdwProcessId: [number]) => number;
  openInputDesktop: (dwFlags: number, fInherit: boolean, dwDesiredAccess: number) => unknown;
  closeDesktop: (hDesktop: unknown) => boolean;
  openProcess: (dwDesiredAccess: number, bInheritHandle: boolean, dwProcessId: number) => unknown;
  queryFullProcessImageNameW: (
    hProcess: unknown,
    dwFlags: number,
    lpExeName: Buffer,
    lpdwSize: [number],
  ) => boolean;
  closeHandle: (hObject: unknown) => boolean;
}

export function loadWin32Bindings(logger: ILogger): Win32Bindings | null {
  try {
    const user32 = koffi.load('user32.dll');
    const kernel32 = koffi.load('kernel32.dll');

    return {
      getForegroundWindow: user32.func('void* __stdcall GetForegroundWindow()'),
      getWindowThreadProcessId: user32.func(
        'uint32 __stdcall GetWindowThreadProcessId(void* hWnd, _Out_ uint32* lpdwProcessId)',
      ),
      openInputDesktop: user32.func(
        'void* __stdcall OpenInputDesktop(uint32 dwFlags, bool fInherit, uint32 dwDesiredAccess)',
      ),
      closeDesktop: user32.func('bool __stdcall CloseDesktop(void* hDesktop)'),
      openProcess: kernel32.func(
        'void* __stdcall OpenProcess(uint32 dwDesiredAccess, bool bInheritHandle, uint32 dwProcessId)',
      ),
      queryFullProcessImageNameW: kernel32.func(
        'bool __stdcall QueryFullProcessImageNameW(void* hProcess, uint32 dwFlags, uint16* lpExeName, _Inout_ uint32* lpdwSize)',
      ),
      closeHandle: kernel32.func('bool __stdcall CloseHandle(void* hObject)'),
    };
  } catch (error) {
    logger.error('Failed to load Win32 API bindings', { error: toErrorMessage(error) });
    return null;
  }
}
