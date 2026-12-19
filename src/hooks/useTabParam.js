import { useSearchParams } from 'react-router-dom';
export function useTabParam(defaultTab) {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || defaultTab;
  const setTab = (t) => { const n = new URLSearchParams(sp); n.set('tab', t); setSp(n, { replace: true }); };
  return [tab, setTab, sp];
}
