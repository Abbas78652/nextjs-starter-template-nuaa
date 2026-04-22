import axios from 'axios';

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  salary: string | null;
  source: 'linkedin' | 'indeed' | 'other';
  postedAt: string;
}

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  job_city: string;
  job_description: string;
  job_apply_link: string;
  job_min_salary: number | null;
  job_max_salary: number | null;
  job_salary_currency: string | null;
  job_publisher: string;
  job_posted_at_datetime_utc: string;
}

const SALARY_THRESHOLD_AED = 6000;

function meetssSalaryRequirement(job: JSearchJob): boolean {
  const hasNoSalary = job.job_min_salary == null && job.job_max_salary == null;
  if (hasNoSalary) return true;

  // Normalise to AED. JSearch returns salary in the job's local currency.
  // For Dubai jobs this is almost always AED, so we use it directly.
  const minSalary = job.job_min_salary ?? 0;
  return minSalary >= SALARY_THRESHOLD_AED;
}

function formatSalary(job: JSearchJob): string | null {
  if (job.job_min_salary == null && job.job_max_salary == null) return null;
  const currency = job.job_salary_currency ?? 'AED';
  if (job.job_min_salary != null && job.job_max_salary != null) {
    return `${currency} ${job.job_min_salary.toLocaleString()} – ${job.job_max_salary.toLocaleString()}`;
  }
  const value = job.job_min_salary ?? job.job_max_salary;
  return `${currency} ${value?.toLocaleString()}`;
}

function detectSource(publisher: string): Job['source'] {
  const p = publisher.toLowerCase();
  if (p.includes('linkedin')) return 'linkedin';
  if (p.includes('indeed')) return 'indeed';
  return 'other';
}

export async function searchJobsDubai(query: string): Promise<Job[]> {
  const response = await axios.get('https://jsearch.p.rapidapi.com/search', {
    params: {
      query: `${query} in Dubai`,
      page: '1',
      num_pages: '3',
      country: 'ae',
      date_posted: 'month',
    },
    headers: {
      'x-rapidapi-host': 'jsearch.p.rapidapi.com',
      'x-rapidapi-key': process.env.RAPIDAPI_KEY!,
    },
    timeout: 15000,
  });

  const raw: JSearchJob[] = response.data?.data ?? [];

  return raw
    .filter(meetssSalaryRequirement)
    .map((j) => ({
      id: j.job_id,
      title: j.job_title,
      company: j.employer_name,
      location: j.job_city ?? 'Dubai',
      description: j.job_description?.slice(0, 3000) ?? '',
      url: j.job_apply_link,
      salary: formatSalary(j),
      source: detectSource(j.job_publisher ?? ''),
      postedAt: j.job_posted_at_datetime_utc,
    }));
}
