import { useCallback, useState } from "react";

export function useAsyncAction(onError) {
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (task) => {
      setBusy(true);
      try {
        return await task();
      } catch (err) {
        if (onError) onError(err);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [onError]
  );

  return { busy, run };
}
