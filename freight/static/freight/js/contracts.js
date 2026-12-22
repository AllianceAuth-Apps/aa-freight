"use strict";

/**
 * Mark a table row with the state of its contract, e.g. as createdRow callback.
 * @param {HTMLElement} row Table row
 * @param {object} data Row data with is_in_progress, is_failed and is_completed
 */
function markContractRow(row, data) {
    if (data.is_in_progress) {
        row.classList.add("contract-in-progress");
    } else if (data.is_failed) {
        row.classList.add("contract-failed");
    } else if (data.is_completed) {
        row.classList.add("contract-completed");
    }
}

/**
 * Create a DataTables renderer for datetimes, which wraps only between date and time.
 * @returns Render function
 */
function createDateTimeRenderer() {
    const render = $.fn.dataTable.render.moment;
    const renderPlain = render(moment.ISO_8601, "YYYY-MMM-DD HH:mm");
    const renderDisplay = render(
        moment.ISO_8601,
        '[<span class="text-nowrap">]YYYY-MMM-DD[</span>] HH:mm'
    );
    return function (data, type, row) {
        // Search and sort must not see the HTML
        const renderer = type === "display" ? renderDisplay : renderPlain;
        return renderer(data, type, row);
    };
}

/** Create a dataTable object for a contracts table. */
function createContractsDataTable(tab_name, view_url) {
    const renderDateTime = createDateTimeRenderer();
    const columns = [
        { data: "status" },
        {
            data: "start_location",
            render: {
                _: "display",
                sort: "sort",
            },
        },
        {
            data: "end_location",
            render: {
                _: "display",
                sort: "sort",
            },
        },
        {
            data: "reward",
            render: $.fn.dataTable.render.formatISK(),
        },
        {
            data: "collateral",
            render: $.fn.dataTable.render.formatISK(),
        },
        {
            data: "volume",
            render: $.fn.dataTable.render.number(",", ".", 0),
        },
        { data: "pricing_check" },
        {
            data: "date_issued",
            render: renderDateTime,
        },
        {
            data: "date_expired",
            render: renderDateTime,
        },
        { data: "issuer" },
        {
            data: "date_accepted",
            render: renderDateTime,
        },
        { data: "acceptor" },

        /* hidden columns for filter */
        { data: "route_name" },
    ];
    const columnDefs = [
        { orderable: false, targets: [6] },
        { visible: false, targets: [12] },
    ];
    const order = [[7, "desc"]];
    const filterDropDown = {
        columns: [
            {
                idx: 12,
                title: "Route",
            },
            {
                idx: 0,
            },
            {
                idx: 9,
            },
            {
                idx: 11,
            },
        ],
        bootstrap: true,
        bootstrap_version: 5,
        autoSize: false,
    };
    $("#" + tab_name).DataTable({
        ajax: {
            url: view_url,
            dataSrc: "data",
            cache: false,
        },
        columns: columns,
        columnDefs: columnDefs,
        order: order,
        filterDropDown: filterDropDown,
        createdRow: markContractRow,
    });
}
