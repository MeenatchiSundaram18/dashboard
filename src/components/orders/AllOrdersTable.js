"use client";

import { useContext, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import I18NextContext from '@/helper/i18NextContext'
import { useTranslation } from '@/app/i18n/client'
import { Button } from 'reactstrap'
import { RiEyeLine } from 'react-icons/ri'
import ReactDataTable from '../commonComponent/ReactDataTable'
import { useOrderListQuery } from '@/utils/graphql/generated/hooks'

const orderSortFieldMap = {
    number: "NUMBER",
    created: "CREATED_AT",
    customer: "CUSTOMER",
    paymentStatus: "PAYMENT",
    status: "STATUS",
};

const formatMoney = (money) => {
    if (!money?.currency) return "-";
    return new Intl.NumberFormat("en", {
        style: "currency",
        currency: money.currency,
    }).format(money.amount || 0);
};

const getCustomerName = (order) => {
    const firstName = order?.billingAddress?.firstName || "";
    const lastName = order?.billingAddress?.lastName || "";
    const fullName = `${firstName} ${lastName}`.trim();

    return fullName || order?.userEmail || "-";
};

const getStatusTag = (status) => {
    if (!status) return "-";
    return (
        <div className={`status-${status.toString().toLowerCase()} d-inline-flex`}>
            <span>{status.replace(/_/g, " ")}</span>
        </div>
    );
};

const AllOrdersTable = () => {
    const { i18Lang } = useContext(I18NextContext);
    const { t } = useTranslation(i18Lang, 'common');
    const router = useRouter()
    const [pageSize, setPageSize] = useState(10);
    const [paginationState, setPaginationState] = useState({ first: 10, after: null, last: null, before: null });
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [sorting, setSorting] = useState([{ id: "created", desc: true }]);

    const resetPagination = (size = pageSize) => {
        setPaginationState({ first: size, after: null, last: null, before: null });
        setPage(1);
    };

    const handlePageSizeChange = (size) => {
        setPageSize(size);
        resetPagination(size);
    };

    const handleSearchChange = (value) => {
        setSearch(value);
        resetPagination();
    };

    const handleSortingChange = (updater) => {
        setSorting((currentSorting) => {
            const nextSorting = typeof updater === "function" ? updater(currentSorting) : updater;
            return nextSorting;
        });
        resetPagination();
    };

    const sortBy = useMemo(() => {
        const currentSort = sorting[0];
        if (!currentSort || !orderSortFieldMap[currentSort.id]) return undefined;

        return {
            field: orderSortFieldMap[currentSort.id],
            direction: currentSort.desc ? "DESC" : "ASC",
        };
    }, [sorting]);

    const { data, loading } = useOrderListQuery({
        variables: {
            ...paginationState,
            search: search || undefined,
            where: status ? { status: { eq: status } } : undefined,
            sortBy,
        },
        fetchPolicy: "cache-and-network",
    });

    const orders = useMemo(() => data?.orders?.edges?.map((edge) => edge.node) || [], [data]);
    const pageInfo = data?.orders?.pageInfo;

    const columns = useMemo(() => [
        {
            accessorKey: "number",
            header: "Order ID",
            cell: ({ row }) => <span className="fw-bolder">#{row.original.number}</span>,
            enableSorting: true,
        },
        {
            accessorKey: "created",
            header: "Order Date",
            cell: ({ row }) => new Date(row.original.created).toLocaleString(),
            enableSorting: true,
        },
        {
            id: "customer",
            header: "Customer",
            cell: ({ row }) => <span className="text-capitalize">{getCustomerName(row.original)}</span>,
            enableSorting: true,
        },
        {
            id: "total",
            header: "Total",
            cell: ({ row }) => formatMoney(row.original.total?.gross),
        },
        {
            accessorKey: "paymentStatus",
            header: "Payment",
            cell: ({ row }) => getStatusTag(row.original.paymentStatus),
            enableSorting: true,
        },
        {
            accessorKey: "status",
            header: t("Status"),
            cell: ({ row }) => getStatusTag(row.original.status),
            enableSorting: true,
        },
        {
            accessorKey: "channel.name",
            header: t("Channel"),
            cell: ({ row }) => row.original.channel?.name || "-",
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <Button
                    color="link"
                    className="p-0 text-primary"
                    onClick={(event) => {
                        event.stopPropagation();
                        router.push(`/${i18Lang}/order/details/${encodeURIComponent(row.original.id)}`);
                    }}
                >
                    <RiEyeLine />
                </Button>
            ),
        },
    ], [i18Lang, router, t]);

    const handleNextPage = () => {
        if (!pageInfo?.hasNextPage) return;
        setPaginationState({ first: pageSize, after: pageInfo.endCursor, last: null, before: null });
        setPage((value) => value + 1);
    };

    const handlePreviousPage = () => {
        if (!pageInfo?.hasPreviousPage) return;
        setPaginationState({ first: null, after: null, last: pageSize, before: pageInfo.startCursor });
        setPage((value) => Math.max(1, value - 1));
    };

    return (
        <ReactDataTable
            title="Orders List"
            columns={columns}
            data={orders}
            loading={loading}
            sorting={sorting}
            onSortingChange={handleSortingChange}
            manualSorting={true}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder="Search for orders by ID, email..."
            filters={[
                {
                    id: "status",
                    value: status,
                    onChange: (value) => {
                        setStatus(value);
                        resetPagination();
                    },
                    options: [
                        { value: "", label: "All Status" },
                        { value: "UNFULFILLED", label: "Unfulfilled" },
                        { value: "PARTIALLY_FULFILLED", label: "Partially Fulfilled" },
                        { value: "FULFILLED", label: "Fulfilled" },
                        { value: "CANCELED", label: "Canceled" },
                        { value: "DRAFT", label: "Draft" },
                    ],
                },
            ]}
            onRowClick={(order) => router.push(`/${i18Lang}/order/details/${encodeURIComponent(order.id)}`)}
            pagination={{
                page,
                totalCount: data?.orders?.totalCount,
                hasNextPage: Boolean(pageInfo?.hasNextPage),
                hasPreviousPage: Boolean(pageInfo?.hasPreviousPage),
                onNextPage: handleNextPage,
                onPreviousPage: handlePreviousPage,
            }}
        />
    )
}

export default AllOrdersTable