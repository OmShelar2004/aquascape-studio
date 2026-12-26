import type { Metadata } from 'next';
import { Editor } from '@/components/editor/editor';

export const metadata: Metadata = { title: 'Editor' };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Editor projectId={id} />;
}
