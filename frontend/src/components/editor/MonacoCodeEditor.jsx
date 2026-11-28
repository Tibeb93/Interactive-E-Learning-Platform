import React from 'react';
import Editor from '@monaco-editor/react';

export default function MonacoCodeEditor({ language, value, onChange, theme = 'vs-dark' }) {
  const getMonacoLanguage = (lang) => {
    switch (lang) {
      case 'html': return 'html';
      case 'css': return 'css';
      case 'js':
      case 'javascript': return 'javascript';
      default: return 'html';
    }
  };

  return (
    <div className={`h-full w-full overflow-hidden ${theme === 'vs-dark' ? 'bg-[#1e1e1e]' : 'bg-white'}`}>
      <Editor
        height="100%"
        language={getMonacoLanguage(language)}
        value={value}
        theme={theme}
        onChange={onChange}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          padding: { top: 12, bottom: 12 },
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace"
        }}
      />
    </div>
  );
}
