# Shared status update

`GlobalStatusUpdate` owns status selection, confirmation, loading, retry and success alerts. Pages provide allowed statuses and their service call. Keep permission checks in the page or action menu.

```jsx
<GlobalStatusUpdate
  details={record}
  label={record.status}
  title="Order status update"
  recordLabel={(record) => record.reference}
  options={[
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
  ]}
  onUpdate={(id, status) => orderService.updateStatus(id, status)}
  onSuccess={refreshOrders}
/>
```

For an action menu, pass `open`, `setOpen` and `hideTrigger`. An optional async `onOpen` can load the full record; return the loaded record with `id` and `status`. Returning `null` means the record was not found. The update callback must reject when the request fails.

The API runs only after confirmation. Cancel sends no request. The current status cannot be submitted again. A failed request stays in the confirmation alert for retry; a failed refresh after a successful update is reported separately.
