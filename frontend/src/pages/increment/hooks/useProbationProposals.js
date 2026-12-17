import { useCallback, useMemo, useState } from "react";
import { proposalRows, totals } from "../probationFields";

// Page changes ও refresh-এর মধ্যে proposal inputs রেখে derived totals তৈরি করে।
export default function useProbationProposals(rows) {
  const [inputs, setInputs] = useState({});
  const change = useCallback((id, key, input) => {
    setInputs((current) => ({
      ...current,
      [id]: { ...current[id], [key]: input },
    }));
  }, []);
  const visible = useMemo(() => proposalRows(rows, inputs), [rows, inputs]);
  const sum = useMemo(() => totals(visible), [visible]);
  return { inputs, change, visible, sum };
}
