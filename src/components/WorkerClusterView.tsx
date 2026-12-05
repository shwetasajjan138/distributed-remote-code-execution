import React, { useState } from 'react';
import { Cpu, AlertOctagon, CheckCircle2, ShieldAlert, RefreshCw, Zap, TrendingUp, Info } from 'lucide-react';
import { WorkerNode } from '../types';

interface WorkerClusterViewProps {
  workers: WorkerNode[];
  queuedCount: number;
  onSimulateCrash: (workerId: string) => void;
  onAddWorker: () => void;
}

export const WorkerClusterView: React.FC<WorkerClusterViewProps> = ({
  workers,
  queuedCount,
  onSimulateCrash,
  onAddWorker,
}) => {
  const [targetPerWorker, setTargetPerWorker] = useState<number>(3);
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);
  const [simulatedQueueDepth, setSimulatedQueueDepth] = useState<number>(queuedCount);

  // Calculate target replicas according to HPA formula
  // Desired Replicas = ceil(Queue Depth / Target Per Worker)
  const calculatedTargetReplicas = Math.max(
    1,
    Math.min(
      10,
      simulatedQueueDepth === 0 ? 1 : Math.ceil(simulatedQueueDepth / targetPerWorker)
    )
  );

  const activeWorkerCount = workers.filter((w) => w.status !== 'offline').length;
  const isScaleNeeded = calculatedTargetReplicas !== activeWorkerCount;

  const triggerAutoscale = () => {
    if (calculatedTargetReplicas > activeWorkerCount) {
      const diff = calculatedTargetReplicas - activeWorkerCount;
      for (let i = 0; i < diff; i++) {
        onAddWorker();
      }
    }
    setCooldownRemaining(15);
    const interval = setInterval(() => {
      setCooldownRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
          <span className="text-xs font-mono text-slate-400 uppercase">Broker Queue Depth</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-amber-400">{queuedCount}</span>
            <span className="text-xs text-slate-400">Tasks Pending</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Prefetch Multiplier: 1 (Fair AMQP Distribution)</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
          <span className="text-xs font-mono text-slate-400 uppercase">AMQP Queue Priority</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-amber-300">x-max-priority: 10</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">P:10 Contest Pre-empts P:5 Practice Queue</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
          <span className="text-xs font-mono text-slate-400 uppercase">Autoscaler Engine (Phase 12)</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">{calculatedTargetReplicas} Workers</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">HPA Formula Target ({targetPerWorker} tasks/worker limit)</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
          <span className="text-xs font-mono text-slate-400 uppercase">Active Celery Workers</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-indigo-400">{activeWorkerCount}</span>
            <span className="text-xs text-slate-400">Total Replicas</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Scalable via `docker compose up --scale worker=N`</p>
        </div>
      </div>

      {/* Phase 12: Autoscaler Controller Panel */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Phase 12: Queue-Depth Worker Autoscaler Daemon
                <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">
                  HPA Analog Active
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically adjusts worker replicas based on real-time RabbitMQ backlog.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            {cooldownRemaining > 0 ? (
              <span className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-lg flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Cooldown Active ({cooldownRemaining}s)
              </span>
            ) : isScaleNeeded ? (
              <button
                onClick={triggerAutoscale}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4" /> Apply Scale to {calculatedTargetReplicas} Replicas
              </button>
            ) : (
              <span className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-lg flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Optimal Replicas ({activeWorkerCount})
              </span>
            )}
          </div>
        </div>

        {/* HPA Formula Calculator & Simulation Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="text-slate-400 font-semibold block text-[11px] uppercase">Simulate Queue Spike</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="30"
                value={simulatedQueueDepth}
                onChange={(e) => setSimulatedQueueDepth(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
              <span className="text-amber-400 font-bold text-sm w-12 text-right">{simulatedQueueDepth} tasks</span>
            </div>
            <p className="text-[10px] text-slate-500">Drag to simulate incoming submission load spikes.</p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="text-slate-400 font-semibold block text-[11px] uppercase">Target Messages Per Worker</span>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTargetPerWorker(Math.max(1, targetPerWorker - 1))}
                className="px-2 py-1 bg-slate-800 rounded text-slate-200"
              >
                -
              </button>
              <span className="text-indigo-300 font-bold text-sm">{targetPerWorker} tasks / worker</span>
              <button
                type="button"
                onClick={() => setTargetPerWorker(targetPerWorker + 1)}
                className="px-2 py-1 bg-slate-800 rounded text-slate-200"
              >
                +
              </button>
            </div>
            <p className="text-[10px] text-slate-500">Target utilization metric trigger threshold.</p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-1.5">
            <span className="text-slate-400 font-semibold block text-[11px] uppercase">HPA Replica Calculation</span>
            <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[11px]">
              Desired = ⌈{simulatedQueueDepth} / {targetPerWorker}⌉ = <strong className="text-emerald-400">{calculatedTargetReplicas}</strong>
            </div>
            <div className="text-[10px] text-slate-400 flex justify-between">
              <span>Min Bounds: 1</span>
              <span>Max Bounds: 10</span>
            </div>
          </div>
        </div>

        {/* Kubernetes HPA / KEDA Viva Explanation Banner */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-indigo-300">
            <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Project Viva Defense Note: Docker Compose Autoscaler vs Kubernetes KEDA HPA</span>
          </div>
          <p className="text-slate-300 text-[11px] leading-relaxed">
            In this local environment, <code className="text-amber-300 font-mono">autoscaler.py</code> acts as a lightweight daemon invoking <code className="text-emerald-300 font-mono">docker compose up --scale worker=N</code>. In a production Kubernetes cluster, this is replaced by <strong>KEDA (Kubernetes Event-driven Autoscaling)</strong> using a custom RabbitMQ trigger (`rabbitmq` scaler). KEDA continuously queries AMQP queue depth metrics via Prometheus or RabbitMQ Management HTTP and scales Kubernetes <code className="text-indigo-300 font-mono">Deployment</code> pods horizontally from 0 to N seamlessly.
          </p>
        </div>
      </div>

      {/* Worker Pool Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-indigo-400" />
              Celery Worker Replicas & Fault-Tolerance Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Demonstrates automatic AMQP task requeuing when a worker crashes mid-evaluation.
            </p>
          </div>

          <button
            onClick={onAddWorker}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-all shadow-md shadow-indigo-600/20"
          >
            <Zap className="w-4 h-4" />
            Scale Worker +1
          </button>
        </div>

        {/* Worker Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((worker) => {
            const isOffline = worker.status === 'offline';
            const isExecuting = worker.status === 'executing';

            return (
              <div
                key={worker.id}
                className={`p-4 rounded-xl border transition-all ${
                  isOffline
                    ? 'bg-rose-950/20 border-rose-500/30'
                    : isExecuting
                    ? 'bg-indigo-950/30 border-indigo-500/40'
                    : 'bg-slate-800/40 border-slate-700/60'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-slate-800 text-slate-300 rounded-lg font-mono text-xs font-bold">
                      {worker.name}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase border ${
                      isOffline
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        : isExecuting
                        ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    {worker.status}
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono text-slate-300 mb-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Processed Tasks:</span>
                    <span className="font-bold text-white">{worker.processedCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current Task:</span>
                    <span className="text-indigo-300">
                      {worker.currentSubmissionId ? `#${worker.currentSubmissionId}` : 'None'}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end">
                  {!isOffline ? (
                    <button
                      onClick={() => onSimulateCrash(worker.id)}
                      className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-3 py-1.5 rounded-lg transition-all"
                    >
                      <AlertOctagon className="w-3.5 h-3.5" />
                      Simulate Crash (kill -9)
                    </button>
                  ) : (
                    <span className="text-[11px] text-amber-400 flex items-center gap-1 font-mono">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Requeuing task to RabbitMQ...
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
