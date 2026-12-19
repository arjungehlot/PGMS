import { UserCheck, CheckCircle2, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { completePreventive } from '../services/maintenanceService';
import { addDaysStr, today } from '../utils/dates';

export default function Maintenance() {
  const { s, can } = useApp(); const dr = useDrawers();
  const T = s.maintenanceTickets;
  const open = T.filter((t) => ['Open', 'Assigned'].includes(t.status));
  const prog = T.filter((t) => ['In Progress', 'On Hold'].includes(t.status));
  const done = T.filter((t) => ['Resolved', 'Closed'].includes(t.status));
  const acts = (r) => [
    { label: 'Assign Worker', icon: UserCheck, show: !['Resolved', 'Closed'].includes(r.status) && can('assignMaintenance'), onClick: () => dr.workflow('assignTicket', { ticketId: r.id }) },
    { label: 'Mark Resolved', icon: CheckCircle2, tone: 'primary', show: !['Resolved', 'Closed'].includes(r.status), onClick: () => dr.workflow('resolveTicket', { ticketId: r.id }) },
  ];
  const upcoming = s.preventiveMaintenance.filter((p) => p.nextDue <= addDaysStr(today(), 14)).length;
  const page = (rows, forceStatus) => <CrudPage entityKey="maintenanceTickets" rows={rows} rowActions={acts} addLabel="Record Complaint" forceStatus={forceStatus} />;
  return (
    <TabbedPage title="Maintenance & Complaints" subtitle="Register, assign, track and close issues across properties" tabs={[
      { id: 'all', label: 'All Issues', count: T.length, render: () => page(T) },
      { id: 'open', label: 'Open Issues', count: open.length, render: () => page(open) },
      { id: 'progress', label: 'In Progress', count: prog.length, render: () => page(prog) },
      { id: 'resolved', label: 'Resolved', count: done.length, render: () => page(done) },
      { id: 'preventive', label: 'Preventive Maintenance', count: upcoming || undefined, render: () => <div className="space-y-2.5">{upcoming > 0 && <div className="card px-4 py-2.5 text-xs bg-amber-50 border-amber-200 text-amber-800">⚠ {upcoming} preventive tasks are overdue or due within 14 days.</div>}<CrudPage entityKey="preventiveMaintenance" addLabel="Schedule Task" rowActions={(r) => [{ label: 'Mark Done (reschedule)', icon: Wrench, tone: 'primary', onClick: () => { completePreventive(r.id); toast.success('Marked done – next due date scheduled and cost posted'); } }]} /></div> },
      { id: 'history', label: 'Maintenance History', render: () => <CrudPage entityKey="maintenanceHistory" /> },
    ]} />
  );
}
