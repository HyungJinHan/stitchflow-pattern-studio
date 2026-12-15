import 'server-only';

// 서버 전용 환경변수. 브라우저 번들에 절대 포함되지 않는다.
export const env = {
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  supabaseBucket: process.env.SUPABASE_PHOTO_BUCKET ?? 'photos',
  githubToken: process.env.GITHUB_TOKEN ?? '',
  /** GitHub App(봇) — 둘 다 있으면 GITHUB_TOKEN 대신 봇으로 쓴다 */
  githubAppId: process.env.GITHUB_APP_ID ?? '',
  githubAppPrivateKey: process.env.GITHUB_APP_PRIVATE_KEY ?? '',
  /** "owner/repo" */
  githubRepo: process.env.GITHUB_REPO ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
};

export const hasSupabase = () => Boolean(env.supabaseUrl && env.supabaseServiceKey);
export const hasGithubApi = () => Boolean((env.githubToken || (env.githubAppId && env.githubAppPrivateKey)) && env.githubRepo);
