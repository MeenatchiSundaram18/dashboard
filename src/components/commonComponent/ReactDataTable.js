"use client";

import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Button, Input, Table } from "reactstrap";
import NoDataFound from "./NoDataFound";

const ReactDataTable = ({
  title,
  columns,
  data = [],
  loading = false,
  sorting = [],
  onSortingChange,
  manualSorting = false,
  pageSize = 10,
  onPageSizeChange,
  pagination,
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  onRowClick,
}) => {
  // TanStack Table intentionally returns table helpers that React Compiler cannot memoize.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
    },
    manualSorting,
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="saleor-data-table">
      {title ? <h5 className="mb-3">{title}</h5> : null}

      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        {onSearchChange ? (
          <Input
            value={searchValue}
            placeholder={searchPlaceholder}
            onChange={(event) => onSearchChange(event.target.value)}
            bsSize="sm"
            style={{ maxWidth: 300, minWidth: 240 }}
          />
        ) : (
          <span />
        )}
        {filters.map((filter) => (
          <Input
            key={filter.id}
            type="select"
            value={filter.value}
            onChange={(event) => filter.onChange(event.target.value)}
            bsSize="sm"
            style={{ maxWidth: 240, minWidth: 180 }}
          >
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Input>
        ))}
        {onPageSizeChange ? (
          <Input
            type="select"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            bsSize="sm"
            style={{ maxWidth: 120, marginLeft: "auto" }}
          >
            {[10, 15, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Input>
        ) : null}
      </div>

      <div className="table-responsive">
        <Table className="saleor-like-table align-middle mb-0">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  onClick={header.column.getToggleSortingHandler()}
                  style={{ cursor: header.column.getCanSort() ? "pointer" : "default", whiteSpace: "nowrap" }}
                >
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  {{
                    asc: " ↑",
                    desc: " ↓",
                  }[header.column.getIsSorted()] || ""}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-4">
                Loading...
              </td>
            </tr>
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id} onClick={() => onRowClick?.(row.original)} style={{ cursor: onRowClick ? "pointer" : "default" }}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length}>
                <NoDataFound noImage={true} />
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      </div>

      {pagination ? (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 border-top">
          <div className="small text-muted">
            <div>
              Showing page {pagination.page} of {pagination.totalCount ? Math.max(1, Math.ceil(pagination.totalCount / pageSize)) : pagination.page}
            </div>
            {pagination.totalCount ? <div>Total records: {pagination.totalCount}</div> : null}
          </div>
          <div className="d-flex align-items-center gap-2">
            <Button size="sm" color="light" disabled={!pagination.hasPreviousPage || loading} onClick={pagination.onPreviousPage}>
              Previous
            </Button>
            <Button size="sm" color="primary" disabled>
              {pagination.page}
            </Button>
            {pagination.hasNextPage ? (
              <Button size="sm" color="light" disabled={loading} onClick={pagination.onNextPage}>
                {pagination.page + 1}
              </Button>
            ) : null}
            {pagination.totalCount && Math.ceil(pagination.totalCount / pageSize) > pagination.page + 1 ? (
              <>
                <Button size="sm" color="light" disabled>
                  ...
                </Button>
                <Button size="sm" color="light" disabled>
                  {Math.ceil(pagination.totalCount / pageSize)}
                </Button>
              </>
            ) : null}
            <Button size="sm" color="light" disabled={!pagination.hasNextPage || loading} onClick={pagination.onNextPage}>
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <style jsx>{`
        .saleor-data-table {
          background: #fff;
          border: 1px solid #eef1f4;
          border-radius: 4px;
          overflow: hidden;
        }
        .saleor-data-table h5 {
          padding: 16px 18px 0;
          font-size: 16px;
          font-weight: 600;
        }
        .saleor-data-table > :global(.d-flex) {
          padding: 0 18px;
        }
        .saleor-like-table {
          font-size: 13px;
          color: #344054;
        }
        .saleor-like-table :global(thead th) {
          background: #f4f7f9;
          border-bottom: 1px solid #dde4eb;
          color: #667085;
          font-weight: 600;
          padding: 12px 18px;
        }
        .saleor-like-table :global(tbody td) {
          border-bottom: 1px solid #edf1f5;
          padding: 13px 18px;
          vertical-align: middle;
        }
        .saleor-like-table :global(tbody tr:hover) {
          background: #fafafa;
        }
      `}</style>
    </div>
  );
};

export default ReactDataTable;
