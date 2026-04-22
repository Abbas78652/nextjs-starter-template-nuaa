import Anthropic from '@anthropic-ai/sdk';
import { searchJobsDubai, Job } from '../jobSearch';

const client = new Anthropic();

const tools: Anthropic.Tool[] = [
  {
    name: 'search_jobs',
    description:
      'Search for jobs on LinkedIn and Indeed in Dubai using a specific job title or role query. Returns a filtered list of jobs paying AED 6,000+ or with no salary listed.',
    input_schema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Job title or role to search for, e.g. "Software Engineer", "Project Manager"',
        },
      },
      required: ['query'],
    },
  },
];

async function handleToolCall(toolName: string, toolInput: Record<string, string>): Promise<Job[]> {
  if (toolName === 'search_jobs') {
    return searchJobsDubai(toolInput.query);
  }
  return [];
}

export async function runJobSearchAgent(cvText: string): Promise<Job[]> {
  const messages: Anthropic.MessageParam[] = [
    {
      role: 'user',
      content: `You are a job search assistant. Based on the CV below, identify the top 3 most relevant job titles/roles this person should be searching for in Dubai. Then use the search_jobs tool to search for each role. Return all unique jobs found.

CV:
${cvText.slice(0, 4000)}`,
    },
  ];

  const allJobs: Job[] = [];
  const seenIds = new Set<string>();

  // Agentic loop — keep running until Claude stops calling tools
  while (true) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      tools,
      messages,
    });

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn') break;

    if (response.stop_reason !== 'tool_use') break;

    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue;

      const jobs = await handleToolCall(block.name, block.input as Record<string, string>);

      for (const job of jobs) {
        if (!seenIds.has(job.id)) {
          seenIds.add(job.id);
          allJobs.push(job);
        }
      }

      toolResults.push({
        type: 'tool_result',
        tool_use_id: block.id,
        content: JSON.stringify(jobs.map((j) => ({ id: j.id, title: j.title, company: j.company, url: j.url, salary: j.salary }))),
      });
    }

    messages.push({ role: 'user', content: toolResults });
  }

  return allJobs;
}
