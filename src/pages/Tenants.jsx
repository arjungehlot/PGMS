import { useMemo } from 'react';
import { UserCheck, IndianRupee, LogOut, CalendarPlus, ArrowLeftRight, UserPlus, Lock } from 'lucide-react';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { addDaysStr, today } from '../utils/dates';

export default function Tenants() {
  const { s, can } = useApp(); const dr = useDrawers();
  const active = s.tenants.filter((t) => ['Active', 'Notice Period'].includes(t.status));
  const registered = s.tenants.filter((t) => t.status === 'Registered');
  const vacated = s.tenants.filter((t) => t.status === 'Vacated');
  const soon = active.filter((t) => t.expectedCheckout && t.expectedCheckout >= today() && t.expectedCheckout <= addDaysStr(today(), 45));
  const actions = (r) => [
    { label: 'Check-in', icon: UserCheck, tone: 'primary', show: r.status === 'Registered' && can('checkIn'), onClick: () => dr.workflow('checkin', { tenantId: r.id, propertyId: r.propertyId }) },
    { label: 'Collect Rent', icon: IndianRupee, tone: 'primary', show: ['Active', 'Notice Period'].includes(r.status) && can('collectRent'), onClick: () => dr.workflow('collect', { tenantId: r.id }) },
    { label: 'Change Bed', icon: ArrowLeftRight, show: ['Active', 'Notice Period'].includes(r.status), onClick: () => dr.workflow('transfer', { tenantId: r.id }) },
    { label: 'Check Out', icon: LogOut, tone: 'danger', show: ['Active', 'Notice Period'].includes(r.status) && can('checkOut'), onClick: () => dr.workflow('checkout', { tenantId: r.id }) },
  ];
  const bookingActions = (r) => [
    { label: 'Reserve Bed', icon: Lock, show: !r.bedId && !['Checked In', 'Cancelled', 'Expired'].includes(r.status), onClick: () => dr.workflow('reserveBed', { bookingId: r.id }) },
  ];
  return (
    <TabbedPage title="Tenants" subtitle="Registration, bookings, allocation, transfers and check-out"
      actions={<>
        {can('add') && <button className="btn-outline" onClick={() => dr.form('bookings')}><CalendarPlus className="w-3.5 h-3.5" />New Enquiry</button>}
        {can('checkIn') && <button className="btn-outline" onClick={() => dr.workflow('checkin')}><UserCheck className="w-3.5 h-3.5" />Check-in</button>}
        <button className="btn-outline" onClick={() => dr.workflow('transfer')}><ArrowLeftRight className="w-3.5 h-3.5" />Transfer</button>
        {can('checkOut') && <button className="btn-outline" onClick={() => dr.workflow('checkout')}><LogOut className="w-3.5 h-3.5" />Check-out</button>}
      </>}
      tabs={[
        { id: 'all', label: 'All Tenants', count: s.tenants.length, render: () => <CrudPage entityKey="tenants" addLabel="Register Tenant" rowActions={actions} /> },
        { id: 'active', label: 'Active Tenants', count: active.length, render: () => <CrudPage entityKey="tenants" rows={active} rowActions={actions} addLabel="Register Tenant" /> },
        { id: 'new', label: 'New Registrations', count: registered.length, render: () => <CrudPage entityKey="tenants" rows={registered} rowActions={actions} forceStatus addLabel="Register Tenant" /> },
        { id: 'bookings', label: 'Bookings & Enquiries', render: () => <CrudPage entityKey="bookings" rowActions={bookingActions} addLabel="New Enquiry" /> },
        { id: 'checkouts', label: 'Upcoming Check-outs', count: soon.length, render: () => <CrudPage entityKey="tenants" rows={soon} rowActions={actions} hideAdd /> },
        { id: 'history', label: 'Transfers & Check-outs', render: () => <div className="space-y-5"><div><div className="font-semibold text-ink-800 mb-2">Transfer History</div><CrudPage entityKey="transfers" /></div><div><div className="font-semibold text-ink-800 mb-2">Check-out Settlements</div><CrudPage entityKey="checkouts" rowActions={(r) => [{ label: 'Settlement Statement', icon: UserPlus, onClick: () => dr.doc('settlement', { id: r.id }) }]} /></div></div> },
        { id: 'vacated', label: 'Vacated Tenants', count: vacated.length, render: () => <CrudPage entityKey="tenants" rows={vacated} hideAdd forceStatus /> },
        { id: 'documents', label: 'Tenant Documents', render: () => <CrudPage entityKey="tenantDocuments" /> },
      ]} />
  );
}
