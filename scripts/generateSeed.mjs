// Generates modular JSON seed files in src/data. Run: npm run seed
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
fs.mkdirSync(OUT, { recursive: true });

// ---- deterministic PRNG ----
let seed = 20261219;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const chance = (p) => rnd() < p;
const pad = (n, l = 3) => String(n).padStart(l, '0');

const TODAY = new Date('2026-12-19T00:00:00');
const fmt = (d) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1, 2)}-${pad(x.getDate(), 2)}`; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const ym = (d) => fmt(d).slice(0, 7);
const TODAY_S = fmt(TODAY);

const write = (name, data) => fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(data));

const FIRST_M = ['Rahul', 'Amit', 'Ankit', 'Vikas', 'Rohit', 'Sachin', 'Ashish', 'Mohit', 'Deepak', 'Pankaj', 'Shubham', 'Gaurav', 'Nitin', 'Manish', 'Aman', 'Kunal', 'Harsh', 'Saurabh', 'Abhishek', 'Vivek', 'Ravi', 'Anuj', 'Piyush', 'Lokesh'];
const FIRST_F = ['Priya', 'Neha', 'Anjali', 'Pooja', 'Shivani', 'Kritika', 'Riya', 'Shreya', 'Divya', 'Nidhi', 'Ishita', 'Tanya', 'Komal', 'Swati', 'Aarti', 'Simran', 'Pallavi', 'Nisha', 'Sakshi', 'Ananya'];
const LAST = ['Mishra', 'Sharma', 'Singh', 'Yadav', 'Gupta', 'Verma', 'Tiwari', 'Pandey', 'Dubey', 'Chauhan', 'Rawat', 'Thakur', 'Tyagi', 'Kumar', 'Jha', 'Srivastava', 'Agarwal', 'Saxena', 'Chaudhary', 'Rana', 'Bansal', 'Goel', 'Bhatt', 'Rathore'];
const COMPANIES = ['HCL Technologies', 'Adobe', 'Samsung R&D', 'Paytm', 'Sharda University', 'Galgotias University', 'JIIT Noida', 'Infosys', 'TCS', 'Wipro', 'Accenture', 'Cognizant', 'HDFC Bank', 'Capgemini', 'Tech Mahindra', 'Deloitte', 'IIT Campus', 'Amity University', 'Symbiosis', 'Amazon', 'Zomato', 'Flipkart', 'Persistent Systems'];
const OCC = ['Software Engineer', 'Student', 'Analyst', 'Designer', 'Accountant', 'Sales Executive', 'Nurse', 'Teacher', 'Consultant', 'Intern'];
const name = (g) => `${pick(g === 'Female' ? FIRST_F : FIRST_M)} ${pick(LAST)}`;
const mobile = () => `${pick(['98', '97', '99', '88', '77', '70', '91'])}${ri(10000000, 99999999)}`;

// ---- organization / settings ----
write('organization', { id: 'ORG001', name: 'Mishra PG Hospitality Pvt. Ltd.', tagline: 'Premium PG & Co-living in Noida', owner: 'Rakesh Mishra', mobile: '9810012345', email: 'accounts@mishrapg.example', address: 'A-14, Sector 62, Noida', city: 'Noida', state: 'Uttar Pradesh', pin: '201309', gstin: '09AABCM1234F1Z5', currency: '₹' });

const PROPS_DEF = [
  ['Mishra PG Sec. 61', 'S61', 'Noida', 'Uttar Pradesh', 'Boys PG', 1.2, 'Sector 61'],
  ['Mishra PG Sec. 62', 'S62', 'Noida', 'Uttar Pradesh', 'Co-living', 1.5, 'Sector 62'],
  ['Mishra PG Sec. 63', 'S63', 'Noida', 'Uttar Pradesh', 'Girls PG', 1.25, 'Sector 63'],
  ['Mishra PG Sec. 73', 'S73', 'Noida', 'Uttar Pradesh', 'Mixed PG', 1.05, 'Sector 73'],
  ['Mishra PG Sec. 75', 'S75', 'Noida', 'Uttar Pradesh', 'Boys PG', 0.95, 'Sector 75'],
  ['Mishra PG Sec. 76', 'S76', 'Noida', 'Uttar Pradesh', 'Girls PG', 1.0, 'Sector 76'],
  ['Mishra PG Sec. 105', 'S105', 'Noida', 'Uttar Pradesh', 'Co-living', 1.0, 'Sector 105'],
  ['Mishra PG Sec. 110', 'S110', 'Noida', 'Uttar Pradesh', 'Mixed PG', 0.9, 'Sector 110'],
  ['Mishra PG Sec. 119', 'S119', 'Noida', 'Uttar Pradesh', 'Boys PG', 1.1, 'Sector 119'],
  ['Mishra PG Sec. 137', 'S137', 'Noida', 'Uttar Pradesh', 'Girls PG', 0.95, 'Sector 137'],
];
const PIN = { 'Sector 61': '201301', 'Sector 62': '201309', 'Sector 63': '201301', 'Sector 73': '201301', 'Sector 75': '201301', 'Sector 76': '201301', 'Sector 105': '201304', 'Sector 110': '201305', 'Sector 119': '201301', 'Sector 137': '201305' };

const properties = [], buildings = [], floors = [], rooms = [], beds = [];
const SHARE = [['Single Sharing', 1, 11000], ['Double Sharing', 2, 8000], ['Triple Sharing', 3, 6500], ['Four Sharing', 4, 5500]];
const FAC = ['Wi-Fi', 'Wardrobe', 'Study Table', 'Geyser', 'Power Backup', 'Laundry Access'];

PROPS_DEF.forEach(([pname, code, city, state, type, mult, area], pi) => {
  const pid = `PRP${pad(pi + 1)}`;
  const nB = pi % 3 === 0 ? 2 : 1;
  properties.push({ id: pid, code, name: pname, type, image: null, ownerName: 'Rakesh Mishra', contactPerson: name('Male'), mobile: mobile(), email: `${code.toLowerCase()}@mishrapg.example`, address: `${pick(['A', 'B', 'C', 'D'])}-${ri(10, 99)}, ${area}`, city, state, pin: PIN[area], openingDate: fmt(addMonths(TODAY, -ri(18, 60))), budget: Math.round(ri(150, 400) * mult) * 1000, status: pi === 9 ? 'Active' : 'Active', description: `${type} in ${area}, ${city} with modern amenities, 24x7 security and home-style food.` });
  let roomNo = 0;
  for (let b = 0; b < nB; b++) {
    const bid = `BLD${pad(pi * 3 + b + 1)}`;
    const nF = 3;
    buildings.push({ id: bid, propertyId: pid, name: nB > 1 ? `Block ${String.fromCharCode(65 + b)}` : 'Main Building', code: `${code}-${String.fromCharCode(65 + b)}`, floors: nF, status: 'Active' });
    for (let f = 0; f < nF; f++) {
      const fid = `FLR${pad(pi * 10 + b * 3 + f + 1, 4)}`;
      floors.push({ id: fid, propertyId: pid, buildingId: bid, name: f === 0 ? 'Ground Floor' : `Floor ${f}`, number: f, status: 'Active' });
      const perFloor = nB > 1 ? 2 : 4;
      for (let r = 0; r < perFloor; r++) {
        roomNo++;
        const rid = `RM${pad(pi + 1, 2)}${pad(rooms.length + 1, 4)}`;
        const sh = SHARE[ri(0, 3)];
        const ac = chance(0.45);
        const rent = Math.round((sh[2] * mult + (ac ? 1500 : 0)) / 100) * 100;
        const num = `${f + 1}${pad(r + 1 + b * 4, 2)}`;
        const rStatus = chance(0.05) ? 'Under Maintenance' : 'Active';
        rooms.push({ id: rid, propertyId: pid, buildingId: bid, floorId: fid, number: num, type: sh[0], capacity: sh[1], rent, deposit: rent * 2, ac: ac ? 'AC' : 'Non-AC', bathroom: chance(0.7) ? 'Attached' : 'Common', balcony: chance(0.3) ? 'Yes' : 'No', furnishing: pick(['Fully Furnished', 'Semi Furnished']), facilities: FAC.slice(0, ri(3, 6)), status: rStatus, description: `${sh[0]} ${ac ? 'AC' : 'Non-AC'} room on ${f === 0 ? 'ground' : 'floor ' + f}.` });
        for (let k = 0; k < sh[1]; k++) {
          beds.push({ id: `BED${pad(beds.length + 1, 5)}`, propertyId: pid, roomId: rid, number: `${num}-${String.fromCharCode(65 + k)}`, rent, deposit: rent * 2, tenantId: null, status: rStatus === 'Under Maintenance' ? 'Under Maintenance' : 'Available' });
        }
      }
    }
  }
});
// 3 extra rooms in each property's first building for >100 rooms w/ different mixes
properties.forEach((p, i) => { p.totalBuildings = buildings.filter((b) => b.propertyId === p.id).length; });

const roomById = Object.fromEntries(rooms.map((r) => [r.id, r]));
const orgRooms = rooms.length;

// ---- tenants / allocations / bookings ----
const tenants = [], allocations = [], bookings = [], tenantDocuments = [];
let tn = 0;
const mkTenant = (bed, status, joinOffsetDays) => {
  const room = roomById[bed.roomId];
  const prop = properties.find((p) => p.id === bed.propertyId);
  const gender = prop.type === 'Girls PG' ? 'Female' : prop.type === 'Boys PG' ? 'Male' : chance(0.5) ? 'Male' : 'Female';
  const nm = name(gender);
  tn++;
  const id = `TEN${pad(tn, 4)}`;
  const join = addDays(TODAY, -joinOffsetDays);
  const t = {
    id, name: nm, gender, dob: fmt(addDays(TODAY, -ri(19, 35) * 365 - ri(0, 300))), mobile: mobile(), altMobile: chance(0.4) ? mobile() : '', email: `${nm.toLowerCase().replace(/ /g, '.')}${tn}@mail.example`,
    guardianName: `${pick(FIRST_M)} ${nm.split(' ')[1]}`, guardianMobile: mobile(), permanentAddress: `${ri(1, 300)}, ${pick(['Civil Lines', 'Station Road', 'Gandhi Nagar', 'Nehru Colony', 'Model Town'])}`, currentAddress: `${prop.name}, ${prop.address}`,
    city: pick(['Lucknow', 'Kanpur', 'Varanasi', 'Gorakhpur', 'Agra', 'Meerut', 'Bareilly', 'Patna', 'Jaipur', 'Dehradun']), state: 'India', pin: String(ri(200000, 300000)), occupation: pick(OCC), company: pick(COMPANIES),
    emergencyContact: mobile(), idType: pick(['Aadhaar', 'PAN', 'Passport', 'Driving License']), idNumber: String(ri(100000000000, 999999999999)), photo: null,
    propertyId: bed.propertyId, roomId: bed.roomId, bedId: bed.id, joiningDate: fmt(join), expectedCheckout: fmt(addMonths(join, ri(6, 18))), rent: bed.rent, deposit: bed.deposit,
    agreementStart: fmt(join), agreementEnd: fmt(addMonths(join, 11)), status,
  };
  tenants.push(t);
  tenantDocuments.push({ id: `TDC${pad(tn, 4)}`, tenantId: id, propertyId: bed.propertyId, type: t.idType + ' Card', number: t.idNumber, uploadedOn: t.joiningDate, status: chance(0.9) ? 'Verified' : 'Pending' });
  allocations.push({ id: `ALC${pad(tn, 4)}`, tenantId: id, propertyId: bed.propertyId, roomId: bed.roomId, bedId: bed.id, fromDate: t.joiningDate, toDate: null, rent: bed.rent, type: 'Check-in', status: 'Active' });
  return t;
};

const reservedBeds = [];
for (const bed of beds) {
  if (bed.status !== 'Available') continue;
  const x = rnd();
  if (x < 0.78) {
    const t = mkTenant(bed, 'Active', ri(5, 280));
    bed.status = 'Occupied'; bed.tenantId = t.id;
    if (chance(0.09)) { t.expectedCheckout = fmt(addDays(TODAY, ri(0, 25))); t.status = 'Notice Period'; }
  } else if (x < 0.83) { bed.status = 'Reserved'; reservedBeds.push(bed); }
  else if (x < 0.855) { bed.status = 'Blocked'; }
}
// vacated tenants (history) on currently available beds
const availBeds = beds.filter((b) => b.status === 'Available');
const vacated = [];
for (let i = 0; i < 32 && i < availBeds.length; i++) {
  const bed = availBeds[i];
  const t = mkTenant(bed, 'Vacated', ri(120, 330));
  const out = addDays(TODAY, -ri(3, 90));
  t.expectedCheckout = fmt(out); t.checkoutDate = fmt(out);
  const a = allocations.find((x) => x.tenantId === t.id);
  a.toDate = fmt(out); a.status = 'Ended';
  vacated.push(t);
}
// registered (not yet allocated) tenants
const regTenants = [];
for (let i = 0; i < 6; i++) {
  tn++;
  const p = pick(properties);
  const g = p.type === 'Girls PG' ? 'Female' : 'Male';
  const nm = name(g);
  tenants.push({ id: `TEN${pad(tn, 4)}`, name: nm, gender: g, dob: '2001-05-10', mobile: mobile(), altMobile: '', email: `${nm.toLowerCase().replace(/ /g, '.')}@mail.example`, guardianName: name('Male'), guardianMobile: mobile(), permanentAddress: 'Lucknow, Uttar Pradesh', currentAddress: 'Noida', city: 'Lucknow', state: 'Uttar Pradesh', pin: '226001', occupation: 'Student', company: 'Amity University', emergencyContact: mobile(), idType: 'Aadhaar', idNumber: String(ri(100000000000, 999999999999)), photo: null, propertyId: p.id, roomId: '', bedId: '', joiningDate: fmt(addDays(TODAY, -ri(0, 5))), expectedCheckout: '', rent: 0, deposit: 0, agreementStart: '', agreementEnd: '', status: 'Registered' });
}

// ---- bookings ----
const EMP_FIRST = ['Sunil', 'Ramesh', 'Kavita', 'Sanjay', 'Mangesh'];
let bn = 0;
const bookingStatuses = ['New Enquiry', 'Interested', 'Reserved', 'Confirmed', 'Cancelled', 'Expired'];
reservedBeds.forEach((bed) => {
  bn++;
  const room = roomById[bed.roomId];
  const nm = name('Male');
  bookings.push({ id: `BKG${pad(bn, 4)}`, enquiryDate: fmt(addDays(TODAY, -ri(1, 12))), name: nm, mobile: mobile(), propertyId: bed.propertyId, roomType: room.type, roomId: room.id, bedId: bed.id, expectedCheckin: fmt(addDays(TODAY, ri(0, 28))), expectedCheckout: fmt(addDays(TODAY, ri(180, 360))), rent: bed.rent, deposit: bed.deposit, advance: pick([2000, 3000, 5000]), status: pick(['Reserved', 'Confirmed']), assignedEmployee: '', remarks: 'Reserved against advance' });
});
for (let i = 0; i < 24; i++) {
  bn++;
  const p = pick(properties); const rt = pick(SHARE)[0];
  bookings.push({ id: `BKG${pad(bn, 4)}`, enquiryDate: fmt(addDays(TODAY, -ri(0, 45))), name: name('Male'), mobile: mobile(), propertyId: p.id, roomType: rt, roomId: '', bedId: '', expectedCheckin: fmt(addDays(TODAY, ri(-10, 30))), expectedCheckout: '', rent: ri(5, 12) * 1000, deposit: ri(10, 24) * 1000, advance: chance(0.3) ? 2000 : 0, status: pick(['New Enquiry', 'Interested', 'Interested', 'Cancelled', 'Expired']), assignedEmployee: '', remarks: pick(['Called back', 'Wants AC room', 'Visiting tomorrow', 'Price negotiation', '']) });
}
// historic checked-in bookings
tenants.filter((t) => t.status === 'Active').slice(0, 20).forEach((t) => {
  bn++;
  bookings.push({ id: `BKG${pad(bn, 4)}`, enquiryDate: fmt(addDays(new Date(t.joiningDate), -5)), name: t.name, mobile: t.mobile, propertyId: t.propertyId, roomType: roomById[t.roomId].type, roomId: t.roomId, bedId: t.bedId, expectedCheckin: t.joiningDate, expectedCheckout: t.expectedCheckout, rent: t.rent, deposit: t.deposit, advance: 2000, status: 'Checked In', assignedEmployee: '', remarks: 'Converted to tenant', tenantId: t.id });
});

// ---- employees (before tickets) ----
const employees = [], employeeAssignments = [];
const DESIGS = [['Property Manager', 'Management', 32000], ['Warden', 'Operations', 18000], ['Security Guard', 'Security', 14000], ['Housekeeping', 'Housekeeping', 12000], ['Cook', 'Kitchen', 16000]];
let en = 0;
properties.forEach((p) => {
  DESIGS.forEach(([d, dep, sal]) => {
    en++;
    const nm = name('Male');
    employees.push({ id: `EMP${pad(en, 3)}`, name: nm, photo: null, mobile: mobile(), altMobile: '', email: '', address: `${p.city}`, designation: d, department: dep, joiningDate: fmt(addDays(TODAY, -ri(60, 900))), salaryType: 'Monthly', salary: Math.round(sal * (0.9 + rnd() * 0.3) / 500) * 500, propertyIds: [p.id], emergencyContact: mobile(), idProof: 'Aadhaar ' + ri(1000, 9999), status: 'Active' });
  });
});
[['Electrician', 'Maintenance', 18000], ['Plumber', 'Maintenance', 17000], ['Maintenance Worker', 'Maintenance', 15000], ['Accountant', 'Finance', 28000], ['Supervisor', 'Operations', 24000]].forEach(([d, dep, sal], i) => {
  en++;
  const grp = properties.slice(i % 2 === 0 ? 0 : 5, i % 2 === 0 ? 5 : 10).map((p) => p.id);
  employees.push({ id: `EMP${pad(en, 3)}`, name: name('Male'), photo: null, mobile: mobile(), altMobile: '', email: '', address: 'Noida, Uttar Pradesh', designation: d, department: dep, joiningDate: fmt(addDays(TODAY, -ri(200, 900))), salaryType: 'Monthly', salary: sal, propertyIds: grp, emergencyContact: mobile(), idProof: 'Aadhaar ' + ri(1000, 9999), status: 'Active' });
});
employees.forEach((e) => e.propertyIds.forEach((pid) => employeeAssignments.push({ id: `EAS${pad(employeeAssignments.length + 1, 4)}`, employeeId: e.id, propertyId: pid, assignedOn: e.joiningDate, role: e.designation })));
employees.forEach((e) => { e.name = e.name; });
employees.forEach((e) => { if (e.designation === 'Property Manager') { const p = properties.find((x) => x.id === e.propertyIds[0]); p.contactPerson = e.name; } });
const empByProp = (pid, d) => employees.find((e) => e.propertyIds.includes(pid) && e.designation === d);

// ---- invoices & receipts ----
const invoices = [], receipts = [];
const MONTHS = [-4, -3, -2, -1, 0].map((o) => { const d = addMonths(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), o); return d; });
const DUE_DAYS = [5, 5, 5, 5, 1, 10, 10, 15, 19, 19, 22, 25, 28];
const MODES = ['Cash', 'UPI', 'UPI', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];
let inv = 0, rc = 0;
const payFor = (invc, amount, date, mode) => {
  rc++;
  const collector = empByProp(invc.propertyId, 'Property Manager');
  receipts.push({ id: `RCP${pad(rc, 5)}`, number: `RCP-2026-${pad(rc, 5)}`, date: fmt(date), propertyId: invc.propertyId, tenantId: invc.tenantId, invoiceId: invc.id, invoiceIds: [invc.id], amount, mode, reference: mode === 'Cash' ? '' : `TXN${ri(100000000, 999999999)}`, remarks: '', collectedBy: collector ? collector.name : 'Admin', type: 'Rent' });
  invc.paid += amount;
};
tenants.filter((t) => ['Active', 'Notice Period', 'Vacated'].includes(t.status)).forEach((t) => {
  const joinD = new Date(t.joiningDate);
  const endD = t.checkoutDate ? new Date(t.checkoutDate) : null;
  MONTHS.forEach((m, mi) => {
    const mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    if (joinD > mEnd) return;
    if (endD && endD < m) return;
    inv++;
    const month = ym(m);
    const start = joinD > m ? joinD : m;
    const days = mEnd.getDate();
    const used = Math.round((mEnd - start) / 86400000) + 1;
    const prorate = used < days;
    const base = prorate ? Math.round((t.rent * used) / days) : t.rent;
    const elec = chance(0.7) ? ri(3, 9) * 100 : 0, water = chance(0.5) ? 150 : 0, food = chance(0.35) ? 3000 : 0, laundry = chance(0.2) ? 300 : 0, maint = chance(0.6) ? 200 : 0, other = chance(0.08) ? 500 : 0;
    const discount = chance(0.08) ? 500 : 0;
    const total = base + elec + water + food + laundry + maint + other - discount;
    const invc = { id: `INV${pad(inv, 5)}`, number: `INV-${month.replace('-', '')}-${pad(inv, 4)}`, propertyId: t.propertyId, tenantId: t.id, roomId: t.roomId, bedId: t.bedId, month, billingStart: fmt(start), billingEnd: fmt(mEnd), baseRent: base, electricity: elec, water, food, laundry, maintenance: maint, other, discount, previousBalance: 0, total, paid: 0, outstanding: total, dueDate: fmt(new Date(m.getFullYear(), m.getMonth(), Math.min(DUE_DAYS[Number(t.id.slice(3)) % DUE_DAYS.length], mEnd.getDate()))), status: 'Pending', generatedOn: fmt(m), prorated: prorate };
    const isCurrent = mi === MONTHS.length - 1, isLast = mi === MONTHS.length - 2;
    const r = rnd();
    const payDate = (frac) => addDays(m, Math.min(ri(1, 15), Math.max(0, Math.round((TODAY - m) / 86400000)) ));
    if (!isCurrent && !isLast) { payFor(invc, total, payDate(), pick(MODES)); }
    else if (isLast) { if (r < 0.92) payFor(invc, total, payDate(), pick(MODES)); else if (r < 0.96) payFor(invc, Math.round(total * (0.4 + rnd() * 0.3) / 100) * 100, payDate(), pick(MODES)); }
    else { if (r < 0.7) payFor(invc, total, payDate(), pick(MODES)); else if (r < 0.78) payFor(invc, Math.round(total * (0.3 + rnd() * 0.4) / 100) * 100, payDate(), pick(MODES)); }
    invc.outstanding = invc.total - invc.paid;
    invc.status = invc.outstanding <= 0 ? 'Paid' : invc.paid > 0 ? 'Partial' : 'Pending';
    invoices.push(invc);
  });
});
// advance payments (a few active tenants paid next month in advance)
tenants.filter((t) => t.status === 'Active').slice(0, 8).forEach((t) => { rc++; receipts.push({ id: `RCP${pad(rc, 5)}`, number: `RCP-2026-${pad(rc, 5)}`, date: fmt(addDays(TODAY, -ri(0, 4))), propertyId: t.propertyId, tenantId: t.id, invoiceId: '', invoiceIds: [], amount: 2000, mode: 'UPI', reference: `TXN${ri(100000000, 999999999)}`, remarks: 'Advance payment', collectedBy: 'Admin', type: 'Advance' }); });

// ---- security deposits ----
const securityDeposits = [], depositTransactions = [], checkouts = [];
let dn = 0, dtn = 0;
tenants.filter((t) => t.deposit > 0).forEach((t) => {
  dn++;
  const dep = { id: `DEP${pad(dn, 4)}`, tenantId: t.id, propertyId: t.propertyId, amount: t.deposit, receivedDate: t.joiningDate, deductions: 0, refunded: 0, status: 'Held', remarks: '' };
  dtn++;
  depositTransactions.push({ id: `DTX${pad(dtn, 5)}`, depositId: dep.id, tenantId: t.id, propertyId: t.propertyId, type: 'Received', amount: t.deposit, date: t.joiningDate, mode: pick(MODES), remarks: 'Security deposit received' });
  if (t.status === 'Vacated') {
    const due = invoices.filter((i) => i.tenantId === t.id).reduce((s, i) => s + i.outstanding, 0);
    const damages = chance(0.25) ? ri(5, 15) * 100 : 0;
    const deduct = due + damages;
    const refund = Math.max(0, t.deposit - deduct);
    const settled = chance(0.7);
    dep.deductions = deduct; dep.refunded = settled ? refund : 0; dep.status = settled ? 'Refunded' : 'Refund Pending';
    if (deduct) { dtn++; depositTransactions.push({ id: `DTX${pad(dtn, 5)}`, depositId: dep.id, tenantId: t.id, propertyId: t.propertyId, type: 'Deduction', amount: deduct, date: t.checkoutDate, mode: '', remarks: 'Pending dues & damages' }); }
    if (settled && refund) { dtn++; depositTransactions.push({ id: `DTX${pad(dtn, 5)}`, depositId: dep.id, tenantId: t.id, propertyId: t.propertyId, type: 'Refund', amount: refund, date: t.checkoutDate, mode: 'Bank Transfer', remarks: 'Final settlement refund' }); }
    checkouts.push({ id: `CHK${pad(checkouts.length + 1, 4)}`, tenantId: t.id, propertyId: t.propertyId, roomId: t.roomId, bedId: t.bedId, checkoutDate: t.checkoutDate, outstandingRent: due, damages, deductions: deduct, depositHeld: t.deposit, refundable: refund, settlementStatus: settled ? 'Settled' : 'Pending', remarks: '' });
    // outstanding for vacated gets carried: keep invoices as is
  }
  securityDeposits.push(dep);
});

// ---- expenses ----
const EXP = [['Electricity', 18000, 'MSEDCL'], ['Water', 6000, 'City Water Board'], ['Internet', 5000, 'ACT Fibernet'], ['Food / Grocery', 45000, 'Kisan Mart'], ['Housekeeping', 8000, 'CleanPro Services'], ['Repairs', 7000, 'Local Contractor'], ['Cleaning Materials', 3000, 'Reliance Smart'], ['Security', 6000, 'SafeGuard Agency'], ['Marketing', 4000, 'Google Ads'], ['Rent / Lease', 60000, 'Landlord']];
const expenses = [];
let xn = 0;
properties.forEach((p, pi) => {
  const pr = rooms.filter((r) => r.propertyId === p.id).length / 12;
  MONTHS.forEach((m, mi) => {
    EXP.forEach(([cat, amt, vendor], ci) => {
      if (cat === 'Marketing' && chance(0.5)) return;
      if (cat === 'Rent / Lease' && pi % 2 === 0) return;
      xn++;
      const d = addDays(m, Math.min(ri(0, 26), Math.max(0, Math.round((TODAY - m) / 86400000))));
      expenses.push({ id: `EXP${pad(xn, 5)}`, date: fmt(d), propertyId: p.id, category: cat, description: `${cat} – ${ym(m)}`, vendor, amount: Math.round(amt * pr * (0.8 + rnd() * 0.5) / 10) * 10, mode: pick(MODES), reference: '', paidBy: 'Admin', attachment: '', remarks: '', approval: mi === MONTHS.length - 1 && chance(0.3) ? 'Pending' : 'Approved', recurring: ['Electricity', 'Water', 'Internet', 'Rent / Lease'].includes(cat) ? 'Monthly' : 'No' });
    });
  });
});

const income = [];
properties.slice(0, 6).forEach((p, i) => { for (let k = 0; k < 4; k++) income.push({ id: `INC${pad(income.length + 1, 4)}`, date: fmt(addDays(TODAY, -ri(1, 120))), propertyId: p.id, category: pick(['Laundry', 'Parking', 'Late Fee', 'Vending Machine', 'Penalty']), description: 'Other income', amount: ri(3, 25) * 100, mode: pick(MODES), reference: '', remarks: '' }); });

// ---- maintenance ----
const CATS = ['Electrical Problems', 'Plumbing', 'Water Supply', 'AC / Fan', 'Wi-Fi', 'Furniture', 'Cleaning', 'Bathroom', 'Pest Control', 'Security', 'Other'];
const STAT = ['Open', 'Open', 'Assigned', 'In Progress', 'In Progress', 'On Hold', 'Resolved', 'Resolved', 'Resolved', 'Closed', 'Closed'];
const PRI = ['Low', 'Low', 'Medium', 'Medium', 'Medium', 'High', 'High', 'Critical'];
const maintenanceTickets = [], maintenanceHistory = [];
const activeT = tenants.filter((t) => t.status === 'Active');
for (let i = 0; i < 90; i++) {
  const t = pick(activeT);
  const st = pick(STAT);
  const rep = addDays(TODAY, -ri(0, 60));
  const worker = employees.find((e) => e.propertyIds.includes(t.propertyId) && ['Electrician', 'Plumber', 'Maintenance Worker', 'Housekeeping'].includes(e.designation)) || employees.find((e) => e.propertyIds.includes(t.propertyId));
  const cat = pick(CATS);
  const resolved = ['Resolved', 'Closed'].includes(st);
  const id = `TKT${pad(i + 1, 4)}`;
  maintenanceTickets.push({ id, propertyId: t.propertyId, tenantId: t.id, roomId: t.roomId, bedId: t.bedId, category: cat, priority: pick(PRI), description: `${cat} issue reported in room. ${pick(['Needs urgent attention.', 'Please check at the earliest.', 'Recurring issue.', 'Not working since 2 days.'])}`, reportedDate: fmt(rep), assignedWorker: st === 'Open' ? '' : worker.id, expectedResolution: fmt(addDays(rep, ri(1, 6))), actualResolution: resolved ? fmt(addDays(rep, ri(1, 7))) : '', status: st, cost: resolved ? ri(2, 30) * 100 : 0, remarks: '' });
  maintenanceHistory.push({ id: `MHS${pad(maintenanceHistory.length + 1, 4)}`, ticketId: id, propertyId: t.propertyId, date: fmt(rep), action: 'Complaint registered', by: t.name });
  if (st !== 'Open') maintenanceHistory.push({ id: `MHS${pad(maintenanceHistory.length + 1, 4)}`, ticketId: id, propertyId: t.propertyId, date: fmt(addDays(rep, 1)), action: `Status set to ${st}`, by: 'Property Manager' });
}
// preventive
const PREV = ['AC Servicing', 'Water Tank Cleaning', 'Pest Control', 'Electrical Inspection', 'Plumbing Inspection', 'Fire Safety Checks', 'Appliance Servicing', 'Generator Maintenance'];
const preventive = [];
properties.forEach((p) => PREV.slice(0, ri(4, 7)).forEach((n) => { const freq = pick([30, 60, 90, 180]); const last = addDays(TODAY, -ri(0, freq)); preventive.push({ id: `PRV${pad(preventive.length + 1, 4)}`, propertyId: p.id, task: n, frequencyDays: freq, lastDone: fmt(last), nextDue: fmt(addDays(last, freq)), assignedWorker: '', cost: ri(5, 40) * 100, status: 'Scheduled' }); }));

// ---- attendance, payroll, tasks ----
const employeeAttendance = [], payroll = [], tasks = [];
employees.forEach((e) => {
  for (let d = 0; d < 7; d++) {
    const date = fmt(addDays(TODAY, -d));
    const st = pick(['Present', 'Present', 'Present', 'Present', 'Present', 'Absent', 'Half Day', 'Leave']);
    const cin = st === 'Absent' || st === 'Leave' ? '' : '09:0' + ri(0, 9);
    employeeAttendance.push({ id: `ATT${pad(employeeAttendance.length + 1, 5)}`, employeeId: e.id, propertyId: e.propertyIds[0], date, checkIn: cin, checkOut: cin ? (st === 'Half Day' ? '13:30' : '18:0' + ri(0, 9)) : '', status: st, hours: !cin ? 0 : st === 'Half Day' ? 4.5 : 9 });
  }
  [-3, -2, -1, 0].forEach((o) => {
    const m = addMonths(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), o);
    const allow = Math.round(e.salary * 0.05), ded = chance(0.2) ? ri(2, 8) * 100 : 0, adv = chance(0.1) ? 2000 : 0;
    const paid = o < 0 || (o === 0 && false);
    payroll.push({ id: `PAY${pad(payroll.length + 1, 5)}`, employeeId: e.id, propertyId: e.propertyIds[0], month: ym(m), basic: e.salary, allowances: allow, deductions: ded, advance: adv, net: e.salary + allow - ded - adv, status: paid ? 'Paid' : 'Pending', paymentDate: paid ? fmt(new Date(m.getFullYear(), m.getMonth() + 1, 1)) : '' });
  });
});
const TASKS = ['Deep clean common area', 'Check water tank level', 'Inspect fire extinguishers', 'Restock toiletries', 'Garden maintenance', 'Check CCTV cameras', 'Clean terrace', 'Pest spray in kitchen'];
for (let i = 0; i < 40; i++) { const p = pick(properties); const e = employees.find((x) => x.propertyIds.includes(p.id) && ['Housekeeping', 'Warden', 'Security Guard'].includes(x.designation)); tasks.push({ id: `TSK${pad(i + 1, 4)}`, propertyId: p.id, employeeId: e.id, title: pick(TASKS), description: 'Daily operational task', assignedDate: fmt(addDays(TODAY, -ri(0, 5))), dueDate: fmt(addDays(TODAY, ri(-2, 5))), priority: pick(['Low', 'Medium', 'High']), status: pick(['Pending', 'In Progress', 'Completed', 'Completed']), completionNotes: '' }); }

// ---- visitors ----
const visitors = [], securityIncidents = [];
for (let i = 0; i < 90; i++) {
  const t = pick(activeT);
  const open = i < 4;
  const dt = fmt(addDays(TODAY, open ? 0 : -ri(0, 40)));
  const hrIn = ri(9, 19);
  visitors.push({ id: `VIS${pad(i + 1, 4)}`, name: name(pick(['Male', 'Female'])), mobile: mobile(), type: pick(['Family', 'Family', 'Friend', 'Delivery', 'Vendor', 'Maintenance', 'Other']), propertyId: t.propertyId, tenantId: t.id, roomNumber: roomById[t.roomId].number, purpose: pick(['Meeting tenant', 'Parcel delivery', 'Repair work', 'Family visit', 'Food delivery']), entryDate: dt, entryTime: `${pad(hrIn, 2)}:${pad(ri(0, 59), 2)}`, exitTime: open ? '' : `${pad(Math.min(hrIn + ri(0, 2), 22), 2)}:${pad(ri(0, 59), 2)}`, approvedBy: t.name, securityStaff: (empByProp(t.propertyId, 'Security Guard') || {}).name || '', remarks: '' });
}
['Unauthorized entry attempt', 'Lost key reported', 'CCTV malfunction', 'Fire alarm false trigger', 'Noise complaint', 'Theft complaint', 'Gate left open'].forEach((title, i) => securityIncidents.push({ id: `INCD${pad(i + 1, 3)}`, propertyId: pick(properties).id, date: fmt(addDays(TODAY, -ri(0, 60))), title, severity: pick(['Low', 'Medium', 'High']), description: `${title} – recorded by security staff.`, reportedBy: 'Security Guard', status: pick(['Open', 'Investigating', 'Resolved']), action: '' }));

// ---- inventory, stock, assets ----
const INV_ITEMS = [['Phenyl', 'Cleaning Materials', 'Litre', 40], ['Rice', 'Groceries', 'Kg', 200], ['Cooking Oil', 'Groceries', 'Litre', 60], ['LED Bulbs', 'Electrical Items', 'Pcs', 50], ['Taps & Fittings', 'Plumbing Materials', 'Pcs', 20], ['Mattresses', 'Mattresses', 'Pcs', 15], ['Bedsheets', 'Bedsheets', 'Pcs', 60], ['Toilet Rolls', 'Toiletries', 'Pcs', 100]];
const inventory = [], stockMovements = [];
properties.forEach((p) => INV_ITEMS.forEach(([n, c, u, min]) => {
  const qty = chance(0.2) ? ri(0, min - 1) : ri(min, min * 4);
  const id = `ITM${pad(inventory.length + 1, 4)}`;
  inventory.push({ id, name: n, category: c, propertyId: p.id, unit: u, quantity: qty, minQuantity: min, price: ri(2, 90) * 10, supplier: pick(['Metro Wholesale', 'Local Supplier', 'Reliance Smart']), location: pick(['Store Room', 'Kitchen', 'Terrace Store']) });
  stockMovements.push({ id: `STK${pad(stockMovements.length + 1, 5)}`, itemId: id, propertyId: p.id, type: 'Inward', quantity: qty, date: fmt(addDays(TODAY, -ri(5, 90))), reference: 'Opening stock', toPropertyId: '', remarks: '' });
}));
const ASSET_N = [['Refrigerator', 28000], ['Water Purifier', 12000], ['Inverter', 22000], ['Washing Machine', 24000], ['CCTV System', 35000], ['Geyser', 7000], ['Generator', 85000], ['Wi-Fi Router', 3500]];
const assets = [];
properties.forEach((p) => ASSET_N.forEach(([n, cost]) => { if (chance(0.75)) assets.push({ id: `AST${pad(assets.length + 1, 4)}`, name: n, propertyId: p.id, location: pick(['Common Area', 'Kitchen', 'Terrace', 'Office']), purchaseDate: fmt(addDays(TODAY, -ri(60, 900))), cost, warrantyUntil: fmt(addDays(TODAY, ri(-60, 600))), condition: pick(['Good', 'Good', 'Fair', 'Needs Repair']), maintenanceStatus: pick(['OK', 'OK', 'Service Due']) }); }));

// ---- property documents ----
const propertyDocuments = [];
properties.forEach((p) => ['Fire NOC', 'Rent Agreement', 'Police Verification', 'Shop & Establishment', 'Property Tax Receipt'].slice(0, 4).forEach((n, i) => propertyDocuments.push({ id: `PDC${pad(propertyDocuments.length + 1, 4)}`, propertyId: p.id, name: n, number: `DOC-${ri(10000, 99999)}`, issueDate: fmt(addDays(TODAY, -ri(200, 700))), expiryDate: fmt(addDays(TODAY, chance(0.3) ? ri(-5, 45) : ri(60, 500))), status: 'Valid' })));

// ---- users / roles / settings ----
const PAGES = ['dashboard', 'properties', 'rooms', 'tenants', 'finance', 'maintenance', 'operations', 'visitors', 'reports', 'settings'];
const ALL = { view: true, add: true, edit: true, delete: true };
const roleDef = (pages, extra = {}, props = 'all') => ({ pages, add: true, edit: true, delete: false, collectRent: false, approveExpense: false, checkIn: false, checkOut: false, assignMaintenance: false, financialReports: false, propertyAccess: props, ...extra });
const roles = [
  { id: 'ROLE01', name: 'Super Admin', ...roleDef(PAGES, { delete: true, collectRent: true, approveExpense: true, checkIn: true, checkOut: true, assignMaintenance: true, financialReports: true }) },
  { id: 'ROLE02', name: 'Owner', ...roleDef(PAGES, { delete: true, collectRent: true, approveExpense: true, checkIn: true, checkOut: true, assignMaintenance: true, financialReports: true }) },
  { id: 'ROLE03', name: 'Property Manager', ...roleDef(PAGES.filter((p) => p !== 'settings'), { collectRent: true, checkIn: true, checkOut: true, assignMaintenance: true }, 'assigned') },
  { id: 'ROLE04', name: 'Accountant', ...roleDef(['dashboard', 'finance', 'reports', 'tenants'], { collectRent: true, approveExpense: true, financialReports: true }) },
  { id: 'ROLE05', name: 'Warden', ...roleDef(['dashboard', 'rooms', 'tenants', 'maintenance', 'visitors', 'operations'], { checkIn: true, checkOut: true }, 'assigned') },
  { id: 'ROLE06', name: 'Security Guard', ...roleDef(['visitors'], { delete: false, edit: false }, 'assigned') },
  { id: 'ROLE07', name: 'Maintenance Supervisor', ...roleDef(['dashboard', 'maintenance', 'operations'], { assignMaintenance: true }, 'assigned') },
  { id: 'ROLE08', name: 'Housekeeping Supervisor', ...roleDef(['dashboard', 'operations', 'maintenance'], {}, 'assigned') },
];
const users = [
  { id: 'USR001', name: 'Rakesh Mishra', email: 'owner@mishrapg.example', mobile: '9810012345', roleId: 'ROLE02', propertyIds: [], status: 'Active', lastLogin: TODAY_S },
  { id: 'USR002', name: 'System Admin', email: 'admin@mishrapg.example', mobile: '9810000001', roleId: 'ROLE01', propertyIds: [], status: 'Active', lastLogin: TODAY_S },
  { id: 'USR003', name: 'Neha Kapoor', email: 'neha@mishrapg.example', mobile: '9810000002', roleId: 'ROLE04', propertyIds: [], status: 'Active', lastLogin: TODAY_S },
  { id: 'USR004', name: properties[0].contactPerson, email: 'manager.s61@mishrapg.example', mobile: '9810000003', roleId: 'ROLE03', propertyIds: ['PRP001'], status: 'Active', lastLogin: TODAY_S },
  { id: 'USR005', name: properties[1].contactPerson, email: 'manager.s62@mishrapg.example', mobile: '9810000004', roleId: 'ROLE03', propertyIds: ['PRP002'], status: 'Active', lastLogin: TODAY_S },
  { id: 'USR006', name: 'Warden Sector 61', email: 'warden.s61@mishrapg.example', mobile: '9810000005', roleId: 'ROLE05', propertyIds: ['PRP001'], status: 'Active', lastLogin: TODAY_S },
];
write('settings', {
  numbering: { invoice: 'INV', receipt: 'RCP', booking: 'BKG', tenant: 'TEN', ticket: 'TKT' },
  rent: { defaultDueDay: 5, lateFeePerDay: 50, gracePeriodDays: 3, prorate: true },
  billing: { autoGenerateDay: 1, charges: { electricity: 0, water: 150, food: 0, laundry: 0, maintenance: 200, other: 0 }, includeCharges: ['water', 'maintenance'] },
  paymentModes: ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other'],
  notifications: { rentDue: true, overdue: true, checkout: true, bookingExpiry: true, availableBed: true, maintenance: true, attendance: true, salary: true, lowStock: true, documents: true, deposit: true },
});

const auditLogs = [];
['Property added', 'Tenant checked in', 'Invoice generated', 'Payment received', 'Expense approved', 'Ticket assigned'].forEach((a, i) => auditLogs.push({ id: `AUD${pad(i + 1, 4)}`, at: new Date(TODAY.getTime() - i * 3600000 * 5).toISOString(), user: 'Rakesh Mishra', action: a, entity: '-', entityId: '-', propertyId: '' }));

const notifications = [
  { id: 'NTF001', type: 'Announcement', priority: 'Informational', title: 'Welcome to Mishra PG ERP', message: 'Seed data loaded. Explore the 10 demo properties.', date: TODAY_S, propertyId: '', read: false, auto: false },
];

// sync room-level bed count & property totals
const out = { properties, buildings, floors, rooms, beds, roomTypes: SHARE.map(([n, c, r], i) => ({ id: `RT${i + 1}`, name: n, capacity: c, baseRent: r, status: 'Active' })), tenants, tenantDocuments, bookings, allocations, transfers: [], checkouts, rentStructures: properties.map((p, i) => ({ id: `RS${pad(i + 1)}`, propertyId: p.id, scope: 'Property', targetId: p.id, name: `${p.name} default rent`, monthlyRent: (() => { const r = rooms.filter((x) => x.propertyId === p.id).map((x) => x.rent).sort((a, b) => a - b); return r.length ? r[Math.floor(r.length / 2)] : 0; })(), discount: 0, additionalCharges: 0, billingCycle: 'Monthly', status: 'Active' })), invoices, receipts, securityDeposits, depositTransactions, expenses, income, employees, employeeAssignments, employeeAttendance, payroll, tasks, maintenanceTickets, maintenanceHistory, preventiveMaintenance: preventive, visitors, securityIncidents, inventory, stockMovements, assets, propertyDocuments, notifications, users, roles, auditLogs };
for (const [k, v] of Object.entries(out)) write(k, v);
console.log('Rooms', rooms.length, 'Beds', beds.length, 'Tenants', tenants.length, 'Invoices', invoices.length, 'Receipts', receipts.length, 'Expenses', expenses.length);
