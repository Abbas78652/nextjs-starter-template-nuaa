import Anthropic from '@anthropic-ai/sdk';
import { Job } from '../jobSearch';

const client = new Anthropic();

export async function customizeCvForJob(cvText: string, job: Job): Promise<string> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: `You are an expert CV/resume writer. Your task is to tailor a CV to a specific job description.

Rules:
- Preserve all factual information (names, dates, companies, credentials)
- Reorder bullet points to put the most relevant experience first
- Rephrase descriptions to match the job's keywords and language
- Highlight skills mentioned in the job description
- Keep the same sections as the original CV
- Return plain text only, preserving the original structure with clear section headings`,
    messages: [
      {
        role: 'user',
        content: `Please tailor this CV for the following job:

JOB TITLE: ${job.title}
COMPANY: ${job.company}
LOCATION: ${job.location}
SALARY: ${job.salary ?? 'Not disclosed'}

JOB DESCRIPTION:
${job.description}

ORIGINAL CV:
${cvText}

Return the tailored CV as plain text.`,
      },
    ],
  });

  const block = response.content[0];
  if (block.type !== 'text') return cvText;
  return block.text;
}
