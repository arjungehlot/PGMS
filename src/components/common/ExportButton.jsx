import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { exportCSV } from '../../utils/csv';
export default function ExportButton({ name, rows, columns, label = 'Export CSV' }) {
  return <button className="btn-outline" onClick={() => { if (!rows.length) return toast.info('Nothing to export'); exportCSV(name, rows, columns); toast.success(`Exported ${rows.length} rows`); }}><Download className="w-3.5 h-3.5" />{label}</button>;
}
