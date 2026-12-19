import { Building2 } from 'lucide-react';
import SearchSelect from '../common/SearchSelect';
import { useApp } from '../../context/AppContext';

export default function PropertySelector() {
  const { propertyId, setPropertyId, visibleProperties, restricted } = useApp();
  const opts = [{ value: 'all', label: restricted ? 'All Assigned Properties' : 'All Properties', hint: `${visibleProperties.length}` }, ...visibleProperties.map((p) => ({ value: p.id, label: p.name }))];
  return (
    <div className="flex items-center gap-1.5 w-[170px] sm:w-[190px] shrink-0">
      <Building2 className="w-3.5 h-3.5 text-primary-600 shrink-0 hidden sm:block" />
      <SearchSelect value={propertyId} onChange={(v) => setPropertyId(v || 'all')} options={opts} className="font-medium" />
    </div>
  );
}
