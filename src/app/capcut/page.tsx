'use client';

import { useState } from 'react';
import { capcut, DraftResult } from '@/lib/capcut-client';

type Status = 'idle' | 'loading' | 'success' | 'error';

interface Log {
  time: string;
  level: 'info' | 'ok' | 'err';
  msg: string;
}

export default function CapCutPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [draft, setDraft] = useState<DraftResult | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [connected, setConnected] = useState<boolean | null>(null);

  function log(msg: string, level: Log['level'] = 'info') {
    setLogs((prev) => [
      { time: new Date().toLocaleTimeString(), level, msg },
      ...prev,
    ]);
  }

  async function checkHealth() {
    setStatus('loading');
    try {
      const res = await capcut.healthCheck();
      setConnected(res.status === 'connected');
      log(`Health check → ${res.status} (${res.capcut_api_url})`, res.status === 'connected' ? 'ok' : 'err');
    } catch (e) {
      setConnected(false);
      log(`Health check failed: ${(e as Error).message}`, 'err');
    } finally {
      setStatus('idle');
    }
  }

  async function createDraft() {
    setStatus('loading');
    try {
      const res = await capcut.createDraft({ width: 1920, height: 1080, fps: 30 });
      setDraft(res.result);
      log(`Draft created: ${res.result.draft_id}`, 'ok');
    } catch (e) {
      log(`createDraft failed: ${(e as Error).message}`, 'err');
    } finally {
      setStatus('idle');
    }
  }

  async function addTextOverlay() {
    if (!draft) return log('Create a draft first', 'err');
    setStatus('loading');
    try {
      await capcut.addText({
        draft_id: draft.draft_id,
        text: 'Hello from CapCut MCP!',
        start: 0,
        end: 5,
        font_size: 72,
        font_color: '#FFFFFF',
        position_y: 0.8,
        animation: 'fade_in',
      });
      log('Text overlay added', 'ok');
    } catch (e) {
      log(`addText failed: ${(e as Error).message}`, 'err');
    } finally {
      setStatus('idle');
    }
  }

  async function applyEffect() {
    if (!draft) return log('Create a draft first', 'err');
    setStatus('loading');
    try {
      await capcut.addEffect({
        draft_id: draft.draft_id,
        effect_name: 'vignette',
        start: 0,
        end: 10,
        intensity: 0.6,
      });
      log('Vignette effect applied', 'ok');
    } catch (e) {
      log(`addEffect failed: ${(e as Error).message}`, 'err');
    } finally {
      setStatus('idle');
    }
  }

  async function saveDraft() {
    if (!draft) return log('Create a draft first', 'err');
    setStatus('loading');
    try {
      const res = await capcut.saveDraft(draft.draft_id);
      log(`Draft saved → ${res.result.draft_url}`, 'ok');
    } catch (e) {
      log(`saveDraft failed: ${(e as Error).message}`, 'err');
    } finally {
      setStatus('idle');
    }
  }

  const busy = status === 'loading';

  return (
    <main className="min-h-screen bg-black text-white font-sans p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CapCut MCP</h1>
          <p className="text-gray-400 mt-1 text-sm">
            Automate CapCut video editing via the VectCutAPI backend
          </p>
        </div>

        {/* Connection status */}
        <section className="border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">Connection</h2>
          <div className="flex items-center gap-3">
            <span
              className={`w-3 h-3 rounded-full ${
                connected === null ? 'bg-gray-600' : connected ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span className="text-sm">
              {connected === null ? 'Not checked' : connected ? 'VectCutAPI connected' : 'VectCutAPI unreachable'}
            </span>
            <button
              onClick={checkHealth}
              disabled={busy}
              className="ml-auto text-xs bg-gray-800 hover:bg-gray-700 disabled:opacity-40 px-3 py-1.5 rounded-lg transition"
            >
              Check
            </button>
          </div>
        </section>

        {/* Draft */}
        <section className="border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">Draft</h2>
          {draft ? (
            <div className="text-sm space-y-1 text-gray-300">
              <p><span className="text-gray-500">ID:</span> <code className="text-green-400">{draft.draft_id}</code></p>
              <p><span className="text-gray-500">Size:</span> {draft.width}×{draft.height} @ {draft.fps}fps</p>
              <p><span className="text-gray-500">Created:</span> {new Date(draft.created_at).toLocaleString()}</p>
            </div>
          ) : (
            <p className="text-sm text-gray-600">No draft yet</p>
          )}
          <button
            onClick={createDraft}
            disabled={busy}
            className="text-sm bg-white text-black hover:bg-gray-200 disabled:opacity-40 px-4 py-2 rounded-lg font-medium transition"
          >
            {busy ? 'Working…' : 'Create Draft (1920×1080)'}
          </button>
        </section>

        {/* Actions */}
        <section className="border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">Actions</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Add Text Overlay', fn: addTextOverlay },
              { label: 'Apply Vignette Effect', fn: applyEffect },
              { label: 'Save Draft', fn: saveDraft },
            ].map(({ label, fn }) => (
              <button
                key={label}
                onClick={fn}
                disabled={busy || !draft}
                className="text-sm bg-gray-800 hover:bg-gray-700 disabled:opacity-40 px-4 py-2 rounded-lg transition"
              >
                {label}
              </button>
            ))}
          </div>
          {!draft && <p className="text-xs text-gray-600">Create a draft first to enable actions</p>}
        </section>

        {/* Log */}
        <section className="border border-gray-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">Log</h2>
            {logs.length > 0 && (
              <button onClick={() => setLogs([])} className="text-xs text-gray-600 hover:text-gray-400">
                Clear
              </button>
            )}
          </div>
          {logs.length === 0 ? (
            <p className="text-xs text-gray-700">No activity yet</p>
          ) : (
            <ul className="space-y-1 font-mono text-xs max-h-48 overflow-y-auto">
              {logs.map((l, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-gray-600 shrink-0">{l.time}</span>
                  <span
                    className={
                      l.level === 'ok' ? 'text-green-400' : l.level === 'err' ? 'text-red-400' : 'text-gray-300'
                    }
                  >
                    {l.msg}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Setup note */}
        <p className="text-xs text-gray-700 leading-relaxed">
          Requires{' '}
          <a
            href="https://github.com/Atx-Guy/capcut-mcp-server"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-500 hover:text-gray-300 underline"
          >
            VectCutAPI
          </a>{' '}
          running on <code>localhost:9001</code>. Set <code>CAPCUT_API_URL</code> in <code>.env.local</code> to
          override.
        </p>
      </div>
    </main>
  );
}
