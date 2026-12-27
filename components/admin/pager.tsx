import { Button } from "../ui/button";
export function Pager({
  page,
  total,
  set,
}: {
  page: number;
  total: number;
  set: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-3 mt-4 text-sm">
      <span>
        {total} total · Page {page} of {Math.max(1, Math.ceil(total / 8))}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={page === 1}
        onClick={() => set(page - 1)}
      >
        Back
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={page * 8 >= total}
        onClick={() => set(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}
