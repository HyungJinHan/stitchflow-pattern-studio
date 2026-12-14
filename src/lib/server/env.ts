import 'server-only';

// 서버 전용 환경변수. 브라우저 번들에 절대 포함되지 않는다.
export const env = {
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  supabaseBucket: process.env.SUPABASE_PHOTO_BUCKET ?? 'photos',
  githubToken: process.env.GITHUB_TOKEN ?? '',
  /** "owner/repo" */
  githubRepo: process.env.GITHUB_REPO ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
};

export const hasSupabase = () => Boolean(env.supabaseUrl && env.supabaseServiceKey);
export const hasGithubApi = () => Boolean(env.githubToken && env.githubRepo);
