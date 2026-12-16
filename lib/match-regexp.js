"use strict";

/**
 * Tests from the start without changing the caller's regular expression state.
 *
 * @private
 * @param {RegExp} pattern The regular expression to test
 * @param {*} value The value to match
 * @returns {boolean} Whether the value matches
 */
function matchRegexp(pattern, value) {
    if (!pattern.global && !pattern.sticky) {
        return pattern.test(value);
    }

    const lastIndex = pattern.lastIndex;
    try {
        pattern.lastIndex = 0;
        return pattern.test(value);
    } finally {
        pattern.lastIndex = lastIndex;
    }
}

module.exports = matchRegexp;
