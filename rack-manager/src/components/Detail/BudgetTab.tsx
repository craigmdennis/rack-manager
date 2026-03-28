import { useStore } from '../../store/store';

interface Props {
  deviceId: string;
}

export function BudgetTab({ deviceId }: Props) {
  const { devices } = useStore();
  const device = devices[deviceId];

  if (!device?.system || device.system.status !== 'planning') {
    return <div className="p-5"><p className="text-text-muted">Budget tracking is available for systems in "planning" status.</p></div>;
  }

  const { budget, spent, budgetItems } = device.system;

  return (
    <div className="p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <h3 className="text-base font-semibold">{device.name}</h3>
        <span className="px-2 py-0.5 rounded-full text-[10px] bg-status-amber-bg text-status-amber-text">planning</span>
        <span className="text-text-muted text-xs">{device.system.user}</span>
      </div>

      {budget !== null && (
        <div className="mb-4">
          <div className="h-2 bg-bg-rack rounded-full overflow-hidden mb-1">
            <div className="h-full bg-accent rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, ((spent || 0) / budget) * 100)}%` }} />
          </div>
          <div className="flex justify-between text-[11px] text-text-muted">
            <span>{spent || 0} SEK spent</span>
            <span>{budget} SEK budget</span>
          </div>
        </div>
      )}

      {budgetItems.length > 0 && (
        <>
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-1.5 mt-4">Target Specs</div>
          <div className="text-[11px]">
            <div className="grid grid-cols-[1fr_1.5fr_0.8fr_0.8fr_0.8fr] gap-2 px-2.5 py-1.5 text-text-muted font-semibold uppercase text-[9px] tracking-wide border-b border-border-secondary">
              <span>Part</span><span>Target</span><span>Max (SEK)</span><span>Good Deal</span><span>Status</span>
            </div>
            {budgetItems.map((item, i) => (
              <div key={i} className="grid grid-cols-[1fr_1.5fr_0.8fr_0.8fr_0.8fr] gap-2 px-2.5 py-1.5 border-b border-border-secondary">
                <span>{item.part}</span><span>{item.target}</span><span>{item.maxSek}</span><span>{item.goodDealSek}</span>
                <span className={`capitalize ${item.status === 'looking' ? 'text-status-amber-text' : item.status === 'purchased' ? 'text-status-green-text' : 'text-blue-400'}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {budgetItems.length === 0 && budget === null && (
        <p className="text-text-muted text-xs mt-4">No budget data yet. Edit the system to set a budget and target specs.</p>
      )}
    </div>
  );
}
