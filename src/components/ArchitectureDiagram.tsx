import React, { useState } from 'react';
import { Server, Database, Cpu, ShieldAlert, ArrowRight, CheckCircle2, Zap, AlertTriangle, HelpCircle } from 'lucide-react';

export const ArchitectureDiagram: React.FC = () => {
  const [selectedComponent, setSelectedComponent] = useState<string>('overview');

  const componentsData: Record<string, { title: string; subtitle: string; description: string; highlights: string[]; vivaTalkingPoints: string }> = {
    overview: {
      title: 'System End-to-End Execution Pipeline',
      subtitle: 'Asynchronous, Decoupled Code Evaluation Architecture',
      description: 'The user submits source code via the FastAPI HTTP endpoint. The API immediately stores the submission with state QUEUED in PostgreSQL and dispatches an AMQP message to RabbitMQ. A Celery worker process dequeues the message, creates an ephemeral Docker container with strict cgroup/namespace limits, compiles & executes the code against test cases, and updates the database with exact metrics.',
      highlights: [
        'Non-blocking HTTP intake (202 Accepted response in < 10ms)',
        'Guaranteed AMQP delivery with manual task acknowledgment',
        'Strict ephemeral Docker sandboxing per test case',
        'Complete host-level resource isolation (CPU, RAM, PIDs, Network)'
      ],
      vivaTalkingPoints: 'Key Defense Point: Decoupling submission intake from execution prevents untrusted slow/infinite code execution from blocking API request handlers or causing Denial of Service.'
    },
    api: {
      title: 'FastAPI Stateless Backend Service',
      subtitle: 'Submission Intake & Status Query Interface',
      description: 'Built with Python FastAPI and Async SQLAlchemy. Acts as an API gateway that validates source code size, language parameters, and authorization before enqueueing task payloads to RabbitMQ.',
      highlights: [
        'Asynchronous non-blocking event loop (uvicorn)',
        'Pydantic v2 input schema validation and bounds checking',
        'Stateless horizontally scalable API nodes behind a load balancer',
        'Exposes REST endpoints for submissions, polling, and problem management'
      ],
      vivaTalkingPoints: 'Why FastAPI over Flask or Django? FastAPI native async/await provides high throughput for I/O bound database and queue interactions without blocking.'
    },
    broker: {
      title: 'RabbitMQ Message Broker (AMQP 0-9-1)',
      subtitle: 'Reliable Task Distribution & Dead-Letter Handling',
      description: 'Maintains durable task queues between the API and Worker Cluster. Utilizes manual worker acknowledgments to ensure tasks are never lost even if a worker crashes mid-evaluation.',
      highlights: [
        'Persistent durable queue storage on disk',
        'Automatic task requeuing on worker loss (task_reject_on_worker_lost)',
        'Dead-Letter Exchange (DLX) for unrecoverable corrupted submissions',
        'Prefetch multiplier set to 1 for uniform load distribution across workers'
      ],
      vivaTalkingPoints: 'Tradeoff Justification: RabbitMQ + Celery provides explicit AMQP message acknowledgments and DLQs, making it superior to simple Redis lists for mission-critical code judge reliability.'
    },
    worker: {
      title: 'Celery Evaluation Worker Cluster',
      subtitle: 'Autonomous Execution Nodes running docker-py',
      description: 'Worker nodes pull submission tasks from RabbitMQ, retrieve test case inputs from PostgreSQL, compile/run code inside isolated Docker containers via the Docker SDK for Python, and stream test execution results.',
      highlights: [
        'Uses Python docker-py SDK rather than shelling out to docker CLI',
        'Isolated temporary build directory per evaluation run',
        'Supports N horizontal worker replicas via simple docker-compose scaling',
        'Guaranteed try/finally container teardown prevents resource leaks'
      ],
      vivaTalkingPoints: 'Why docker-py instead of subprocess CLI calls? The Docker SDK avoids shell injection vulnerabilities and allows precise programmatic access to container exit codes, memory stats, and stream pipes.'
    },
    sandbox: {
      title: 'Docker Isolated Security Sandbox',
      subtitle: 'Multi-Layered cgroup & Namespace Isolation',
      description: 'Every execution runs inside a single-use Docker container stripped of all kernel capabilities, with no internet access, strict memory limits, read-only filesystem, and non-root runner user.',
      highlights: [
        '--network none: Prevents network socket creation or data exfiltration',
        '--memory 256m --memory-swap 256m: Strict limit against RAM exhaustion',
        '--pids-limit 64: Total mitigation against fork bomb exploit attempts',
        '--read-only + tmpfs: Prevents filesystem persistence or binary modification'
      ],
      vivaTalkingPoints: 'Security Defense: We treat all user code as malicious by default. By stripping capabilities and enforcing cgroup limits on the host side, hostile code cannot escape or starve host resources.'
    }
  };

  const curr = componentsData[selectedComponent] || componentsData.overview;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              Distributed System Architecture & Communication Flow
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Click on any component node in the pipeline below to inspect its operational role, security features, and viva presentation talking points.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-indigo-950/40 border border-indigo-500/30 px-3 py-2 rounded-lg text-xs text-indigo-300">
            <Zap className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Phase 0 Architecture Verified</span>
          </div>
        </div>

        {/* Visual Architecture Pipeline */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-5 gap-3 relative">
          {/* Node 1: API */}
          <button
            onClick={() => setSelectedComponent('api')}
            className={`p-4 rounded-xl border transition-all text-left relative group ${
              selectedComponent === 'api'
                ? 'bg-indigo-600/20 border-indigo-500 ring-2 ring-indigo-500/30'
                : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
                <Server className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                Port 8000
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">1. FastAPI API</h3>
            <p className="text-xs text-slate-400 mt-1">Submissions Intake</p>
            <div className="mt-3 flex items-center text-[11px] text-indigo-400 font-medium">
              Inspect API Layer <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Node 2: Database */}
          <button
            onClick={() => setSelectedComponent('overview')}
            className={`p-4 rounded-xl border transition-all text-left relative group ${
              selectedComponent === 'overview'
                ? 'bg-blue-600/20 border-blue-500 ring-2 ring-blue-500/30'
                : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="p-2 bg-blue-500/20 text-blue-400 rounded-lg">
                <Database className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                PostgreSQL
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">2. Relational DB</h3>
            <p className="text-xs text-slate-400 mt-1">State & Test Cases</p>
            <div className="mt-3 flex items-center text-[11px] text-blue-400 font-medium">
              Inspect Data Layer <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Node 3: Message Queue */}
          <button
            onClick={() => setSelectedComponent('broker')}
            className={`p-4 rounded-xl border transition-all text-left relative group ${
              selectedComponent === 'broker'
                ? 'bg-amber-600/20 border-amber-500 ring-2 ring-amber-500/30'
                : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="p-2 bg-amber-500/20 text-amber-400 rounded-lg">
                <Zap className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                AMQP 5672
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">3. RabbitMQ</h3>
            <p className="text-xs text-slate-400 mt-1">Durable Queue & DLQ</p>
            <div className="mt-3 flex items-center text-[11px] text-amber-400 font-medium">
              Inspect Queue Broker <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Node 4: Celery Worker */}
          <button
            onClick={() => setSelectedComponent('worker')}
            className={`p-4 rounded-xl border transition-all text-left relative group ${
              selectedComponent === 'worker'
                ? 'bg-purple-600/20 border-purple-500 ring-2 ring-purple-500/30'
                : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="p-2 bg-purple-500/20 text-purple-400 rounded-lg">
                <Cpu className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                N Replicas
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">4. Celery Workers</h3>
            <p className="text-xs text-slate-400 mt-1">Distributed Evaluation</p>
            <div className="mt-3 flex items-center text-[11px] text-purple-400 font-medium">
              Inspect Workers <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Node 5: Docker Sandbox */}
          <button
            onClick={() => setSelectedComponent('sandbox')}
            className={`p-4 rounded-xl border transition-all text-left relative group ${
              selectedComponent === 'sandbox'
                ? 'bg-emerald-600/20 border-emerald-500 ring-2 ring-emerald-500/30'
                : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                docker-py
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">5. Docker Sandbox</h3>
            <p className="text-xs text-slate-400 mt-1">Resource Isolation</p>
            <div className="mt-3 flex items-center text-[11px] text-emerald-400 font-medium">
              Inspect Sandbox <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>

      {/* Component Details Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
              Component Deep-Dive
            </span>
            <h3 className="text-lg font-bold text-white mt-1">{curr.title}</h3>
            <p className="text-xs text-slate-400">{curr.subtitle}</p>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{curr.description}</p>

          <div>
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Key Engineering Features:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {curr.highlights.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Defense / Viva Note Card */}
        <div className="bg-gradient-to-br from-indigo-950/50 to-slate-900 border border-indigo-500/30 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-400 mb-3">
              <HelpCircle className="w-5 h-5" />
              <h4 className="text-sm font-bold text-white">Academic Defense / Viva Note</h4>
            </div>
            <p className="text-xs text-indigo-200 leading-relaxed bg-indigo-900/30 p-3 rounded-lg border border-indigo-500/20">
              "{curr.vivaTalkingPoints}"
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-500/20">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Selected View:</span>
              <span className="font-mono text-indigo-300 font-semibold uppercase">{selectedComponent}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
