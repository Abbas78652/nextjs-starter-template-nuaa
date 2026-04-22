'use client';

import { useState, useCallback } from 'react';
import CVUpload from './components/CVUpload';
import JobCard, { JobCardData } from './components/JobCard';
import AgentLog from './components/AgentLog';

type AppState = 'upload' | 'running' | 'done';

export default function Home() {
  const [state, setState] = useState<AppState>('upload');
  const [cvText, setCvText] = useState<string>('');
  const [jobs, setJobs] = useState<JobCardData[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [summary, setSummary] = useState<{ totalJobs: number; appliedCount: number } | null>(null);

  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [...prev, msg]);
  }, []);

  const updateJob = useCallback((id: string, patch: Partial<JobCardData>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  async function startSearch() {
    if (!cvText) return;
    setState('running');
    setJobs([]);
    setLogs([]);
    setSummary(null);

    const encoded = btoa(unescape(encodeURIComponent(cvText)));
    const url = `/api/agents/orchestrate?cvText=${encodeURIComponent(encoded)}`;
    const es = new EventSource(url);

    const parse = (e: Event) => JSON.parse((e as MessageEvent).data);

    es.addEventListener('status', (e) => {
      const data = parse(e);
      addLog(data.message);
    });

    es.addEventListener('job_found', (e) => {
      const data = parse(e);
      addLog(`Found: ${data.title} at ${data.company} — ${data.url}`);
      setJobs((prev) => [
        ...prev,
        {
          id: data.id,
          title: data.title,
          company: data.company,
          location: data.location,
          salary: data.salary,
          url: data.url,
          source: data.source,
          status: 'searching',
        },
      ]);
    });

    es.addEventListener('cv_tailored', (e) => {
      const data = parse(e);
      addLog(`CV tailored for job ${data.jobId}`);
      updateJob(data.jobId, { tailoredCv: data.tailoredCv, status: 'applying' });
    });

    es.addEventListener('applied', (e) => {
      const data = parse(e);
      const success = data.status === 'success';
      addLog(
        success
          ? `Applied successfully → ${data.jobUrl}`
          : `Manual apply needed → ${data.jobUrl}${data.error ? ` (${data.error})` : ''}`
      );
      updateJob(data.jobId, {
        status: success ? 'applied' : 'fallback',
        error: data.error,
      });
    });

    es.addEventListener('error', (e) => {
      const data = parse(e);
      addLog(`Error: ${data.message}`);
    });

    es.addEventListener('done', (e) => {
      const data = parse(e);
      setSummary({ totalJobs: data.totalJobs, appliedCount: data.appliedCount });
      addLog(`Done — ${data.appliedCount}/${data.totalJobs} jobs applied.`);
      setState('done');
      es.close();
    });

    es.onerror = () => {
      addLog('Connection lost. Check console for details.');
      setState('done');
      es.close();
    };
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight">
            Dubai Job Search Agent
          </h1>
          <p className="mt-3 text-gray-500 text-lg">
            Upload your CV · AI finds jobs on LinkedIn & Indeed · Auto-applies with a tailored CV
          </p>
          <p className="mt-1 text-sm text-blue-600 font-medium">
            Salary filter: AED 6,000+ / month · Dubai only
          </p>
        </div>

        {/* Upload state */}
        {state === 'upload' && (
          <div className="flex flex-col items-center gap-8">
            <CVUpload onCvReady={(text) => setCvText(text)} />

            {cvText && (
              <div className="w-full max-w-lg">
                <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700 mb-4">
                  CV parsed — {cvText.length.toLocaleString()} characters extracted
                </div>
                <button
                  onClick={startSearch}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg rounded-2xl transition-colors shadow-md hover:shadow-lg"
                >
                  Start Search &amp; Apply
                </button>
              </div>
            )}
          </div>
        )}

        {/* Running / Done states */}
        {(state === 'running' || state === 'done') && (
          <div className="flex flex-col gap-6">
            {/* Agent log */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
                  Agent Activity
                </h2>
                {state === 'running' && (
                  <span className="flex items-center gap-1.5 text-xs text-blue-600">
                    <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                    Running
                  </span>
                )}
              </div>
              <AgentLog messages={logs} />
            </div>

            {/* Summary */}
            {summary && (
              <div className="bg-blue-600 text-white rounded-2xl p-5 text-center">
                <p className="text-2xl font-bold">{summary.appliedCount} / {summary.totalJobs}</p>
                <p className="text-blue-200 text-sm mt-1">applications submitted · {summary.totalJobs - summary.appliedCount} require manual apply</p>
                <button
                  onClick={() => { setState('upload'); setCvText(''); setJobs([]); setLogs([]); setSummary(null); }}
                  className="mt-4 px-5 py-2 bg-white text-blue-700 font-medium rounded-xl text-sm hover:bg-blue-50 transition-colors"
                >
                  Start New Search
                </button>
              </div>
            )}

            {/* Job cards */}
            {jobs.length > 0 && (
              <div>
                <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide mb-3">
                  Matching Jobs ({jobs.length})
                </h2>
                <div className="flex flex-col gap-4">
                  {jobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
