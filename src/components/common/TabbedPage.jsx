import { useTabParam } from '../../hooks/useTabParam';
import PageHeader from './PageHeader';
import Tabs from './Tabs';

export default function TabbedPage({ title, subtitle, tabs, actions }) {
  const [tab, setTab] = useTabParam(tabs[0].id);
  const cur = tabs.find((t) => t.id === tab) || tabs[0];
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <div className="mb-2.5 bg-white rounded-xl border border-slate-200 px-1 shadow-soft"><Tabs tabs={tabs.map(({ id, label, icon, count }) => ({ id, label, icon, count }))} value={cur.id} onChange={setTab} /></div>
      <div key={cur.id}>{cur.render()}</div>
    </div>
  );
}
