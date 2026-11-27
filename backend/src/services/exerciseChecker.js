import * as cheerio from 'cheerio';

/**
 * Exercise Evaluation Engine
 * Validates student-submitted code against database check_rules
 * 
 * @param {string} checkType - 'html_structure' | 'css_rule' | 'text_match' | 'js_test'
 * @param {Array} checkRules - Array of rule specification objects
 * @param {Object} code - { html, css, js }
 * @returns {Object} { passed: boolean, feedback: Array<string> }
 */
export function evaluateExercise(checkType, checkRules, code) {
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
      const { selector, count, containsText, hasAttribute, message } = rule;

      if (selector) {
        const matches = $(selector);

        // Count validation
        if (typeof count === 'number' && matches.length !== count) {
          allPassed = false;
          feedback.push(`❌ ${message || `Expected ${count} <${selector}> tag(s), but found ${matches.length}.`}`);
          continue;
        } else if (matches.length === 0) {
          allPassed = false;
          feedback.push(`❌ ${message || `Missing required <${selector}> element.`}`);
          continue;
        }

        // Substring / Text presence validation
        if (containsText && !matches.text().toLowerCase().includes(containsText.toLowerCase())) {
          allPassed = false;
          feedback.push(`❌ ${message || `<${selector}> should contain text: "${containsText}".`}`);
          continue;
        }

        // Attribute validation
        if (hasAttribute && !matches.attr(hasAttribute)) {
          allPassed = false;
          feedback.push(`❌ ${message || `<${selector}> is missing attribute "${hasAttribute}".`}`);
          continue;
        }

        feedback.push(`✅ Passed: ${message || `Verified <${selector}> element structure.`}`);
      }
    }
  } else if (checkType === 'css_rule') {
    // Basic CSS rule parsing
    for (const rule of checkRules) {
      const { selector, property, value, message } = rule;

      const cleanCss = css.replace(/\s+/g, ' ');
      const ruleRegex = new RegExp(`${selector}\\s*{[^}]*${property}\\s*:\\s*([^;]+);?`, 'i');
      const match = cleanCss.match(ruleRegex);

      if (!match) {
        allPassed = false;
        feedback.push(`❌ ${message || `Selector "${selector}" is missing property "${property}".`}`);
        continue;
      }

      if (value && !match[1].toLowerCase().includes(value.toLowerCase())) {
        allPassed = false;
        feedback.push(`❌ ${message || `Selector "${selector}" property "${property}" should be "${value}".`}`);
        continue;
      }

      feedback.push(`✅ Passed: ${message || `Verified CSS style for "${selector}".`}`);
    }
  } else if (checkType === 'text_match') {
    for (const rule of checkRules) {
      const { pattern, flags = 'i', message } = rule;
      const combined = `${html} ${css} ${js}`;
      const regex = new RegExp(pattern, flags);

      if (!regex.test(combined)) {
        allPassed = false;
        feedback.push(`❌ ${message || `Code does not match expected pattern.`}`);
      } else {
        feedback.push(`✅ Passed: ${message || `Pattern match passed.`}`);
      }
    }
  } else {
    // Default pass for free-form tests
    feedback.push('✅ Submission logged.');
  }

  return {
    passed: allPassed,
    feedback
  };
}
