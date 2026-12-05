import React, { useState, useEffect } from 'react';
import { Activity, Bell, Server, BarChart3, Radio, FileText, CheckCircle2, AlertTriangle, Cpu, Terminal, Sparkles, Database, RefreshCw } from 'lucide-react';
import { fetchPrometheusMetrics } from '../utils/apiClient';

export const ObservabilityDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'metrics' | 'alerts' | 'grafana'>('metrics');
  const [isLive, setIsLive] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<{
    queueDepth: number;
    activeWorkers: number;
    dlqSize: number;
    avgJudgeTimeMs: number;
    rawText: string;
    verdicts: Record<string, number>;
  }>({
    queueDepth: 0,
    activeWorkers: 3,
    dlqSize: 0,
    avgJudgeTimeMs: 0,
    rawText: 'Loading live metrics...',
    verdicts: { ACCEPTED: 0, WRONG_ANSWER: 0, TIME_LIMIT_EXCEEDED: 0, SYSTEM_ERROR: 0 }
  });

  const loadMetrics = async () => {
    setIsLoading(true);
    try {
      const data = await fetchPrometheusMetrics();
      setMetrics(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
    const timer = setInterval(() => {
      if (isLive) loadMetrics();
    }, 4000);
    return () => clearInterval(timer);
  }, [isLive]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Phase 14: Prometheus & Grafana Observability Engine
                <span className="text-xs bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Prometheus Scraper
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time metrics export (`GET /api/metrics`), DLQ threshold alert triggers, and Grafana dashboard integration.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <button
              onClick={loadMetrics}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors"
              title="Refresh Metrics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setActiveTab('metrics')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'metrics'
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Metrics
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === 'alerts'
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              Alert Rules {metrics.dlqSize > 0 && <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.2 rounded-full">1</span>}
            </button>
            <button
              onClick={() => setActiveTab('grafana')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'grafana'
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Grafana Model
            </button>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Queue Depth (`queue_depth`)</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-amber-300">{metrics.queueDepth} tasks</span>
              <span className="text-[10px] text-emerald-400 font-sans">Active Broker</span>
            </div>
            <p className="text-[10px] text-slate-500 font-sans">RabbitMQ AMQP Submissions Backlog</p>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active Workers (`active_workers`)</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-emerald-400">{metrics.activeWorkers} replicas</span>
              <span className="text-[10px] text-slate-400 font-sans">Celery Pool</span>
            </div>
            <p className="text-[10px] text-slate-500 font-sans">Active Evaluation Worker Cluster</p>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">DLQ Poison Pills (`dlq_size`)</span>
            <div className="flex items-baseline justify-between">
              <span className={`text-2xl font-bold ${metrics.dlqSize > 0 ? 'text-rose-400' : 'text-slate-200'}`}>
                {metrics.dlqSize} jobs
              </span>
              <span className={`text-[10px] font-sans ${metrics.dlqSize > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {metrics.dlqSize > 0 ? 'Action Req' : 'Healthy'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-sans">Submissions failed 3x retries to DLQ</p>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Avg Latency (`avg_judge_time`)</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-indigo-300">{metrics.avgJudgeTimeMs} ms</span>
              <span className="text-[10px] text-slate-400 font-sans">Wall Clock</span>
            </div>
            <p className="text-[10px] text-slate-500 font-sans">Measured Container Sandbox Latency</p>
          </div>
        </div>
      </div>

      {/* Tab Content 1: Live Metrics & Exporter Stream */}
      {activeTab === 'metrics' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              <h3 className="text-sm font-bold text-white">Prometheus Exporter Format Output (`GET /api/metrics`)</h3>
            </div>
            <span className="text-[11px] text-slate-400">Content-Type: text/plain; version=0.0.4</span>
          </div>

          <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs text-indigo-300 leading-relaxed overflow-x-auto selection:bg-indigo-500 selection:text-white">
            {metrics.rawText}
          </pre>
        </div>
      )}

      {/* Tab Content 2: Alert Rules & Alertmanager Status */}
      {activeTab === 'alerts' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 font-mono">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Prometheus Alert Rules Configuration (`alert_rules.yml`)</h3>
            </div>
            <span className="text-xs text-slate-400">Evaluation Interval: 5s</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {/* Alert Rule 1 */}
            <div className={`p-4 rounded-xl border transition-all ${
              metrics.dlqSize > 0
                ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  {metrics.dlqSize > 0 ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 animate-bounce" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>Alert Rule: DeadLetterQueueNotEmpty</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                  metrics.dlqSize > 0 ? 'bg-rose-500 text-white' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {metrics.dlqSize > 0 ? 'FIRING [CRITICAL]' : 'OK [NORMAL]'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 font-sans">
                Expr: <code className="text-amber-300 font-mono">dead_letter_queue_size &gt; 0</code> for 10s.
              </p>
              <div className="mt-2 text-[11px] p-2 bg-slate-900/80 rounded border border-slate-800 text-slate-300 font-sans">
                <strong>Summary:</strong> Dead Letter Queue Poison Pill Detected. Submissions failing 3x max retries routed to DLQ.
              </div>
            </div>

            {/* Alert Rule 2 */}
            <div className={`p-4 rounded-xl border transition-all ${
              metrics.queueDepth > 15
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  {metrics.queueDepth > 15 ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>Alert Rule: HighQueueBacklog</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                  metrics.queueDepth > 15 ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {metrics.queueDepth > 15 ? 'FIRING [WARNING]' : 'OK [NORMAL]'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 font-sans">
                Expr: <code className="text-amber-300 font-mono">queue_depth &gt; 15</code> for 15s.
              </p>
              <div className="mt-2 text-[11px] p-2 bg-slate-900/80 rounded border border-slate-800 text-slate-300 font-sans">
                <strong>Summary:</strong> AMQP Submission Queue Backlog Spike. Depth exceeds 15 jobs, triggering KEDA autoscaler.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 3: Grafana JSON Model */}
      {activeTab === 'grafana' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">Grafana Provisioning Dashboard JSON (`grafana_dashboard.json`)</h3>
            </div>
            <span className="text-[11px] text-slate-400">Target Port: 3001</span>
          </div>
          <p className="text-xs text-slate-400 font-sans">
            Pre-configured dashboard template mounted into the Grafana container port <code className="text-indigo-300 font-mono">3001</code>.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-sans">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
              <span className="font-bold text-indigo-300 block">Panel 1: Queue Depth</span>
              <p className="text-[10px] text-slate-400">Timeseries graph monitoring AMQP message backlog over time.</p>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
              <span className="font-bold text-emerald-300 block">Panel 2: Active Worker Replicas</span>
              <p className="text-[10px] text-slate-400">Single stat counter tracking live autoscaled worker nodes.</p>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
              <span className="font-bold text-amber-300 block">Panel 3: Verdict Breakdown</span>
              <p className="text-[10px] text-slate-400">Rate metrics charting Accepted vs WA vs TLE vs System Error rates.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
