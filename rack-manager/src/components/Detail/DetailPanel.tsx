import { useRef } from 'react';
import { useStore } from '../../store/store';
import { SystemTab } from './SystemTab';
import { GamesTab } from './GamesTab';
import { BudgetTab } from './BudgetTab';
import './DetailPanel.css';

export function DetailPanel() {
  const { selectedDeviceId, devices, activeTab, setActiveTab, exportData, importData } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedDevice = selectedDeviceId ? devices[selectedDeviceId] : null;
  const isSystem = selectedDevice?.type === 'system';

  function handleExport() {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rack-manager-data.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importData(reader.result);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="detail-panel">
      {activeTab !== 'games' && (
        <div className="tab-bar">
          <button
            className={`tab-btn ${activeTab === 'system' ? 'active' : ''}`}
            onClick={() => setActiveTab('system')}
          >
            System
          </button>
          <button
            className={`tab-btn ${activeTab === 'budget' ? 'active' : ''}`}
            onClick={() => setActiveTab('budget')}
          >
            Budget
          </button>
        </div>
      )}

      {activeTab === 'system' && (
        isSystem && selectedDeviceId ? (
          <SystemTab deviceId={selectedDeviceId} />
        ) : (
          <div className="tab-content">
            <p className="text-muted">
              {selectedDevice ? `${selectedDevice.name} is not a computer system.` : 'Click a system in the rack to view details.'}
            </p>
            <div className="data-actions">
              <button className="btn" onClick={handleExport}>Export Data</button>
              <button className="btn" onClick={() => fileInputRef.current?.click()}>Import Data</button>
              <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
            </div>
          </div>
        )
      )}

      {activeTab === 'games' && <GamesTab />}

      {activeTab === 'budget' && (
        selectedDeviceId ? (
          <BudgetTab deviceId={selectedDeviceId} />
        ) : (
          <div className="tab-content">
            <p className="text-muted">Select a system in "planning" status to view budget.</p>
          </div>
        )
      )}
    </div>
  );
}
