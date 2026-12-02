import * as cheerio from 'cheerio';

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Exercise Evaluation Engine
 * Validates student-submitted code against database check_rules
 *
 * @param {string} checkType - 'html_structure' | 'css_rule' | 'text_match' | 'js_test'
 * @param {Array} checkRules - Array of rule specification objects
 * @param {Object} code - { html, css, js }
 * @param {Array<string>} clientLogs - Captured console output strings from browser sandbox
 * @returns {Object} { passed: boolean, feedback: Array<string> }
 */
export function evaluateExercise(checkType, checkRules, code, clientLogs = []) {
  const html = code.html || '';
  const css = code.css || '';
  const js = code.js || '';

  const feedback = [];
  let allPassed = true;

  if (!Array.isArray(checkRules) || checkRules.length === 0) {
    return { passed: true, feedback: ['No evaluation rules defined. Code accepted.'] };
  }

  if (checkType === 'html_structure') {
    const $ = cheerio.load(html);

    for (const rule of checkRules) {
      const { selector, count, minCount, containsText, hasAttribute, message } = rule;

      if (selector) {
        const matches = $(selector);

        if (typeof count === 'number' && matches.length !== count) {
          allPassed = false;
          feedback.push(`❌ ${message || `Expected ${count} <${selector}> tag(s), but found ${matches.length}.`}`);
          continue;
        }

        if (typeof minCount === 'number' && matches.length < minCount) {
          allPassed = false;
          feedback.push(`❌ ${message || `Expected at least ${minCount} <${selector}> tag(s), but found ${matches.length}.`}`);
          continue;
        }

        if (typeof count !== 'number' && typeof minCount !== 'number' && matches.length === 0) {
          allPassed = false;
          feedback.push(`❌ ${message || `Missing required <${selector}> element.`}`);
          continue;
        }

        if (containsText && !matches.text().toLowerCase().includes(containsText.toLowerCase())) {
          allPassed = false;
          feedback.push(`❌ ${message || `<${selector}> should contain text: "${containsText}".`}`);
          continue;
        }

        if (hasAttribute && !matches.attr(hasAttribute)) {
          allPassed = false;
          feedback.push(`❌ ${message || `<${selector}> is missing attribute "${hasAttribute}".`}`);
          continue;
        }

        feedback.push(`✅ Passed: ${message || `Verified <${selector}> element structure.`}`);
      }
    }
  } else if (checkType === 'css_rule') {
    // Strip CSS comments and collapse whitespace for reliable selector block matching
    const cleanCss = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');

    for (const rule of checkRules) {
      const { selector, property, value, message } = rule;

      const safeSelector = escapeRegex(selector.trim());
      const safeProperty = escapeRegex(property.trim());
      const ruleRegex = new RegExp(`${safeSelector}\\s*\\{[^}]*${safeProperty}\\s*:\\s*([^;\\}]+)`, 'i');
      const match = cleanCss.match(ruleRegex);

      if (!match) {
        allPassed = false;
        feedback.push(`❌ ${message || `Selector "${selector}" is missing property "${property}".`}`);
        continue;
      }

      if (value && !match[1].trim().toLowerCase().includes(value.toLowerCase())) {
        allPassed = false;
        feedback.push(`❌ ${message || `Selector "${selector}" property "${property}" should include "${value}".`}`);
        continue;
      }

      feedback.push(`✅ Passed: ${message || `Verified CSS style "${property}" for "${selector}".`}`);
    }
  } else if (checkType === 'text_match') {
    const combined = `${html} ${css} ${js}`;
    for (const rule of checkRules) {
      const { pattern, flags = 'i', message } = rule;
      const regex = new RegExp(pattern, flags);

      if (!regex.test(combined)) {
        allPassed = false;
        feedback.push(`❌ ${message || 'Code does not match expected pattern.'}`);
      } else {
        feedback.push(`✅ Passed: ${message || 'Pattern match passed.'}`);
      }
    }
  } else if (checkType === 'js_test') {
    const $ = cheerio.load(html);
    const cleanJs = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const normalizedLogs = Array.isArray(clientLogs) ? clientLogs.map(String) : [];

    for (const rule of checkRules) {
      const { pattern, flags = '', notContains, requiresHtmlSelector, expectedLog, message } = rule;

      if (requiresHtmlSelector) {
        if ($(requiresHtmlSelector).length === 0) {
          allPassed = false;
          feedback.push(`❌ ${message || `HTML is missing required "${requiresHtmlSelector}" element.`}`);
          continue;
        }
        feedback.push(`✅ Passed: ${message || `Verified HTML element "${requiresHtmlSelector}".`}`);
        continue;
      }

      if (pattern) {
        const regex = new RegExp(pattern, flags);
        if (!regex.test(cleanJs)) {
          allPassed = false;
          feedback.push(`❌ ${message || 'JavaScript solution is missing expected logic.'}`);
          continue;
        }
      }

      if (notContains) {
        const forbiddenRegex = new RegExp(notContains, 'i');
        if (forbiddenRegex.test(cleanJs)) {
          allPassed = false;
          feedback.push(`❌ ${message || 'Solution uses disallowed syntax.'}`);
          continue;
        }
      }

      if (expectedLog) {
        const foundLog = normalizedLogs.some((entry) =>
          entry.toLowerCase().includes(expectedLog.toLowerCase())
        );
        if (!foundLog) {
          allPassed = false;
          feedback.push(`❌ ${message || `Click "Run Code" and verify console outputs "${expectedLog}".`}`);
          continue;
        }
      }

      feedback.push(`✅ Passed: ${message || 'JavaScript logic check passed.'}`);
    }
  } else {
    feedback.push('✅ Submission logged.');
  }

  return {
    passed: allPassed,
    feedback
  };
}
