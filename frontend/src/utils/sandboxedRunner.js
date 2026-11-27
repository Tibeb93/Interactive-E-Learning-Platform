/**
 * Generates the complete HTML document string to inject into the sandboxed <iframe>.
 * Injects CSS in <style>, HTML in <body>, and a console interception script.
 */
export function generatePreviewDoc(html = '', css = '', js = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    /* Reset & Base Sandbox Styles */
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1e293b;
      background-color: #ffffff;
      word-wrap: break-word;
    }
    ${css}
  </style>
  <script>
    // Virtual Console Interceptor
    (function() {
      const serialize = (item) => {
        if (item === null) return 'null';
        if (item === undefined) return 'undefined';
        if (typeof item === 'object') {
          try { return JSON.stringify(item, null, 2); }
          catch (e) { return String(item); }
        }
        return String(item);
      };

      const originalLog = console.log;
      console.log = function(...args) {
        window.parent.postMessage({
          type: 'CONSOLE_LOG',
          payload: args.map(serialize).join(' ')
        }, '*');
        originalLog.apply(console, args);
      };

      const originalError = console.error;
      console.error = function(...args) {
        window.parent.postMessage({
          type: 'CONSOLE_ERROR',
          payload: args.map(serialize).join(' ')
        }, '*');
        originalError.apply(console, args);
      };

      const originalWarn = console.warn;
      console.warn = function(...args) {
        window.parent.postMessage({
          type: 'CONSOLE_WARN',
          payload: args.map(serialize).join(' ')
        }, '*');
        originalWarn.apply(console, args);
      };

      window.onerror = function(msg, url, line) {
        window.parent.postMessage({
          type: 'CONSOLE_ERROR',
          payload: msg + ' (Line ' + line + ')'
        }, '*');
      };
    })();
  <\/script>
</head>
<body>
  ${html}
  <script>
    try {
      ${js}
    } catch (err) {
      console.error(err.message);
    }
  <\/script>
</body>
</html>`;
}
