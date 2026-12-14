"use strict";

const assert = require("@sinonjs/referee").assert;
const refute = require("@sinonjs/referee").refute;
const createMatcher = require("./create-matcher");
let proxyquire;
let isBundleTarget = false;
// Only require proxyquire in Node.js environments / no need in the browser
if (process.env.IS_BUNDLE === "true") {
    isBundleTarget = true;
} else {
    proxyquire = require("proxyquire");
}

function propertyMatcherTests(matcher, additionalTests) {
    return function () {
        it("returns matcher", function () {
            const has = matcher("foo");

            assert(createMatcher.isMatcher(has));
        });

        it("throws if first argument is not string", function () {
            assert.exception(
                () => {
                    matcher();
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    matcher(123);
                },
                { name: "TypeError" },
            );
        });

        it("returns false if value is undefined or null", function () {
            const has = matcher("foo");

            assert.isFalse(has.test(undefined));
            assert.isFalse(has.test(null));
        });

        it("returns true if object has property", function () {
            const has = matcher("foo");

            assert(has.test({ foo: null }));
        });

        it("returns false if object value is not equal to given value", function () {
            const has = matcher("foo", 1);

            assert.isFalse(has.test({ foo: null }));
        });

        it("returns true if object value is equal to given value", function () {
            const has = matcher("message", "sinon rocks");

            assert(has.test({ message: "sinon rocks" }));
            assert(has.test(new Error("sinon rocks")));
        });

        it("returns true if string property matches", function () {
            const has = matcher("length", 5);

            assert(has.test("sinon"));
        });

        it("allows to expect undefined", function () {
            const has = matcher("foo", undefined);

            assert.isFalse(has.test({ foo: 1 }));
        });

        it("compares value deeply", function () {
            const has = matcher("foo", { bar: "doo", test: 42 });

            assert(has.test({ foo: { bar: "doo", test: 42 } }));
        });

        it("compares with matcher", function () {
            const has = matcher("callback", createMatcher.typeOf("function"));

            // eslint-disable-next-line no-empty-function
            assert(has.test({ callback() {} }));
        });

        if (typeof additionalTests === "function") {
            additionalTests();
        }
    };
}

describe("matcher", function () {
    it("returns matcher", function () {
        // eslint-disable-next-line no-empty-function
        const match = createMatcher(() => {});

        assert(createMatcher.isMatcher(match));
    });

    it("throws for non-string message arguments", function () {
        const iAmNotAString = {};
        assert.exception(() => {
            // eslint-disable-next-line no-empty-function
            createMatcher(() => {}, iAmNotAString);
        });
    });

    it("throws for superfluous arguments", function () {
        assert.exception(() => {
            // eslint-disable-next-line no-empty-function
            createMatcher(() => {}, "error msg", "needless argument");
        });
    });

    it("exposes test function", function () {
        // eslint-disable-next-line no-empty-function
        const test = function () {};

        const match = createMatcher(test);

        assert.same(match.test, test);
    });

    it("returns true if properties are equal", function () {
        const match = createMatcher({ str: "sinon", nr: 1 });

        assert(match.test({ str: "sinon", nr: 1, other: "ignored" }));
    });

    it("returns true if properties are deep equal", function () {
        const match = createMatcher({ deep: { str: "sinon" } });

        assert(match.test({ deep: { str: "sinon", ignored: "value" } }));
    });

    it("returns true for partial matching cyclic object", function () {
        const cyclicObj = { a: null };
        cyclicObj.a = cyclicObj;
        const match = createMatcher({ b: cyclicObj });

        assert(match.test({ b: cyclicObj, c: "c" }));
    });

    it("returns false if a property is not equal", function () {
        const match = createMatcher({ str: "sinon", nr: 1 });

        assert.isFalse(match.test({ str: "sinon", nr: 2 }));
    });

    it("returns false if a property is missing", function () {
        const match = createMatcher({ str: "sinon", nr: 1 });

        assert.isFalse(match.test({ nr: 1 }));
    });

    it("returns true if array is equal", function () {
        const match = createMatcher({ arr: ["a", "b"] });

        assert(match.test({ arr: ["a", "b"] }));
    });

    it("returns false if array is not equal", function () {
        const match = createMatcher({ arr: ["b", "a"] });

        assert.isFalse(match.test({ arr: ["a", "b"] }));
    });

    it("returns false if array is not equal (even if the contents would match (deep equal))", function () {
        const match = createMatcher([{ str: "sinon" }]);

        assert.isFalse(match.test([{ str: "sinon", ignored: "value" }]));
    });

    it("returns true if set iterator is equal", function () {
        const match = createMatcher(new Set(["a", "b"]).values());

        assert(match.test(new Set(["a", "b"]).values()));
    });

    it("returns false if set iterator is not equal", function () {
        const match = createMatcher(new Set(["a", "b"]).values());

        assert.isFalse(match.test(new Set(["a", "b", "c"]).values()));
    });

    it("returns true if map iterator is equal", function () {
        const map = new Map();
        map.set("a", 1);
        map.set("b", 2);

        const match = createMatcher(map.values());
        assert(match.test(map.values()));
    });

    it("returns false if map iterator is not equal", function () {
        const map = new Map();
        map.set("a", 1);
        map.set("b", 2);

        const wrongMap = new Map();
        wrongMap.set("a", 1);
        wrongMap.set("b", 2);
        wrongMap.set("c", 3);

        const match = createMatcher(map.values());
        assert.isFalse(match.test(wrongMap.values()));
    });

    it("returns true if number objects are equal", function () {
        /*eslint-disable no-new-wrappers*/
        const match = createMatcher({ one: new Number(1) });

        assert(match.test({ one: new Number(1) }));
        /*eslint-enable no-new-wrappers*/
    });

    it("returns true if test matches", function () {
        const match = createMatcher({ prop: createMatcher.typeOf("boolean") });

        assert(match.test({ prop: true }));
    });

    it("returns false if test does not match", function () {
        const match = createMatcher({ prop: createMatcher.typeOf("boolean") });

        assert.isFalse(match.test({ prop: "no" }));
    });

    it("returns true if deep test matches", function () {
        const match = createMatcher({
            deep: { prop: createMatcher.typeOf("boolean") },
        });

        assert(match.test({ deep: { prop: true } }));
    });

    it("returns false if deep test does not match", function () {
        const match = createMatcher({
            deep: { prop: createMatcher.typeOf("boolean") },
        });

        assert.isFalse(match.test({ deep: { prop: "no" } }));
    });

    it("returns false if tested value is null or undefined", function () {
        const match = createMatcher({});

        assert.isFalse(match.test(null));
        assert.isFalse(match.test(undefined));
    });

    it("returns true if error message matches", function () {
        const match = createMatcher({ message: "evil error" });

        assert(match.test(new Error("evil error")));
    });

    it("returns true if string property matches", function () {
        const match = createMatcher({ length: 5 });

        assert(match.test("sinon"));
    });

    it("returns true if number property matches", function () {
        const match = createMatcher({ toFixed: createMatcher.func });

        assert(match.test(0));
    });

    it("returns true for string match", function () {
        const match = createMatcher("sinon");

        assert(match.test("sinon"));
    });

    it("returns true for substring match", function () {
        const match = createMatcher("no");

        assert(match.test("sinon"));
    });

    it("returns false for string mismatch", function () {
        const match = createMatcher("Sinon.JS");

        assert.isFalse(match.test(null));
        assert.isFalse(match.test({}));
        assert.isFalse(match.test("sinon"));
        assert.isFalse(match.test("sinon.js"));
    });

    it("returns true for regexp match", function () {
        const match = createMatcher(/^[sino]+$/);

        assert(match.test("sinon"));
    });

    it("returns false for regexp string mismatch", function () {
        const match = createMatcher(/^[sin]+$/);

        assert.isFalse(match.test("sinon"));
    });

    it("returns false for regexp type mismatch", function () {
        const match = createMatcher(/.*/);

        assert.isFalse(match.test());
        assert.isFalse(match.test(null));
        assert.isFalse(match.test(123));
        assert.isFalse(match.test({}));
    });

    it("returns true for number match", function () {
        const match = createMatcher(1);

        assert(match.test(1));
        assert(match.test("1"));
        assert(match.test(true));
    });

    it("returns false for number mismatch", function () {
        const match = createMatcher(1);

        assert.isFalse(match.test());
        assert.isFalse(match.test(null));
        assert.isFalse(match.test(2));
        assert.isFalse(match.test(false));
        assert.isFalse(match.test({}));
    });

    it("returns true for Symbol match", function () {
        if (typeof Symbol === "function") {
            const symbol = Symbol("a symbol");

            const match = createMatcher(symbol);

            assert(match.test(symbol));
        }
    });

    it("returns false for Symbol mismatch", function () {
        if (typeof Symbol === "function") {
            const match = createMatcher(Symbol("a symbol"));

            assert.isFalse(match.test());
            assert.isFalse(match.test(Symbol(null)));
            assert.isFalse(match.test(Symbol("another symbol")));
            assert.isFalse(match.test(Symbol({})));
        }
    });

    it("returns true for Symbol inside object", function () {
        if (typeof Symbol === "function") {
            const symbol = Symbol("a symbol");

            const match = createMatcher({ prop: symbol });

            assert(match.test({ prop: symbol }));
        }
    });

    it("returns true for Symbol key", function () {
        if (typeof Symbol === "function") {
            const symbol = Symbol("a symbol");
            const actual = { quux: "baz" };
            const expected = {};
            actual[symbol] = "foo";
            expected[symbol] = "foo";

            const match = createMatcher(expected);

            assert(match.test(actual));
        }
    });

    it("returns false for Symbol key mismatch", function () {
        if (typeof Symbol === "function") {
            const symbol = Symbol("a symbol");
            const actual = {};
            const expected = {};
            actual[symbol] = "foo";
            expected[symbol] = "bar";

            const match = createMatcher(expected);

            assert.isFalse(match.test(actual));
        }
    });

    it("returns true if test function in object returns true", function () {
        const match = createMatcher({
            test() {
                return true;
            },
        });

        assert(match.test());
    });

    it("returns false if test function in object returns false", function () {
        const match = createMatcher({
            test() {
                return false;
            },
        });

        assert.isFalse(match.test());
    });

    it("returns false if test function in object returns nothing", function () {
        // eslint-disable-next-line no-empty-function
        const match = createMatcher({ test() {} });

        assert.isFalse(match.test());
    });

    it("passes actual value to test function in object", function () {
        const match = createMatcher({
            test(arg) {
                return arg;
            },
        });

        assert(match.test(true));
    });

    it("uses matcher", function () {
        const match = createMatcher(createMatcher("test"));

        assert(match.test("testing"));
    });

    it('ensures the "message" property is unconfigurable', function () {
        const match = createMatcher(() => true, "something");
        assert.equals(match.message, "something");
        assert.exception(() => {
            match.message = "something else";
        });
        assert.equals(match.message, "something");
    });

    describe(".toString", function () {
        it("returns message", function () {
            const message = "hello sinonMatch";

            // eslint-disable-next-line no-empty-function
            const match = createMatcher(() => {}, message);

            assert.same(match.toString(), message);
        });

        it("defaults to match(functionName)", function () {
            // eslint-disable-next-line no-empty-function
            const match = createMatcher(function custom() {});

            assert.same(match.toString(), "match(custom)");
        });
    });

    describe(".any", function () {
        it("is matcher", function () {
            assert(createMatcher.isMatcher(createMatcher.any));
        });

        it("returns true when tested", function () {
            assert(createMatcher.any.test());
        });
    });

    describe(".defined", function () {
        it("is matcher", function () {
            assert(createMatcher.isMatcher(createMatcher.defined));
        });

        it("returns false if test is called with null", function () {
            assert.isFalse(createMatcher.defined.test(null));
        });

        it("returns false if test is called with undefined", function () {
            assert.isFalse(createMatcher.defined.test(undefined));
        });

        it("returns true if test is called with any value", function () {
            assert(createMatcher.defined.test(false));
            assert(createMatcher.defined.test(true));
            assert(createMatcher.defined.test(0));
            assert(createMatcher.defined.test(1));
            assert(createMatcher.defined.test(""));
        });

        it("returns true if test is called with any object", function () {
            assert(createMatcher.defined.test({}));
            // eslint-disable-next-line no-empty-function
            assert(createMatcher.defined.test(() => {}));
        });
    });

    describe(".truthy", function () {
        it("is matcher", function () {
            assert(createMatcher.isMatcher(createMatcher.truthy));
        });

        it("returns true if test is called with trueish value", function () {
            assert(createMatcher.truthy.test(true));
            assert(createMatcher.truthy.test(1));
            assert(createMatcher.truthy.test("yes"));
        });

        it("returns false if test is called falsy value", function () {
            assert.isFalse(createMatcher.truthy.test(false));
            assert.isFalse(createMatcher.truthy.test(null));
            assert.isFalse(createMatcher.truthy.test(undefined));
            assert.isFalse(createMatcher.truthy.test(""));
        });
    });

    describe(".falsy", function () {
        it("is matcher", function () {
            assert(createMatcher.isMatcher(createMatcher.falsy));
        });

        it("returns true if test is called falsy value", function () {
            assert(createMatcher.falsy.test(false));
            assert(createMatcher.falsy.test(null));
            assert(createMatcher.falsy.test(undefined));
            assert(createMatcher.falsy.test(""));
        });

        it("returns false if test is called with trueish value", function () {
            assert.isFalse(createMatcher.falsy.test(true));
            assert.isFalse(createMatcher.falsy.test(1));
            assert.isFalse(createMatcher.falsy.test("yes"));
        });
    });

    describe(".same", function () {
        it("returns matcher", function () {
            const same = createMatcher.same();

            assert(createMatcher.isMatcher(same));
        });

        it("returns true if test is called with same argument", function () {
            const object = {};
            const same = createMatcher.same(object);

            assert(same.test(object));
        });

        it("returns true if test is called with same symbol", function () {
            if (typeof Symbol === "function") {
                const symbol = Symbol("a symbol");
                const same = createMatcher.same(symbol);

                assert(same.test(symbol));
            }
        });

        it("returns false if test is not called with same argument", function () {
            const same = createMatcher.same({});

            assert.isFalse(same.test({}));
        });
    });

    describe(".in", function () {
        it("returns matcher", function () {
            const inMatcher = createMatcher.in([]);
            assert(createMatcher.isMatcher(inMatcher));
        });

        it("throws if given argument is not an array", function () {
            const arg = "not-array";

            assert.exception(
                () => {
                    createMatcher.in(arg);
                },
                { name: "TypeError", message: "array expected" },
            );
        });

        describe("when given argument is an array", function () {
            const arrays = [
                [1, 2, 3],
                ["a", "b", "c"],
                [{ a: "a" }, { b: "b" }],
                // eslint-disable-next-line no-empty-function
                [function () {}, function () {}],
                [null, undefined],
            ];

            it("returns true if the tested value in the given array", function () {
                arrays.forEach((array) => {
                    const inMatcher = createMatcher.in(array);
                    assert.isTrue(inMatcher.test(array[0]));
                });
            });

            it("returns false if the tested value not in the given array", function () {
                arrays.forEach((array) => {
                    const inMatcher = createMatcher.in(array);
                    assert.isFalse(inMatcher.test("something else"));
                });
            });
        });
    });

    describe(".typeOf", function () {
        it("throws if given argument is not a string", function () {
            assert.exception(
                () => {
                    createMatcher.typeOf();
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.typeOf(123);
                },
                { name: "TypeError" },
            );
        });

        it("returns matcher", function () {
            const typeOf = createMatcher.typeOf("string");

            assert(createMatcher.isMatcher(typeOf));
        });

        it("returns true if test is called with string", function () {
            const typeOf = createMatcher.typeOf("string");

            assert(typeOf.test("Sinon.JS"));
        });

        it("returns false if test is not called with string", function () {
            const typeOf = createMatcher.typeOf("string");

            assert.isFalse(typeOf.test(123));
        });

        it("returns true if test is called with symbol", function () {
            if (typeof Symbol === "function") {
                const typeOf = createMatcher.typeOf("symbol");

                assert(typeOf.test(Symbol("a symbol")));
            }
        });

        it("returns true if test is called with regexp", function () {
            const typeOf = createMatcher.typeOf("regexp");

            assert(typeOf.test(/.+/));
        });

        it("returns false if test is not called with regexp", function () {
            const typeOf = createMatcher.typeOf("regexp");

            assert.isFalse(typeOf.test(true));
        });
    });

    describe(".instanceOf", function () {
        it("throws if given argument is not a function", function () {
            assert.exception(
                () => {
                    createMatcher.instanceOf();
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.instanceOf("foo");
                },
                { name: "TypeError" },
            );
        });

        if (
            typeof Symbol !== "undefined" &&
            // eslint-disable-next-line mocha/no-setup-in-describe
            typeof Symbol.hasInstance !== "undefined"
        ) {
            it("does not throw if given argument defines Symbol.hasInstance", function () {
                const objectWithCustomTypeChecks = {};
                // eslint-disable-next-line no-empty-function
                objectWithCustomTypeChecks[Symbol.hasInstance] = function () {};
                createMatcher.instanceOf(objectWithCustomTypeChecks);
            });
        }

        it("returns matcher", function () {
            // eslint-disable-next-line no-empty-function
            const instanceOf = createMatcher.instanceOf(() => {});

            assert(createMatcher.isMatcher(instanceOf));
        });

        it("returns true if test is called with instance of argument", function () {
            const instanceOf = createMatcher.instanceOf(Array);

            assert(instanceOf.test([]));
        });

        it("returns false if test is not called with instance of argument", function () {
            const instanceOf = createMatcher.instanceOf(Array);

            assert.isFalse(instanceOf.test({}));
        });

        describe("when Symbol is not defined", function () {
            before(function () {
                // Skip this test when bundling for browser
                if (isBundleTarget) {
                    this.skip();
                }
            });

            it("should call assertType and return a matcher", function () {
                // Skip this test when bundling for browser
                if (isBundleTarget) {
                    this.skip();
                }
                const createMatcherStub = proxyquire("./create-matcher", {
                    "@sinonjs/commons": {
                        typeOf() {
                            return "undefined";
                        },
                    },
                    // eslint-disable-next-line no-empty-function
                    "./create-matcher/assert-type"() {},
                });
                // eslint-disable-next-line no-empty-function
                const instanceOf = createMatcherStub.instanceOf(() => {});
                assert.isTrue(createMatcherStub.isMatcher(instanceOf));
            });
        });
    });

    // eslint-disable-next-line mocha/no-setup-in-describe
    describe(".has", propertyMatcherTests(createMatcher.has));
    // eslint-disable-next-line mocha/no-setup-in-describe
    describe(".hasOwn", propertyMatcherTests(createMatcher.hasOwn));

    describe(
        ".hasNested",
        // eslint-disable-next-line mocha/no-setup-in-describe
        propertyMatcherTests(createMatcher.hasNested, () => {
            it("matches an existing property with an undefined value", function () {
                assert(createMatcher.hasNested("foo").test({ foo: undefined }));
                assert(
                    createMatcher
                        .hasNested("foo", undefined)
                        .test({ foo: undefined }),
                );
            });

            it("matches a nested property with an undefined value", function () {
                const actual = { foo: { bar: undefined } };
                assert(createMatcher.hasNested("foo.bar").test(actual));
                assert(
                    createMatcher.hasNested("foo.bar", undefined).test(actual),
                );
            });

            it("matches an inherited undefined property", function () {
                const actual = { foo: Object.create({ bar: undefined }) };
                assert(
                    createMatcher.hasNested("foo.bar", undefined).test(actual),
                );
            });

            it("matches an explicit undefined array element", function () {
                assert(
                    createMatcher
                        .hasNested("foo[0]", undefined)
                        .test({ foo: [undefined] }),
                );
            });

            it("rejects a missing property when undefined is expected", function () {
                assert.isFalse(
                    createMatcher.hasNested("foo", undefined).test({}),
                );
                assert.isFalse(
                    createMatcher
                        .hasNested("foo.bar", undefined)
                        .test({ foo: {} }),
                );
            });

            it("rejects paths through nullish intermediate values", function () {
                assert.isFalse(
                    createMatcher
                        .hasNested("foo.bar", undefined)
                        .test({ foo: undefined }),
                );
                assert.isFalse(
                    createMatcher
                        .hasNested("foo.bar", undefined)
                        .test({ foo: null }),
                );
            });

            it("rejects array holes when undefined is expected", function () {
                assert.isFalse(
                    createMatcher
                        .hasNested("foo[0]", undefined)
                        .test({ foo: new Array(1) }),
                );
            });

            it("can traverse properties of primitive values", function () {
                assert(
                    createMatcher
                        .hasNested("foo.length", 3)
                        .test({ foo: "bar" }),
                );
                assert.isFalse(
                    createMatcher
                        .hasNested("foo.bar", undefined)
                        .test({ foo: 1 }),
                );
            });

            it("compares nested value", function () {
                const hasNested = createMatcher.hasNested("foo.bar", "doo");

                assert(hasNested.test({ foo: { bar: "doo" } }));
            });

            it("compares nested array value", function () {
                const hasNested = createMatcher.hasNested("foo[0].bar", "doo");

                assert(hasNested.test({ foo: [{ bar: "doo" }] }));
            });
        }),
    );

    describe(".json", function () {
        it("throws if argument cannot be the result of JSON.parse", function () {
            assert.exception(
                () => {
                    createMatcher.json();
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    // eslint-disable-next-line no-empty-function
                    createMatcher.json(() => {});
                },
                { name: "TypeError" },
            );
            if (typeof Symbol !== "undefined") {
                assert.exception(
                    () => {
                        createMatcher.json(Symbol("a symbol"));
                    },
                    { name: "TypeError" },
                );
            }
        });

        it("returns matcher", function () {
            const json = createMatcher.json({});

            assert(createMatcher.isMatcher(json));
        });

        it("returns false if actual cannot be parsed", function () {
            const json = createMatcher.json(null);
            let result;

            refute.exception(() => {
                result = json.test("not json");
            });
            assert.isFalse(result);
        });

        it("returns true for null match", function () {
            assert(createMatcher.json(null).test("null"));
        });

        it("returns false for null mismatch", function () {
            assert.isFalse(createMatcher.json(null).test("false"));
            assert.isFalse(createMatcher.json(null).test('""'));
        });

        it("returns true for boolean match", function () {
            assert(createMatcher.json(true).test("true"));
            assert(createMatcher.json(false).test("false"));
        });

        it("returns false for boolean mismatch", function () {
            assert.isFalse(createMatcher.json(false).test("true"));
            assert.isFalse(createMatcher.json(true).test("false"));
            assert.isFalse(createMatcher.json(true).test("1"));
            assert.isFalse(createMatcher.json(false).test("null"));
        });

        it("returns true for number match", function () {
            assert(createMatcher.json(0).test("0"));
            assert(createMatcher.json(1).test("1"));
        });

        it("returns false for number mismatch", function () {
            assert.isFalse(createMatcher.json(0).test("1"));
            assert.isFalse(createMatcher.json(1).test("0"));
            assert.isFalse(createMatcher.json(0).test("null"));
            assert.isFalse(createMatcher.json(0).test("false"));
        });

        it("returns true for string match", function () {
            assert(createMatcher.json("").test('""'));
            assert(createMatcher.json("test").test('"test"'));
        });

        it("returns false for string mismatch", function () {
            assert.isFalse(createMatcher.json("").test('"test"'));
            assert.isFalse(createMatcher.json("test").test('"tes"'));
            assert.isFalse(createMatcher.json("1").test("1"));
            assert.isFalse(createMatcher.json("true").test("true"));
        });

        it("returns true for object match", function () {
            assert(createMatcher.json({}).test("{}"));
            assert(
                createMatcher
                    .json({ foo: 1, bar: "yes" })
                    .test(JSON.stringify({ bar: "yes", foo: 1 })),
            );
        });

        it("returns false for object mismatch", function () {
            assert.isFalse(createMatcher.json({ foo: 1 }).test("{}"));
            assert.isFalse(
                createMatcher.json({}).test(JSON.stringify({ foo: 1 })),
            );
        });

        it("returns true for array match", function () {
            assert(createMatcher.json([]).test("[]"));
            assert(
                createMatcher.json([1, "yes"]).test(JSON.stringify([1, "yes"])),
            );
        });

        it("returns false for array mismatch", function () {
            assert.isFalse(createMatcher.json([1]).test("[]"));
            assert.isFalse(createMatcher.json([]).test("[1]"));
            assert.isFalse(createMatcher.json([1, 2]).test("[2, 1]"));
        });

        it('wraps the given value with "json()"', function () {
            assert.equals(createMatcher.json(null).toString(), "json(null)");
            assert.equals(
                createMatcher.json({ foo: "bar" }).toString(),
                'json({\n  "foo": "bar"\n})',
            );
        });
    });

    describe(".hasSpecial", function () {
        it("returns true if object has inherited property", function () {
            const has = createMatcher.has("toString");

            assert(has.test({}));
        });

        it("only includes property in message", function () {
            const has = createMatcher.has("test");

            assert.equals(has.toString(), 'has("test")');
        });

        it("includes property and value in message", function () {
            const has = createMatcher.has("test", undefined);

            assert.equals(has.toString(), 'has("test", undefined)');
        });

        it("returns true if string function matches", function () {
            const has = createMatcher.has("toUpperCase", createMatcher.func);

            assert(has.test("sinon"));
        });

        it("returns true if number function matches", function () {
            const has = createMatcher.has("toFixed", createMatcher.func);

            assert(has.test(0));
        });

        it("returns true if object has Symbol", function () {
            if (typeof Symbol === "function") {
                const symbol = Symbol("a symbol");

                const has = createMatcher.has("prop", symbol);

                assert(has.test({ prop: symbol }));
            }
        });

        it("returns true if embedded object has Symbol", function () {
            if (typeof Symbol === "function") {
                const symbol = Symbol("a symbol");

                const has = createMatcher.has(
                    "prop",
                    createMatcher.has("embedded", symbol),
                );

                assert(has.test({ prop: { embedded: symbol }, ignored: 42 }));
            }
        });
    });

    describe(".hasOwnSpecial", function () {
        it("returns false if object has inherited property", function () {
            const hasOwn = createMatcher.hasOwn("toString");

            assert.isFalse(hasOwn.test({}));
        });

        it("only includes property in message", function () {
            const hasOwn = createMatcher.hasOwn("test");

            assert.equals(hasOwn.toString(), 'hasOwn("test")');
        });

        it("includes property and value in message", function () {
            const hasOwn = createMatcher.hasOwn("test", undefined);

            assert.equals(hasOwn.toString(), 'hasOwn("test", undefined)');
        });
    });

    describe(".every", function () {
        it("throws if given argument is not a matcher", function () {
            assert.exception(
                () => {
                    createMatcher.every({});
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.every(123);
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.every("123");
                },
                { name: "TypeError" },
            );
        });

        it("returns matcher", function () {
            const every = createMatcher.every(createMatcher.any);

            assert(createMatcher.isMatcher(every));
        });

        it('wraps the given matcher message with an "every()"', function () {
            const every = createMatcher.every(createMatcher.number);

            assert.equals(every.toString(), 'every(typeOf("number"))');
        });

        it("fails to match anything that is not an object or an iterable", function () {
            const every = createMatcher.every(createMatcher.any);

            refute(every.test(1));
            refute(every.test("a"));
            refute(every.test(null));
            // eslint-disable-next-line no-empty-function
            refute(every.test(() => {}));
        });

        it("matches an object if the predicate is true for every property", function () {
            const every = createMatcher.every(createMatcher.number);

            assert(every.test({ a: 1, b: 2 }));
        });

        it("fails if the predicate is false for some of the object properties", function () {
            const every = createMatcher.every(createMatcher.number);

            refute(every.test({ a: 1, b: "b" }));
        });

        it("matches an array if the predicate is true for every element", function () {
            const every = createMatcher.every(createMatcher.number);

            assert(every.test([1, 2]));
        });

        it("fails if the predicate is false for some of the array elements", function () {
            const every = createMatcher.every(createMatcher.number);

            refute(every.test([1, "b"]));
        });

        if (typeof Set === "function") {
            it("matches an iterable if the predicate is true for every element", function () {
                const every = createMatcher.every(createMatcher.number);
                const set = new Set();
                set.add(1);
                set.add(2);

                assert(every.test(set));
            });

            it("fails if the predicate is false for some of the iterable elements", function () {
                const every = createMatcher.every(createMatcher.number);
                const set = new Set();
                set.add(1);
                set.add("b");

                refute(every.test(set));
            });
        }
    });

    describe(".some", function () {
        it("throws if given argument is not a matcher", function () {
            assert.exception(
                () => {
                    createMatcher.some({});
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.some(123);
                },
                { name: "TypeError" },
            );
            assert.exception(
                () => {
                    createMatcher.some("123");
                },
                { name: "TypeError" },
            );
        });

        it("returns matcher", function () {
            const some = createMatcher.some(createMatcher.any);

            assert(createMatcher.isMatcher(some));
        });

        it('wraps the given matcher message with an "some()"', function () {
            const some = createMatcher.some(createMatcher.number);

            assert.equals(some.toString(), 'some(typeOf("number"))');
        });

        it("fails to match anything that is not an object or an iterable", function () {
            const some = createMatcher.some(createMatcher.any);

            refute(some.test(1));
            refute(some.test("a"));
            refute(some.test(null));
            // eslint-disable-next-line no-empty-function
            refute(some.test(() => {}));
        });

        it("matches an object if the predicate is true for some of the properties", function () {
            const some = createMatcher.some(createMatcher.number);

            assert(some.test({ a: 1, b: "b" }));
        });

        it("fails if the predicate is false for all of the object properties", function () {
            const some = createMatcher.some(createMatcher.number);

            refute(some.test({ a: "a", b: "b" }));
        });

        it("matches an array if the predicate is true for some element", function () {
            const some = createMatcher.some(createMatcher.number);

            assert(some.test([1, "b"]));
        });

        it("fails if the predicate is false for all of the array elements", function () {
            const some = createMatcher.some(createMatcher.number);

            refute(some.test(["a", "b"]));
        });

        if (typeof Set === "function") {
            it("matches an iterable if the predicate is true for some element", function () {
                const some = createMatcher.some(createMatcher.number);
                const set = new Set();
                set.add(1);
                set.add("b");

                assert(some.test(set));
            });

            it("fails if the predicate is false for all of the iterable elements", function () {
                const some = createMatcher.some(createMatcher.number);
                const set = new Set();
                set.add("a");
                set.add("b");

                refute(some.test(set));
            });
        }
    });

    describe(".bool", function () {
        it("is typeOf boolean matcher", function () {
            const bool = createMatcher.bool;

            assert(createMatcher.isMatcher(bool));
            assert.equals(bool.toString(), 'typeOf("boolean")');
        });
    });

    describe(".number", function () {
        it("is typeOf number matcher", function () {
            const number = createMatcher.number;

            assert(createMatcher.isMatcher(number));
            assert.equals(number.toString(), 'typeOf("number")');
        });
    });

    describe(".string", function () {
        it("is typeOf string matcher", function () {
            const string = createMatcher.string;

            assert(createMatcher.isMatcher(string));
            assert.equals(string.toString(), 'typeOf("string")');
        });
    });

    describe(".object", function () {
        it("is typeOf object matcher", function () {
            const object = createMatcher.object;

            assert(createMatcher.isMatcher(object));
            assert.equals(object.toString(), 'typeOf("object")');
        });
    });

    describe(".func", function () {
        it("is typeOf function matcher", function () {
            const func = createMatcher.func;

            assert(createMatcher.isMatcher(func));
            assert.equals(func.toString(), 'typeOf("function")');
        });
    });

    describe(".array", function () {
        it("is typeOf array matcher", function () {
            const array = createMatcher.array;

            assert(createMatcher.isMatcher(array));
            assert.equals(array.toString(), 'typeOf("array")');
        });

        describe("array.deepEquals", function () {
            it("has a .deepEquals matcher", function () {
                const deepEquals = createMatcher.array.deepEquals([1, 2, 3]);

                assert(createMatcher.isMatcher(deepEquals));
                assert.equals(deepEquals.toString(), "deepEquals([1,2,3])");
            });

            describe("one-dimensional arrays", function () {
                it("matches arrays with the exact same elements", function () {
                    const deepEquals = createMatcher.array.deepEquals([
                        1, 2, 3,
                    ]);
                    assert(deepEquals.test([1, 2, 3]));
                    assert.isFalse(deepEquals.test([1, 2]));
                    assert.isFalse(deepEquals.test([3]));
                });
            });

            describe("nested arrays", function () {
                let deepEquals;

                beforeEach(function () {
                    deepEquals = createMatcher.array.deepEquals([
                        ["test"],
                        ["nested"],
                        ["arrays"],
                        [{ with: "object" }],
                    ]);
                });

                it("matches nested arrays with the exact same elements", function () {
                    assert(
                        deepEquals.test([
                            ["test"],
                            ["nested"],
                            ["arrays"],
                            [{ with: "object" }],
                        ]),
                    );
                });

                it("fails when nested arrays are not in the same order", function () {
                    assert.isFalse(
                        deepEquals.test([
                            ["test"],
                            ["arrays"],
                            ["nested"],
                            [{ with: "object" }],
                        ]),
                    );
                });

                it("fails when nested arrays don't have same count", function () {
                    assert.isFalse(deepEquals.test([["test"], ["arrays"]]));
                });

                it("matches nested, empty arrays", function () {
                    const empty = createMatcher.array.deepEquals([[], []]);
                    assert.isTrue(empty.test([[], []]));
                });
            });

            it("fails when passed a non-array object", function () {
                const deepEquals = createMatcher.array.deepEquals([
                    "one",
                    "two",
                    "three",
                ]);
                assert.isFalse(
                    deepEquals.test({
                        0: "one",
                        1: "two",
                        2: "three",
                        length: 3,
                    }),
                );
            });
        });

        describe("array.startsWith", function () {
            it("has a .startsWith matcher", function () {
                const startsWith = createMatcher.array.startsWith([1, 2]);

                assert(createMatcher.isMatcher(startsWith));
                assert.equals(startsWith.toString(), "startsWith([1,2])");
            });

            it("matches arrays starting with the same elements", function () {
                assert(createMatcher.array.startsWith([1]).test([1, 2]));
                assert(createMatcher.array.startsWith([1, 2]).test([1, 2]));
                assert.isFalse(
                    createMatcher.array.startsWith([1, 2, 3]).test([1, 2]),
                );
                assert.isFalse(
                    createMatcher.array.startsWith([2]).test([1, 2]),
                );
            });

            it("fails when passed a non-array object", function () {
                const startsWith = createMatcher.array.startsWith([
                    "one",
                    "two",
                ]);
                assert.isFalse(
                    startsWith.test({
                        0: "one",
                        1: "two",
                        2: "three",
                        length: 3,
                    }),
                );
            });
        });

        describe("array.endsWith", function () {
            it("has an .endsWith matcher", function () {
                const endsWith = createMatcher.array.endsWith([2, 3]);

                assert(createMatcher.isMatcher(endsWith));
                assert.equals(endsWith.toString(), "endsWith([2,3])");
            });

            it("matches arrays ending with the same elements", function () {
                assert(createMatcher.array.endsWith([2]).test([1, 2]));
                assert(createMatcher.array.endsWith([1, 2]).test([1, 2]));
                assert.isFalse(
                    createMatcher.array.endsWith([1, 2, 3]).test([1, 2]),
                );
                assert.isFalse(createMatcher.array.endsWith([3]).test([1, 2]));
            });

            it("fails when passed a non-array object", function () {
                const endsWith = createMatcher.array.endsWith(["two", "three"]);

                assert.isFalse(
                    endsWith.test({
                        0: "one",
                        1: "two",
                        2: "three",
                        length: 3,
                    }),
                );
            });
        });

        describe("array.contains", function () {
            it("has a .contains matcher", function () {
                const contains = createMatcher.array.contains([2, 3]);

                assert(createMatcher.isMatcher(contains));
                assert.equals(contains.toString(), "contains([2,3])");
            });

            it("matches arrays containing all the expected elements", function () {
                assert(createMatcher.array.contains([2]).test([1, 2, 3]));
                assert(createMatcher.array.contains([1, 2]).test([1, 2]));
                assert.isFalse(
                    createMatcher.array.contains([1, 2, 3]).test([1, 2]),
                );
                assert.isFalse(createMatcher.array.contains([3]).test([1, 2]));
            });

            it("fails when passed a non-array object", function () {
                const contains = createMatcher.array.contains(["one", "three"]);

                assert.isFalse(
                    contains.test({
                        0: "one",
                        1: "two",
                        2: "three",
                        length: 3,
                    }),
                );
            });
        });
    });

    describe(".map", function () {
        it("is typeOf map matcher", function () {
            const map = createMatcher.map;

            assert(createMatcher.isMatcher(map));
            assert.equals(map.toString(), 'typeOf("map")');
        });

        describe("map.deepEquals", function () {
            if (typeof Map === "function") {
                it("has a .deepEquals matcher", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const deepEquals = createMatcher.map.deepEquals(mapOne);
                    assert(createMatcher.isMatcher(deepEquals));
                    assert.equals(
                        deepEquals.toString(),
                        "deepEquals(Map[['one',1],['two',2],['three',3]])",
                    );
                });

                it("matches maps with the exact same elements", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const mapTwo = new Map();
                    mapTwo.set("one", 1);
                    mapTwo.set("two", 2);
                    mapTwo.set("three", 3);

                    const mapThree = new Map();
                    mapThree.set("one", 1);
                    mapThree.set("two", 2);

                    const deepEquals = createMatcher.map.deepEquals(mapOne);
                    assert(deepEquals.test(mapTwo));
                    assert.isFalse(deepEquals.test(mapThree));
                    assert.isFalse(deepEquals.test(new Map()));
                });

                it("fails when maps have the same keys but different values", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const mapTwo = new Map();
                    mapTwo.set("one", 2);
                    mapTwo.set("two", 4);
                    mapTwo.set("three", 8);

                    const mapThree = new Map();
                    mapTwo.set("one", 1);
                    mapTwo.set("two", 2);
                    mapTwo.set("three", 4);

                    const deepEquals = createMatcher.map.deepEquals(mapOne);
                    assert.isFalse(deepEquals.test(mapTwo));
                    assert.isFalse(deepEquals.test(mapThree));
                });

                it("fails when passed a non-map object", function () {
                    const deepEquals = createMatcher.array.deepEquals(
                        new Map(),
                    );
                    assert.isFalse(deepEquals.test({}));
                    assert.isFalse(deepEquals.test([]));
                });
            }
        });

        describe("map.contains", function () {
            if (typeof Map === "function") {
                it("has a .contains matcher", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const contains = createMatcher.map.contains(mapOne);
                    assert(createMatcher.isMatcher(contains));
                    assert.equals(
                        contains.toString(),
                        "contains(Map[['one',1],['two',2],['three',3]])",
                    );
                });

                it("matches maps containing the given elements", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const mapTwo = new Map();
                    mapTwo.set("one", 1);
                    mapTwo.set("two", 2);
                    mapTwo.set("three", 3);

                    const mapThree = new Map();
                    mapThree.set("one", 1);
                    mapThree.set("two", 2);

                    const mapFour = new Map();
                    mapFour.set("one", 1);
                    mapFour.set("four", 4);

                    assert(createMatcher.map.contains(mapTwo).test(mapOne));
                    assert(createMatcher.map.contains(mapThree).test(mapOne));
                    assert.isFalse(
                        createMatcher.map.contains(mapFour).test(mapOne),
                    );
                });

                it("fails when maps contain the same keys but different values", function () {
                    const mapOne = new Map();
                    mapOne.set("one", 1);
                    mapOne.set("two", 2);
                    mapOne.set("three", 3);

                    const mapTwo = new Map();
                    mapTwo.set("one", 2);
                    mapTwo.set("two", 4);
                    mapTwo.set("three", 8);

                    const mapThree = new Map();
                    mapThree.set("one", 1);
                    mapThree.set("two", 2);
                    mapThree.set("three", 4);

                    assert.isFalse(
                        createMatcher.map.contains(mapTwo).test(mapOne),
                    );
                    assert.isFalse(
                        createMatcher.map.contains(mapThree).test(mapOne),
                    );
                });

                it("fails when passed a non-map object", function () {
                    const contains = createMatcher.map.contains(new Map());
                    assert.isFalse(contains.test({}));
                    assert.isFalse(contains.test([]));
                });
            }
        });
    });

    describe(".set", function () {
        it("is typeOf set matcher", function () {
            const set = createMatcher.set;

            assert(createMatcher.isMatcher(set));
            assert.equals(set.toString(), 'typeOf("set")');
        });

        describe("set.deepEquals", function () {
            if (typeof Set === "function") {
                it("has a .deepEquals matcher", function () {
                    const setOne = new Set();
                    setOne.add("one");
                    setOne.add("two");
                    setOne.add("three");

                    const deepEquals = createMatcher.set.deepEquals(setOne);
                    assert(createMatcher.isMatcher(deepEquals));
                    assert.equals(
                        deepEquals.toString(),
                        "deepEquals(Set['one','two','three'])",
                    );
                });

                it("matches sets with the exact same elements", function () {
                    const setOne = new Set();
                    setOne.add("one");
                    setOne.add("two");
                    setOne.add("three");

                    const setTwo = new Set();
                    setTwo.add("one");
                    setTwo.add("two");
                    setTwo.add("three");

                    const setThree = new Set();
                    setThree.add("one");
                    setThree.add("two");

                    const deepEquals = createMatcher.set.deepEquals(setOne);
                    assert(deepEquals.test(setTwo));
                    assert.isFalse(deepEquals.test(setThree));
                    assert.isFalse(deepEquals.test(new Set()));
                });

                it("fails when passed a non-set object", function () {
                    const deepEquals = createMatcher.array.deepEquals(
                        new Set(),
                    );
                    assert.isFalse(deepEquals.test({}));
                    assert.isFalse(deepEquals.test([]));
                });
            }
        });

        describe("set.contains", function () {
            if (typeof Set === "function") {
                it("has a .contains matcher", function () {
                    const setOne = new Set();
                    setOne.add("one");
                    setOne.add("two");
                    setOne.add("three");

                    const contains = createMatcher.set.contains(setOne);
                    assert(createMatcher.isMatcher(contains));
                    assert.equals(
                        contains.toString(),
                        "contains(Set['one','two','three'])",
                    );
                });

                it("matches sets containing the given elements", function () {
                    const setOne = new Set();
                    setOne.add("one");
                    setOne.add("two");
                    setOne.add("three");

                    const setTwo = new Set();
                    setTwo.add("one");
                    setTwo.add("two");
                    setTwo.add("three");

                    const setThree = new Set();
                    setThree.add("one");
                    setThree.add("two");

                    const setFour = new Set();
                    setFour.add("one");
                    setFour.add("four");

                    assert(createMatcher.set.contains(setTwo).test(setOne));
                    assert(createMatcher.set.contains(setThree).test(setOne));
                    assert.isFalse(
                        createMatcher.set.contains(setFour).test(setOne),
                    );
                });

                it("fails when passed a non-set object", function () {
                    const contains = createMatcher.set.contains(new Set());
                    assert.isFalse(contains.test({}));
                    assert.isFalse(contains.test([]));
                });
            }
        });
    });

    describe(".regexp", function () {
        it("is typeOf regexp matcher", function () {
            const regexp = createMatcher.regexp;

            assert(createMatcher.isMatcher(regexp));
            assert.equals(regexp.toString(), 'typeOf("regexp")');
        });
    });

    describe(".date", function () {
        it("is typeOf regexp matcher", function () {
            const date = createMatcher.date;

            assert(createMatcher.isMatcher(date));
            assert.equals(date.toString(), 'typeOf("date")');
        });
    });

    describe(".symbol", function () {
        it("is typeOf symbol matcher", function () {
            const symbol = createMatcher.symbol;

            assert(createMatcher.isMatcher(symbol));
            assert.equals(symbol.toString(), 'typeOf("symbol")');
        });
    });

    describe(".or", function () {
        it("is matcher", function () {
            const numberOrString = createMatcher.number.or(
                createMatcher.string,
            );

            assert(createMatcher.isMatcher(numberOrString));
            assert.equals(
                numberOrString.toString(),
                'typeOf("number").or(typeOf("string"))',
            );
        });

        it("requires matcher argument", function () {
            assert.exception(
                () => {
                    createMatcher.instanceOf(Error).or();
                },
                { name: "TypeError" },
            );
        });

        it("will coerce argument to matcher", function () {
            const abcOrDef = createMatcher("abc").or("def");

            assert(createMatcher.isMatcher(abcOrDef));
            assert.equals(abcOrDef.toString(), 'match("abc").or(match("def"))');
        });

        it("returns true if either matcher matches", function () {
            const numberOrString = createMatcher.number.or(
                createMatcher.string,
            );

            assert(numberOrString.test(123));
            assert(numberOrString.test("abc"));
        });

        it("returns false if neither matcher matches", function () {
            const numberOrAbc = createMatcher.number.or("abc");

            assert.isFalse(numberOrAbc.test(/.+/));
            assert.isFalse(numberOrAbc.test(new Date()));
            assert.isFalse(numberOrAbc.test({}));
        });

        it("can be used with undefined", function () {
            const numberOrUndef = createMatcher.number.or(undefined);

            assert(numberOrUndef.test(123));
            assert(numberOrUndef.test(undefined));
        });
    });

    describe(".and", function () {
        it("is matcher", function () {
            const fooAndBar = createMatcher
                .has("foo")
                .and(createMatcher.has("bar"));

            assert(createMatcher.isMatcher(fooAndBar));
            assert.equals(fooAndBar.toString(), 'has("foo").and(has("bar"))');
        });

        it("requires matcher argument", function () {
            assert.exception(
                () => {
                    createMatcher.instanceOf(Error).and();
                },
                { name: "TypeError" },
            );
        });

        it("will coerce to matcher", function () {
            const abcOrObj = createMatcher("abc").or({ a: 1 });

            assert(createMatcher.isMatcher(abcOrObj));
            assert.equals(abcOrObj.toString(), 'match("abc").or(match(a: 1))');
        });

        it("returns true if both matchers match", function () {
            const fooAndBar = createMatcher.has("foo").and({ bar: "bar" });

            assert(fooAndBar.test({ foo: "foo", bar: "bar" }));
        });

        it("returns false if either matcher does not match", function () {
            const fooAndBar = createMatcher
                .has("foo")
                .and(createMatcher.has("bar"));

            assert.isFalse(fooAndBar.test({ foo: "foo" }));
            assert.isFalse(fooAndBar.test({ bar: "bar" }));
        });

        it("can be used with undefined", function () {
            const falsyAndUndefined = createMatcher.falsy.and(undefined);

            assert.isFalse(falsyAndUndefined.test(false));
            assert(falsyAndUndefined.test(undefined));
        });
    });

    describe("nested", function () {
        it("returns true for an object with nested matcher", function () {
            const match = createMatcher({
                outer: createMatcher({ inner: "sinon" }),
            });

            assert.isTrue(
                match.test({ outer: { inner: "sinon", foo: "bar" } }),
            );
        });

        it("returns true for an array of nested matchers", function () {
            const match = createMatcher([createMatcher({ str: "sinon" })]);

            assert.isTrue(match.test([{ str: "sinon", foo: "bar" }]));
        });

        it("returns true for an object containing a matching array of nested matchers", function () {
            const match = createMatcher({
                deep: { nested: [createMatcher({ partial: "yes" })] },
            });

            assert.isTrue(
                match.test({
                    deep: { nested: [{ partial: "yes", other: "ok" }] },
                }),
            );
        });

        it("returns false for an object containing a non matching array of nested matchers", function () {
            const match = createMatcher({
                deep: { nested: [createMatcher({ partial: "no" })] },
            });

            assert.isFalse(
                match.test({
                    deep: { nested: [{ partial: "yes", other: "ok" }] },
                }),
            );
        });
    });
});
