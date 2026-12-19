import { useMemo } from 'react';
import { Banknote, PackagePlus, ArrowRightLeft, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import DataTable from '../components/common/DataTable';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { generatePayroll, paySalary, markAttendance } from '../services/staffService';
import { currentMonth, today } from '../utils/dates';
import { db } from '../services/dataService';

function Performance() {
  const { s, idx } = useApp(); const dr = useDrawers();
  const rows = useMemo(() => s.employees.map((e) => { const att = s.employeeAttendance.filter((a) => a.employeeId === e.id); const present = att.filter((a) => ['Present', 'Half Day'].includes(a.status)).length; const tasks = s.tasks.filter((t) => t.employeeId === e.id); const tk = s.maintenanceTickets.filter((t) => t.assignedWorker === e.id);
    return { id: e.id, name: e.name, designation: e.designation, properties: e.propertyIds.length, attendance: att.length ? (present / att.length) * 100 : 0, tasks: tasks.length, tasksDone: tasks.filter((t) => t.status === 'Completed').length, tickets: tk.length, resolved: tk.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length }; }), [s]);
  const cols = [{ key: 'id', header: 'Emp ID', type: 'mono' }, { key: 'name', header: 'Employee', strong: true }, { key: 'designation', header: 'Designation' }, { key: 'properties', header: 'Properties', type: 'num' }, { key: 'attendance', header: 'Attendance %', type: 'pct' }, { key: 'tasks', header: 'Tasks', type: 'num' }, { key: 'tasksDone', header: 'Completed', type: 'num' }, { key: 'tickets', header: 'Tickets', type: 'num' }, { key: 'resolved', header: 'Resolved', type: 'num' }];
  return <DataTable data={rows} columns={cols} onRowClick={(r) => dr.view('employee', r.id)} />;
}

export default function Operations() {
  const { s, can } = useApp(); const dr = useDrawers();
  const low = s.inventory.filter((i) => i.quantity < i.minQuantity);
  const markAll = () => { let n = 0; const t = today(); s.employees.filter((e) => e.status === 'Active').forEach((e) => { if (!s.employeeAttendance.some((a) => a.employeeId === e.id && a.date === t)) { markAttendance({ employeeId: e.id, date: t, status: 'Present', checkIn: '09:00', checkOut: '' }); n++; } }); toast.success(n ? `${n} employees marked present for today` : 'Attendance already marked for everyone'); };
  const stockBtn = (type) => <button className="btn-outline" onClick={() => dr.workflow('stock', { type })}>{type === 'Transfer' ? <ArrowRightLeft className="w-3.5 h-3.5" /> : <PackagePlus className="w-3.5 h-3.5" />}Stock {type}</button>;
  return (
    <TabbedPage title="Staff & Operations" subtitle="Employees, attendance, payroll, work assignments, inventory and assets" tabs={[
      { id: 'employees', label: 'Employees', count: s.employees.length, render: () => <CrudPage entityKey="employees" addLabel="Add Employee" /> },
      { id: 'assignments', label: 'Property Assignments', render: () => <CrudPage entityKey="employeeAssignments" addLabel="Assign to Property" /> },
      { id: 'attendance', label: 'Attendance', render: () => <CrudPage entityKey="employeeAttendance" addLabel="Mark Attendance" toolbar={can('add') && <button className="btn-outline" onClick={markAll}><UserCheck className="w-3.5 h-3.5" />Mark all present today</button>} /> },
      { id: 'salary', label: 'Salary', render: () => <CrudPage entityKey="payroll" addLabel="Add Salary Record" rowActions={(r) => [{ label: 'Pay Salary', icon: Banknote, tone: 'primary', show: r.status === 'Pending', onClick: () => { try { paySalary(r.id); toast.success('Salary paid and posted to expenses'); } catch (e) { toast.error(e.message); } } }]} toolbar={can('add') && <button className="btn-outline" onClick={() => { const m = window.prompt('Generate payroll for month (YYYY-MM):', currentMonth()); if (!m) return; const n = generatePayroll(m); toast.success(`${n} payroll records created`); }}><Banknote className="w-3.5 h-3.5" />Generate Payroll</button>} bulkActions={[{ label: 'Pay selected', run: (ids, done) => { let n = 0; ids.forEach((id) => { try { paySalary(id); n++; } catch { /* skip paid */ } }); toast.success(`${n} salaries paid`); done(); } }]} /> },
      { id: 'leave', label: 'Leave', render: () => <CrudPage entityKey="leaves" addLabel="Add Leave" /> },
      { id: 'tasks', label: 'Work Assignments', render: () => <CrudPage entityKey="tasks" addLabel="Assign Task" /> },
      { id: 'performance', label: 'Performance / Activity', render: () => <Performance /> },
      { id: 'inventory', label: 'Inventory', count: s.inventory.length, render: () => <CrudPage entityKey="inventory" addLabel="Add Item" toolbar={<>{stockBtn('Inward')}{stockBtn('Outward')}{stockBtn('Transfer')}</>} /> },
      { id: 'assets', label: 'Assets', render: () => <CrudPage entityKey="assets" addLabel="Add Asset" /> },
      { id: 'movements', label: 'Stock Movements', render: () => <CrudPage entityKey="stockMovements" toolbar={stockBtn('Transfer')} /> },
      { id: 'lowstock', label: 'Low Stock', count: low.length || undefined, render: () => <CrudPage entityKey="inventory" rows={low} hideAdd toolbar={stockBtn('Inward')} /> },
    ]} />
  );
}
