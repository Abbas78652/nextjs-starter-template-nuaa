import { NextRequest } from 'next/server';
import { runJobSearchAgent } from '@/lib/agents/jobSearchAgent';
import { customizeCvForJob } from '@/lib/agents/cvCustomizerAgent';
import { applyOnLinkedIn } from '@/lib/browser/linkedinApply';
import { applyOnIndeed } from '@/lib/browser/indeedApply';
import { Job } from '@/lib/jobSearch';

export const runtime = 'nodejs';
export const maxDuration = 300;

function sseEvent(type: string, data: unknown): string {
  return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
}

async function applyToJob(job: Job, tailoredCv: string) {
  if (job.source === 'linkedin') {
    return applyOnLinkedIn(job.url, tailoredCv);
  }
  if (job.source === 'indeed') {
    return applyOnIndeed(job.url, tailoredCv);
  }
  // Other sources — return the link for manual apply
  return { success: false, jobUrl: job.url, error: 'External site — apply manually' };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const cvText = searchParams.get('cvText');

  if (!cvText) {
    return new Response('Missing cvText parameter', { status: 400 });
  }

  const decodedCv = Buffer.from(cvText, 'base64').toString('utf-8');

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const push = (type: string, data: unknown) =>
        controller.enqueue(enc.encode(sseEvent(type, data)));

      try {
        push('status', { message: 'Agent 1 starting: searching jobs in Dubai...' });

        let jobs: Job[] = [];
        try {
          jobs = await runJobSearchAgent(decodedCv);
        } catch (err) {
          push('error', { message: `Job search failed: ${String(err)}` });
          push('done', { totalJobs: 0, appliedCount: 0 });
          controller.close();
          return;
        }

        if (jobs.length === 0) {
          push('status', { message: 'No matching jobs found. Try again later.' });
          push('done', { totalJobs: 0, appliedCount: 0 });
          controller.close();
          return;
        }

        push('status', { message: `Found ${jobs.length} matching jobs. Starting CV customization and applications...` });

        let appliedCount = 0;

        for (const job of jobs) {
          push('job_found', {
            id: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
            salary: job.salary,
            url: job.url,
            source: job.source,
          });

          // Agent 2: customise CV
          let tailoredCv = decodedCv;
          try {
            push('status', { message: `Tailoring CV for: ${job.title} at ${job.company}...` });
            tailoredCv = await customizeCvForJob(decodedCv, job);
            push('cv_tailored', {
              jobId: job.id,
              tailoredCvPreview: tailoredCv.slice(0, 500),
              tailoredCv,
            });
          } catch (err) {
            push('status', { message: `CV customization failed for ${job.title}: ${String(err)}` });
          }

          // Auto-apply
          try {
            push('status', { message: `Applying to: ${job.title} at ${job.company}...` });
            const result = await applyToJob(job, tailoredCv);

            if (result.success) {
              appliedCount++;
              push('applied', { jobId: job.id, jobUrl: job.url, status: 'success' });
            } else {
              push('applied', {
                jobId: job.id,
                jobUrl: job.url,
                status: 'fallback',
                error: result.error,
              });
            }
          } catch (err) {
            push('applied', {
              jobId: job.id,
              jobUrl: job.url,
              status: 'fallback',
              error: String(err),
            });
          }
        }

        push('done', { totalJobs: jobs.length, appliedCount });
      } catch (err) {
        push('error', { message: String(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
