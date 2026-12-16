"use strict";

const assert = require("@sinonjs/referee").assert;
const samsam = require("./samsam");

const matchers = {
    match: (pattern) => (actual) => samsam.match(actual, pattern),
    createMatcher: (pattern) => samsam.createMatcher(pattern).test,
};

for (const name of Object.keys(matchers)) {
    for (const flag of ["g", "y"]) {
        describe(`${name} with the ${flag} regular expression flag`, function () {
            it(`matches repeatedly with the ${flag} flag`, function () {
                const pattern = new RegExp("foo", flag);
                const match = matchers[name](pattern);

                assert.isTrue(match("foo"));
                assert.isTrue(match("foo"));
                assert.isFalse(match("bar"));
                assert.isTrue(match("foo"));
                assert.equals(pattern.lastIndex, 0);
            });

            it(`preserves the caller's lastIndex with the ${flag} flag`, function () {
                const pattern = new RegExp("foo", flag);
                pattern.lastIndex = 4;
                const match = matchers[name](pattern);

                assert.isTrue(match("foo"));
                assert.equals(pattern.lastIndex, 4);
                assert.isFalse(match("bar"));
                assert.equals(pattern.lastIndex, 4);
            });
        });
    }

    describe(`${name} regular expression semantics`, function () {
        it("keeps sticky matching anchored at the start", function () {
            assert.isTrue(matchers[name](/foo/g)("xfoo"));
            assert.isFalse(matchers[name](/foo/y)("xfoo"));
        });

        it("preserves lastIndex when the regular expression throws", function () {
            const pattern = /foo/g;
            pattern.lastIndex = 2;
            pattern.test = function () {
                throw new Error("test failure");
            };

            assert.exception(() => matchers[name](pattern)("foo"), {
                message: "test failure",
            });
            assert.equals(pattern.lastIndex, 2);
        });
    });
}
