import { StopDetail } from '@/components/stops/StopDetail';

export default async function StopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StopDetail id={id} />;
}
