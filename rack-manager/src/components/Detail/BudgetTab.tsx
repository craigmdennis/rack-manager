import { useStore } from '../../store/store';

interface Props {
  deviceId: string;
}

export function BudgetTab({ deviceId }: Props) {
  const { devices } = useStore();
  const device = devices[deviceId];

  if (!device?.system || device.system.status !== 'planning') {
    return <div className="p-5"><p className="text-text-muted text-xs">Budget tracking is available for systems in "planning" status.</p></div>;
  }

  const { budget, spent, budgetItems } = device.system;

  return (
    <div className="p-5">
      {budget !== null && (
        <div className="mb-5">
          <div className="h-2 bg-bg-secondary rounded-full overflow-hidden mb-1.5" role="progressbar" aria-valuenow={spent || 0} aria-valuemin={0} aria-valuemax={budget} aria-label={`Budget progress: ${spent || 0} of ${budget} SEK spent`}>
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
          <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Target Specs</div>
          <div className="flex flex-col gap-1.5">
            {budgetItems.map((item, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto_auto] gap-3 items-center px-3 py-2 bg-bg-secondary rounded-lg text-[11px]">
                <span className="text-text-primary font-medium">{item.part}</span>
                <span className="text-text-secondary">{item.target}</span>
                <span className="text-text-muted">{item.maxSek} SEK</span>
                <span className="text-text-muted">{item.goodDealSek} SEK</span>
                <span className={`capitalize text-[10px] font-medium ${item.status === 'looking' ? 'text-status-amber-text' : item.status === 'purchased' ? 'text-status-green-text' : 'text-accent'}`}>{item.status}</span>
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
