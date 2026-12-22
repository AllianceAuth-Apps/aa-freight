/* Tests for freight/static/freight/js/global.js */

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, test } = require("node:test");
const vm = require("node:vm");

const GLOBAL_JS = path.join(__dirname, "../../static/freight/js/global.js");

/** Stand-in for the jQuery object of an element. */
class FakeElement {
    constructor() {
        this.content = null;
    }

    html(content) {
        this.content = content;
    }
}

/**
 * Stand-in for the api object of a datatable with a single column.
 * Only the filtered values match the current search of the table.
 */
class FakeTableApi {
    constructor(values, filteredValues = values) {
        this._values = values;
        this._filteredValues = filteredValues;
        this.footer = new FakeElement();
    }

    column(columnIdx, { search = "none" } = {}) {
        const values =
            search === "applied" ? this._filteredValues : this._values;
        return { data: () => values, footer: () => this.footer };
    }
}

/** Stand-in for jQuery, which returns the given object. */
function fakeJQuery() {
    const $ = (target) => target;
    $.fn = { dataTable: { render: {} } };
    return $;
}

/** Load global.js like a browser script. */
function loadGlobalJs() {
    const context = { $: fakeJQuery() };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(GLOBAL_JS, "utf8"), context);
    return context;
}

describe("formatisk", () => {
    const cases = [
        { name: "zero", args: [0], want: "0.0" },
        { name: "below one thousand", args: [999], want: "999.0" },
        { name: "thousands", args: [1_100], want: "1.1k" },
        { name: "start of thousands", args: [1_000], want: "1.0k" },
        { name: "start of millions", args: [10 ** 6], want: "1.0m" },
        { name: "start of billions", args: [10 ** 9], want: "1.0b" },
        { name: "start of trillions", args: [10 ** 12], want: "1.0t" },
        { name: "above trillions", args: [1.5 * 10 ** 15], want: "1,500.0t" },
        { name: "given magnitude", args: [1_100_000, "k"], want: "1,100.0k" },
        { name: "empty magnitude", args: [1_100_000, ""], want: "1,100,000.0" },
        { name: "unknown magnitude", args: [1_100_000, "x"], want: "1.1m" },
        { name: "null", args: [null], want: "" },
        { name: "undefined", args: [undefined], want: "" },
    ];
    for (const { name, args, want } of cases) {
        test(`should format ${name}`, () => {
            // given
            const ctx = loadGlobalJs();
            // when
            const result = ctx.formatisk(...args);
            // then
            assert.equal(result, want);
        });
    }
});

describe("parseNumber", () => {
    const cases = [
        { name: "number", value: 1.5, want: 1.5 },
        { name: "plain string", value: "12.5", want: 12.5 },
        { name: "formatted string", value: "$1,234,567", want: 1234567 },
        { name: "null", value: null, want: 0 },
        { name: "undefined", value: undefined, want: 0 },
    ];
    for (const { name, value, want } of cases) {
        test(`should parse ${name}`, () => {
            // given
            const ctx = loadGlobalJs();
            // when
            const result = ctx.parseNumber(value);
            // then
            assert.equal(result, want);
        });
    }
});

describe("dataTableFooterSumColumn", () => {
    test("should write sum without decimals by default", () => {
        // given
        const ctx = loadGlobalJs();
        const api = new FakeTableApi([1000.4, "2,000", null]);
        // when
        ctx.dataTableFooterSumColumn(api, 0);
        // then
        assert.equal(api.footer.content, "3,000");
    });

    test("should write sum as ISK", () => {
        // given
        const ctx = loadGlobalJs();
        const api = new FakeTableApi([1_000_000, 500_000]);
        // when
        ctx.dataTableFooterSumColumn(api, 0, "isk");
        // then
        assert.equal(api.footer.content, "1.5m");
    });

    test("should sum only rows matching the table filter", () => {
        // given
        const ctx = loadGlobalJs();
        const api = new FakeTableApi([100, 20, 3], [100, 3]);
        // when
        ctx.dataTableFooterSumColumn(api, 0);
        // then
        assert.equal(api.footer.content, "103");
    });

    test("should sum all rows when filter is ignored", () => {
        // given
        const ctx = loadGlobalJs();
        const api = new FakeTableApi([100, 20, 3], [100, 3]);
        // when
        ctx.dataTableFooterSumColumn(api, 0, "number", "none");
        // then
        assert.equal(api.footer.content, "123");
    });

    test("should write zero when table is empty", () => {
        // given
        const ctx = loadGlobalJs();
        const api = new FakeTableApi([]);
        // when
        ctx.dataTableFooterSumColumn(api, 0);
        // then
        assert.equal(api.footer.content, "0");
    });
});

describe("formatisk renderer", () => {
    test("should format value for display", () => {
        // given
        const ctx = loadGlobalJs();
        const render = ctx.$.fn.dataTable.render.formatisk();
        // when
        const result = render(1_500_000, "display");
        // then
        assert.equal(result, "1.5m");
    });

    test("should format value for display with given magnitude", () => {
        // given
        const ctx = loadGlobalJs();
        const render = ctx.$.fn.dataTable.render.formatisk("k");
        // when
        const result = render(1_500_000, "display");
        // then
        assert.equal(result, "1,500.0k");
    });

    test("should return original value for sorting", () => {
        // given
        const ctx = loadGlobalJs();
        const render = ctx.$.fn.dataTable.render.formatisk();
        // when
        const result = render(1_500_000, "sort");
        // then
        assert.equal(result, 1_500_000);
    });
});
