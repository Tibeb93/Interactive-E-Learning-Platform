import React from 'react';
import { Terminal, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

export default function ConsoleDrawer({ logs, onClear, isOpen = true, onToggle }) {
  return (
    <div
      className={`${
        isOpen ? 'h-40' : 'h-8'
      } shrink-0 bg-surface-dark border-t border-slate-700 flex flex-col font-mono text-xs text-slate-200 transition-all duration-150`}
    >
      {/* Console Header (Click to expand/collapse) */}
      <div
        onClick={onToggle}
        className="h-8 shrink-0 flex items-center justify-between px-3 bg-slate-950 border-b border-slate-800 text-[11px] text-slate-400 cursor-pointer hover:bg-slate-900 select-none"
      >
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-amber-500" />
          <span className="font-semibold text-slate-300">Console Terminal</span>
          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 text-[10px]">
            {logs.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {logs.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="hover:text-slate-200 p-1 rounded"
              title="Clear Console"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          {onToggle && (
            <span className="p-0.5 text-slate-400">
              {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </span>
          )}
        </div>
      </div>

      {/* Log Output List */}
      {isOpen && (
        <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
          {logs.length === 0 ? (
            <div className="text-slate-500 italic py-1 px-1">
              Console ready. Output from console.log() appears here.
            </div>
          ) : (
            logs.map((log, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 py-0.5 border-b border-slate-800/40 ${
                  log.type === 'CONSOLE_ERROR'
                    ? 'text-red-400'
                    : log.type === 'CONSOLE_WARN'
                    ? 'text-amber-400'
                    : 'text-slate-300'
                }`}
              >
                <span className="text-slate-600 text-[10px] select-none">{log.time}</span>
                <span className="font-bold select-none">
                  {log.type === 'CONSOLE_ERROR' ? '✖' : log.type === 'CONSOLE_WARN' ? '⚠' : '›'}
                </span>
                <pre className="whitespace-pre-wrap break-all flex-1 font-mono text-xs">{log.text}</pre>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
