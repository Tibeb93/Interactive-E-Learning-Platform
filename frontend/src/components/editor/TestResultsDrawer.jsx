import React from 'react';
import { CheckCircle, XCircle, Award, X } from 'lucide-react';

export default function TestResultsDrawer({ results, onClose }) {
  if (!results) return null;

  return (
    <div className={`p-4 border-t ${results.passed ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200' : 'bg-red-950/40 border-red-800 text-red-200'}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {results.passed ? (
            <>
              <CheckCircle className="h-5 w-5 text-emerald-400" />
              <span className="font-bold text-sm text-emerald-300">All Tests Passed!</span>
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-red-400" />
              <span className="font-bold text-sm text-red-300">Tests Failed — Check Diagnostics Below</span>
            </>
          )}
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:opacity-80">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-1 text-xs font-mono">
        {results.feedback?.map((item, idx) => (
          <div key={idx} className="leading-relaxed">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
