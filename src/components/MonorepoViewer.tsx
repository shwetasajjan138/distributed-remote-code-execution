import React, { useState } from 'react';
import { FileCode, Folder, Copy, Check, Download } from 'lucide-react';

export const MonorepoViewer: React.FC = () => {
  const files: Record<string, { path: string; language: string; content: string }> = {
    'docker-compose.yml': {
      path: '/docker-compose.yml',
      language: 'yaml',
      content: `version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: judge_postgres
    environment:
      POSTGRES_USER: judge_user
      POSTGRES_PASSWORD: judge_secure_password_123
      POSTGRES_DB: online_judge_db
    ports:
      - "5432:5432"

  rabbitmq:
    image: rabbitmq:3.12-management-alpine
    container_name: judge_rabbitmq
    ports:
      - "5672:5672"   # AMQP
      - "15672:15672" # Management UI

  api:
    build: ./api
    ports:
      - "8000:8000"
    depends_on:
      - postgres
      - rabbitmq

  worker:
    build: ./worker
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    depends_on:
      - postgres
      - rabbitmq`
    },
    'api/main.py': {
      path: '/api/main.py',
      language: 'python',
      content: `from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from celery import Celery

app = FastAPI(title="Distributed Remote Code Execution API")
celery_client = Celery("eval_tasks", broker="amqp://guest:guest@rabbitmq:5672//")

@app.post("/submissions", status_code=status.HTTP_202_ACCEPTED)
async def create_submission(payload: SubmissionCreate, db: AsyncSession = Depends(get_db)):
    # 1. Store submission in PostgreSQL as QUEUED
    # 2. Dispatch task to RabbitMQ via Celery
    celery_client.send_task("tasks.evaluate_submission", kwargs={"submission_id": sub.id})
    return sub`
    },
    'worker/celery_app.py': {
      path: '/worker/celery_app.py',
      language: 'python',
      content: `import os
from celery import Celery

app = Celery("judge_worker", broker=os.getenv("CELERY_BROKER_URL"))

app.conf.update(
    task_prefetch_multiplier=1,
    task_acks_late=True, # Acknowledge AFTER execution (guarantees requeue on crash)
    task_reject_on_worker_lost=True
)`
    },
    'worker/sandbox.py': {
      path: '/worker/sandbox.py',
      language: 'python',
      content: `import docker

class DockerSandboxEngine:
    def __init__(self):
        self.client = docker.from_env()

    def run_container(self, image: str, code_path: str):
        # Enforces: --network none, --memory 256m, --cpus 0.5, --pids-limit 64, --read-only
        container = self.client.containers.run(
            image=image,
            network_mode="none",
            mem_limit="256m",
            nano_cpus=500000000, # 0.5 CPUs
            pids_limit=64,
            read_only=True,
            detach=True
        )`
    }
  };

  const [activeFileKey, setActiveFileKey] = useState<string>('docker-compose.yml');
  const [copied, setCopied] = useState<boolean>(false);

  const activeFile = files[activeFileKey] || files['docker-compose.yml'];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      <div className="grid grid-cols-1 md:grid-cols-4 border-b border-slate-800">
        <div className="p-4 bg-slate-950 border-r border-slate-800">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Folder className="w-4 h-4 text-indigo-400" />
            Monorepo File Explorer
          </h3>

          <div className="space-y-1">
            {Object.keys(files).map((key) => (
              <button
                key={key}
                onClick={() => setActiveFileKey(key)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition-all flex items-center gap-2 ${
                  activeFileKey === key
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <FileCode className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{key}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3 bg-slate-950 p-4 font-mono text-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 text-slate-400 text-xs">
              <span>{activeFile.path}</span>
              <div className="flex items-center gap-2">
                <a
                  href="/distributed-remote-code-execution-system.zip"
                  download="distributed-remote-code-execution-system.zip"
                  className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1 rounded transition-all shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download ZIP</span>
                </a>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <pre className="text-slate-200 overflow-x-auto leading-relaxed">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
