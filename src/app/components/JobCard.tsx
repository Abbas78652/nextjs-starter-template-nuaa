'use client';

import { useState } from 'react';

export interface JobCardData {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string | null;
  url: string;
  source: string;
  status: 'searching' | 'tailoring' | 'applying' | 'applied' | 'fallback';
  tailoredCv?: string;
  error?: string;
}

interface JobCardProps {
  job: JobCardData;
}

const sourceLabel: Record<string, string> = {
  linkedin: 'LinkedIn',
  indeed: 'Indeed',
  other: 'Other',
};

const statusConfig: Record<JobCardData['status'], { label: string; color: string }> = {
  searching: { label: 'Found', color: 'bg-blue-100 text-blue-700' },
  tailoring: { label: 'Tailoring CV...', color: 'bg-yellow-100 text-yellow-700' },
  applying: { label: 'Applying...', color: 'bg-orange-100 text-orange-700' },
  applied: { label: 'Applied ✓', color: 'bg-green-100 text-green-700' },
  fallback: { label: 'Apply Manually', color: 'bg-gray-100 text-gray-600' },
};

export default function JobCard({ job }: JobCardProps) {
  const [cvOpen, setCvOpen] = useState(false);
  const { label, color } = statusConfig[job.status];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color}`}>{label}</span>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
              {sourceLabel[job.source] ?? job.source}
            </span>
          </div>
          <h3 className="font-semibold text-gray-900 text-base leading-snug">{job.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {job.company} · {job.location}
          </p>
          {job.salary ? (
            <p className="text-sm font-medium text-green-700 mt-1">{job.salary} / month</p>
          ) : (
            <p className="text-xs text-gray-400 mt-1">Salary not disclosed</p>
          )}
          {job.error && (
            <p className="text-xs text-amber-600 mt-1 italic">{job.error}</p>
          )}
        </div>

        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
        >
          View Job
        </a>
      </div>

      {job.tailoredCv && (
        <div className="mt-4 border-t pt-3">
          <button
            onClick={() => setCvOpen((o) => !o)}
            className="text-sm text-blue-600 hover:underline font-medium"
          >
            {cvOpen ? '▲ Hide Tailored CV' : '▼ View Tailored CV'}
          </button>
          {cvOpen && (
            <pre className="mt-3 bg-gray-50 border rounded-xl p-4 text-xs text-gray-700 whitespace-pre-wrap overflow-auto max-h-80 font-mono">
              {job.tailoredCv}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
