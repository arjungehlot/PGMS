// Single source of truth for every module: form fields, default table columns, filters, save/remove logic.
import StatusBadge from '../components/common/StatusBadge';
import { db } from '../services/dataService';
import { saveRoom, saveBed, deleteRoom } from '../services/roomService';
import { saveTenant, deleteTenant } from '../services/tenantService';
import { saveBooking } from '../services/bookingService';
import { saveInvoice } from '../services/invoiceService';
import { saveTicket } from '../services/maintenanceService';
import { saveEmployee, savePayroll, markAttendance } from '../services/staffService';
import { roomStats, invStatus, tenantOutstanding } from '../services/selectors';
import { depositBalance } from '../services/depositService';
import { getState } from '../services/dataService';
import { today, currentMonth } from '../utils/dates';
import { money } from '../utils/format';

// ---- field helpers ----
const F = (type) => (name, label, o = {}) => ({ name, label, type, ...o });
const T = F('text'), N = F('number'), D = F('date'), TA = F('textarea'), S = F('select'), M = F('multiselect'), TEL = F('tel'), EM = F('email'), FL = F('file'), CK = F('checkbox'), TM = F('time');
const list = (a) => a.map((x) => ({ value: x, label: x }));
export const payModeOpts = ({ state }) => (state.settings.paymentModes || OPTS_PAY).map((x) => ({ value: x, label: x }));
const OPTS_PAY = ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other'];

export const OPTS = {
  propType: ['Boys PG', 'Girls PG', 'Co-living', 'Family Accommodation', 'Mixed PG', 'Other'],
  roomType: ['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing', 'Custom Sharing'],
  bedStatus: ['Available', 'Reserved', 'Occupied', 'Under Maintenance', 'Blocked'],
  bookingStatus: ['New Enquiry', 'Interested', 'Reserved', 'Confirmed', 'Checked In', 'Cancelled', 'Expired'],
  tenantStatus: ['Registered', 'Active', 'Notice Period', 'Vacated'],
  payModes: ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other'],
  expCats: ['Electricity', 'Water', 'Internet', 'Food / Grocery', 'Housekeeping', 'Salary', 'Repairs', 'Maintenance', 'Rent / Lease', 'Furniture', 'Appliances', 'Cleaning Materials', 'Security', 'Marketing', 'Other Expenses'],
  issueCats: ['Electrical Problems', 'Plumbing', 'Water Supply', 'AC / Fan', 'Wi-Fi', 'Furniture', 'Cleaning', 'Bathroom', 'Pest Control', 'Security', 'Other'],
  priority: ['Low', 'Medium', 'High', 'Critical'],
  ticketStatus: ['Open', 'Assigned', 'In Progress', 'On Hold', 'Resolved', 'Closed'],
  empCats: ['Property Manager', 'Warden', 'Security Guard', 'Housekeeping', 'Cook', 'Electrician', 'Plumber', 'Maintenance Worker', 'Accountant', 'Supervisor', 'Other'],
  visitorTypes: ['Family', 'Friend', 'Delivery', 'Vendor', 'Maintenance', 'Other'],
  invCats: ['Cleaning Materials', 'Groceries', 'Electrical Items', 'Plumbing Materials', 'Furniture', 'Mattresses', 'Bedsheets', 'Kitchen Items', 'Toiletries', 'Other Consumables'],
  preventive: ['AC Servicing', 'Water Tank Cleaning', 'Pest Control', 'Electrical Inspection', 'Plumbing Inspection', 'Fire Safety Checks', 'Appliance Servicing', 'Generator Maintenance'],
  facilities: ['Wi-Fi', 'Wardrobe', 'Study Table', 'Geyser', 'Power Backup', 'Laundry Access', 'TV', 'Refrigerator'],
  idTypes: ['Aadhaar', 'PAN', 'Passport', 'Driving License', 'Voter ID', 'College ID'],
  pages: ['dashboard', 'properties', 'rooms', 'tenants', 'finance', 'maintenance', 'operations', 'visitors', 'reports', 'settings'],
};

const propOpts = ({ state }) => state.properties.map((p) => ({ value: p.id, label: p.name, hint: p.city }));
const ofProp = (arr, v) => arr.filter((x) => !v.propertyId || x.propertyId === v.propertyId);
const buildingOpts = ({ state, values }) => ofProp(state.buildings, values).map((b) => ({ value: b.id, label: b.name }));
const floorOpts = ({ state, values }) => state.floors.filter((f) => (!values.propertyId || f.propertyId === values.propertyId) && (!values.buildingId || f.buildingId === values.buildingId)).map((f) => ({ value: f.id, label: f.name }));
const roomOpts = ({ state, values, idx }) => ofProp(state.rooms, values).map((r) => ({ value: r.id, label: `Room ${r.number}`, hint: idx.pname(r.propertyId) }));
const tenantOpts = (statuses) => ({ state, values }) => ofProp(state.tenants, values).filter((t) => !statuses || statuses.includes(t.status)).map((t) => ({ value: t.id, label: t.name, hint: t.id }));
const empOpts = (designations) => ({ state, values }) => state.employees.filter((e) => (!values.propertyId || e.propertyIds.includes(values.propertyId)) && (!designations || designations.includes(e.designation))).map((e) => ({ value: e.id, label: e.name, hint: e.designation }));
const bedOpts = ({ state, values, idx }) => state.beds.filter((b) => (!values.propertyId || b.propertyId === values.propertyId) && (!values.roomId || b.roomId === values.roomId) && (b.status === 'Available' || b.id === values.bedId)).map((b) => ({ value: b.id, label: `Bed ${b.number}`, hint: `${money(b.rent)}` }));

const c = (key, header, o = {}) => ({ key, header, ...o });
const PROP = (idx) => c('propertyId', 'Property', { accessor: (r) => idx.pname(r.propertyId) });

const defaultsFrom = (fields, extra = {}) => { const d = {}; fields.forEach((f) => { if (f.type === 'section') return; d[f.name] = f.default ?? (f.type === 'multiselect' ? [] : f.type === 'checkbox' ? false : ''); }); return { ...d, ...extra }; };

const numberize = (fields, v) => { const o = { ...v }; fields.filter((f) => f.type === 'number').forEach((f) => { o[f.name] = o[f.name] === '' || o[f.name] == null ? 0 : Number(o[f.name]); }); return o; };
const stdSave = (key, fields) => (v, id) => { const d = numberize(fields, v); return id ? db.update(key, id, d) : db.insert(key, d); };

const E = {};
const entity = (key, cfg) => { const fields = cfg.fields; E[key] = { key, fields, defaults: (ctx) => defaultsFrom(fields, cfg.defaults?.(ctx) || {}), save: cfg.save || stdSave(key, fields), remove: cfg.remove || ((id) => db.remove(key, id)), ...cfg }; };

// ================= PROPERTIES =================
entity('properties', {
  singular: 'Property', plural: 'Properties', detail: 'property', duplicable: true, statusKey: 'status', statusOptions: ['Active', 'Inactive'], dateKey: 'openingDate',
  fields: [T('name', 'Property Name', { required: true, section: 'Basic Information' }), T('code', 'Property Code', { required: true }), S('type', 'Property Type', { required: true, options: list(OPTS.propType) }), S('status', 'Status', { options: list(['Active', 'Inactive']) }), T('ownerName', 'Owner Name'), T('contactPerson', 'Contact Person'), TEL('mobile', 'Mobile Number', { required: true, section: 'Contact' }), EM('email', 'Email'),
    TA('address', 'Address', { required: true, span: 2 }), T('city', 'City', { required: true }), T('state', 'State', { required: true }), T('pin', 'PIN Code'), D('openingDate', 'Opening Date', { section: 'Operations' }), N('budget', 'Monthly Operating Budget (₹)'), FL('image', 'Property Image', { span: 2 }), TA('description', 'Description', { span: 2 })],
  defaults: ({ state }) => ({ type: 'Boys PG', status: 'Active', ownerName: state.organization.owner, openingDate: today() }),
  save: (v, id) => {
    const d = numberize(E.properties.fields, v);
    if (id) return db.update('properties', id, d);
    const p = db.insert('properties', d);
    const b = db.insert('buildings', { propertyId: p.id, name: 'Main Building', code: `${p.code}-A`, floors: 1, status: 'Active' });
    db.insert('floors', { propertyId: p.id, buildingId: b.id, name: 'Ground Floor', number: 0, status: 'Active' });
    return p;
  },
  canDelete: (state, r) => (state.rooms.some((x) => x.propertyId === r.id) || state.tenants.some((x) => x.propertyId === r.id) ? 'Property has rooms/tenants. Deactivate it instead of deleting.' : null),
  columns: ({ state }) => {
    const rooms = {}, beds = {}, occ = {};
    state.rooms.forEach((r) => (rooms[r.propertyId] = (rooms[r.propertyId] || 0) + 1));
    state.beds.forEach((b) => { beds[b.propertyId] = (beds[b.propertyId] || 0) + 1; if (b.status === 'Occupied') occ[b.propertyId] = (occ[b.propertyId] || 0) + 1; });
    return [c('code', 'Code', { type: 'mono' }), c('name', 'Property', { strong: true }), c('type', 'Type'), c('city', 'City'), c('contactPerson', 'Contact'), c('mobile', 'Mobile'), c('rooms', 'Rooms', { type: 'num', accessor: (r) => rooms[r.id] || 0 }), c('beds', 'Beds', { type: 'num', accessor: (r) => beds[r.id] || 0 }), c('occ', 'Occupancy', { type: 'pct', accessor: (r) => (beds[r.id] ? ((occ[r.id] || 0) / beds[r.id]) * 100 : 0) }), c('budget', 'Budget', { type: 'money' }), c('openingDate', 'Opened', { type: 'date' }), c('status', 'Status', { type: 'badge' }), c('description', 'Description', { type: 'longtext', mobile: false })];
  },
  expand: (r) => <div><b>{r.name}</b> — {r.address}, {r.city}, {r.state} {r.pin}. {r.description}</div>,
  searchFields: ['name', 'code', 'city', 'contactPerson', 'mobile', 'id'],
});

entity('buildings', {
  singular: 'Building', plural: 'Buildings', statusKey: 'status', statusOptions: ['Active', 'Inactive'],
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), T('name', 'Building Name', { required: true }), T('code', 'Building Code', { required: true }), N('floors', 'Number of Floors', { required: true, min: 1 }), S('status', 'Status', { options: list(['Active', 'Inactive']) })],
  defaults: () => ({ status: 'Active', floors: 1 }),
  canDelete: (state, r) => (state.rooms.some((x) => x.buildingId === r.id) ? 'Building has rooms – remove or move them first.' : null),
  columns: ({ idx, state }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('name', 'Building', { strong: true }), c('code', 'Code', { type: 'mono' }), c('floors', 'Floors', { type: 'num', accessor: (r) => state.floors.filter((f) => f.buildingId === r.id).length }), c('rooms', 'Rooms', { type: 'num', accessor: (r) => state.rooms.filter((x) => x.buildingId === r.id).length }), c('capacity', 'Capacity (Beds)', { type: 'num', accessor: (r) => state.beds.filter((b) => idx.room[b.roomId]?.buildingId === r.id).length }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name', 'code', 'id'],
});
entity('floors', {
  singular: 'Floor', plural: 'Floors', statusKey: 'status', statusOptions: ['Active', 'Inactive'],
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), S('buildingId', 'Building', { required: true, options: buildingOpts }), T('name', 'Floor Name', { required: true }), N('number', 'Floor Number', { required: true }), S('status', 'Status', { options: list(['Active', 'Inactive']) })],
  defaults: () => ({ status: 'Active' }),
  canDelete: (state, r) => (state.rooms.some((x) => x.floorId === r.id) ? 'Floor has rooms – remove them first.' : null),
  columns: ({ idx, state }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('building', 'Building', { accessor: (r) => idx.building[r.buildingId]?.name }), c('name', 'Floor', { strong: true }), c('number', 'Number', { type: 'num' }), c('rooms', 'Rooms', { type: 'num', accessor: (r) => state.rooms.filter((x) => x.floorId === r.id).length }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name', 'id'],
});
entity('propertyDocuments', {
  singular: 'Property Document', plural: 'Property Documents', statusKey: 'status', statusOptions: ['Valid', 'Expired'], dateKey: 'expiryDate',
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), T('name', 'Document Name', { required: true }), T('number', 'Document Number'), D('issueDate', 'Issue Date'), D('expiryDate', 'Expiry Date', { required: true }), FL('file', 'Attachment', { span: 2 })],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('name', 'Document', { strong: true }), c('number', 'Number'), c('issueDate', 'Issued', { type: 'date' }), c('expiryDate', 'Expires', { type: 'date' }), c('status', 'Status', { type: 'badge', accessor: (r) => (r.expiryDate < today() ? 'Expired' : 'Valid') })],
  searchFields: ['name', 'number', 'id'],
});

// ================= ROOMS =================
entity('rooms', {
  singular: 'Room', plural: 'Rooms', detail: 'room', duplicable: true, statusKey: 'status', statusOptions: ['Active', 'Under Maintenance'],
  fields: [S('propertyId', 'Property', { required: true, options: propOpts, section: 'Location' }), S('buildingId', 'Building', { required: true, options: buildingOpts }), S('floorId', 'Floor', { required: true, options: floorOpts }), T('number', 'Room Number', { required: true }), S('type', 'Room Type', { required: true, options: list(OPTS.roomType), section: 'Capacity & Pricing' }), N('capacity', 'Total Beds', { min: 1, max: 12, show: (v) => v.type === 'Custom Sharing', required: true }), N('rent', 'Monthly Rent per Bed (₹)', { required: true, min: 1 }), N('deposit', 'Security Deposit (₹)', { required: true }),
    S('ac', 'AC / Non-AC', { options: list(['AC', 'Non-AC']), section: 'Features' }), S('bathroom', 'Bathroom', { options: list(['Attached', 'Common']) }), S('balcony', 'Balcony', { options: list(['Yes', 'No']) }), S('furnishing', 'Furnishing', { options: list(['Fully Furnished', 'Semi Furnished', 'Unfurnished']) }), M('facilities', 'Room Facilities', { options: list(OPTS.facilities), span: 2 }), S('status', 'Room Status', { options: list(['Active', 'Under Maintenance']) }), TA('description', 'Description', { span: 2 })],
  defaults: () => ({ type: 'Double Sharing', ac: 'Non-AC', bathroom: 'Attached', balcony: 'No', furnishing: 'Semi Furnished', status: 'Active', facilities: ['Wi-Fi', 'Wardrobe'] }),
  save: (v, id) => saveRoom(v, id), remove: (id) => deleteRoom(id),
  canDelete: (state, r) => (state.beds.some((b) => b.roomId === r.id && ['Occupied', 'Reserved'].includes(b.status)) ? 'Room has occupied/reserved beds.' : null),
  columns: ({ idx }) => [c('id', 'Room ID', { type: 'mono' }), PROP(idx), c('building', 'Building', { accessor: (r) => idx.building[r.buildingId]?.name }), c('floor', 'Floor', { accessor: (r) => idx.floor[r.floorId]?.name }), c('number', 'Room No.', { strong: true }), c('type', 'Type'), c('beds', 'Beds', { type: 'num', accessor: (r) => roomStats(r, idx).total }), c('occupied', 'Occupied', { type: 'num', accessor: (r) => roomStats(r, idx).occupied }), c('available', 'Available', { type: 'num', accessor: (r) => roomStats(r, idx).available }), c('rent', 'Rent/Bed', { type: 'money' }), c('deposit', 'Deposit', { type: 'money' }), c('ac', 'AC'), c('bathroom', 'Bathroom', { mobile: false }), c('status', 'Status', { type: 'badge', accessor: (r) => roomStats(r, idx).status })],
  expand: (r) => <div>{(Array.isArray(r.facilities) ? r.facilities.join(', ') : r.facilities) || 'No facilities listed'} • {r.furnishing} • Balcony: {r.balcony}. {r.description}</div>,
  searchFields: ['number', 'type', 'id'],
});
entity('beds', {
  singular: 'Bed', plural: 'Beds', detail: 'bed', statusKey: 'status', statusOptions: OPTS.bedStatus,
  fields: [S('roomId', 'Room', { required: true, options: ({ state, idx }) => state.rooms.map((r) => ({ value: r.id, label: `${idx.pname(r.propertyId)} • Room ${r.number}` })) }), T('number', 'Bed Number', { required: true, placeholder: '101-A' }), N('rent', 'Monthly Rent (₹)', { required: true, min: 1 }), N('deposit', 'Security Deposit (₹)', { required: true }), S('status', 'Availability Status', { required: true, options: list(OPTS.bedStatus.filter((s) => s !== 'Occupied')), hint: 'Use Check-in to occupy a bed' })],
  defaults: () => ({ status: 'Available' }),
  save: (v, id) => saveBed(v, id),
  canDelete: (state, r) => (r.status === 'Occupied' || r.status === 'Reserved' ? 'Bed is in use.' : null),
  columns: ({ idx }) => [c('id', 'Bed ID', { type: 'mono' }), PROP(idx), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('number', 'Bed', { strong: true }), c('rent', 'Rent', { type: 'money' }), c('deposit', 'Deposit', { type: 'money' }), c('tenant', 'Current Tenant', { accessor: (r) => (r.tenantId ? idx.tname(r.tenantId) : '') }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['number', 'id'],
});
entity('roomTypes', {
  singular: 'Room Category', plural: 'Room Categories', statusKey: 'status', statusOptions: ['Active', 'Inactive'],
  fields: [T('name', 'Category Name', { required: true }), N('capacity', 'Beds per Room', { required: true, min: 1 }), N('baseRent', 'Base Rent per Bed (₹)', { required: true }), S('status', 'Status', { options: list(['Active', 'Inactive']) })],
  defaults: () => ({ status: 'Active' }),
  columns: ({ state }) => [c('id', 'ID', { type: 'mono' }), c('name', 'Category', { strong: true }), c('capacity', 'Beds / Room', { type: 'num' }), c('baseRent', 'Base Rent', { type: 'money' }), c('rooms', 'Rooms', { type: 'num', accessor: (r) => state.rooms.filter((x) => x.type === r.name).length }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name'],
});
entity('allocations', {
  singular: 'Allocation', plural: 'Allocations', readonly: true, statusKey: 'status', statusOptions: ['Active', 'Ended'], dateKey: 'fromDate', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('bed', 'Bed', { accessor: (r) => idx.bnum(r.bedId) }), c('type', 'Type', { type: 'badge' }), c('fromDate', 'From', { type: 'date' }), c('toDate', 'To', { type: 'date' }), c('rent', 'Rent', { type: 'money' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['id', 'tenantId'],
});
entity('transfers', {
  singular: 'Transfer', plural: 'Transfers', readonly: true, dateKey: 'date', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), c('from', 'Previous', { accessor: (r) => `${idx.rnum(r.previousRoomId)} / ${idx.bnum(r.previousBedId)}` }), c('to', 'New', { accessor: (r) => `${idx.rnum(r.newRoomId)} / ${idx.bnum(r.newBedId)}` }), c('date', 'Date', { type: 'date' }), c('rentAdjustment', 'Rent Adj.', { type: 'money' }), c('reason', 'Reason', { type: 'longtext' })],
  searchFields: ['id', 'reason'],
});
entity('checkouts', {
  singular: 'Check-out', plural: 'Check-outs', readonly: true, statusKey: 'settlementStatus', statusOptions: ['Pending', 'Settled'], dateKey: 'checkoutDate', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('checkoutDate', 'Date', { type: 'date' }), c('outstandingRent', 'Dues', { type: 'money' }), c('damages', 'Damages', { type: 'money' }), c('depositHeld', 'Deposit Held', { type: 'money' }), c('refundable', 'Refundable', { type: 'money' }), c('settlementStatus', 'Settlement', { type: 'badge' })],
  searchFields: ['id'],
});

// ================= TENANTS =================
entity('tenants', {
  singular: 'Tenant', plural: 'Tenants', detail: 'tenant', statusKey: 'status', statusOptions: OPTS.tenantStatus, dateKey: 'joiningDate',
  fields: [T('name', 'Tenant Name', { required: true, section: 'Personal Details' }), S('gender', 'Gender', { required: true, options: list(['Male', 'Female', 'Other']) }), D('dob', 'Date of Birth'), FL('photo', 'Profile Photo'), TEL('mobile', 'Mobile Number', { required: true, section: 'Contact' }), TEL('altMobile', 'Alternate Mobile'), EM('email', 'Email'), T('emergencyContact', 'Emergency Contact'),
    T('guardianName', 'Father / Guardian Name', { section: 'Guardian & Address' }), TEL('guardianMobile', 'Guardian Mobile'), TA('permanentAddress', 'Permanent Address', { span: 2 }), TA('currentAddress', 'Current Address', { span: 2 }), T('city', 'City'), T('state', 'State'), T('pin', 'PIN Code'),
    T('occupation', 'Occupation', { section: 'Work / Study' }), T('company', 'Company / College'), S('idType', 'ID Proof Type', { required: true, options: list(OPTS.idTypes), section: 'Identity' }), T('idNumber', 'ID Proof Number', { required: true }), FL('idDocument', 'ID Document Attachment', { span: 2 }),
    S('propertyId', 'Property', { required: true, options: propOpts, section: 'Stay Details', disabled: (v) => ['Active', 'Notice Period', 'Vacated'].includes(v.status), hint: 'Room & bed are assigned via Check-in' }), D('joiningDate', 'Expected Joining Date'), D('expectedCheckout', 'Expected Check-out'), N('rent', 'Monthly Rent (₹)'), N('deposit', 'Security Deposit (₹)'), D('agreementStart', 'Agreement Start'), D('agreementEnd', 'Agreement End')],
  defaults: () => ({ joiningDate: today(), idType: 'Aadhaar', status: 'Registered' }),
  save: (v, id) => saveTenant(numberize(E.tenants.fields, v), id), remove: (id) => deleteTenant(id),
  canDelete: (state, r) => (r.status !== 'Registered' ? 'Allocated/vacated tenant records are preserved for history.' : null),
  columns: ({ idx, state }) => [c('id', 'Tenant ID', { type: 'mono' }), c('name', 'Tenant Name', { strong: true }), c('mobile', 'Mobile'), PROP(idx), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('bed', 'Bed', { accessor: (r) => idx.bnum(r.bedId) }), c('joiningDate', 'Joined', { type: 'date' }), c('rent', 'Monthly Rent', { type: 'money' }), c('deposit', 'Deposit', { type: 'money', mobile: false }), c('pending', 'Pending', { type: 'money', accessor: (r) => tenantOutstanding(state, r.id), render: (r, v) => <span className={v > 0 ? 'text-rose-600 font-medium' : 'text-ink-400'}>{money(v)}</span> }), c('status', 'Status', { type: 'badge' })],
  expand: (r) => <div className="grid grid-cols-2 md:grid-cols-4 gap-3"><div><b>Occupation:</b> {r.occupation || '—'} @ {r.company || '—'}</div><div><b>Guardian:</b> {r.guardianName || '—'} ({r.guardianMobile || '—'})</div><div><b>Email:</b> {r.email || '—'}</div><div><b>Address:</b> {r.permanentAddress || '—'}, {r.city}</div></div>,
  searchFields: ['name', 'mobile', 'id', 'email', 'idNumber'],
});
entity('tenantDocuments', {
  singular: 'Tenant Document', plural: 'Tenant Documents', statusKey: 'status', statusOptions: ['Verified', 'Pending', 'Rejected'], dateKey: 'uploadedOn',
  fields: [S('tenantId', 'Tenant', { required: true, options: tenantOpts() }), S('type', 'Document Type', { required: true, options: list([...OPTS.idTypes, 'Agreement', 'Police Verification', 'Photo']) }), T('number', 'Document Number'), D('uploadedOn', 'Uploaded On'), S('status', 'Verification', { options: list(['Verified', 'Pending', 'Rejected']) }), FL('file', 'Attachment')],
  defaults: () => ({ uploadedOn: today(), status: 'Pending' }),
  save: (v, id) => { const t = db; const rec = { ...v }; const tenant = E._state?.().tenants.find((x) => x.id === v.tenantId); rec.propertyId = tenant?.propertyId || ''; return id ? db.update('tenantDocuments', id, rec) : db.insert('tenantDocuments', rec); },
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), PROP(idx), c('type', 'Document'), c('number', 'Number'), c('uploadedOn', 'Uploaded', { type: 'date' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['number', 'type', 'tenantId'],
});
entity('bookings', {
  singular: 'Booking', plural: 'Bookings', detail: 'booking', duplicable: true, statusKey: 'status', statusOptions: OPTS.bookingStatus, dateKey: 'enquiryDate',
  fields: [D('enquiryDate', 'Enquiry Date', { required: true, section: 'Enquiry' }), S('status', 'Booking Status', { required: true, options: list(OPTS.bookingStatus.filter((s) => s !== 'Checked In')) }), T('name', 'Tenant Name', { required: true }), TEL('mobile', 'Mobile Number', { required: true }),
    S('propertyId', 'Property', { required: true, options: propOpts, section: 'Preference' }), S('roomType', 'Room Type', { options: list(OPTS.roomType) }), S('roomId', 'Preferred Room', { options: roomOpts }), S('bedId', 'Preferred Bed', { options: bedOpts, hint: 'Choosing a bed with status Reserved/Confirmed holds it' }), D('expectedCheckin', 'Expected Check-in', { required: true }), D('expectedCheckout', 'Expected Check-out'),
    N('rent', 'Monthly Rent (₹)', { section: 'Pricing' }), N('deposit', 'Security Deposit (₹)'), N('advance', 'Advance Booking Amount (₹)'), S('assignedEmployee', 'Assigned Employee', { options: empOpts() }), TA('remarks', 'Remarks', { span: 2 })],
  defaults: () => ({ enquiryDate: today(), status: 'New Enquiry', expectedCheckin: today() }),
  save: (v, id) => saveBooking(v, id),
  canDelete: (state, r) => (r.status === 'Checked In' ? 'Checked-in bookings are kept for history.' : null),
  columns: ({ idx }) => [c('id', 'Booking ID', { type: 'mono' }), c('enquiryDate', 'Enquiry', { type: 'date' }), c('name', 'Tenant', { strong: true }), c('mobile', 'Mobile'), PROP(idx), c('roomType', 'Room Type'), c('room', 'Room / Bed', { accessor: (r) => (r.bedId ? `${idx.rnum(r.roomId)} / ${idx.bnum(r.bedId)}` : '') }), c('expectedCheckin', 'Check-in', { type: 'date' }), c('rent', 'Rent', { type: 'money' }), c('advance', 'Advance', { type: 'money' }), c('status', 'Status', { type: 'badge' }), c('remarks', 'Remarks', { type: 'longtext', mobile: false })],
  searchFields: ['name', 'mobile', 'id'],
});

// ================= FINANCE =================
entity('rentStructures', {
  singular: 'Rent Structure', plural: 'Rent Structures', statusKey: 'status', statusOptions: ['Active', 'Inactive'],
  fields: [T('name', 'Structure Name', { required: true }), S('propertyId', 'Property', { required: true, options: propOpts }), S('scope', 'Applies To', { required: true, options: list(['Property', 'Room', 'Bed', 'Tenant']) }),
    S('targetId', 'Target', { required: true, options: ({ state, values, idx }) => values.scope === 'Room' ? state.rooms.filter((r) => r.propertyId === values.propertyId).map((r) => ({ value: r.id, label: `Room ${r.number}` })) : values.scope === 'Bed' ? state.beds.filter((r) => r.propertyId === values.propertyId).map((r) => ({ value: r.id, label: `Bed ${r.number}` })) : values.scope === 'Tenant' ? state.tenants.filter((r) => r.propertyId === values.propertyId && r.status !== 'Vacated').map((r) => ({ value: r.id, label: r.name })) : [{ value: values.propertyId, label: idx.pname(values.propertyId) }] }),
    N('monthlyRent', 'Monthly Rent (₹)', { required: true }), N('discount', 'Discount (₹)'), N('additionalCharges', 'Additional Charges (₹)'), S('billingCycle', 'Billing Cycle', { options: list(['Monthly', 'Quarterly', 'Half-yearly', 'Custom']) }), S('status', 'Status', { options: list(['Active', 'Inactive']) })],
  defaults: () => ({ scope: 'Room', billingCycle: 'Monthly', status: 'Active' }),
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('name', 'Structure', { strong: true }), PROP(idx), c('scope', 'Scope'), c('target', 'Target', { accessor: (r) => ({ Room: idx.rnum(r.targetId), Bed: idx.bnum(r.targetId), Tenant: idx.tname(r.targetId), Property: idx.pname(r.targetId) }[r.scope]) }), c('monthlyRent', 'Rent', { type: 'money' }), c('discount', 'Discount', { type: 'money' }), c('additionalCharges', 'Add. Charges', { type: 'money' }), c('billingCycle', 'Cycle'), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name', 'id'],
});
entity('invoices', {
  singular: 'Invoice', plural: 'Invoices', detail: 'invoice', statusKey: 'status', statusOptions: ['Paid', 'Partial', 'Pending', 'Overdue'], dateKey: 'billingStart',
  fields: [S('tenantId', 'Tenant', { required: true, options: tenantOpts(['Active', 'Notice Period']), section: 'Invoice', disabled: (v) => !!v.number }), T('month', 'Billing Month', { type: 'month', required: true }), D('billingStart', 'Billing Start'), D('billingEnd', 'Billing End'), D('dueDate', 'Due Date', { required: true }),
    N('baseRent', 'Base Rent', { required: true, section: 'Charges (₹)' }), N('electricity', 'Electricity'), N('water', 'Water'), N('food', 'Food / Mess'), N('laundry', 'Laundry'), N('maintenance', 'Maintenance'), N('other', 'Other Charges'), N('discount', 'Discount')],
  defaults: () => ({ month: currentMonth(), billingStart: `${currentMonth()}-01`, dueDate: `${currentMonth()}-05` }),
  save: (v, id) => saveInvoice(numberize(E.invoices.fields, { ...v, month: v.month }), id),
  canDelete: (state, r) => (r.paid > 0 ? 'Invoice has payments recorded – reverse the receipts first.' : null),
  columns: ({ idx }) => [c('number', 'Invoice #', { type: 'mono' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('month', 'Month'), c('baseRent', 'Base Rent', { type: 'money' }), c('charges', 'Add. Charges', { type: 'money', accessor: (r) => (r.electricity || 0) + (r.water || 0) + (r.food || 0) + (r.laundry || 0) + (r.maintenance || 0) + (r.other || 0) }), c('discount', 'Discount', { type: 'money' }), c('total', 'Total', { type: 'money' }), c('paid', 'Paid', { type: 'money' }), c('outstanding', 'Outstanding', { type: 'money' }), c('dueDate', 'Due', { type: 'date' }), c('status', 'Status', { type: 'badge', accessor: (r) => invStatus(r) })],
  searchFields: ['number', 'id', 'month'],
});
entity('receipts', {
  singular: 'Receipt', plural: 'Receipts', detail: 'receipt', readonly: true, statusKey: 'type', statusOptions: ['Rent', 'Advance'], dateKey: 'date', fields: [],
  columns: ({ idx }) => [c('number', 'Receipt #', { type: 'mono' }), c('date', 'Date', { type: 'date' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), c('invoice', 'Invoice', { accessor: (r) => (r.invoiceIds?.length ? r.invoiceIds.map((i) => idx.invoice[i]?.number).filter(Boolean).join(', ') : 'Advance') }), c('amount', 'Amount', { type: 'money' }), c('mode', 'Mode'), c('reference', 'Reference', { type: 'mono' }), c('collectedBy', 'Collected By'), c('type', 'Type', { type: 'badge' })],
  searchFields: ['number', 'reference', 'id'],
});
entity('securityDeposits', {
  singular: 'Security Deposit', plural: 'Security Deposits', readonly: true, statusKey: 'status', statusOptions: ['Held', 'Refund Pending', 'Partially Refunded', 'Refunded'], dateKey: 'receivedDate', fields: [],
  columns: ({ idx }) => [c('id', 'Deposit ID', { type: 'mono' }), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), PROP(idx), c('receivedDate', 'Received', { type: 'date' }), c('amount', 'Deposit', { type: 'money' }), c('deductions', 'Deductions', { type: 'money' }), c('refunded', 'Refunded', { type: 'money' }), c('balance', 'Balance', { type: 'money', accessor: (r) => depositBalance(r) }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['id', 'tenantId'],
});
entity('depositTransactions', {
  singular: 'Deposit Transaction', plural: 'Deposit Ledger', readonly: true, statusKey: 'type', statusOptions: ['Received', 'Deduction', 'Refund', 'Adjustment'], dateKey: 'date', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), c('tenant', 'Tenant', { accessor: (r) => idx.tname(r.tenantId), strong: true }), PROP(idx), c('type', 'Type', { type: 'badge' }), c('amount', 'Amount', { type: 'money' }), c('mode', 'Mode'), c('remarks', 'Remarks', { type: 'longtext' })],
  searchFields: ['id', 'remarks'],
});
entity('expenses', {
  singular: 'Expense', plural: 'Expenses', detail: null, duplicable: true, statusKey: 'approval', statusOptions: ['Approved', 'Pending', 'Rejected'], categoryKey: 'category', categoryOptions: OPTS.expCats, dateKey: 'date',
  fields: [D('date', 'Expense Date', { required: true, section: 'Expense' }), S('propertyId', 'Property', { required: true, options: propOpts }), S('category', 'Category', { required: true, options: list(OPTS.expCats) }), N('amount', 'Amount (₹)', { required: true, min: 1 }), T('description', 'Description', { required: true, span: 2 }), T('vendor', 'Vendor'), S('mode', 'Payment Mode', { required: true, options: payModeOpts }), T('reference', 'Reference Number'), T('paidBy', 'Paid By'), S('approval', 'Approval Status', { options: list(['Approved', 'Pending', 'Rejected']) }), S('recurring', 'Recurring', { options: list(['No', 'Monthly']) }), FL('attachment', 'Attachment'), TA('remarks', 'Remarks', { span: 2 })],
  defaults: () => ({ date: today(), mode: 'Cash', approval: 'Pending', recurring: 'No', paidBy: 'Admin' }),
  columns: ({ idx }) => [c('id', 'Expense ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), PROP(idx), c('category', 'Category'), c('description', 'Description', { type: 'longtext' }), c('vendor', 'Vendor'), c('amount', 'Amount', { type: 'money' }), c('mode', 'Mode'), c('recurring', 'Recurring', { mobile: false }), c('approval', 'Approval', { type: 'badge' })],
  expand: (r) => <div><b>{r.description}</b> — Vendor: {r.vendor || '—'} • Ref: {r.reference || '—'} • Paid by {r.paidBy || '—'}. {r.remarks}</div>,
  searchFields: ['description', 'vendor', 'id', 'reference'],
});
entity('income', {
  singular: 'Other Income', plural: 'Other Income', categoryKey: 'category', categoryOptions: ['Laundry', 'Parking', 'Late Fee', 'Vending Machine', 'Penalty', 'Other'], dateKey: 'date',
  fields: [D('date', 'Date', { required: true }), S('propertyId', 'Property', { required: true, options: propOpts }), S('category', 'Category', { required: true, options: list(['Laundry', 'Parking', 'Late Fee', 'Vending Machine', 'Penalty', 'Other']) }), N('amount', 'Amount (₹)', { required: true, min: 1 }), T('description', 'Description', { span: 2 }), S('mode', 'Payment Mode', { options: payModeOpts }), T('reference', 'Reference'), TA('remarks', 'Remarks', { span: 2 })],
  defaults: () => ({ date: today(), mode: 'Cash' }),
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), PROP(idx), c('category', 'Category'), c('description', 'Description', { type: 'longtext' }), c('amount', 'Amount', { type: 'money' }), c('mode', 'Mode')],
  searchFields: ['description', 'id'],
});

// ================= MAINTENANCE =================
entity('maintenanceTickets', {
  singular: 'Ticket', plural: 'Tickets', detail: 'ticket', duplicable: false, statusKey: 'status', statusOptions: OPTS.ticketStatus, categoryKey: 'category', categoryOptions: OPTS.issueCats, dateKey: 'reportedDate',
  fields: [S('propertyId', 'Property', { required: true, options: propOpts, section: 'Complaint' }), S('tenantId', 'Tenant', { options: tenantOpts(['Active', 'Notice Period']) }), S('roomId', 'Room', { options: roomOpts }), S('category', 'Issue Category', { required: true, options: list(OPTS.issueCats) }), S('priority', 'Priority', { required: true, options: list(OPTS.priority) }), D('reportedDate', 'Reported Date', { required: true }), TA('description', 'Description', { required: true, span: 2 }),
    S('assignedWorker', 'Assigned Worker', { options: empOpts(), section: 'Resolution' }), S('status', 'Status', { required: true, options: list(OPTS.ticketStatus) }), D('expectedResolution', 'Expected Resolution'), D('actualResolution', 'Actual Resolution'), N('cost', 'Cost (₹)', { hint: 'Spare parts / labour – posted to expenses on resolve' }), TA('remarks', 'Remarks', { span: 2 })],
  defaults: () => ({ priority: 'Medium', status: 'Open', reportedDate: today() }),
  save: (v, id) => saveTicket(v, id),
  columns: ({ idx }) => [c('id', 'Ticket', { type: 'mono' }), PROP(idx), c('tenant', 'Tenant', { accessor: (r) => (r.tenantId ? idx.tname(r.tenantId) : 'Common area') }), c('room', 'Room', { accessor: (r) => idx.rnum(r.roomId) }), c('category', 'Category', { strong: true }), c('priority', 'Priority', { type: 'badge' }), c('reportedDate', 'Reported', { type: 'date' }), c('worker', 'Worker', { accessor: (r) => (r.assignedWorker ? idx.ename(r.assignedWorker) : '') }), c('expectedResolution', 'Expected', { type: 'date' }), c('cost', 'Cost', { type: 'money' }), c('status', 'Status', { type: 'badge' }), c('description', 'Description', { type: 'longtext', mobile: false })],
  expand: (r) => <div><b>{r.category}:</b> {r.description} {r.remarks && <>• <i>{r.remarks}</i></>}</div>,
  searchFields: ['id', 'category', 'description'],
});
entity('preventiveMaintenance', {
  singular: 'Preventive Task', plural: 'Preventive Maintenance', statusKey: 'status', statusOptions: ['Scheduled', 'Overdue'], dateKey: 'nextDue',
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), S('task', 'Maintenance Task', { required: true, options: list(OPTS.preventive) }), N('frequencyDays', 'Frequency (days)', { required: true, min: 1 }), D('lastDone', 'Last Done'), D('nextDue', 'Next Due', { required: true }), S('assignedWorker', 'Assigned Worker', { options: empOpts() }), N('cost', 'Estimated Cost (₹)')],
  defaults: () => ({ frequencyDays: 90, status: 'Scheduled', lastDone: today() }),
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), PROP(idx), c('task', 'Task', { strong: true }), c('frequencyDays', 'Every (days)', { type: 'num' }), c('lastDone', 'Last Done', { type: 'date' }), c('nextDue', 'Next Due', { type: 'date' }), c('worker', 'Worker', { accessor: (r) => (r.assignedWorker ? idx.ename(r.assignedWorker) : '') }), c('cost', 'Est. Cost', { type: 'money' }), c('status', 'Status', { type: 'badge', accessor: (r) => (r.nextDue < today() ? 'Overdue' : 'Scheduled') })],
  searchFields: ['task', 'id'],
});
entity('maintenanceHistory', {
  singular: 'History', plural: 'Maintenance History', readonly: true, dateKey: 'date', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), PROP(idx), c('ticketId', 'Ticket', { type: 'mono' }), c('action', 'Action', { strong: true }), c('by', 'By')],
  searchFields: ['ticketId', 'action'],
});

// ================= STAFF =================
entity('employees', {
  singular: 'Employee', plural: 'Employees', detail: 'employee', statusKey: 'status', statusOptions: ['Active', 'Inactive', 'On Leave'], categoryKey: 'designation', categoryOptions: OPTS.empCats, dateKey: 'joiningDate',
  fields: [T('name', 'Name', { required: true, section: 'Personal' }), FL('photo', 'Photo'), TEL('mobile', 'Mobile', { required: true }), TEL('altMobile', 'Alternate Mobile'), EM('email', 'Email'), T('emergencyContact', 'Emergency Contact'), TA('address', 'Address', { span: 2 }), T('idProof', 'ID Proof'),
    S('designation', 'Designation', { required: true, options: list(OPTS.empCats), section: 'Employment' }), T('department', 'Department'), D('joiningDate', 'Joining Date', { required: true }), S('salaryType', 'Salary Type', { options: list(['Monthly', 'Daily', 'Hourly']) }), N('salary', 'Monthly Salary (₹)', { required: true }), S('status', 'Status', { options: list(['Active', 'Inactive', 'On Leave']) }), M('propertyIds', 'Assigned Properties', { required: true, options: propOpts, span: 2 })],
  defaults: () => ({ salaryType: 'Monthly', status: 'Active', joiningDate: today() }),
  save: (v, id) => saveEmployee(numberize(E.employees.fields, v), id),
  canDelete: (state, r) => (state.maintenanceTickets.some((t) => t.assignedWorker === r.id) ? 'Employee has maintenance history – mark Inactive instead.' : null),
  columns: ({ idx }) => [c('id', 'Emp ID', { type: 'mono' }), c('name', 'Name', { strong: true }), c('designation', 'Designation'), c('department', 'Department'), c('mobile', 'Mobile'), c('properties', 'Properties', { accessor: (r) => r.propertyIds.map((p) => idx.property[p]?.code).join(', ') }), c('joiningDate', 'Joined', { type: 'date' }), c('salary', 'Salary', { type: 'money' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name', 'mobile', 'id', 'designation'],
});
entity('employeeAttendance', {
  singular: 'Attendance', plural: 'Attendance', statusKey: 'status', statusOptions: ['Present', 'Absent', 'Half Day', 'Leave'], dateKey: 'date',
  fields: [S('employeeId', 'Employee', { required: true, options: empOpts() }), D('date', 'Date', { required: true }), S('status', 'Attendance Status', { required: true, options: list(['Present', 'Absent', 'Half Day', 'Leave']) }), TM('checkIn', 'Check-in'), TM('checkOut', 'Check-out')],
  defaults: () => ({ date: today(), status: 'Present', checkIn: '09:00', checkOut: '18:00' }),
  save: (v, id) => markAttendance(v),
  columns: ({ idx }) => [c('date', 'Date', { type: 'date' }), c('employee', 'Employee', { accessor: (r) => idx.ename(r.employeeId), strong: true }), PROP(idx), c('checkIn', 'Check-in'), c('checkOut', 'Check-out'), c('hours', 'Hours', { type: 'num1' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['employeeId', 'date'],
});
entity('payroll', {
  singular: 'Payroll', plural: 'Salary', statusKey: 'status', statusOptions: ['Pending', 'Paid'], dateKey: 'paymentDate',
  fields: [S('employeeId', 'Employee', { required: true, options: empOpts() }), T('month', 'Salary Month', { type: 'month', required: true }), N('basic', 'Basic Salary (₹)', { required: true }), N('allowances', 'Allowances (₹)'), N('deductions', 'Deductions (₹)'), N('advance', 'Advance (₹)'), S('status', 'Payment Status', { options: list(['Pending', 'Paid']) }), D('paymentDate', 'Payment Date')],
  defaults: () => ({ month: currentMonth(), status: 'Pending' }),
  save: (v, id) => savePayroll(v, id),
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('month', 'Month'), c('employee', 'Employee', { accessor: (r) => idx.ename(r.employeeId), strong: true }), PROP(idx), c('basic', 'Basic', { type: 'money' }), c('allowances', 'Allowances', { type: 'money' }), c('deductions', 'Deductions', { type: 'money' }), c('advance', 'Advance', { type: 'money' }), c('net', 'Net Salary', { type: 'money' }), c('paymentDate', 'Paid On', { type: 'date' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['id', 'month'],
});
entity('leaves', {
  singular: 'Leave', plural: 'Leave', statusKey: 'status', statusOptions: ['Pending', 'Approved', 'Rejected'], dateKey: 'from',
  fields: [S('employeeId', 'Employee', { required: true, options: empOpts() }), S('type', 'Leave Type', { required: true, options: list(['Casual', 'Sick', 'Paid', 'Unpaid']) }), D('from', 'From', { required: true }), D('to', 'To', { required: true }), S('status', 'Status', { options: list(['Pending', 'Approved', 'Rejected']) }), TA('reason', 'Reason', { span: 2 })],
  defaults: () => ({ from: today(), to: today(), status: 'Pending', type: 'Casual' }),
  save: (v, id) => { const e = E._state?.().employees.find((x) => x.id === v.employeeId); const rec = { ...v, propertyId: e?.propertyIds[0] || '' }; return id ? db.update('leaves', id, rec) : db.insert('leaves', rec); },
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('employee', 'Employee', { accessor: (r) => idx.ename(r.employeeId), strong: true }), PROP(idx), c('type', 'Type'), c('from', 'From', { type: 'date' }), c('to', 'To', { type: 'date' }), c('reason', 'Reason', { type: 'longtext' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['id', 'reason'],
});
entity('tasks', {
  singular: 'Task', plural: 'Work Assignments', statusKey: 'status', statusOptions: ['Pending', 'In Progress', 'Completed'], dateKey: 'dueDate',
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), S('employeeId', 'Employee', { required: true, options: empOpts() }), T('title', 'Task Title', { required: true, span: 2 }), TA('description', 'Description', { span: 2 }), D('assignedDate', 'Assigned Date'), D('dueDate', 'Due Date', { required: true }), S('priority', 'Priority', { options: list(['Low', 'Medium', 'High']) }), S('status', 'Status', { options: list(['Pending', 'In Progress', 'Completed']) }), TA('completionNotes', 'Completion Notes', { span: 2 })],
  defaults: () => ({ assignedDate: today(), dueDate: today(), priority: 'Medium', status: 'Pending' }),
  columns: ({ idx }) => [c('id', 'Task ID', { type: 'mono' }), PROP(idx), c('employee', 'Employee', { accessor: (r) => idx.ename(r.employeeId) }), c('title', 'Task', { strong: true }), c('assignedDate', 'Assigned', { type: 'date' }), c('dueDate', 'Due', { type: 'date' }), c('priority', 'Priority', { type: 'badge' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['title', 'id'],
});
entity('employeeAssignments', {
  singular: 'Assignment', plural: 'Property Assignments',
  fields: [S('employeeId', 'Employee', { required: true, options: empOpts() }), S('propertyId', 'Property', { required: true, options: propOpts }), T('role', 'Role at Property'), D('assignedOn', 'Assigned On')],
  defaults: () => ({ assignedOn: today() }),
  save: (v, id) => { const e = E._state?.().employees.find((x) => x.id === v.employeeId); if (e && !e.propertyIds.includes(v.propertyId)) db.update('employees', e.id, { propertyIds: [...e.propertyIds, v.propertyId] }); return id ? db.update('employeeAssignments', id, v) : db.insert('employeeAssignments', v); },
  remove: (id) => { const a = E._state?.().employeeAssignments.find((x) => x.id === id); const e = E._state?.().employees.find((x) => x.id === a?.employeeId); if (e && e.propertyIds.length > 1) db.update('employees', e.id, { propertyIds: e.propertyIds.filter((p) => p !== a.propertyId) }); else throw new Error('An employee must keep at least one property'); db.remove('employeeAssignments', id); },
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('employee', 'Employee', { accessor: (r) => idx.ename(r.employeeId), strong: true }), c('designation', 'Designation', { accessor: (r) => idx.employee[r.employeeId]?.designation }), PROP(idx), c('role', 'Role'), c('assignedOn', 'Assigned On', { type: 'date' })],
  searchFields: ['id', 'role'],
});

// ================= VISITORS / SECURITY =================
entity('visitors', {
  singular: 'Visitor', plural: 'Visitors', categoryKey: 'type', categoryOptions: OPTS.visitorTypes, dateKey: 'entryDate', statusKey: 'state', statusOptions: ['Inside', 'Exited'],
  fields: [T('name', 'Visitor Name', { required: true, section: 'Visitor' }), TEL('mobile', 'Mobile', { required: true }), S('type', 'Visitor Type', { required: true, options: list(OPTS.visitorTypes) }), S('propertyId', 'Property', { required: true, options: propOpts }), S('tenantId', 'Tenant Being Visited', { options: tenantOpts(['Active', 'Notice Period']), section: 'Visit' }), T('roomNumber', 'Room Number'), T('purpose', 'Purpose', { span: 2 }), D('entryDate', 'Entry Date', { required: true }), TM('entryTime', 'Entry Time', { required: true }), TM('exitTime', 'Exit Time'), T('approvedBy', 'Approved By'), T('securityStaff', 'Security Staff'), TA('remarks', 'Remarks', { span: 2 })],
  defaults: () => ({ entryDate: today(), entryTime: new Date().toTimeString().slice(0, 5), type: 'Family' }),
  save: (v, id) => { const t = E._state?.().tenants.find((x) => x.id === v.tenantId); const rec = { ...v, roomNumber: v.roomNumber || (t ? E._state().rooms.find((r) => r.id === t.roomId)?.number : ''), approvedBy: v.approvedBy || t?.name || '' }; return id ? db.update('visitors', id, rec) : db.insert('visitors', rec); },
  columns: ({ idx }) => [c('id', 'Visitor ID', { type: 'mono' }), c('name', 'Visitor', { strong: true }), c('mobile', 'Mobile'), c('type', 'Type'), PROP(idx), c('tenant', 'Visiting', { accessor: (r) => (r.tenantId ? idx.tname(r.tenantId) : '') }), c('roomNumber', 'Room'), c('purpose', 'Purpose', { type: 'longtext' }), c('entryDate', 'Date', { type: 'date' }), c('entryTime', 'In'), c('exitTime', 'Out'), c('state', 'Status', { type: 'badge', accessor: (r) => (r.exitTime ? 'Exited' : 'Inside') })],
  searchFields: ['name', 'mobile', 'id', 'purpose'],
});
entity('securityIncidents', {
  singular: 'Incident', plural: 'Security Incidents', statusKey: 'status', statusOptions: ['Open', 'Investigating', 'Resolved'], dateKey: 'date',
  fields: [S('propertyId', 'Property', { required: true, options: propOpts }), D('date', 'Date', { required: true }), T('title', 'Incident Title', { required: true, span: 2 }), S('severity', 'Severity', { options: list(['Low', 'Medium', 'High']) }), S('status', 'Status', { options: list(['Open', 'Investigating', 'Resolved']) }), T('reportedBy', 'Reported By'), TA('description', 'Description', { span: 2 }), TA('action', 'Action Taken', { span: 2 })],
  defaults: () => ({ date: today(), severity: 'Medium', status: 'Open' }),
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), PROP(idx), c('title', 'Incident', { strong: true }), c('severity', 'Severity', { type: 'badge' }), c('reportedBy', 'Reported By'), c('description', 'Description', { type: 'longtext' }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['title', 'id'],
});

// ================= INVENTORY =================
entity('inventory', {
  singular: 'Inventory Item', plural: 'Inventory', categoryKey: 'category', categoryOptions: OPTS.invCats, statusKey: 'stock', statusOptions: ['In Stock', 'Low Stock'],
  fields: [T('name', 'Item Name', { required: true }), S('category', 'Category', { required: true, options: list(OPTS.invCats) }), S('propertyId', 'Property', { required: true, options: propOpts }), T('unit', 'Unit', { required: true, placeholder: 'Kg, Pcs, Litre' }), N('quantity', 'Available Quantity', { required: true }), N('minQuantity', 'Minimum Quantity', { required: true }), N('price', 'Purchase Price (₹)'), T('supplier', 'Supplier'), T('location', 'Storage Location')],
  defaults: () => ({ unit: 'Pcs' }),
  columns: ({ idx }) => [c('id', 'Item ID', { type: 'mono' }), c('name', 'Item', { strong: true }), c('category', 'Category'), PROP(idx), c('unit', 'Unit'), c('quantity', 'Available', { type: 'num' }), c('minQuantity', 'Minimum', { type: 'num' }), c('price', 'Price', { type: 'money' }), c('supplier', 'Supplier'), c('location', 'Location'), c('stock', 'Stock', { type: 'badge', accessor: (r) => (r.quantity < r.minQuantity ? 'Low Stock' : 'In Stock'), render: (r, v) => <StatusBadge value={v} tone={v === 'Low Stock' ? 'red' : 'green'} /> })],
  searchFields: ['name', 'id', 'supplier'],
});
entity('assets', {
  singular: 'Asset', plural: 'Assets', statusKey: 'condition', statusOptions: ['Good', 'Fair', 'Needs Repair'], dateKey: 'purchaseDate',
  fields: [T('name', 'Asset Name', { required: true }), S('propertyId', 'Property', { required: true, options: propOpts }), T('location', 'Room / Location'), D('purchaseDate', 'Purchase Date'), N('cost', 'Purchase Cost (₹)'), D('warrantyUntil', 'Warranty Until'), S('condition', 'Condition', { options: list(['Good', 'Fair', 'Needs Repair']) }), S('maintenanceStatus', 'Maintenance Status', { options: list(['OK', 'Service Due', 'Under Service']) })],
  defaults: () => ({ condition: 'Good', maintenanceStatus: 'OK', purchaseDate: today() }),
  columns: ({ idx }) => [c('id', 'Asset ID', { type: 'mono' }), c('name', 'Asset', { strong: true }), PROP(idx), c('location', 'Location'), c('purchaseDate', 'Purchased', { type: 'date' }), c('cost', 'Cost', { type: 'money' }), c('warrantyUntil', 'Warranty', { type: 'date' }), c('condition', 'Condition', { type: 'badge' }), c('maintenanceStatus', 'Maintenance', { type: 'badge' })],
  searchFields: ['name', 'id'],
});
entity('stockMovements', {
  singular: 'Stock Movement', plural: 'Stock Movements', readonly: true, statusKey: 'type', statusOptions: ['Inward', 'Outward', 'Transfer'], dateKey: 'date', fields: [],
  columns: ({ idx }) => [c('id', 'ID', { type: 'mono' }), c('date', 'Date', { type: 'date' }), c('item', 'Item', { accessor: (r) => idx.item[r.itemId]?.name, strong: true }), PROP(idx), c('type', 'Type', { type: 'badge' }), c('quantity', 'Qty', { type: 'num' }), c('to', 'Transferred To', { accessor: (r) => (r.toPropertyId ? idx.pname(r.toPropertyId) : '') }), c('reference', 'Reference'), c('remarks', 'Remarks', { type: 'longtext' })],
  searchFields: ['id', 'reference'],
});

// ================= SETTINGS =================
entity('users', {
  singular: 'User', plural: 'Users', statusKey: 'status', statusOptions: ['Active', 'Inactive'],
  fields: [T('name', 'Full Name', { required: true }), EM('email', 'Email', { required: true }), TEL('mobile', 'Mobile'), S('roleId', 'Role', { required: true, options: ({ state }) => state.roles.map((r) => ({ value: r.id, label: r.name })) }), S('status', 'Status', { options: list(['Active', 'Inactive']) }), M('propertyIds', 'Property Access', { options: propOpts, span: 2, hint: 'Leave empty for all properties (roles with "assigned" access need at least one)' })],
  defaults: () => ({ status: 'Active' }),
  columns: ({ state }) => [c('id', 'ID', { type: 'mono' }), c('name', 'Name', { strong: true }), c('email', 'Email'), c('mobile', 'Mobile'), c('role', 'Role', { accessor: (r) => state.roles.find((x) => x.id === r.roleId)?.name }), c('props', 'Properties', { accessor: (r) => (r.propertyIds.length ? r.propertyIds.length + ' assigned' : 'All') }), c('status', 'Status', { type: 'badge' })],
  searchFields: ['name', 'email'],
});
entity('roles', {
  singular: 'Role', plural: 'Roles & Permissions',
  fields: [T('name', 'Role Name', { required: true, span: 2 }), M('pages', 'Page-level Access', { options: OPTS.pages.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })), span: 2 }), S('propertyAccess', 'Property-wise Access', { options: [{ value: 'all', label: 'All properties' }, { value: 'assigned', label: 'Assigned properties only' }] }),
    CK('add', 'Add', { checkLabel: 'Can add records', section: 'Permissions' }), CK('edit', 'Edit', { checkLabel: 'Can edit records' }), CK('delete', 'Delete', { checkLabel: 'Can delete records' }), CK('collectRent', 'Collect', { checkLabel: 'Rent collection' }), CK('approveExpense', 'Approve', { checkLabel: 'Expense approval' }), CK('checkIn', 'Check-in', { checkLabel: 'Tenant check-in' }), CK('checkOut', 'Check-out', { checkLabel: 'Tenant check-out' }), CK('assignMaintenance', 'Assign', { checkLabel: 'Maintenance assignment' }), CK('financialReports', 'Fin', { checkLabel: 'Financial reports' })],
  defaults: () => ({ propertyAccess: 'all', pages: ['dashboard'] }),
  canDelete: (state, r) => (state.users.some((u) => u.roleId === r.id) ? 'Role is assigned to users.' : null),
  columns: () => [c('id', 'ID', { type: 'mono' }), c('name', 'Role', { strong: true }), c('pages', 'Pages', { accessor: (r) => r.pages.length + ' pages' }), c('propertyAccess', 'Property Access'), c('add', 'Add', { accessor: (r) => (r.add ? 'Yes' : 'No'), type: 'badge' }), c('edit', 'Edit', { accessor: (r) => (r.edit ? 'Yes' : 'No'), type: 'badge' }), c('delete', 'Delete', { accessor: (r) => (r.delete ? 'Yes' : 'No'), type: 'badge' }), c('collectRent', 'Collect Rent', { accessor: (r) => (r.collectRent ? 'Yes' : 'No'), type: 'badge' }), c('approveExpense', 'Approve Exp.', { accessor: (r) => (r.approveExpense ? 'Yes' : 'No'), type: 'badge' })],
  searchFields: ['name'],
});
entity('auditLogs', {
  singular: 'Audit Log', plural: 'Audit Logs', readonly: true, dateKey: 'at', fields: [],
  columns: ({ idx }) => [c('at', 'Time', { accessor: (r) => r.at.replace('T', ' ').slice(0, 16) }), c('user', 'User'), c('action', 'Action', { strong: true }), c('entity', 'Entity'), c('entityId', 'Record', { type: 'mono' }), c('property', 'Property', { accessor: (r) => (r.propertyId ? idx.pname(r.propertyId) : '') })],
  searchFields: ['action', 'entityId', 'user'],
});

export const ENTITIES = E;
E._state = getState;
