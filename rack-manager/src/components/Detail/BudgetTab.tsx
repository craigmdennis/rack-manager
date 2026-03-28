import { useStore } from '../../store/store';
import './DetailPanel.css';

interface Props {
  deviceId: string;
}

export function BudgetTab({ deviceId }: Props) {
  const { devices } = useStore();
  const device = devices[deviceId];

  if (!device?.system || device.system.status !== 'planning') {
    return (
      <div className="tab-content">
        <p className="text-muted">Budget tracking is available for systems in "planning" status.</p>
      </div>
    );
  }

  const { budget, spent, budgetItems } = device.system;

  return (
    <div className="tab-content">
      <div className="device-header">
        <h3>{device.name}</h3>
        <span className="status-badge status-planning">planning</span>
        <span className="user-label">{device.system.user}</span>
      </div>

      {budget !== null && (
        <div className="budget-summary">
          <div className="budget-bar-container">
            <div
              className="budget-bar-fill"
              style={{ width: `${Math.min(100, ((spent || 0) / budget) * 100)}%` }}
            />
          </div>
          <div className="budget-numbers">
            <span>{spent || 0} SEK spent</span>
            <span>{budget} SEK budget</span>
          </div>
        </div>
      )}

      {budgetItems.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 16 }}>Target Specs</div>
          <div className="budget-table">
            <div className="budget-table-header">
              <span>Part</span>
              <span>Target</span>
              <span>Max (SEK)</span>
              <span>Good Deal</span>
              <span>Status</span>
            </div>
            {budgetItems.map((item, i) => (
              <div key={i} className="budget-table-row">
                <span>{item.part}</span>
                <span>{item.target}</span>
                <span>{item.maxSek}</span>
                <span>{item.goodDealSek}</span>
                <span className={`shopping-status status-${item.status}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {budgetItems.length === 0 && budget === null && (
        <p className="text-muted" style={{ marginTop: 16, fontSize: 12 }}>
          No budget data yet. Edit the system to set a budget and target specs.
        </p>
      )}
    </div>
  );
}
