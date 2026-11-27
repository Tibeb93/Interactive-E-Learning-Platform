import React, { useEffect, useRef } from 'react';
import { generatePreviewDoc } from '../../utils/sandboxedRunner';

export default function SandboxedIframe({ code, onLog }) {
  const iframeRef = useRef(null);

  // Re-render iframe content when code changes and run is triggered
  useEffect(() => {
    if (!iframeRef.current) return;
    const docString = generatePreviewDoc(code.html, code.css, code.js);
    iframeRef.current.srcdoc = docString;
  }, [code]);

  // Listen for postMessage from the sandboxed iframe
  useEffect(() => {
    const handleMessage = (event) => {
      // Ensure message comes from our virtual console
      if (event.data && typeof event.data === 'object' && event.data.type) {
        if (['CONSOLE_LOG', 'CONSOLE_ERROR', 'CONSOLE_WARN'].includes(event.data.type)) {
          if (onLog) {
            onLog({
              type: event.data.type,
              text: event.data.payload,
              time: new Date().toLocaleTimeString()
            });
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onLog]);

  return (
    <div className="h-full w-full bg-white relative">
      <iframe
        ref={iframeRef}
        title="Sandboxed Output"
        sandbox="allow-scripts"
        className="w-full h-full border-0 bg-white"
      />
    </div>
  );
}
