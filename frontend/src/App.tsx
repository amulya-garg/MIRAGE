import { useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { AnalystControls } from './components/controls/AnalystControls';
import { DevicePanel } from './components/devices/DevicePanel';
import { IntentPanel } from './components/intent/IntentPanel';
import { ConnectionBanner } from './components/layout/ConnectionBanner';
import { DemoGuide } from './components/layout/DemoGuide';
import { Header } from './components/layout/Header';
import { MetricsStrip } from './components/metrics/MetricsStrip';
import { ResponseComparison } from './components/metrics/ResponseComparison';
import { EventTimeline } from './components/timeline/EventTimeline';
import { NetworkTopology } from './components/topology/NetworkTopology';
import { useMirage } from './hooks/useMirage';
import type { ScenarioId } from './types/mirage';

export default function App() {
  const {
    state,
    loading,
    connectionStatus,
    error,
    busyAction,
    selectedDeviceId,
    setSelectedDeviceId,
    activePulse,
    feedback,
    retryConnection,
    startDemo,
    pauseDemo,
    resumeDemo,
    resetDemo,
    releaseDevice,
    openSession,
    updateThreshold,
    sendNormalRequest,
  } = useMirage();

  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>('recon_db');

  const selectedDevice = state?.devices.find((d) => d.id === selectedDeviceId);
  const actionsDisabled = connectionStatus === 'disconnected' || !state;

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        connectionStatus={connectionStatus}
        demo={
          state?.demo ?? {
            status: 'idle',
            scenario_id: null,
            scenario_name: null,
            current_step: 0,
            total_steps: 0,
            interval_seconds: 1.5,
            started_at: null,
            completed_at: null,
          }
        }
        scenarios={state?.available_scenarios ?? []}
        selectedScenario={selectedScenario}
        onScenarioChange={setSelectedScenario}
        onStartDemo={() => void startDemo(selectedScenario)}
        onPauseDemo={() => void pauseDemo()}
        onResumeDemo={() => void resumeDemo()}
        onResetDemo={() => void resetDemo()}
        busyAction={busyAction}
      />

      {error && connectionStatus !== 'connected' && (
        <ConnectionBanner message={error} onRetry={retryConnection} />
      )}

      {feedback && (
        <div className="pointer-events-none fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-2xl backdrop-blur-xl ${
              feedback.kind === 'error'
                ? 'border-rose-500/40 bg-rose-950/92 text-rose-100'
                : 'border-slate-700/90 bg-[#0d1526]/95 text-slate-100'
            }`}
          >
            {feedback.kind === 'error' ? (
              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{feedback.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col gap-4 px-4 py-4 lg:gap-5 lg:px-6 lg:py-5">
        {loading && !state ? (
          <div className="soc-panel flex flex-1 flex-col items-center justify-center rounded-2xl py-24 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
            <p className="mt-3 text-sm font-medium text-slate-200">
              Connecting to MIRAGE backend…
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Synchronizing virtual topology, detection engine, and routing state
            </p>
          </div>
        ) : state ? (
          <>
            {/* Guided live demo status bar */}
            <DemoGuide
              state={state}
              disabled={actionsDisabled}
              onStartDemo={() => void startDemo(selectedScenario)}
              onNormalCheck={() => void sendNormalRequest('database')}
              onReleaseFlagged={(id) => void releaseDevice(id)}
              onVerifyPostRelease={(id) => void openSession(id, 'database')}
              onReset={() => void resetDemo()}
            />

            {/* Metrics ribbon */}
            <MetricsStrip metrics={state.metrics} />

            {/* Primary Stage: Interactive Topology + Intelligence/Controls */}
            <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <NetworkTopology
                  devices={state.devices}
                  services={state.services}
                  threshold={state.threshold}
                  selectedDeviceId={selectedDeviceId}
                  onSelectDevice={setSelectedDeviceId}
                  activePulse={activePulse}
                />
              </div>

              <div className="flex flex-col gap-4 lg:gap-5 xl:col-span-4">
                <IntentPanel intent={state.intent} />
                <AnalystControls
                  selectedDevice={selectedDevice}
                  threshold={state.threshold}
                  busyAction={busyAction}
                  disabled={actionsDisabled}
                  onReleaseDevice={(id) => void releaseDevice(id)}
                  onOpenSession={(id, kind) => void openSession(id, kind)}
                  onSendNormalRequest={(kind) => void sendNormalRequest(kind)}
                  onUpdateThreshold={(t) => void updateThreshold(t)}
                />
              </div>
            </div>

            {/* Side-by-side live REAL vs DECOY response verification */}
            <ResponseComparison events={state.events} />

            {/* Lower Operations Deck: Endpoint Monitoring + Attack Timeline */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
              <div className="lg:col-span-5">
                <DevicePanel
                  devices={state.devices}
                  threshold={state.threshold}
                  selectedDeviceId={selectedDeviceId}
                  onSelectDevice={setSelectedDeviceId}
                />
              </div>
              <div className="lg:col-span-7">
                <EventTimeline events={state.events} />
              </div>
            </div>
          </>
        ) : (
          <div className="soc-panel flex flex-1 flex-col items-center justify-center rounded-2xl py-24 text-center">
            <p className="text-sm font-semibold text-rose-200">
              MIRAGE console is waiting for the backend
            </p>
            <p className="mt-1.5 max-w-md text-xs text-slate-400">
              Detection scores, dynamic routing, intent probabilities, and events originate
              exclusively from the FastAPI backend. Start the backend and click Retry.
            </p>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/70 py-3 text-center font-mono text-[10px] text-slate-500">
        MIRAGE v0.1 · Self-contained synthetic simulation · Never scans or redirects real networks
      </footer>
    </div>
  );
}
