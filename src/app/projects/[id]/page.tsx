import { Studio } from '@/components/studio/Studio';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // key: 다른 작품으로 옮기면 편집 상태를 처음부터 다시 만든다
  return <Studio key={id} projectId={id} />;
}
