/* Tests for freight/static/freight/js/contracts.js */

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, test } = require("node:test");
const vm = require("node:vm");

const CONTRACTS_JS = path.join(
    __dirname,
    "../../static/freight/js/contracts.js"
);

/**
 * Stand-in for the moment renderer of DataTables.
 * Shows the format it was created with and the arguments it was called with.
 */
function fakeMomentRenderer(from, to) {
    return (data, type) => `${from}|${to}|${data}|${type}`;
}

/** Load contracts.js like a browser script. */
function loadContractsJs() {
    const $ = {
        fn: { dataTable: { render: { moment: fakeMomentRenderer } } },
    };
    const context = { $, moment: { ISO_8601: "iso" } };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(CONTRACTS_JS, "utf8"), context);
    return context;
}

describe("markContractRow", () => {
    const cases = [
        {
            name: "in progress",
            data: { is_in_progress: true },
            want: ["contract-in-progress"],
        },
        {
            name: "failed, which also counts as completed",
            data: { is_failed: true, is_completed: true },
            want: ["contract-failed"],
        },
        {
            name: "completed",
            data: { is_completed: true },
            want: ["contract-completed"],
        },
        { name: "outstanding", data: {}, want: [] },
    ];
    for (const { name, data, want } of cases) {
        test(`should mark row of a contract that is ${name}`, () => {
            // given
            const ctx = loadContractsJs();
            const classes = [];
            const row = { classList: { add: (name) => classes.push(name) } };
            // when
            ctx.markContractRow(row, data);
            // then
            assert.deepEqual(classes, want);
        });
    }
});

describe("createDateTimeRenderer", () => {
    test("should keep the date on one line for display", () => {
        // given
        const ctx = loadContractsJs();
        const render = ctx.createDateTimeRenderer();
        // when
        const result = render("2026-12-22", "display");
        // then
        assert.equal(
            result,
            'iso|[<span class="text-nowrap">]YYYY-MMM-DD[</span>] HH:mm|2026-12-22|display'
        );
    });

    for (const type of ["sort", "type", "filter"]) {
        test(`should not contain HTML for ${type}`, () => {
            // given
            const ctx = loadContractsJs();
            const render = ctx.createDateTimeRenderer();
            // when
            const result = render("2026-12-22", type);
            // then
            assert.equal(result, `iso|YYYY-MMM-DD HH:mm|2026-12-22|${type}`);
        });
    }
});
